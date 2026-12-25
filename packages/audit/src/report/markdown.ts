import { basename } from 'node:path';
import type {
   AuditReport,
   ReportFinding,
   ReportOccurrence,
   ReportPlace,
} from './model.js';
import {
   describeScope,
   describeStandard,
   describeVerdict,
   formatDate,
   METHOD_PARAGRAPHS,
   SEVERITY_LABELS,
   REPORT_STANDING_LABELS,
   countUndecided,
   describeCriteria,
   describeGapPlace,
   describePlacePages,
   getPageNoun,
   hasOwnContent,
   describeSource,
   groupBySeverity,
   groupExclusions,
   groupGaps,
   listSections,
   type ExclusionGroup,
   type GapGroup,
   type ReportSection,
   type SeverityGroup,
} from './wording.js';

export interface MarkdownReportOptions {
   /**
    * Turns a stored evidence path into a link target that works from where the Markdown
    * file is saved. Without it, paths are shown as stored, relative to the audit
    * directory.
    */
   linkEvidence?: ((path: string) => string) | undefined;
}

/**
 * Auditors write markup such as `<label>` in plain text. Escaping the angle brackets
 * keeps a Markdown viewer from treating it as HTML and hiding it. Escaping the square
 * brackets keeps a page title such as `[Sign in](https://other.example)` from becoming a
 * link in a report that the audited site did not write.
 */
function text(value: string): string {
   return value.replaceAll(/[<>[\]]/gu, String.raw`\$&`);
}

/** A selector or location as a code span, as the HTML report shows it. */
function code(value: string): string {
   const longestRun = Math.max(
      0,
      ...[...value.matchAll(/`+/gu)].map((run) => run[0].length),
   );
   const fence = '`'.repeat(longestRun + 1);
   const padding = value.startsWith('`') || value.endsWith('`') ? ' ' : '';
   return `${fence}${padding}${value}${padding}${fence}`;
}

function cell(value: string): string {
   return text(value)
      .replaceAll('|', String.raw`\|`)
      .replaceAll(/\s+/gu, ' ');
}

/** The anchor a Markdown viewer such as GitHub gives a heading made of plain words. */
function slugHeading(title: string): string {
   return title.toLowerCase().replaceAll(' ', '-');
}

function renderSeverityContents(group: SeverityGroup): string[] {
   const links = group.findings.map(
      (finding) => `    * [${finding.id}: ${cell(finding.title)}](#${finding.id})`,
   );
   return [
      `  * ${SEVERITY_LABELS[group.severity]} (${String(group.findings.length)})`,
      ...links,
   ];
}

function renderSectionContents(section: ReportSection, findings: string[]): string[] {
   const nested = section.id === 'findings' ? findings : [];
   return [`* [${section.title}](#${slugHeading(section.title)})`, ...nested];
}

function renderContents(report: AuditReport): string[] {
   const findings = groupBySeverity(report.findings).flatMap((group) =>
      renderSeverityContents(group),
   );
   const sections = listSections(report).flatMap((section) =>
      renderSectionContents(section, findings),
   );
   return ['## Contents', '', ...sections, ''];
}

function renderSummaryTable(report: AuditReport): string[] {
   const { findings, criteria } = report.status;
   const { notVerified, notFinished } = countUndecided(report);
   return [
      '| Findings | Critical | Serious | Moderate | Minor |',
      '| --- | --- | --- | --- | --- |',
      `| ${String(findings.total)} | ${String(findings.critical)} | ${String(findings.serious)} | ${String(findings.moderate)} | ${String(findings.minor)} |`,
      '',
      '| Criteria | Fail | Pass | Not applicable | Not verified | Not finished |',
      '| --- | --- | --- | --- | --- | --- |',
      `| ${String(criteria.total)} | ${String(criteria.fail)} | ${String(criteria.pass)} | ${String(criteria['not-applicable'])} | ${String(notVerified)} | ${String(notFinished)} |`,
   ];
}

function renderPriorityTable(findings: readonly ReportFinding[]): string[] {
   if (findings.length === 0) {
      return ['No findings.'];
   }
   return [
      '| ID | Issue | Severity | WCAG | Affected |',
      '| --- | --- | --- | --- | --- |',
      ...findings.map(
         (finding) =>
            `| [${finding.id}](#${finding.id}) | ${cell(finding.title)} | ${SEVERITY_LABELS[finding.severity]} | ${cell(describeCriteria(finding))} | ${String(finding.pageCount)} |`,
      ),
   ];
}

/** Angle brackets let a link target contain spaces and parentheses. */
function renderEvidenceLink(
   path: string,
   linkEvidence: (path: string) => string,
): string {
   return `[${basename(path)}](<${linkEvidence(path)}>)`;
}

function renderEvidenceList(
   occurrence: ReportOccurrence,
   prefix: string,
   linkEvidence: (path: string) => string,
): string {
   return occurrence.evidence.length === 0
      ? ''
      : `${prefix}${occurrence.evidence
           .map((path) => renderEvidenceLink(path, linkEvidence))
           .join(', ')}`;
}

function renderDetail(detail: string): string {
   return detail === '' ? '' : ` (${text(detail)})`;
}

/** A location seen on several pages is stated once, with a line per page under it. */
function renderPlace(
   place: ReportPlace,
   noun: 'page' | 'screen',
   linkEvidence: (path: string) => string,
): string[] {
   const [first] = place.occurrences;
   if (place.occurrences.length === 1 && first !== undefined) {
      return [
         `* ${text(first.pageName)}: ${code(place.location)}${renderDetail(first.detail)}${renderEvidenceList(first, ' Evidence: ', linkEvidence)}`,
      ];
   }
   const pages = place.occurrences
      .filter((occurrence) => hasOwnContent(occurrence, place))
      .map((occurrence) => {
         const detail = place.detail === '' ? renderDetail(occurrence.detail) : '';
         return `  * ${text(occurrence.pageName)}${detail}${renderEvidenceList(occurrence, ': ', linkEvidence)}`;
      });
   return [
      `* ${code(place.location)}${renderDetail(place.detail)}. ${text(describePlacePages(place, noun))}`,
      ...pages,
   ];
}

function renderFinding(
   finding: ReportFinding,
   noun: 'page' | 'screen',
   linkEvidence: (path: string) => string,
): string[] {
   return [
      // A fixed anchor keeps links from the tables working when a title changes.
      `<a id="${finding.id}"></a>`,
      '',
      `### ${finding.id}: ${text(finding.title)}`,
      '',
      `${SEVERITY_LABELS[finding.severity]} | [${finding.criterion.id} ${finding.criterion.title}](${finding.criterion.url}) (Level ${finding.criterion.level}) | ${describeSource(finding.source)}`,
      '',
      `**Problem:** ${text(finding.description)}`,
      '',
      '**Why it fails:**',
      '',
      ...finding.failures.map(
         ({ criterion, reason }) =>
            `* ${criterion.id} ${criterion.title}${reason === '' ? '' : `: ${text(reason)}`}`,
      ),
      '',
      `**Impact:** ${text(finding.impact)}`,
      '',
      `**Fix:** ${text(finding.recommendation)}`,
      '',
      '**Where:**',
      '',
      ...finding.places.flatMap((place) => renderPlace(place, noun, linkEvidence)),
      '',
   ];
}

function renderCriteria(report: AuditReport): string[] {
   return [
      '| Criterion | Level | Result | Findings |',
      '| --- | --- | --- | --- |',
      ...report.criteria.map(
         (criterion) =>
            `| ${criterion.info.id} ${cell(criterion.info.title)} | ${criterion.info.level} | ${REPORT_STANDING_LABELS[criterion.standing]} | ${criterion.findingIds.map((id) => `[${id}](#${id})`).join(', ')} |`,
      ),
   ];
}

function renderGapGroup(group: GapGroup): string[] {
   const items = group.gaps.map(
      (gap) => `* ${text(describeGapPlace(gap))}: ${text(gap.reason)}`,
   );
   return [`### ${group.title}`, '', group.intro, '', ...items, ''];
}

function renderGaps(report: AuditReport): string[] {
   const groups = groupGaps(report);
   if (groups.length === 0) {
      return [];
   }
   return [
      '## Not verified',
      '',
      'These checks have no result. They are not passes.',
      '',
      ...groups.flatMap((group) => renderGapGroup(group)),
   ];
}

function renderExclusionGroup(group: ExclusionGroup): string[] {
   const names = group.names.map((name) => `* ${text(name)}`);
   return [`Excluded (${String(names.length)}): ${text(group.reason)}`, '', ...names, ''];
}

function renderScope(report: AuditReport): string[] {
   return [
      '## Scope and method',
      '',
      '| ID | Page or screen | Location | States tested | Findings |',
      '| --- | --- | --- | --- | --- |',
      ...report.pages.map(
         (page) =>
            `| ${page.id} | ${cell(page.name)} | ${cell(page.locator)} | ${cell(page.statesTested.join(', ') || 'As loaded')} | ${String(page.findingCount)} |`,
      ),
      '',
      ...groupExclusions(report).flatMap((group) => renderExclusionGroup(group)),
      ...METHOD_PARAGRAPHS.flatMap((paragraph) => [paragraph, '']),
   ];
}

/** Renders the audit report as Markdown. */
export function renderMarkdownReport(
   report: AuditReport,
   options: MarkdownReportOptions = {},
): string {
   const linkEvidence = options.linkEvidence ?? ((path: string): string => path);
   return `${[
      `# Accessibility audit: ${text(report.config.name)}`,
      '',
      `* Target: ${report.config.target}`,
      `* Standard: ${describeStandard(report)}`,
      `* Scope: ${describeScope(report)}`,
      `* Report date: ${formatDate(report.generatedAt)}`,
      `* Status: ${report.final ? 'Final' : `Interim, ${String(report.status.units.percentDone)}% of checks complete`}`,
      '',
      ...renderContents(report),
      '## Summary',
      '',
      text(describeVerdict(report)),
      '',
      ...renderSummaryTable(report),
      '',
      '## What to fix first',
      '',
      ...renderPriorityTable(report.findings),
      '',
      ...(report.findings.length === 0 ? [] : ['## Findings', '']),
      ...report.findings.flatMap((finding) =>
         renderFinding(finding, getPageNoun(report), linkEvidence),
      ),
      '## Results by success criterion',
      '',
      ...renderCriteria(report),
      '',
      ...renderGaps(report),
      ...renderScope(report),
   ]
      .join('\n')
      .trimEnd()}\n`;
}
