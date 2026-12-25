import type { Command } from 'commander';
import type { CommandExecution } from '../lib/helpers.js';
import {
   addDriveActionOptions,
   DRIVE_GROUPS,
   type DriveActionOptions,
} from './drive-options.js';
import { parseCountOption, parseTimeoutMs } from '../lib/parse-options.js';

interface TranscriptActionOptions extends DriveActionOptions {
   since?: string;
   tail?: string;
   afterIndex?: string;
   limit?: string;
   out?: string;
   format?: string;
}

async function executeTranscriptAction(
   options: TranscriptActionOptions,
): Promise<CommandExecution> {
   const [{ createNoSessionError }, core] = await Promise.all([
      import('../lib/execute.js'),
      import('@a11ied/core'),
   ]);
   const session = await core.getActiveDriverSession();
   if (!session) {
      throw createNoSessionError();
   }
   if (options.out) {
      core.resolveTranscriptFormat(options.out, options.format);
   }
   const result = await core.runDriverSessionAction(
      {
         action: 'transcript',
         payload: {
            since: options.since,
            tail: parseCountOption(options.tail, 'tail'),
            afterIndex: parseCountOption(options.afterIndex, 'after-index'),
            limit: parseCountOption(options.limit, 'limit'),
         },
      },
      { timeoutMs: parseTimeoutMs(options.timeout) },
   );
   const transcript = core.buildDriverTranscript(
      result.session,
      result.state.transcript,
      result.state.transcriptWindow,
   );
   const file = options.out
      ? await core.writeDriverTranscript({
           transcript,
           outPath: options.out,
           format: options.format,
        })
      : undefined;
   return {
      target: { kind: 'driver-session', value: session.target },
      result: { action: 'transcript', session: result.session, transcript, file },
   };
}

export function registerTranscriptCommand(driveCommand: Command): void {
   addDriveActionOptions(
      driveCommand
         .command('transcript')
         .helpGroup(DRIVE_GROUPS.inspect)
         .summary('Print what the reader said, with timestamps and checkpoints.')
         .description('Print what the reader said, with timestamps and checkpoints.')
         .option('--since <checkpoint>', 'Only entries after the named checkpoint.')
         .option('--tail <count>', 'Only the last N phrases.')
         .option(
            '--after-index <index>',
            'Entries after this session index; -1 starts at the beginning. Defaults to 200 entries.',
         )
         .option(
            '--limit <count>',
            'Maximum transcript entries, including checkpoints (up to 1000).',
         )
         .option('--out <path>', 'Write the transcript to a .json or .md file.')
         .option(
            '--format <format>',
            'Transcript format, json or md. Defaults to the --out extension.',
         ),
   ).action(async (options: TranscriptActionOptions) => {
      const [{ executeCommand }, renderers] = await Promise.all([
         import('../lib/execute.js'),
         import('../renderers/drive-transcript.js'),
      ]);
      await executeCommand(
         {
            family: 'sr',
            subcommand: 'transcript',
            wcagVersion: undefined,
            json: options.json,
            verbose: options.verbose,
         },
         () => executeTranscriptAction(options),
         renderers.renderDriveTranscriptText,
      );
   });
}
