import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { AccessibilityDriverSession } from '@a11ied/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { openBrokerConnection } from './broker-connection.js';

const PAST_SOCKET_TIMEOUT_MS = 10_000,
   REQUEST_TIMEOUT_MS = 100,
   SENT_REQUESTS = 2;

const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
   vi.useRealTimers();
   await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});

/** A broker that holds every reply until the test releases it, in arrival order. */
async function startHeldBroker(): Promise<{
   socketPath: string;
   releaseAfter: (count: number) => Promise<void>;
}> {
   const directory = await mkdtemp(join(tmpdir(), 'a11ied-connection-'));
   const socketPath = join(directory, 'broker.sock');
   const held: (() => void)[] = [];
   const server = net.createServer((socket) => {
      let count = 0;
      socket.on('data', (chunk: Buffer) => {
         for (const line of chunk.toString().split('\n').filter(Boolean)) {
            count += 1;
            const reply = { ok: true, position: count, request: line };
            held.push(() => socket.write(`${JSON.stringify(reply)}\n`));
         }
      });
   });
   await new Promise<void>((resolve) => {
      server.listen(socketPath, resolve);
   });
   cleanups.push(async () => {
      await new Promise<void>((resolve) => {
         server.close(() => resolve());
      });
      await rm(directory, { recursive: true, force: true });
   });
   return {
      socketPath,
      releaseAfter: async (count) => {
         await vi.waitFor(() => expect(held).toHaveLength(count));
         for (const send of held.splice(0)) {
            send();
         }
      },
   };
}

function createSession(socketPath: string): AccessibilityDriverSession {
   return {
      sessionId: 'drv_connection',
      target: 'virtual',
      targetType: 'simulated',
      startedAt: '2026-04-08T00:00:00.000Z',
      capabilities: [],
      logCursor: 0,
      brokerPid: 123,
      socketPath,
      metadataFile: join(socketPath, '..', 'session.json'),
   };
}

describe('openBrokerConnection', () => {
   it('pairs a reply with its own request after an earlier request timed out', async () => {
      const broker = await startHeldBroker();
      const connection = openBrokerConnection(createSession(broker.socketPath));
      cleanups.push(async () => connection.close());
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const first = connection.send({
         command: 'action',
         action: 'next',
         timeoutMs: REQUEST_TIMEOUT_MS,
      });
      const firstOutcome = first.catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(PAST_SOCKET_TIMEOUT_MS);
      vi.useRealTimers();
      const second = connection.send({ command: 'action', action: 'previous' });
      await broker.releaseAfter(SENT_REQUESTS);
      const response = await second;

      expect(await firstOutcome).toMatchObject({ code: 'driver-broker-timeout' });
      expect(response).toMatchObject({ position: SENT_REQUESTS });
   });
});
