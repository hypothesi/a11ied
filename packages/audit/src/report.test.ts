import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
   addLimitation,
   addPage,
   blockUnit,
   buildAuditReport,
   buildWorkPacket,
   claimNext,
   closeAudit,
   dismissFinding,
   listUnits,
   recordAutomatedFinding,
   renderDashboardHtml,
   putSignal,
   renderMarkdownReport,
   renderWorkPacket,
   reopenUnit,
   startAudit,
   STATE_SIGNAL_KIND,
   submitUnit,
   writeAuditReport,
   type Audit,
   type StateInput,
} from './index.js';

const PAGE_COUNT = 2;
let root = '';
const opened: Audit[] = [];

function start(criteria: string[]): Audit {
   const audit = startAudit({
      target: 'https://example.test',
      name: 'Example',
      id: 'report',
      root,
      criteria,
   });
   opened.push(audit);
   return audit;
}

function failFocus(audit: Audit, worker: string, evidence?: string[]): void {
   const unit = claimNext(audit, { worker });
   const shot = join('evidence', `${unit?.id ?? 'unit'}.png`);
   mkdirSync(join(audit.dir, 'evidence'), { recursive: true });
   writeFileSync(join(audit.dir, shot), 'x');
   submitUnit(audit, {
      unitId: unit?.id ?? '',
      worker,
      submission: {
         results: [{ criterion: '2.4.7', outcome: 'fail', note: 'No focus ring.' }],
         findings: [
            {
               criterion: '2.4.7',
               reason: '2.4.7 requires a visible focus indicator. The button shows none.',
               title: 'Menu button has no focus indicator',
               severity: 'serious',
               description: 'The <Menu> button shows no change on focus.',
               impact: 'Keyboard users lose their place.',
               recommendation: 'Add a :focus-visible outline.',
               location: 'Header > Menu (button.nav)',
               evidence: evidence ?? [shot],
            },
         ],
      },
   });
}

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-report-'));
});

afterEach(() => {
   for (const audit of opened.splice(0)) {
      closeAudit(audit);
   }
   rmSync(root, { recursive: true, force: true });
});

describe('audit report', () => {
   it('states failure, lists one finding across two pages, and is final when done', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      addPage(audit, { locator: 'https://example.test/about', name: 'About' });
      failFocus(audit, 'w1');
      failFocus(audit, 'w2');

      const report = buildAuditReport(audit);
      const markdown = renderMarkdownReport(report);

      expect(report.final).toBe(true);
      expect(report.verdict).toBe('fails');
      expect(report.findings).toHaveLength(1);
      expect(report.findings[0]?.pageCount).toBe(PAGE_COUNT);
      expect(markdown).toContain('does not meet WCAG 2.2 Level AA');
      expect(markdown).toContain(
         '| [F1](#F1) | Menu button has no focus indicator | Serious |',
      );
      expect(markdown).toContain(
         '* 2.4.7 Focus Visible: 2.4.7 requires a visible focus indicator. The button shows none.',
      );
      expect(markdown).toContain('* Status: Final');
   });

   it('marks an unfinished audit interim and explains every gap', () => {
      const audit = start(['2.4.7', '3.3.1', '3.2.3']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      const unit = claimNext(audit, { worker: 'w1', passes: ['forms'] });
      blockUnit(audit, { unitId: unit?.id ?? '', actor: 'w1', reason: 'Needs a login.' });

      const report = buildAuditReport(audit);
      const markdown = renderMarkdownReport(report);
      const unfinished = markdown.slice(
         markdown.indexOf('### Work not finished'),
         markdown.indexOf('### Criteria no page covers'),
      );

      expect(report.final).toBe(false);
      expect(report.verdict).toBe('incomplete');
      expect(markdown).toContain('Interim');
      expect(markdown).toContain(
         '| Criteria | Fail | Pass | Not applicable | Not verified | Not evaluated | Not finished |',
      );
      expect(markdown).toContain('| 3 | 0 | 0 | 0 | 0 | 1 | 2 |');
      expect(unfinished).toContain('was blocked: Needs a login.');
      expect(unfinished).toContain('1 test pass has not been completed: keyboard.');
      expect(markdown.slice(markdown.indexOf('### Criteria no page covers'))).toContain(
         '3.2.3, All pages and screens: Needs at least two pages or screens',
      );
   });

   it('stops reporting a failure whose only finding was dismissed', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const dismissal = dismissFinding(audit, {
         findingId: 'F1',
         reason: 'The outline is visible.',
         actor: 'lead',
      });
      const report = buildAuditReport(audit);

      expect(dismissal.reopenedUnits).toHaveLength(1);
      expect(report.verdict).toBe('incomplete');
      expect(report.status.criteria.fail).toBe(0);
   });
});

describe('states that several test passes name', () => {
   /** Claims the next unit, passes its criteria, and records the states it tested. */
   function passWithStates(audit: Audit, states: StateInput[]): string {
      const unit = claimNext(audit, { worker: 'w1' });
      const packet = unit ? renderWorkPacket(buildWorkPacket(audit, unit)) : '';
      submitUnit(audit, {
         unitId: unit?.id ?? '',
         worker: 'w1',
         submission: {
            results: (unit?.criteria ?? []).map((criterion) => ({
               criterion,
               outcome: 'pass',
               note: 'Checked and found no problem.',
            })),
            states,
         },
      });
      return packet;
   }

   it('lists a state once and gives a later pass the names already used', () => {
      const audit = start(['2.4.7', '3.3.1']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      putSignal(audit, {
         pageId: 'P1',
         kind: STATE_SIGNAL_KIND,
         data: {
            triggers: [{ id: 'S1', kind: 'control', label: 'Menu', selector: '#menu' }],
            omitted: 0,
         },
      });
      passWithStates(audit, [
         { name: 'Menu open', covers: ['S1'], tested: true, note: 'Opened it.' },
         { name: 'Form with errors', covers: [], tested: true, note: 'Sent it empty.' },
      ]);

      const secondPacket = passWithStates(audit, [
         {
            name: 'Menu opened by keyboard',
            covers: ['S1'],
            tested: true,
            note: 'Enter.',
         },
         { name: 'Form with errors', covers: [], tested: true, note: 'Sent it empty.' },
      ]);

      expect(secondPacket).toContain('- Form with errors');
      expect(buildAuditReport(audit).pages[0]?.statesTested).toEqual([
         'Menu opened by keyboard',
         'Form with errors',
      ]);
   });
});

describe('a limitation on several criteria', () => {
   it('is one line in the report that lists every criterion', () => {
      const audit = start(['2.4.7', '3.3.1']);

      addLimitation(audit, { criterion: '2.4.7,3.3.1', text: 'No screen reader.' });

      expect(buildAuditReport(audit).gaps[0]).toMatchObject({
         kind: 'limitation',
         criterion: '2.4.7, 3.3.1',
      });
      expect(() =>
         addLimitation(audit, { criterion: '2.4.7,1.4.3', text: 'No device.' }),
      ).toThrow('1.4.3 is not in this audit');
   });
});

describe('a unit submitted again after it was reopened', () => {
   it('replaces the occurrence it recorded the first time', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');
      const unitId = listUnits(audit)[0]?.id ?? '';

      reopenUnit(audit, { unitId, actor: 'lead', reason: 'Add a screenshot.' });
      failFocus(audit, 'w1');
      const [finding] = buildAuditReport(audit).findings;

      expect(finding?.occurrences).toHaveLength(1);
   });
});

describe('a confirmed automated finding', () => {
   it('fails the other criteria the worker gives, each with its reason', () => {
      const audit = start(['4.1.2', '1.1.1']);
      addPage(audit, { locator: 'https://example.test/' });
      const findingId = recordAutomatedFinding(audit, {
         pageId: 'P1',
         criterion: '4.1.2',
         key: 'axe:button-name:button',
         title: 'Buttons must have discernible text (<button>)',
         severity: 'critical',
         description: 'Ensure buttons have discernible text.',
         impact: 'i',
         recommendation: 'r',
         source: 'axe',
         location: 'button.icon',
         detail: '1 element',
      });
      const unit = claimNext(audit, { worker: 'w1' });

      submitUnit(audit, {
         unitId: unit?.id ?? '',
         worker: 'w1',
         submission: {
            results: (unit?.criteria ?? []).map((criterion) => ({
               criterion,
               outcome: 'fail',
               note: 'The button holds only an unlabelled icon.',
            })),
            confirm: [
               {
                  finding: findingId,
                  title: 'Icon button has no name',
                  description: 'The button holds only a trash can icon.',
                  impact: 'Screen reader users hear "button" with no name.',
                  recommendation: 'Add aria-label="Remove member".',
                  reason: '4.1.2 requires a name for each control. This one has none.',
                  alsoFails: [
                     { criterion: '1.1.1', reason: 'The icon has no text alternative.' },
                  ],
               },
            ],
         },
      });
      const [finding] = buildAuditReport(audit).findings;

      expect(unit?.criteria).toEqual(expect.arrayContaining(['4.1.2', '1.1.1']));
      expect(finding?.failures.map((failure) => failure.criterion.id)).toEqual([
         '4.1.2',
         '1.1.1',
      ]);
      expect(finding?.failures[1]?.reason).toBe('The icon has no text alternative.');
   });
});

describe('audit report navigation and evidence', () => {
   it('states a location shared by pages once and keeps each page and screenshot', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      addPage(audit, { locator: 'https://example.test/about', name: 'About' });
      failFocus(audit, 'w1');
      failFocus(audit, 'w2');

      const { files } = writeAuditReport(audit, { formats: ['html', 'md'] });
      const html = readFileSync(files[0] ?? '', 'utf8');
      const markdown = readFileSync(files[1] ?? '', 'utf8');

      expect(html.match(/<code>Header &gt; Menu \(button.nav\)<\/code>/gu)).toHaveLength(
         1,
      );
      expect(html).toContain('On 2 pages: Home, About.');
      expect(html).toContain('<summary>Screenshots from the other page</summary>');
      expect(html).toContain(
         'alt="Screenshot from About: Header &gt; Menu (button.nav)"',
      );
      expect(markdown).toContain(
         [
            '* `Header > Menu (button.nav)`. On 2 pages: Home, About.',
            '  * Home: [P1.keyboard.png](<../evidence/P1.keyboard.png>)',
            '  * About: [P2.keyboard.png](<../evidence/P2.keyboard.png>)',
         ].join('\n'),
      );
   });

   it('lists the sections and each finding under its severity in the contents', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const { files } = writeAuditReport(audit, { formats: ['html', 'md'] });
      const html = readFileSync(files[0] ?? '', 'utf8');
      const markdown = readFileSync(files[1] ?? '', 'utf8');

      expect(html).toContain(
         '<li>Serious (1)<ul><li><a href="#F1">F1: Menu button has no focus indicator</a></li></ul></li>',
      );
      expect(html).toContain('<a href="#scope">Scope and method</a>');
      expect(markdown).toContain(
         '  * Serious (1)\n    * [F1: Menu button has no focus indicator](#F1)',
      );
      expect(markdown).toContain('* [Scope and method](#scope-and-method)');
   });

   it('writes Markdown whose finding and evidence links work from the report folder', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      addPage(audit, {
         locator: 'https://example.test/account',
         name: '[Sign in](https://other.example)',
      });
      failFocus(audit, 'w1');

      const { files } = writeAuditReport(audit, { formats: ['md'] });
      const markdown = readFileSync(files[0] ?? '', 'utf8');

      expect(markdown).toContain(String.raw`\[Sign in\](https://other.example)`);
      expect(markdown).not.toContain('[Sign in](https://other.example)');

      expect(markdown).toContain('<a id="F1"></a>');
      expect(markdown).toContain(String.raw`**Problem:** The \<Menu\> button`);
      expect(markdown).toContain(
         '* Home: `Header > Menu (button.nav)` Evidence: [P1.keyboard.png](<../evidence/P1.keyboard.png>)',
      );
   });
});

describe('JSON audit report', () => {
   it("leaves the folder on the auditor's machine out of the file", () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });

      const { files } = writeAuditReport(audit, { formats: ['json'] });

      expect(readFileSync(files[0] ?? '', 'utf8')).not.toContain(audit.dir);
   });
});

describe('HTML audit report', () => {
   it('writes a self-contained HTML file with escaped text and embedded screenshots', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      mkdirSync(join(audit.dir, 'evidence', 'P1.keyboard'), { recursive: true });
      writeFileSync(join(audit.dir, 'evidence', 'P1.keyboard', 'focus.png'), 'png-bytes');
      failFocus(audit, 'w1', ['evidence/P1.keyboard/focus.png']);

      const { files } = writeAuditReport(audit, { formats: ['html'] });
      const html = readFileSync(files[0] ?? '', 'utf8');

      expect(html).toContain('<html lang="en">');
      expect(html).toContain('The &lt;Menu&gt; button shows no change on focus.');
      expect(html).toContain('src="data:image/png;base64,');
      expect(html).toContain('alt="Screenshot from Home: Header &gt; Menu (button.nav)"');
      expect(html).toContain('data-report-shot');
   });

   it('colors a summary tile only when it counts something', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const { files } = writeAuditReport(audit, { formats: ['html'] });
      const html = readFileSync(files[0] ?? '', 'utf8');

      expect(html).toContain('<li class="report-tile--fail"><strong>1</strong>');
      expect(html).toContain('<li><strong>0</strong><span>Pass</span>');
   });

   it('keeps the full-screenshot button out of the picture and hidden until it is needed', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const { files } = writeAuditReport(audit, { formats: ['html'] });
      const html = readFileSync(files[0] ?? '', 'utf8');

      expect(html).toContain(
         '<figcaption class="report-shot-more" data-shot-more hidden>',
      );
      expect(html).toContain('.report-shot-more[hidden]');
      expect(html).not.toContain("content: '('");
   });

   it('includes a screenshot viewer for pictures too tall to show in a thumbnail', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const { files } = writeAuditReport(audit, { formats: ['html'] });
      const html = readFileSync(files[0] ?? '', 'utf8');

      expect(html).toContain('<dialog class="report-viewer"');
      expect(html).toContain('Show full screenshot');
      expect(html).toContain('aria-label="Position in screenshot"');
      expect(html.slice(html.indexOf('<script'))).toContain('showModal');
   });
});

describe('audit dashboard', () => {
   it('shows who is working on what and what needs a person', () => {
      const audit = start(['2.4.7', '3.3.1']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      claimNext(audit, { worker: 'w1', passes: ['keyboard'] });
      blockUnit(audit, { unitId: 'P1.forms', actor: 'lead', reason: 'Needs a login.' });

      const html = renderDashboardHtml(audit, { refreshSeconds: 5 });

      expect(html).toContain('<meta http-equiv="refresh" content="5">');
      expect(html).toContain('Working (w1)');
      expect(html).toContain('Needs a person (1)');
      expect(html).toContain('a1 audit reopen P1.forms');
      expect(html).toContain('data-dash-pause');
   });

   it('writes a snapshot that says it does not update and loads no script', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/', name: 'Home' });
      failFocus(audit, 'w1');

      const html = renderDashboardHtml(audit);

      expect(html).toContain('It does not update.');
      expect(html).toContain('<strong>100%</strong><span>1 of 1 unit done</span>');
      expect(html).not.toContain('<script');
      expect(html).not.toContain('http-equiv="refresh"');
   });
});
