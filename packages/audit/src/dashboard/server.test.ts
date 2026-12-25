import { mkdtempSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { closeAudit, startAudit, type Audit } from '../index.js';
import { startDashboardServer, type DashboardServer } from './server.js';

const HTTP_OK = 200;
const HTTP_FORBIDDEN = 403;

let audit: Audit | undefined = globalThis.undefined,
   root = '',
   server: DashboardServer | undefined = globalThis.undefined;

beforeEach(() => {
   root = mkdtempSync(join(tmpdir(), 'a11ied-dashboard-'));
});

afterEach(async () => {
   await server?.close();
   if (audit) {
      closeAudit(audit);
   }
   rmSync(root, { recursive: true, force: true });
});

/** Requests the status with a chosen Host header, which fetch does not let a caller set. */
function getStatusCode(url: string, host: string): Promise<number | undefined> {
   return new Promise((resolveStatus, rejectStatus) => {
      request(new URL('status.json', url), { headers: { host } }, (response) => {
         response.resume();
         resolveStatus(response.statusCode);
      })
         .on('error', rejectStatus)
         .end();
   });
}

describe('the audit dashboard server', () => {
   it('answers a request for its own address and refuses another host name', async () => {
      audit = startAudit({ target: 'https://example.test', id: 'test', root });
      server = await startDashboardServer(audit);
      const ownHost = new URL(server.url).host;

      const own = await getStatusCode(server.url, ownHost),
         rebound = await getStatusCode(server.url, 'attacker.example');

      expect(own).toBe(HTTP_OK);
      expect(rebound).toBe(HTTP_FORBIDDEN);
   });
});
