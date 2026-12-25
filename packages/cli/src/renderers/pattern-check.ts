import {
   apgCheckResultSchema,
   evidenceOutcomeSchema,
   evidenceRecordResultSchema,
   type ApgCheckResult,
   type CliOutputEnvelope,
} from '@a11ied/contracts';
import { quoteShellArgument, type PendingPatternRows } from '@a11ied/core';

import { code, count, dim, section, symbols, table } from '../lib/format.js';
import { apgAttribution, KEY_COLUMN_CAP, seeMoreLine } from './pattern.js';

const OUTCOME_SYMBOLS = {
   passed: symbols.pass,
   failed: symbols.fail,
   cantTell: symbols.warn,
   inapplicable: symbols.warn,
} as const;

const CHECK_STATUS_LABELS: Record<string, string> = {
   absent: 'absent',
   'broken-reference': 'BROKEN REF',
   changed: 'changed',
   'no-observable-effect': 'NO EFFECT',
   'not-testable': 'not tested',
   present: 'present',
};

const STATUS_COLUMN_CAP = 12;

function checkRowLines(rows: { keyboardRows: ApgCheckResult['keyboardRows'] }): string[] {
   const body = rows.keyboardRows.flatMap((row) => {
      const observed =
         row.observedChanges.length > 0
            ? row.observedChanges.join(', ')
            : (row.reason ?? '');
      const line = [
         code(row.keys.join(' or ')),
         CHECK_STATUS_LABELS[row.status] ?? row.status,
         observed,
      ];
      return [line, ['', '', dim(row.description.join(' '))]];
   });

   return table(['Key', 'Result', 'Observed'], body, [KEY_COLUMN_CAP, STATUS_COLUMN_CAP]);
}

function judgedLines(result: ApgCheckResult): string[] {
   const judged = [...result.keyboardRows, ...result.attributeRows].filter(
      (row) => row.recorded !== undefined,
   );
   if (judged.length === 0) {
      return [];
   }

   return section(
      'Already judged',
      judged.map((row) => {
         const recorded = row.recorded;
         const stale = recorded?.stale
            ? dim(' - recorded before this widget changed; this row counts again')
            : '';
         return `${code(row.rowKey)} ${recorded?.outcome ?? ''}${stale} ${dim(recorded?.note ?? '')}`;
      }),
   );
}

function hintLines(result: ApgCheckResult): string[] {
   if (result.applicabilityHints.length === 0) {
      return [];
   }

   return [
      ...section(
         'May not apply',
         result.applicabilityHints.map((hint) => {
            const rows = hint.relatedRowKeys.join(', ') || 'none';
            return `${code(hint.attribute)} ${dim(`is documented but never set here; rows: ${rows}`)}`;
         }),
      ),
      dim('These are hints, not findings. Decide which parts of the pattern apply.'),
   ];
}

function unprobedLines(result: ApgCheckResult): string[] {
   if (result.unprobedTables.length === 0) {
      return [];
   }

   return section(
      'Not probed',
      result.unprobedTables.map(
         (name) =>
            `${name} ${dim(`- run with --table '${name}' and --setup to reach it`)}`,
      ),
   );
}

function attributeLines(result: ApgCheckResult): string[] {
   if (result.attributeRows.length === 0) {
      return [];
   }

   const rows = result.attributeRows.map((row) => [
      code(row.attribute ?? row.role ?? `<${row.element}>`),
      CHECK_STATUS_LABELS[row.status] ?? row.status,
      row.reason ?? row.observedValue ?? '',
   ]);

   return section(
      'Attributes',
      table(['Role or attribute', 'Result', 'Observed'], rows, [
         KEY_COLUMN_CAP,
         STATUS_COLUMN_CAP,
      ]),
   );
}

/**
 * Prints one check run. The APG's own description sits under every key, because the tool
 * decides only that a declared key did nothing; whether the right thing happened is a
 * judgment for the person reading it.
 */
export function renderPatternCheckText(
   envelope: CliOutputEnvelope,
   _options: { verbose: boolean },
): string {
   const result = apgCheckResultSchema.parse(envelope.result);
   /* An example with one keyboard table gives the table no name. */
   const tableLabel =
      result.tableName === '' ? '' : `, keyboard table "${result.tableName}"`;
   const lines = [
      `${result.title} against ${result.selector}`,
      dim(`example ${result.exampleId}${tableLabel}`),
   ];

   if (result.keyboardRows.length > 0) {
      lines.push(...section('Keyboard', checkRowLines(result)));
   }

   lines.push(...attributeLines(result));

   lines.push(...hintLines(result));

   lines.push(...judgedLines(result));

   lines.push(...unprobedLines(result));

   lines.push('', seeMoreLine(result.pageUrl), '', apgAttribution(result.document));
   return lines.join('\n');
}

/** Prints the judgment that was just written, and where it went. */
export function renderPatternRecordText(
   envelope: CliOutputEnvelope,
   _options: { verbose: boolean },
): string {
   const { record, file } = evidenceRecordResultSchema.parse(envelope.result);
   const lines = [
      `${OUTCOME_SYMBOLS[record.outcome]} ${record.test.exampleId} ${record.outcome}`,
      dim(`  row        ${record.test.rowKey}`),
      dim(`  target     ${record.subject}`),
   ];
   if (record.pointer) {
      lines.push(dim(`  element    ${record.pointer}`));
   }
   if (record.note) {
      lines.push(dim(`  note       ${record.note}`));
   }
   lines.push(dim(`  written to ${file}`));
   return lines.join('\n');
}

/**
 * The command that records the first pending row. It repeats the target, selector, and
 * click of this run, because a judgment applies only to the widget they select.
 */
function buildRecordCommand(result: PendingPatternRows): string {
   const click =
      result.click === undefined ? [] : ['--click', quoteShellArgument(result.click)];
   return [
      'a1 pattern record',
      quoteShellArgument(result.subject),
      '--pattern',
      result.exampleId,
      '--selector',
      quoteShellArgument(result.selector),
      ...click,
      '--row',
      quoteShellArgument(result.pending[0] ?? ''),
      "--outcome <outcome> --note '<why>'",
   ].join(' ');
}

/** Prints the rows of one example nobody has judged yet for this target. */
export function renderPatternPendingText(
   envelope: CliOutputEnvelope,
   _options: { verbose: boolean },
): string {
   const result = envelope.result as unknown as PendingPatternRows;

   if (result.count === 0) {
      return [
         `${result.exampleId} against ${result.subject}`,
         dim('Every row has a recorded result or was found present by the check.'),
      ].join('\n');
   }

   return [
      `${result.exampleId} against ${result.subject}`,
      dim(`${count(result.count, 'row', 'rows')} with no recorded result`),
      '',
      ...result.pending.map((rowKey) => `  ${code(rowKey)}`),
      '',
      dim('Record the first one with:'),
      `  ${code(buildRecordCommand(result))}`,
      dim(`  <outcome> is one of: ${evidenceOutcomeSchema.options.join(', ')}`),
   ].join('\n');
}
