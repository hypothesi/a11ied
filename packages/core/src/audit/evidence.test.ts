import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { addPage, claimNext, closeAudit, startAudit, type Audit } from '@a11ied/audit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { captureSubmissionEvidence } from './evidence.js';

const BROWSER_TEST_TIMEOUT_MS = 90_000;
const HTTP_FOUND = 302;

let audit: Audit | undefined = globalThis.undefined,
   root = '',
   server: Server | undefined = globalThis.undefined;

/** A site whose account page sends a visitor who is not signed in to a sign-in page. */
async function serveSiteWithSignIn(): Promise<string> {
   const site = createServer((request, response) => {
      if (request.url === '/account') {
         response.statusCode = HTTP_FOUND;
         response.setHeader('location', '/sign-in');
         response.end();
         return;
      }
      response.setHeader('content-type', 'text/html');
      response.end('<title>Sign in</title><h1>Sign in</h1><button>Sign in</button>');
   });
   server = site;
   await new Promise<void>((resolvePromise) => {
      site.listen(0, '127.0.0.1', resolvePromise);
   });
   const address = site.address();
   if (!address || typeof address === 'string') {
      throw new Error('Fixture server did not bind to a TCP port.');
   }
   return `http://127.0.0.1:${String(address.port)}`;
}

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-evidence-'));
});

afterEach(async () => {
   if (audit) {
      closeAudit(audit);
      audit = globalThis.undefined;
   }
   rmSync(root, { recursive: true, force: true });
   await new Promise<void>((resolvePromise) => {
      server?.close(() => resolvePromise());
   });
});

describe('evidence screenshots for a submission', () => {
   it(
      'reports a page that redirects to a sign-in page instead of filing its picture',
      async () => {
         const site = await serveSiteWithSignIn(),
            store = startAudit({ target: site, id: 'test', root, criteria: ['4.1.2'] });
         audit = store;
         addPage(store, { locator: `${site}/account` });
         const unit = claimNext(store, { worker: 'w1' });

         const captured = await captureSubmissionEvidence(store, {
            unitId: unit?.id ?? '',
            worker: 'w1',
            submission: {
               results: [{ criterion: '4.1.2', outcome: 'fail', note: 'No name.' }],
               findings: [
                  {
                     criterion: '4.1.2',
                     reason:
                        '4.1.2 requires a name for each control. The button has none.',
                     title: 'Delete button has no name',
                     severity: 'serious',
                     description: 'The delete button has no accessible name.',
                     impact: 'Screen reader users hear only "button".',
                     recommendation: 'Add an aria-label.',
                     location: 'Account > Delete (button)',
                     screenshot: { selector: 'button' },
                  },
               ],
            },
         });

         expect(captured.problems).toHaveLength(1);
         expect(captured.problems[0]).toContain(`redirected to ${site}/sign-in`);
         expect(captured.submission.findings[0]?.evidence).toEqual([]);
      },
      BROWSER_TEST_TIMEOUT_MS,
   );
});
