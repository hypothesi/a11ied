import { setTimeout as wait } from 'node:timers/promises';

import {
   nativeInputPolicySchema,
   type AccessibilityDriverSession,
   type DriverActionRequestInput,
   type DriverActionResult,
   type DriverMode,
   type Platform,
   type VirtualEngine,
} from '@a11ied/contracts';

import { isVoiceOverRunning } from '@a11ied/guidepup';

import {
   connectToBroker,
   resolveBrokerReadyTimeoutMs,
   spawnBrokerProcess,
   waitForBroker,
} from './broker-client.js';
import { sendSessionRequest } from './broker-runtime.js';
import { resolveAvailableDefaultTarget } from './default-target.js';
import { resolveDriverMode } from './environment.js';
import { validateRecordingRequest } from './recording.js';
import { runEphemeralAction } from './runtime-ephemeral.js';
import {
   getRetainedInProcessSession,
   hasInProcessSession,
   requestInProcess,
   startInProcessSession,
} from './runtime-internal.js';
import { ensureScreenReaderAssets } from './assets.js';
import { assertTargetReady, parseBrokerActionResult } from './runtime-support.js';
import { withSessionStartLock } from './session-lock.js';
import { CliEnvironmentError } from '../errors/cli-errors.js';
import {
   createSessionId,
   ensureStateDirectory,
   getActiveSessionFile,
   getDriverSocketPath,
   isInMemorySession,
   isProcessRunning,
   isSessionBrokerProcess,
   readActiveSessionMetadata,
   removeSessionArtifacts,
   requireMatchingDriverSession,
} from './session-utils.js';

export { getActiveSessionFile, getDriverSocketPath } from './session-utils.js';

/** The broker stops a session nobody has talked to for this long. */
export const DEFAULT_IDLE_TIMEOUT_MINUTES = 30;
const MS_PER_MINUTE = 60_000;
const BROKER_EXIT_POLL_MS = 25;
const BROKER_EXIT_WAIT_MS = 5000;

export interface DriverRequestOptions {
   /** Bounds the screen reader command; the broker reply is allowed a few seconds more. */
   timeoutMs?: number | undefined;
   /** Refuses replacement adoption by a session-bound library handle. */
   expectedSessionId?: string | undefined;
}

export interface StartDriverSessionOptions {
   /** Defaults to the platform screen reader, falling back to virtual. */
   target?: Platform;
   replaceActive?: boolean;
   /** Defaults to `$A11IED_DRIVER_MODE`, which is `broker` unless set to `in-process`. */
   mode?: DriverMode;
   recordingPath?: string | undefined;
   url?: string | undefined;
   app?: AccessibilityDriverSession['app'] | undefined;
   /** Selects the browser opened after the real-reader session owns the desktop. */
   browser?: string | undefined;
   /** Guarded sessions check observed targets; strict binding remains opt-in. */
   nativeInput?: AccessibilityDriverSession['nativeInput'];
   /** 0 disables the idle timeout. */
   idleTimeoutMinutes?: number | undefined;
   /** Bounds how long to wait for the broker to come up. */
   timeoutMs?: number | undefined;
   /** Virtual URLs prefer available Chromium; inline documents use jsdom. */
   engine?: VirtualEngine | undefined;
}

export interface DriverSessionStart {
   session: AccessibilityDriverSession;
   /** The session that was live before this start and was stopped to make room. */
   replacedSession?: AccessibilityDriverSession;
}

let checkVoiceOverRunning = isVoiceOverRunning;

/** Allows tests to mock VoiceOver process detection. */
export function setVoiceOverLivenessCheckerForTesting(
   checker: typeof isVoiceOverRunning,
): void {
   checkVoiceOverRunning = checker;
}

/** Stops a broker that no longer answers. Never signals a process that is not that broker. */
function terminateDeadBrokerProcess(session: AccessibilityDriverSession): void {
   if (
      session.brokerPid !== process.pid &&
      !isInMemorySession(session) &&
      isProcessRunning(session.brokerPid) &&
      isSessionBrokerProcess(session.brokerPid, session.sessionId)
   ) {
      try {
         process.kill(session.brokerPid, 'SIGTERM');
      } catch {
         // Process may have already exited
      }
   }
}

async function isSessionLive(session: AccessibilityDriverSession): Promise<boolean> {
   if (isInMemorySession(session)) {
      if (!hasInProcessSession(session.sessionId)) {
         return false;
      }
   } else if (!isProcessRunning(session.brokerPid)) {
      return false;
   }

   try {
      const response = isInMemorySession(session)
         ? await requestInProcess(session.sessionId, { command: 'ping' })
         : await connectToBroker(session.socketPath, { command: 'ping' });
      if (!response.ok || response.stopping) {
         return response.ok;
      }
      if (
         session.target === 'voiceover' &&
         !(await checkVoiceOverRunning().catch(() => false))
      ) {
         // A live owner must finish recording and release its lease before removal.
         try {
            const stopped = await sendSessionRequest(session, { command: 'stop' });
            return !stopped.ok;
         } catch {
            return true;
         }
      }
      return true;
   } catch {
      return false;
   }
}

/** Reads the active session, dropping its files when the broker behind it is gone. */
export async function getActiveDriverSession(): Promise<
   AccessibilityDriverSession | undefined
> {
   const session = await readActiveSessionMetadata();
   if (!session) {
      return getRetainedInProcessSession();
   }

   if (await isSessionLive(session)) {
      return session;
   }

   terminateDeadBrokerProcess(session);
   await removeSessionArtifacts(session);
   return undefined;
}

/** Removes metadata for sessions whose broker no longer answers. */
export async function cleanupStaleDriverSessions(): Promise<string[]> {
   const session = await readActiveSessionMetadata();
   if (!session || (await isSessionLive(session))) {
      return [];
   }

   terminateDeadBrokerProcess(session);
   await removeSessionArtifacts(session);
   return [session.sessionId];
}

async function requireActiveSession(
   options: DriverRequestOptions = {},
): Promise<AccessibilityDriverSession> {
   const session = await getActiveDriverSession();
   return requireMatchingDriverSession(session, options.expectedSessionId);
}

async function resolveStartTarget(target: Platform | undefined): Promise<Platform> {
   if (target) {
      return target;
   }
   const fallback = await resolveAvailableDefaultTarget();
   return fallback.target;
}

function stopUnansweredBroker(brokerPid: number | undefined): void {
   if (brokerPid === undefined || !isProcessRunning(brokerPid)) {
      return;
   }
   try {
      process.kill(brokerPid, 'SIGTERM');
   } catch {
      // The broker exited between the check and the signal.
   }
}

async function launchSession(
   options: StartDriverSessionOptions,
   target: Platform,
): Promise<AccessibilityDriverSession> {
   const idleTimeoutMinutes = options.idleTimeoutMinutes ?? DEFAULT_IDLE_TIMEOUT_MINUTES,
      sessionId = createSessionId();
   const shared = {
      sessionId,
      target,
      recordingPath: options.recordingPath,
      url: options.url,
      app: options.app,
      browser: options.browser,
      nativeInput: options.nativeInput,
      idleTimeoutMinutes,
      engine: options.engine,
   };
   if ((options.mode ?? resolveDriverMode()) === 'in-process') {
      return startInProcessSession(shared);
   }
   const brokerPid = spawnBrokerProcess({
      ...shared,
      metadataFile: getActiveSessionFile(),
      socketPath: getDriverSocketPath(sessionId),
      idleTimeoutMs: idleTimeoutMinutes * MS_PER_MINUTE,
   });
   try {
      return await waitForBroker({
         sessionId,
         readSession: readActiveSessionMetadata,
         timeoutMs: options.timeoutMs ?? resolveBrokerReadyTimeoutMs(target),
      });
   } catch (error) {
      /* A broker that missed its startup deadline would otherwise keep the desktop lease
         and the screen reader, with no session left to stop it. */
      stopUnansweredBroker(brokerPid);
      throw error;
   }
}

/** Reads the active session's metadata and current reader state. */
export async function getDriverSessionStatus(
   options: DriverRequestOptions = {},
): Promise<DriverActionResult> {
   const session = await requireActiveSession(options);
   const response = await sendSessionRequest(session, { command: 'status', ...options });
   return parseBrokerActionResult({
      actionErrorMessage: 'Could not read the active driver session.',
      response,
   });
}

/**
 * The broker answers a stop request before it finishes its own cleanup, which still
 * writes a lock file next to the session file. Waiting for it to exit means a caller that
 * removes the state directory or starts the next session right after stop does not race
 * it.
 */
async function waitForBrokerExit(
   session: AccessibilityDriverSession,
   deadline = Date.now() + BROKER_EXIT_WAIT_MS,
): Promise<void> {
   const isOwnProcess = session.brokerPid === process.pid || isInMemorySession(session);
   if (isOwnProcess || !isProcessRunning(session.brokerPid) || Date.now() >= deadline) {
      return;
   }
   await wait(BROKER_EXIT_POLL_MS);
   await waitForBrokerExit(session, deadline);
}

/** Stops the active session, finishing any recording, and removes its state files. */
export async function stopDriverSession(
   options: DriverRequestOptions & { sessionId?: string | undefined } = {},
): Promise<DriverActionResult> {
   const session =
      options.sessionId === undefined
         ? await requireActiveSession(options)
         : getRetainedInProcessSession(options.sessionId);
   if (
      options.sessionId !== undefined &&
      !/^(drv|test|ephemeral)_[a-z0-9_-]+$/iu.test(options.sessionId)
   ) {
      throw new CliEnvironmentError(
         'invalid-session-id',
         'The recovery session ID is invalid.',
      );
   }
   const response = session
      ? await sendSessionRequest(session, {
           command: 'stop',
           timeoutMs: options.timeoutMs,
        })
      : await connectToBroker(
           getDriverSocketPath(options.sessionId ?? ''),
           { command: 'stop' },
           options.timeoutMs,
        );
   const result = parseBrokerActionResult({
      actionErrorMessage: 'Could not stop the active driver session.',
      response,
   });
   await removeSessionArtifacts(result.session);
   await waitForBrokerExit(result.session);
   return result;
}

/** Serialize startup and report any session it replaces. */
export async function startDriverSession(
   options: StartDriverSessionOptions = {},
): Promise<DriverSessionStart> {
   nativeInputPolicySchema.parse(options.nativeInput ?? 'guarded');
   await ensureStateDirectory();
   const target = await resolveStartTarget(options.target);
   await ensureScreenReaderAssets(target);
   await assertTargetReady(target, options.app);
   if (options.recordingPath) {
      validateRecordingRequest(target, options.recordingPath);
   }
   return withSessionStartLock(async () => {
      const previous = await getActiveDriverSession();
      if (previous && options.replaceActive === false) {
         throw new CliEnvironmentError(
            'session-already-active',
            'A driver session is already active.',
            { sessionId: previous.sessionId },
         );
      }
      if (previous) {
         await stopDriverSession();
      }
      const session = await launchSession(options, target);
      return previous ? { session, replacedSession: previous } : { session };
   });
}

/** Open a document through the owning adapter and update session identity. */
export async function attachDocumentToDriverSession(
   document: { html: string; url: string },
   options: DriverRequestOptions = {},
): Promise<DriverActionResult> {
   const session = await requireActiveSession(options);
   const response = await sendSessionRequest(session, {
      command: 'attach-document',
      payload: document,
      ...options,
   });
   return parseBrokerActionResult({
      actionErrorMessage: `Could not open ${document.url} in the active driver session.`,
      response,
   });
}

/** Runs one typed action against the active session. */
export async function runDriverSessionAction(
   request: DriverActionRequestInput,
   options: DriverRequestOptions = {},
): Promise<DriverActionResult> {
   const session = await requireActiveSession(options);
   const response = await sendSessionRequest(session, {
      command: 'action',
      action: request.action,
      payload: 'payload' in request ? request.payload : undefined,
      ...options,
   });
   return parseBrokerActionResult({
      actionErrorMessage: `Could not run driver action "${request.action}".`,
      response,
   });
}

export interface EphemeralDriverActionOptions extends DriverRequestOptions {
   target?: Platform;
   request: DriverActionRequestInput;
   recordingPath?: string | undefined;
}

/** Runs one action in a short-lived session that is torn down before returning. */
export async function runEphemeralDriverAction(
   options: EphemeralDriverActionOptions,
): Promise<DriverActionResult> {
   const target = await resolveStartTarget(options.target);
   await assertTargetReady(target);
   return runEphemeralAction({
      target,
      request: options.request,
      recordingPath: options.recordingPath,
      timeoutMs: options.timeoutMs,
   });
}
