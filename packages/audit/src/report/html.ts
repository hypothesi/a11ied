import { readFileSync } from 'node:fs';
import type { PageOutcome } from '../status.js';
import type {
   AuditReport,
   ReportCriterion,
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
   SEVERITY_MEANINGS,
   REPORT_STANDING_LABELS,
   countUndecided,
   describeCriteria,
   describeGapPlace,
   describeOtherPages,
   describePlacePages,
   getPageNoun,
   hasOwnContent,
   describeSource,
   groupBySeverity,
   groupExclusions,
   groupGaps,
   listSections,
} from './wording.js';
import { SEVERITY_ORDER } from '../findings.js';

const REPORT_STYLES = readFileSync(new URL('audit-report.scss', import.meta.url), 'utf8');
const VIEWER_SCRIPT = readFileSync(new URL('report-viewer.js', import.meta.url), 'utf8');

/** One dialog serves every screenshot; the script fills it in when a thumbnail is opened. */
const VIEWER_DIALOG = [
   '<dialog class="report-viewer" data-report-viewer aria-labelledby="report-viewer-title">',
   '<div class="report-viewer-bar">',
   '<div><h2 id="report-viewer-title" data-viewer-title></h2>',
   '<p class="report-viewer-meta"><span data-viewer-size></span><span data-viewer-position></span></p></div>',
   '<div class="report-viewer-actions">',
   '<button type="button" data-viewer-zoom aria-pressed="false">Actual size</button>',
   '<button type="button" data-viewer-close>Close</button>',
   '</div></div>',
   '<div class="report-viewer-main">',
   '<div class="report-viewer-body" data-viewer-body tabindex="0" role="region" aria-label="Screenshot. Scroll to see all of it.">',
   '<img data-viewer-image alt="">',
   '</div>',
   '<div class="report-viewer-map" data-viewer-map hidden><div class="report-viewer-map-track">',
   '<img data-viewer-map-image alt="">',
   '<div class="report-viewer-map-window" data-viewer-window></div>',
   '<input type="range" min="0" max="1000" value="0" data-viewer-slider aria-label="Position in screenshot">',
   '</div></div></div></dialog>',
].join('');

/** How one evidence file appears in the report: a link target, and whether to show it. */
export interface EvidenceLink {
   href: string;
   label: string;
   image: boolean;
}

export interface HtmlReportOptions {
   resolveEvidence: (path: string) => EvidenceLink;
}

export function escapeHtml(text: string): string {
   return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
}

/**
 * A table that may be wider than the screen scrolls inside a region that takes keyboard
 * focus, so keyboard users can scroll it too.
 */
function scrollingTable(label: string, table: string): string {
   return `<div class="report-tableWrap" role="region" tabindex="0" aria-label="${escapeHtml(label)}">${table}</div>`;
}

function badge(kind: string, label: string): string {
   return `<span class="report-badge report-badge--${kind}">${escapeHtml(label)}</span>`;
}

/** Links to each section, and to each finding under its severity. */
function renderContents(report: AuditReport): string {
   const findings = groupBySeverity(report.findings)
      .map(
         (group) =>
            `<li>${escapeHtml(SEVERITY_LABELS[group.severity])} (${String(group.findings.length)})<ul>${group.findings
               .map(
                  (finding) =>
                     `<li><a href="#${finding.id}">${finding.id}: ${escapeHtml(finding.title)}</a></li>`,
               )
               .join('')}</ul></li>`,
      )
      .join('');
   const items = listSections(report)
      .map((section) => {
         const nested = section.id === 'findings' ? `<ul>${findings}</ul>` : '';
         return `<li><a href="#${section.id}">${escapeHtml(section.title)}</a>${nested}</li>`;
      })
      .join('');
   return `<nav class="report-toc" aria-labelledby="contents"><h2 id="contents">Contents</h2><ul>${items}</ul></nav>`;
}

function renderMeta(report: AuditReport): string {
   const status = report.final
      ? 'Final'
      : `Interim: ${String(report.status.units.percentDone)}% of checks complete`;
   const rows = [
      ['Target', report.config.target],
      ['Standard', describeStandard(report)],
      ['Scope', describeScope(report)],
      ['Report date', formatDate(report.generatedAt)],
      ['Status', status],
   ];
   return `<dl class="report-meta">${rows
      .map(
         ([term, value]) =>
            `<div><dt>${escapeHtml(term ?? '')}</dt><dd>${escapeHtml(value ?? '')}</dd></div>`,
      )
      .join('')}</dl>`;
}

/** A tile takes the color of its kind only when it counts something. */
function tile(count: number, label: string, kind: string): string {
   const tone = count > 0 ? ` class="report-tile--${kind}"` : '';
   return `<li${tone}><strong>${String(count)}</strong><span>${escapeHtml(label)}</span></li>`;
}

function renderSummary(report: AuditReport): string {
   const { findings, criteria } = report.status;
   const { notVerified, notFinished } = countUndecided(report);
   return [
      '<section aria-labelledby="summary"><h2 id="summary">Summary</h2>',
      `<p class="report-verdict report-verdict--${report.verdict}">${escapeHtml(describeVerdict(report))}</p>`,
      '<h3>Findings by severity</h3><ul class="report-tiles">',
      ...SEVERITY_ORDER.map((severity) =>
         tile(findings[severity], SEVERITY_LABELS[severity], severity),
      ),
      '</ul><h3>Success criteria</h3><ul class="report-tiles">',
      tile(criteria.fail, 'Fail', 'fail'),
      tile(criteria.pass, 'Pass', 'pass'),
      tile(criteria['not-applicable'], 'Not applicable', 'not-applicable'),
      tile(notVerified, 'Not verified', 'cannot-tell'),
      tile(notFinished, 'Not finished', 'pending'),
      '</ul></section>',
   ].join('');
}

function renderPriorities(findings: readonly ReportFinding[]): string {
   if (findings.length === 0) {
      return '<section aria-labelledby="priorities"><h2 id="priorities">What to fix first</h2><p>No findings were recorded.</p></section>';
   }
   const rows = findings
      .map(
         (finding) =>
            `<tr><td><a href="#${finding.id}">${finding.id}</a></td><td>${escapeHtml(finding.title)}</td><td>${badge(finding.severity, SEVERITY_LABELS[finding.severity])}</td><td>${escapeHtml(describeCriteria(finding))}</td><td>${String(finding.pageCount)}</td></tr>`,
      )
      .join('');
   const table = `<table><caption>Findings in priority order: most severe first, then most widespread.</caption><thead><tr><th scope="col">ID</th><th scope="col">Issue</th><th scope="col">Severity</th><th scope="col">WCAG criterion</th><th scope="col">Pages affected</th></tr></thead><tbody>${rows}</tbody></table>`;
   return `<section aria-labelledby="priorities"><h2 id="priorities">What to fix first</h2>${scrollingTable('Findings in priority order', table)}</section>`;
}

function renderEvidence(
   occurrence: ReportOccurrence,
   options: HtmlReportOptions,
): string {
   if (occurrence.evidence.length === 0) {
      return '';
   }
   const items = occurrence.evidence.map((path) => {
      const link = options.resolveEvidence(path);
      if (!link.image) {
         return `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`;
      }
      const alt = `Screenshot from ${occurrence.pageName}: ${occurrence.location}`;
      return [
         '<figure class="report-shot" data-report-shot>',
         `<a href="${escapeHtml(link.href)}" title="Open the screenshot"><img src="${escapeHtml(link.href)}" alt="${escapeHtml(alt)}" loading="lazy"></a>`,
         '<figcaption class="report-shot-more" data-shot-more hidden>',
         '<span>Cropped to fit</span>',
         '<button type="button">Show full screenshot</button>',
         '</figcaption></figure>',
      ].join('');
   });
   return `<div class="report-evidence">${items.join('')}</div>`;
}

function renderDetail(detail: string): string {
   return detail === '' ? '' : ` <span>${escapeHtml(detail)}</span>`;
}

/** One page of a place seen on several pages; the location is stated once above it. */
function renderPlacePage(
   occurrence: ReportOccurrence,
   place: ReportPlace,
   options: HtmlReportOptions,
): string {
   const detail = place.detail === '' ? renderDetail(occurrence.detail) : '';
   return `<li><strong>${escapeHtml(occurrence.pageName)}</strong>${detail}${renderEvidence(occurrence, options)}</li>`;
}

/**
 * A location seen on several pages is stated once with the pages listed. The first page's
 * evidence is shown and the rest are in a list that expands, so a defect in a shared
 * header does not repeat the same picture on every page.
 */
function renderPlace(
   place: ReportPlace,
   noun: 'page' | 'screen',
   options: HtmlReportOptions,
): string {
   const [first, ...others] = place.occurrences;
   const location = `<code>${escapeHtml(place.location)}</code>`;
   if (first === undefined) {
      return '';
   }
   if (others.length === 0) {
      return `<li><strong>${escapeHtml(first.pageName)}:</strong> ${location}${renderDetail(first.detail)}${renderEvidence(first, options)}</li>`;
   }
   const shown = hasOwnContent(first, place)
      ? `<ul class="report-occurrences">${renderPlacePage(first, place, options)}</ul>`
      : '';
   const rest = others.filter((occurrence) => hasOwnContent(occurrence, place));
   const more =
      rest.length === 0
         ? ''
         : `<details><summary>${escapeHtml(describeOtherPages(others, noun))}</summary><ul class="report-occurrences">${rest
              .map((occurrence) => renderPlacePage(occurrence, place, options))
              .join('')}</ul></details>`;
   return `<li>${location}${renderDetail(place.detail)}<p class="report-place-pages">${escapeHtml(describePlacePages(place, noun))}</p>${shown}${more}</li>`;
}

function renderFinding(
   finding: ReportFinding,
   noun: 'page' | 'screen',
   options: HtmlReportOptions,
): string {
   const occurrences = finding.places
      .map((place) => renderPlace(place, noun, options))
      .join('');
   const source = describeSource(finding.source);
   const failures = finding.failures
      .map(({ criterion, reason }) => {
         const link = `<a href="${escapeHtml(criterion.url)}">${escapeHtml(`${criterion.id} ${criterion.title}`)}</a>`;
         return `<li>${link}${reason === '' ? '' : `: ${escapeHtml(reason)}`}</li>`;
      })
      .join('');
   return [
      `<article class="report-finding" id="${finding.id}" aria-labelledby="${finding.id}-title">`,
      `<h3 id="${finding.id}-title">${finding.id}: ${escapeHtml(finding.title)}</h3>`,
      `<p class="report-finding-meta">${badge(finding.severity, SEVERITY_LABELS[finding.severity])}`,
      `<a href="${escapeHtml(finding.criterion.url)}">${escapeHtml(`${finding.criterion.id} ${finding.criterion.title}`)} (Level ${finding.criterion.level})</a>`,
      `<span>${source}</span></p>`,
      `<dl><dt>Problem</dt><dd>${escapeHtml(finding.description)}</dd>`,
      `<dt>Why it fails</dt><dd><ul class="report-occurrences">${failures}</ul></dd>`,
      `<dt>Who it affects</dt><dd>${escapeHtml(finding.impact)}</dd>`,
      `<dt>How to fix it</dt><dd>${escapeHtml(finding.recommendation)}</dd>`,
      `<dt>Where it occurs</dt><dd><ul class="report-occurrences">${occurrences}</ul></dd></dl>`,
      '</article>',
   ].join('');
}

function renderFindings(report: AuditReport, options: HtmlReportOptions): string {
   if (report.findings.length === 0) {
      return '';
   }
   return `<section aria-labelledby="findings"><h2 id="findings">Findings</h2>${report.findings
      .map((finding) => renderFinding(finding, getPageNoun(report), options))
      .join('')}</section>`;
}

function renderCriterionRow(criterion: ReportCriterion): string {
   const links = criterion.findingIds
      .map((id) => `<a href="#${id}">${id}</a>`)
      .join(', ');
   return `<tr><th scope="row"><a href="${escapeHtml(criterion.info.url)}">${escapeHtml(`${criterion.info.id} ${criterion.info.title}`)}</a></th><td>${criterion.info.level}</td><td>${badge(criterion.standing, REPORT_STANDING_LABELS[criterion.standing])}</td><td>${links}</td></tr>`;
}

function renderCriteria(report: AuditReport): string {
   const table = `<table><caption>A criterion fails when at least one audited page or screen fails it.</caption><thead><tr><th scope="col">Success criterion</th><th scope="col">Level</th><th scope="col">Result</th><th scope="col">Findings</th></tr></thead><tbody>${report.criteria
      .map(renderCriterionRow)
      .join('')}</tbody></table>`;
   return `<section aria-labelledby="criteria"><h2 id="criteria">Results by success criterion</h2>${scrollingTable('Result for each success criterion', table)}</section>`;
}

function renderGaps(report: AuditReport): string {
   const groups = groupGaps(report);
   if (groups.length === 0) {
      return '';
   }
   const blocks = groups.map((group) => {
      const items = group.gaps
         .map(
            (gap) =>
               `<li><strong>${escapeHtml(describeGapPlace(gap))}:</strong> ${escapeHtml(gap.reason)}</li>`,
         )
         .join('');
      return `<h3>${escapeHtml(group.title)}</h3><p>${escapeHtml(group.intro)}</p><ul>${items}</ul>`;
   });
   return `<section aria-labelledby="gaps"><h2 id="gaps">Not verified</h2><p>These checks have no result. They are not passes.</p>${blocks.join('')}</section>`;
}

/**
 * The auditor's note for one decision. A criterion can fail before its unit is done,
 * because an automated finding is open on the page. There is no note yet, so the cell
 * points to the findings.
 */
function renderReason(outcome: PageOutcome, criterion: ReportCriterion): string {
   if (outcome.note !== '') {
      return escapeHtml(outcome.note);
   }
   const links = criterion.findingIds
      .map((id) => `<a href="#${id}">${id}</a>`)
      .join(', ');
   return `Not yet checked by an auditor. An automated scan reported ${links}.`;
}

function renderCheckNotes(report: AuditReport): string {
   const blocks = report.pages
      .map((page) => {
         const rows = report.criteria
            .flatMap((criterion) =>
               criterion.outcomes
                  .filter(
                     (outcome) =>
                        outcome.pageId === page.id && outcome.outcome !== 'pending',
                  )
                  .map(
                     (outcome) =>
                        `<tr><th scope="row">${escapeHtml(`${criterion.info.id} ${criterion.info.title}`)}</th><td>${badge(outcome.outcome, REPORT_STANDING_LABELS[outcome.outcome])}</td><td>${renderReason(outcome, criterion)}</td></tr>`,
                  ),
            )
            .join('');
         return rows === ''
            ? ''
            : `<details><summary>${escapeHtml(`${page.id} ${page.name}`)}</summary>${scrollingTable(
                 `Check notes for ${page.id} ${page.name}`,
                 `<table><thead><tr><th scope="col">Success criterion</th><th scope="col">Result</th><th scope="col">Reason</th></tr></thead><tbody>${rows}</tbody></table>`,
              )}</details>`;
      })
      .join('');
   return blocks === ''
      ? ''
      : `<h3>Check notes by page</h3><p>The auditor's reason for each decision: what was tested on the page and what was observed.</p>${blocks}`;
}

function renderScope(report: AuditReport): string {
   const rows = report.pages
      .map(
         (page) =>
            `<tr><td class="report-id">${page.id}</td><th scope="row">${escapeHtml(page.name)}</th><td class="report-locator">${escapeHtml(page.locator)}</td><td>${escapeHtml(page.statesTested.join(', ') || 'As loaded')}</td><td>${String(page.unitsDone)} of ${String(page.unitsTotal)}</td><td>${String(page.findingCount)}</td></tr>`,
      )
      .join('');
   const excluded =
      report.excluded.length === 0
         ? ''
         : `<h3>Excluded from this audit</h3>${groupExclusions(report)
              .map(
                 (group) =>
                    `<p>${escapeHtml(group.reason)} (${String(group.names.length)})</p><ul>${group.names
                       .map((name) => `<li>${escapeHtml(name)}</li>`)
                       .join('')}</ul>`,
              )
              .join('')}`;
   const severities = SEVERITY_ORDER.map(
      (severity) =>
         `<li><strong>${SEVERITY_LABELS[severity]}:</strong> ${escapeHtml(SEVERITY_MEANINGS[severity])}</li>`,
   ).join('');
   return [
      '<section aria-labelledby="scope"><h2 id="scope">Scope and method</h2>',
      scrollingTable(
         'Pages, screens, and states audited',
         `<table><caption>Pages, screens, and states audited.</caption><thead><tr><th scope="col">ID</th><th scope="col">Name</th><th scope="col">Location</th><th scope="col">States tested</th><th scope="col">Test passes done</th><th scope="col">Findings</th></tr></thead><tbody>${rows}</tbody></table>`,
      ),
      excluded,
      '<h3>Method</h3>',
      ...METHOD_PARAGRAPHS.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`),
      `<h3>Severity levels</h3><ul>${severities}</ul>`,
      renderCheckNotes(report),
      '</section>',
   ].join('');
}

/** Renders the audit report as one self-contained, accessible HTML document. */
export function renderHtmlReport(
   report: AuditReport,
   options: HtmlReportOptions,
): string {
   const title = `Accessibility audit: ${report.config.name}`;
   return [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      `<meta name="description" content="${escapeHtml(`${describeStandard(report)}. ${describeVerdict(report)}`)}">`,
      `<title>${escapeHtml(title)}</title><style>${REPORT_STYLES}</style></head>`,
      '<body><div class="report">',
      `<header class="report-header"><p class="report-eyebrow">Accessibility audit report</p><h1>${escapeHtml(report.config.name)}</h1>${renderMeta(report)}</header>`,
      renderContents(report),
      '<main class="report-main">',
      renderSummary(report),
      renderPriorities(report.findings),
      renderFindings(report, options),
      renderCriteria(report),
      renderGaps(report),
      renderScope(report),
      '</main>',
      `<footer class="report-footer"><p>Generated by a11ied on ${escapeHtml(formatDate(report.generatedAt))}. Audit ID: ${escapeHtml(report.config.id)}.</p></footer>`,
      '</div>',
      VIEWER_DIALOG,
      `<script type="module">${VIEWER_SCRIPT}</script>`,
      '</body></html>\n',
   ].join('');
}
