import {
   apgFindResultSchema,
   apgLookupResultSchema,
   apgPatternListResultSchema,
   type ApgAttributeTable,
   type ApgExample,
   type ApgKeyboardTable,
   type ApgPattern,
   type CliOutputEnvelope,
   type W3cDocumentSource,
} from '@a11ied/contracts';

import { code, count, dim, markdownLines, section, table } from '../lib/format.js';
import { attributionLine, W3C_SOFTWARE_AND_DOCUMENT_LICENSE } from './shared.js';

/** Which blocks of a pattern or example view to print. */
export type PatternDetailSection = 'about' | 'keyboard' | 'attributes' | 'examples';

export const patternDetailSections: ReadonlyArray<PatternDetailSection> = [
   'about',
   'keyboard',
   'attributes',
   'examples',
];

/** The `--section` name each pattern page section answers to, by the id the page gives it. */
const PAGE_SECTION_NAMES: Record<string, PatternDetailSection> = {
   about: 'about',
   example: 'examples',
   examples: 'examples',
   keyboard_interaction: 'keyboard',
   roles_states_properties: 'attributes',
};

export const KEY_COLUMN_CAP = 26;

/** The example or pattern page, labelled so it stands apart from the attribution. */
export function seeMoreLine(url: string): string {
   return `${dim('See more:')} ${url}`;
}

/** The APG attribution line, with the license the guide is actually published under. */
export function apgAttribution(document: W3cDocumentSource): string {
   return attributionLine({ ...document, license: W3C_SOFTWARE_AND_DOCUMENT_LICENSE });
}

/** Alternatives are printed as the APG writes them, so `Space or Enter` stays two keys. */
function formatKeys(keyGroups: string[][]): string {
   return keyGroups.map((group) => group.join(' + ')).join(' or ');
}

function keyboardTableLines(keyboardTable: ApgKeyboardTable): string[] {
   const rows = keyboardTable.rows.map((row) => [
      code(formatKeys(row.keyGroups)),
      row.description.join(' '),
   ]);
   const body = table(['Key', 'Function'], rows, [KEY_COLUMN_CAP]);
   if (keyboardTable.name.length === 0) {
      return body;
   }
   return [dim(keyboardTable.name), ...body];
}

function attributeTableLines(attributeTable: ApgAttributeTable): string[] {
   /* The APG's Element column is the HTML element the role or attribute is set on. */
   const rows = attributeTable.rows.map((row) => [
      code(row.attribute?.raw ?? row.role ?? ''),
      code(`<${row.element}>`),
      row.usage,
   ]);
   const body = table(['Role or attribute', 'Set on', 'Usage'], rows, [
      KEY_COLUMN_CAP,
      KEY_COLUMN_CAP,
   ]);
   if (attributeTable.name.length === 0) {
      return body;
   }
   return [dim(attributeTable.name), ...body];
}

function exampleTablesLines(
   example: { keyboardTables: ApgKeyboardTable[]; attributeTables: ApgAttributeTable[] },
   sections: ReadonlyArray<PatternDetailSection>,
): string[] {
   const lines: string[] = [];

   if (sections.includes('keyboard')) {
      const body =
         example.keyboardTables.length > 0
            ? example.keyboardTables.flatMap((entry) => keyboardTableLines(entry))
            : [dim('The APG documents this example without a keyboard table.')];
      lines.push(...section('Keyboard support', body));
   }

   if (sections.includes('attributes')) {
      const body =
         example.attributeTables.length > 0
            ? example.attributeTables.flatMap((entry) => attributeTableLines(entry))
            : [dim('The APG documents this example without an attribute table.')];
      lines.push(...section('Role, property, state, and tabindex', body));
   }

   return lines;
}

function exampleLines(
   result: { example: ApgExample; pattern: ApgPattern; document: W3cDocumentSource },
   sections: ReadonlyArray<PatternDetailSection>,
): string[] {
   const { example } = result;

   return [
      example.title,
      dim(`${result.pattern.title} pattern, example id ${example.id}`),
      ...(example.experimental ? [dim('Listed under Experimental Examples.')] : []),
      ...exampleTablesLines(example, sections),
      '',
      seeMoreLine(example.pageUrl),
      '',
      apgAttribution(result.document),
   ];
}

/** The pattern page's own text, section by section, for the sections asked for. */
function pageSectionLines(
   pattern: ApgPattern,
   sections: ReadonlyArray<PatternDetailSection>,
): string[] {
   return pattern.sections
      .filter((entry) => sections.includes(PAGE_SECTION_NAMES[entry.id] ?? 'about'))
      .flatMap((entry) => section(entry.title, markdownLines(entry.markdown)));
}

/** The example table, or a note that the guide publishes none for this pattern. */
function patternExampleLines(examples: ApgExample[]): string[] {
   if (examples.length === 0) {
      return [
         '',
         dim('The APG publishes no example for this pattern. Its page describes the'),
         dim('keyboard support and the roles, states, and properties in prose.'),
      ];
   }
   const rows = examples.map((example) => [example.id, example.title]);
   return [
      ...section(
         `${count(examples.length, 'example')} with an ID`,
         table(['Id', 'Title'], rows),
      ),
      '',
      `${dim('Run')} a1 pattern <example_id> ${dim('with one of the IDs above to view an example for this pattern')}`,
   ];
}

function patternLines(
   result: { pattern: ApgPattern; examples: ApgExample[]; document: W3cDocumentSource },
   sections: ReadonlyArray<PatternDetailSection>,
): string[] {
   const lines = [
      result.pattern.title,
      dim(`pattern id ${result.pattern.id}`),
      ...pageSectionLines(result.pattern, sections),
   ];

   if (sections.includes('examples')) {
      lines.push(...patternExampleLines(result.examples));
   }

   lines.push(
      '',
      seeMoreLine(result.pattern.pageUrl),
      '',
      apgAttribution(result.document),
   );
   return lines;
}

/**
 * Prints whichever a bare `a1 pattern <name>` resolved to: a pattern with its examples,
 * or one example with its keyboard and attribute tables.
 */
export function renderPatternLookupText(
   envelope: CliOutputEnvelope,
   options: { verbose: boolean; sections?: ReadonlyArray<PatternDetailSection> },
): string {
   const result = apgLookupResultSchema.parse(envelope.result);
   const sections = options.sections ?? patternDetailSections;

   if (result.kind === 'example') {
      return exampleLines(result, sections).join('\n');
   }
   return patternLines(result, sections).join('\n');
}

/** Prints every APG pattern with the number of examples the guide publishes for it. */
export function renderPatternListText(
   envelope: CliOutputEnvelope,
   _options: { verbose: boolean },
): string {
   const result = apgPatternListResultSchema.parse(envelope.result);
   const rows = result.patterns.map((pattern) => [
      pattern.id,
      pattern.title,
      count(pattern.exampleCount, 'example'),
   ]);

   return [
      ...table(['Id', 'Title', 'Examples'], rows),
      '',
      `${dim('Run')} a1 pattern <id> ${dim('for one pattern')}`,
      '',
      apgAttribution(result.document),
   ].join('\n');
}

/** Prints the examples the APG's example index files under one role or attribute. */
export function renderPatternFindText(
   envelope: CliOutputEnvelope,
   _options: { verbose: boolean },
): string {
   const result = apgFindResultSchema.parse(envelope.result);
   const rows = result.examples.map((example) => [
      example.id,
      example.patternId,
      example.title,
   ]);

   return [
      `${result.kind} ${code(result.key)}`,
      ...table(['Example', 'Pattern', 'Title'], rows),
      '',
      apgAttribution(result.document),
   ].join('\n');
}
