import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeAudit, type Audit } from '../db.js';
import { startAudit } from '../init.js';
import { addPage } from '../pages.js';
import { claimNext, DEFAULT_LEASE_MINUTES } from '../units.js';
import { renderDashboardHtml } from './render.js';

const MS_PER_MINUTE = 60_000;
let root = '';
let clock = new Date('2026-01-05T10:00:00Z');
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
});

afterEach(() => {
   for (const audit of opened.splice(0)) {
      closeAudit(audit);
   }
   rmSync(root, { recursive: true, force: true });
});

describe('audit dashboard progress', () => {
   it('marks a unit whose claim expired instead of showing it as being worked on', () => {
      const audit = start(['2.4.7']);
      claimNext(audit, { worker: 'w1' });
      advanceMinutes(DEFAULT_LEASE_MINUTES + 1);

      const html = renderDashboardHtml(audit, { refreshSeconds: 5 });

      expect(html).toContain('Claim expired (w1)');
      expect(html).not.toContain('Working (w1)');
      expect(html).toContain('goes back to the queue the next time a worker asks');
   });
});
