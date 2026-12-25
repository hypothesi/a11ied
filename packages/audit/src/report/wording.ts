import { SEVERITY_ORDER } from '../findings.js';
import type { Finding, Severity } from '../schema.js';
import type { CriterionStanding } from '../status.js';
import type {
   AuditReport,
   ReportFinding,
   ReportGap,
   ReportGapKind,
   ReportOccurrence,
   ReportPlace,
} from './model.js';

const DATE_LENGTH = 10;

export const STANDING_LABELS: Readonly<Record<CriterionStanding, string>> = {
   fail: 'Fails',
   pass: 'Passes',
   'not-applicable': 'Not applicable',
   'cannot-tell': 'Not verified',
   pending: 'In progress',
   'not-evaluated': 'Not evaluated',
};

/**
 * A report is a fixed copy read later, often after work has stopped, so a criterion with
 * work left is labeled "Not finished" rather than "In progress".
 */
export const REPORT_STANDING_LABELS: Readonly<Record<CriterionStanding, string>> = {
   ...STANDING_LABELS,
   pending: 'Not finished',
};

export const SEVERITY_LABELS: Readonly<Record<Severity, string>> = {
   critical: 'Critical',
   serious: 'Serious',
   moderate: 'Moderate',
   minor: 'Minor',
};

export const SEVERITY_MEANINGS: Readonly<Record<Severity, string>> = {
   critical: 'Blocks some people from completing a task. Fix first.',
   serious: 'Makes a task very difficult or unreliable for some people.',
   moderate: 'Causes friction or confusion but has a workaround.',
   minor: 'A small barrier or deviation with limited effect.',
};

export function formatDate(iso: string): string {
   return iso.slice(0, DATE_LENGTH);
}

export function describeStandard(report: AuditReport): string {
   const { config } = report;
   const all = report.criteria.length;
   return `WCAG ${config.wcagVersion} Level ${config.level} (${String(all)} success ${all === 1 ? 'criterion' : 'criteria'} in scope)`;
}

export function plural(count: number, one: string, many: string): string {
   return `${String(count)} ${count === 1 ? one : many}`;
}

/** States the result of the audit in one or two sentences. */
export function describeVerdict(report: AuditReport): string {
   const { criteria, findings, units } = report.status;
   const standard = `WCAG ${report.config.wcagVersion} Level ${report.config.level}`;
   const progress = report.final
      ? ''
      : ` This is an interim result: ${String(units.percentDone)}% of the planned checks are complete.`;
   if (report.verdict === 'fails') {
      return `${report.config.name} does not meet ${standard}. ${plural(criteria.fail, 'success criterion fails', 'success criteria fail')}, described in ${plural(findings.total, 'finding', 'findings')}.${progress}`;
   }
   if (report.verdict === 'no-failures') {
      return `No failures of ${standard} were found in the audited scope. Conformance applies only to the pages, states, and criteria listed in this report.`;
   }
   const undecided =
      criteria.pending + criteria['cannot-tell'] + criteria['not-evaluated'];
   return `No failures have been found so far, but ${plural(undecided, 'success criterion is', 'success criteria are')} not yet decided, so this audit cannot state conformance.${progress}`;
}

/** What the report calls one thing it tested: a web page or an app screen. */
export function getPageNoun(report: AuditReport): 'page' | 'screen' {
   return report.config.platform === 'web' ? 'page' : 'screen';
}

export function describeScope(report: AuditReport): string {
   const kind = getPageNoun(report);
   return `${plural(report.pages.length, `${kind} or state`, `${kind}s and states`)} of ${report.config.target}`;
}

/** The heading of the report section that `groupGaps` fills. */
export const GAPS_SECTION_TITLE = 'Limits and undecided checks';

export const GAPS_SECTION_INTRO =
   'The limits of the testing, and the checks that have no result. A check with no result is not a pass.';

export const METHOD_PARAGRAPHS: readonly string[] = [
   'Each page or screen was tested in passes that group related success criteria: names and structure as assistive technology receives them, keyboard operation, visual presentation, media and motion, forms, and pointer input. Checks that compare pages were run once across the whole set.',
   'An automated scan (axe-core and page measurements) ran first. A failure the scanner is certain of is reported directly. Scanner output is never used to pass a criterion: every pass, not-applicable, and remaining failure was decided by an auditing agent that operated the page and inspected the result.',
   `Each page was judged in every state it can reach that the auditor found, such as open menus, dialogs, and forms showing errors; the scan lists the controls that open them so none is skipped by accident. The scope table names the states tested. A state left untested appears under "${GAPS_SECTION_TITLE}".`,
   'A criterion fails when at least one audited page or screen fails it. "Not verified" marks a criterion the auditor tried and could not decide, with the reason. "Not evaluated" marks a criterion that no test pass in this audit covers. Results apply to the audited scope on the audit dates and do not cover pages, states, or content outside it.',
];

export function describeSource(source: Finding['source']): string {
   return source === 'axe' ? 'Found by automated scan' : 'Found by an auditing agent';
}

export interface ExclusionGroup {
   reason: string;
   names: string[];
}

/** Groups excluded pages by reason, so a reason shared by many pages is stated once. */
export function groupExclusions(report: AuditReport): ExclusionGroup[] {
   const groups = new Map<string, string[]>();
   for (const page of report.excluded) {
      groups.set(page.excludeReason, [
         ...(groups.get(page.excludeReason) ?? []),
         page.name,
      ]);
   }
   return [...groups].map(([reason, names]) => ({ reason, names }));
}

/** The criterion a finding fails, with any others it also fails, for a table cell. */
export function describeCriteria(finding: ReportFinding): string {
   const also =
      finding.alsoFails.length === 0
         ? ''
         : `, also ${finding.alsoFails.map((each) => each.id).join(', ')}`;
   return `${finding.criterion.id} ${finding.criterion.title}${also}`;
}

export interface CriteriaCount {
   standing: CriterionStanding;
   label: string;
   count: number;
}

const SUMMARY_LABELS: Readonly<Record<CriterionStanding, string>> = {
   ...REPORT_STANDING_LABELS,
   fail: 'Fail',
   pass: 'Pass',
};

const SUMMARY_ORDER: readonly CriterionStanding[] = [
   'fail',
   'pass',
   'not-applicable',
   'cannot-tell',
   'not-evaluated',
   'pending',
];

/**
 * The summary's criteria counts, under the same labels as the criteria table. "Not
 * evaluated" is left out when it is zero, which it is unless no test pass covers a
 * criterion.
 */
export function listCriteriaCounts(report: AuditReport): CriteriaCount[] {
   const { criteria } = report.status;
   return SUMMARY_ORDER.filter(
      (standing) => standing !== 'not-evaluated' || criteria[standing] > 0,
   ).map((standing) => ({
      standing,
      label: SUMMARY_LABELS[standing],
      count: criteria[standing],
   }));
}

export interface GapGroup {
   title: string;
   intro: string;
   gaps: ReportGap[];
}

/**
 * Limits of the testing, checks that could not be done, and work not yet done call for
 * different action from the client, so the report lists them apart.
 */
const GAP_GROUPS: readonly {
   title: string;
   intro: string;
   kinds: readonly ReportGapKind[];
}[] = [
   {
      title: 'Limits of the testing',
      intro: 'Tools or access the audit did not have. Results for a criterion named here were decided without them.',
      kinds: ['limitation'],
   },
   {
      title: 'Checks that could not be completed',
      intro: 'The auditor tried these checks and could not decide them, for the reason given.',
      kinds: ['cannot-tell', 'untested-state'],
   },
   {
      title: 'Work not finished',
      intro: 'These checks were blocked or have not been run yet.',
      kinds: ['blocked', 'unfinished'],
   },
   {
      title: 'Criteria no page covers',
      intro: 'No page or screen in the audit was tested for these criteria.',
      kinds: ['not-covered'],
   },
];

export function groupGaps(report: AuditReport): GapGroup[] {
   return GAP_GROUPS.map(({ title, intro, kinds }) => ({
      title,
      intro,
      gaps: report.gaps.filter((gap) => kinds.includes(gap.kind)),
   })).filter((group) => group.gaps.length > 0);
}

/** Where a gap applies, such as "1.2.1, Help center", for the start of its line. */
export function describeGapPlace(gap: ReportGap): string {
   return gap.criterion === undefined
      ? gap.pageName
      : `${gap.criterion}, ${gap.pageName}`;
}

export interface ReportSection {
   /** The element id of the section heading in the HTML report. */
   id: string;
   title: string;
}

/** The report's top-level sections in order, leaving out those with nothing to show. */
export function listSections(report: AuditReport): ReportSection[] {
   return [
      { id: 'summary', title: 'Summary' },
      { id: 'priorities', title: 'What to fix first' },
      ...(report.findings.length > 0 ? [{ id: 'findings', title: 'Findings' }] : []),
      { id: 'criteria', title: 'Results by success criterion' },
      ...(report.gaps.length > 0 ? [{ id: 'gaps', title: GAPS_SECTION_TITLE }] : []),
      { id: 'scope', title: 'Scope and method' },
   ];
}

export interface SeverityGroup {
   severity: Severity;
   findings: ReportFinding[];
}

/** Findings by severity, most severe first, leaving out severities with none. */
export function groupBySeverity(findings: readonly ReportFinding[]): SeverityGroup[] {
   return SEVERITY_ORDER.map((severity) => ({
      severity,
      findings: findings.filter((finding) => finding.severity === severity),
   })).filter((group) => group.findings.length > 0);
}

/** Names every page a location was seen on, such as "On 3 pages: Home, Cart, Help". */
export function describePlacePages(place: ReportPlace, noun: 'page' | 'screen'): string {
   const names = place.occurrences.map((occurrence) => occurrence.pageName).join(', ');
   return `On ${plural(place.occurrences.length, noun, `${noun}s`)}: ${names}.`;
}

/** The label of the list that holds the occurrences after the one shown first. */
export function describeOtherPages(
   others: readonly ReportOccurrence[],
   noun: 'page' | 'screen',
): string {
   const what = others.some((occurrence) => occurrence.evidence.length > 0)
      ? 'Screenshots'
      : 'Details';
   const pages = others.length === 1 ? noun : `${String(others.length)} ${noun}s`;
   return `${what} from the other ${pages}`;
}

/**
 * Whether an occurrence adds anything beyond its place: evidence, or a detail that
 * differs from the other pages.
 */
export function hasOwnContent(occurrence: ReportOccurrence, place: ReportPlace): boolean {
   return (
      occurrence.evidence.length > 0 || (place.detail === '' && occurrence.detail !== '')
   );
}
