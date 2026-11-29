import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeAudit, type Audit } from '../db.js';
import { recordAutomatedFinding } from '../findings.js';
import { startAudit } from '../init.js';
import { addPage } from '../pages.js';
import { claimNext, DEFAULT_LEASE_MINUTES } from '../units.js';
import { renderDashboardHtml } from './render.js';

const MS_PER_MINUTE = 60_000;
const CONTRAST_FINDING = {
   criterion: '1.4.3',
   title: 'Elements must meet minimum color contrast ratio thresholds',
   severity: 'serious',
   description: 'Text contrast is below 4.5:1.',
   impact: '',
   recommendation: 'Darken the text.',
   source: 'axe',
   key: 'color-contrast',
   location: '.price',
   detail: 'Contrast 3.1:1',
} as const;
let root = '';
const START_TIME = '2026-01-05T10:00:00Z';
const SECOND_CLAIM_DELAY_MINUTES = 10;
let clock = new Date(START_TIME);
const opened: Audit[] = [];

function start(criteria: string[]): Audit {
   const audit = startAudit(
      {
         target: 'https://example.test',
         name: 'Example',
         id: 'dashboard',
         root,
         criteria,
      },
      { now: () => clock },
   );
   opened.push(audit);
   addPage(audit, { locator: 'https://example.test/', name: 'Home' });
   return audit;
}

function advanceMinutes(minutes: number): void {
   clock = new Date(clock.getTime() + minutes * MS_PER_MINUTE);
}

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-dashboard-'));
   clock = new Date(START_TIME);
});

afterEach(() => {
   for (const audit of opened.splice(0)) {
      closeAudit(audit);
   }
   rmSync(root, { recursive: true, force: true });
});

describe('audit dashboard findings', () => {
   it('names the pages a finding is open on', () => {
      const audit = start(['1.4.3']);
      addPage(audit, { locator: 'https://example.test/cart', name: 'Cart' });
      for (const pageId of ['P1', 'P2']) {
         recordAutomatedFinding(audit, { ...CONTRAST_FINDING, pageId });
      }

      const html = renderDashboardHtml(audit);

      expect(html).toContain('<td>P1, P2</td>');
   });

   it('names the criteria counted as failing', () => {
      const audit = start(['1.1.1', '1.4.3']);
      recordAutomatedFinding(audit, { ...CONTRAST_FINDING, pageId: 'P1' });

      const html = renderDashboardHtml(audit);

      expect(html).toContain('<strong>1</strong><span>of 2 criteria fails</span>');
      expect(html).toContain('<p class="dash-failing">Failing: 1.4.3</p>');
   });
});

describe('audit dashboard progress', () => {
   it('counts a worker whose claim expired apart from the active workers', () => {
      const audit = start(['2.4.7']);
      addPage(audit, { locator: 'https://example.test/cart', name: 'Cart' });
      claimNext(audit, { worker: 'w1' });
      advanceMinutes(SECOND_CLAIM_DELAY_MINUTES);
      claimNext(audit, { worker: 'w2' });
      advanceMinutes(DEFAULT_LEASE_MINUTES - SECOND_CLAIM_DELAY_MINUTES + 1);

      const html = renderDashboardHtml(audit, { refreshSeconds: 5 });

      expect(html).toContain('Claim expired (w1)');
      expect(html).toContain('Working (w2)');
      expect(html).toContain('<strong>1</strong> working</li>');
      expect(html).toContain('<strong>1</strong> claim expired</li>');
      expect(html).toContain('Active workers (1)');
      expect(html).toContain('Expired claims (1)');
      expect(html).toContain('goes back to the queue the next time a worker asks');
   });
});
