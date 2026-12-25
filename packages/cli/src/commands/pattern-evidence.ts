import type { Command } from 'commander';

import { evidenceModeSchema, evidenceOutcomeSchema } from '@a11ied/contracts';

import { addJsonOption, addVerboseOption } from '../lib/options.js';
import { parseChoiceOption } from '../lib/parse-options.js';

interface PatternRecordOptions {
   json?: boolean;
   verbose?: boolean;
   pattern?: string;
   row?: string;
   outcome?: string;
   mode?: string;
   note?: string;
   by?: string;
   selector?: string;
   click?: string;
   results?: string;
}

interface PatternPendingOptions {
   json?: boolean;
   verbose?: boolean;
   pattern?: string;
   results?: string;
   selector: string;
   click?: string;
}

function addResultsOption(command: Command): Command {
   return command.option(
      '--results <path>',
      'Read and write recorded results at this path instead of .a11ied/evidence.jsonl.',
   );
}

async function resolveSubject(target: string | undefined): Promise<string> {
   const [{ resolvePageTarget }, { buildPageTargetInput }] = await Promise.all([
      import('../lib/execute.js'),
      import('../lib/target-input.js'),
   ]);
   const resolved = await resolvePageTarget(
      buildPageTargetInput(target, {}, 'pattern record'),
   );
   return resolved.reportTarget.value;
}

/**
 * Hashes the widget's accessibility tree as it is now, and stores it with the judgment.
 *
 * This is what lets a later run tell that the component changed since somebody decided a
 * row did not apply, so a recorded judgment expires instead of standing forever.
 */
async function hashWidget(
   target: string,
   selector: string,
   click: string | undefined,
): Promise<string> {
   const [{ resolvePageTarget }, { buildPageTargetInput }, core] = await Promise.all([
      import('../lib/execute.js'),
      import('../lib/target-input.js'),
      import('@a11ied/core'),
   ]);
   const resolved = await resolvePageTarget(
      buildPageTargetInput(target, {}, 'pattern record'),
   );
   const tree = await core.getAccessibilityTree(resolved.load, { selector, click });
   return core.hashAccessibilityTree(tree);
}

function buildRecordCommand(patternCommand: Command): Command {
   return addResultsOption(
      addVerboseOption(
         addJsonOption(
            patternCommand
               .command('record <target>')
               .summary('Record a judgment about one row of an ARIA pattern example.')
               .description(
                  'Record what you decided about one row the check could not decide. Record ' +
                     'inapplicable when the component does not implement that part of the ' +
                     'pattern, and say why in the note.',
               )
               .requiredOption(
                  '--pattern <exampleId>',
                  'The APG example the row belongs to.',
               )
               .requiredOption(
                  '--row <rowKey>',
                  'The row key, such as combobox-key-home[5].',
               )
               .requiredOption(
                  '--outcome <outcome>',
                  `One of: ${evidenceOutcomeSchema.options.join(', ')}.`,
               )
               .requiredOption(
                  '--selector <css>',
                  'The same widget selector the check used. Its accessibility tree is hashed with the judgment, so the judgment expires when the component changes.',
               )
               .option(
                  '--mode <mode>',
                  `One of: ${evidenceModeSchema.options.join(', ')}.`,
               )
               .option(
                  '--click <selector>',
                  'The same --click the check used, so the same widget is hashed.',
               )
               .option('--note <text>', 'Why the result is what it is.')
               .option('--by <name>', 'Who or what recorded the result.'),
         ),
      ),
   );
}

function registerRecordCommand(patternCommand: Command): void {
   buildRecordCommand(patternCommand).action(
      async (target, options: PatternRecordOptions) => {
         const [{ executeCommand }, renderers, core] = await Promise.all([
            import('../lib/execute.js'),
            import('../renderers/index.js'),
            import('@a11ied/core'),
         ]);

         await executeCommand(
            {
               family: 'pattern',
               subcommand: 'record',
               wcagVersion: undefined,
               json: options.json,
               verbose: options.verbose,
            },
            async () => ({
               result: await core.recordApgJudgment({
                  subject: await resolveSubject(target),
                  exampleId: options.pattern ?? '',
                  rowKey: options.row ?? '',
                  outcome: parseChoiceOption(
                     evidenceOutcomeSchema,
                     options.outcome ?? '',
                     'outcome',
                  ),
                  subjectHash: await hashWidget(
                     target,
                     options.selector ?? 'body',
                     options.click,
                  ),
                  mode: parseChoiceOption(evidenceModeSchema, options.mode, 'mode'),
                  note: options.note,
                  pointer: options.selector,
                  assertedBy: options.by,
                  evidence: { file: options.results },
               }),
            }),
            renderers.renderPatternRecordText,
         );
      },
   );
}

function registerPendingCommand(patternCommand: Command): void {
   addResultsOption(
      addVerboseOption(
         addJsonOption(
            patternCommand
               .command('pending <target>')
               .summary('List the rows of one example with no recorded result yet.')
               .description(
                  'List the rows of one APG example that have no current judgment for this ' +
                     'widget. A judgment recorded before the widget changed no longer counts. ' +
                     'An attribute row that the check finds present is not listed.',
               )
               .requiredOption(
                  '--selector <css>',
                  'The same widget selector the check and record commands used.',
               )
               .option(
                  '--click <selector>',
                  'The same --click the check used, so the same widget is hashed.',
               )
               .requiredOption(
                  '--pattern <exampleId>',
                  'The APG example to list rows for.',
               ),
         ),
      ),
   ).action(async (target: string, options: PatternPendingOptions) => {
      const [
         { executeCommand, resolvePageTarget },
         { buildPageTargetInput },
         renderers,
         core,
      ] = await Promise.all([
         import('../lib/execute.js'),
         import('../lib/target-input.js'),
         import('../renderers/index.js'),
         import('@a11ied/core'),
      ]);

      await executeCommand(
         {
            family: 'pattern',
            subcommand: 'pending',
            wcagVersion: undefined,
            json: options.json,
            verbose: options.verbose,
         },
         async () => {
            const resolved = await resolvePageTarget(
               buildPageTargetInput(target, {}, 'pattern pending'),
            );
            return {
               result: await core.listPendingPatternRows({
                  load: resolved.load,
                  subject: resolved.reportTarget.value,
                  exampleId: options.pattern ?? '',
                  selector: options.selector,
                  pageOptions:
                     options.click === undefined ? {} : { click: options.click },
                  evidence: { file: options.results },
               }),
            };
         },
         renderers.renderPatternPendingText,
      );
   });
}

export function registerPatternEvidenceCommands(patternCommand: Command): void {
   registerRecordCommand(patternCommand);
   registerPendingCommand(patternCommand);
}
