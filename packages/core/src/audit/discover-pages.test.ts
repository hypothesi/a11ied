import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type RequestListener, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
   addPage,
   closeAudit,
   listFindings,
   listPages,
   startAudit,
   type Audit,
} from '@a11ied/audit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { discoverAuditPages } from './discover-pages.js';
import { scanAuditPages } from './scan/scan.js';

const BROWSER_TEST_TIMEOUT_MS = 90_000;
const HTTP_FOUND = 302;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;

const servers: Server[] = [];
let audit: Audit | undefined = globalThis.undefined,
   root = '';

async function serve(listener: RequestListener): Promise<string> {
   const server = createServer(listener);
   servers.push(server);
   await new Promise<void>((resolvePromise) => {
      server.listen(0, '127.0.0.1', resolvePromise);
   });
   const address = server.address();
   if (!address || typeof address === 'string') {
      throw new Error('Fixture server did not bind to a TCP port.');
   }
   return `http://127.0.0.1:${String(address.port)}`;
}

/**
 * A site whose home page links to a page that redirects to another site and to a page
 * that answers with a server error.
 */
async function serveSite(): Promise<string> {
   const otherSite = await serve((_request, response) => {
      response.setHeader('content-type', 'text/html');
      response.end('<title>Another site</title><h1>Another site</h1>');
   });
   return serve((request, response) => {
      response.setHeader('content-type', 'text/html');
      if (request.url === '/') {
         response.end(
            '<title>Home</title><h1>Home</h1><a href="/go">Go</a><a href="/broken">Broken</a>',
         );
         return;
      }
      if (request.url === '/go') {
         response.statusCode = HTTP_FOUND;
         response.setHeader('location', `${otherSite}/external`);
         response.end();
         return;
      }
      response.statusCode =
         request.url === '/broken' ? HTTP_SERVER_ERROR : HTTP_NOT_FOUND;
      response.end('<title>Error</title><h1>Error</h1><button></button>');
   });
}

function start(target: string): Audit {
   audit = startAudit({ target, id: 'test', root, criteria: ['4.1.2'] });
   return audit;
}

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-discover-'));
});

afterEach(async () => {
   if (audit) {
      closeAudit(audit);
      audit = globalThis.undefined;
   }
   rmSync(root, { recursive: true, force: true });
   await Promise.all(
      servers.splice(0).map(
         (server) =>
            new Promise<void>((resolvePromise) => {
               server.close(() => resolvePromise());
            }),
      ),
   );
});

describe('audit pages that are not the page the auditor chose', () => {
   it(
      'leaves out a page that a redirect took to another site',
      async () => {
         const site = await serveSite(),
            store = start(site);

         const discovered = await discoverAuditPages(store);

         expect(listPages(store).map((page) => page.locator)).to.eql([`${site}/`]);
         expect(discovered.skipped.join('\n')).toContain('redirects to another site');
      },
      BROWSER_TEST_TIMEOUT_MS,
   );

   it(
      'does not scan the error page of an address that answers with an HTTP error',
      async () => {
         const site = await serveSite(),
            store = start(site);
         addPage(store, { locator: `${site}/broken`, name: 'Checkout' });

         const [result] = await scanAuditPages(store);

         expect(result?.ok).toStrictEqual(false);
         expect(result?.error).toContain('HTTP 500');
         expect(listFindings(store)).to.eql([]);
      },
      BROWSER_TEST_TIMEOUT_MS,
   );
});

describe('scanning a page again after its defect was fixed', () => {
   it(
      'removes the finding the earlier scan recorded',
      async () => {
         const markup = { button: '<button></button>' },
            site = await serve((_request, response) => {
               response.setHeader('content-type', 'text/html');
               response.end(
                  `<html lang="en"><title>Team</title><main><h1>Team</h1>${markup.button}</main></html>`,
               );
            }),
            store = start(site);
         addPage(store, { locator: `${site}/`, name: 'Team' });
         await scanAuditPages(store);
         const before = listFindings(store).map((finding) => finding.criterion);
         markup.button = '<button>Invite member</button>';

         await scanAuditPages(store);

         expect(before).to.eql(['4.1.2']);
         expect(listFindings(store)).to.eql([]);
      },
      BROWSER_TEST_TIMEOUT_MS,
   );
});
