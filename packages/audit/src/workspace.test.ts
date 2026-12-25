import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { addPage, claimNext, closeAudit, startAudit } from './index.js';

let root = '';

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-audit-names-'));
});

afterEach(() => {
   rmSync(root, { recursive: true, force: true });
});

describe('names that become folder names', () => {
   it('refuses an audit id or a worker name that leaves the audits folder', () => {
      const audit = startAudit({ target: 'https://example.test', id: 'test', root });
      addPage(audit, { locator: 'https://example.test/' });

      try {
         expect(() => startAudit({ target: 'x', id: '../outside', root })).toThrow(
            /audit id "\.\.\/outside" is not allowed/u,
         );
         expect(() => claimNext(audit, { worker: '../../w1' })).toThrow(
            /worker name "\.\.\/\.\.\/w1" is not allowed/u,
         );
      } finally {
         closeAudit(audit);
      }
   });
});
