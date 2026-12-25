import {
   platformSchema,
   nativeInputPolicySchema,
   type AccessibilityDriverSession,
   type CliMessage,
} from '@a11ied/contracts';
import {
   attachDocumentToDriverSession,
   getActiveDriverSession,
   getDriverSessionStatus,
   CliEnvironmentError,
   CliUsageError,
   resolveAvailableDefaultTarget,
   startDriverSession,
   stopDriverSession,
   writeDriverTranscript,
   buildDriverTranscript,
   resolveRecordingTranscriptPath,
   assertTranscriptPathWritable,
} from '@a11ied/core';
import { generateSrSessionDescription } from '@a11ied/guidepup';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import {
   activeAnnotations,
   createToolResponse,
   ensureVirtualTargetAllowed,
   parseToolInput,
   resolvePageTarget,
   describePageReportTarget,
   type ToolResponse,
} from '../lib/shared.js';

const SR_SESSION_ACTIONS = ['start', 'open', 'stop', 'status'] as const;

const srSessionFieldsSchema = z.object({
   target: platformSchema
      .optional()
      .describe(
         'start: voiceover, nvda, or virtual. Default: the real screen reader this machine is set up for, else virtual.',
      ),
   allowVirtual: z
      .boolean()
      .optional()
      .describe(
         'start: must be true to use virtual where VoiceOver or NVDA is the default.',
      ),
   url: z.url().optional().describe('start, open: the page to load. Required for open.'),
   app: z
      .string()
      .min(1)
      .optional()
      .describe('start: a native app that is already open, to read instead of a page.'),
   browser: z
      .string()
      .min(1)
      .optional()
      .describe(
         'start: open the URL in this browser: chrome, edge, brave, chromium, or an app name such as Safari.',
      ),
   recording: z
      .string()
      .min(1)
      .optional()
      .describe(
         'start: write one screen recording to this .mov or .mp4 path when the target supports it.',
      ),
   idleTimeoutMinutes: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .describe(
         'start: stop the session after this many idle minutes. 0 disables. Defaults to 30.',
      ),
   nativeInput: nativeInputPolicySchema
      .optional()
      .describe(
         'start: guarded (default) checks the observed foreground target. require-binding refuses unavailable binding. development bypasses target checks.',
      ),
   sessionId: z
      .string()
      .min(1)
      .optional()
      .describe('stop: the session to stop when a stop failed earlier.'),
   out: z
      .string()
      .min(1)
      .optional()
      .describe('stop: a .json or .md file path to write the transcript to.'),
   format: z
      .enum(['json', 'md'])
      .optional()
      .describe('stop: the format of out when its extension does not say.'),
   timeoutMs: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('Time allowed for the action, in milliseconds.'),
});

/**
 * The schema `tools/list` publishes. The MCP SDK publishes parameters only for an object
 * schema, so the rules for each action are in `srSessionInputSchema`, which the handler
 * applies.
 */
const srSessionPublishedInputSchema = srSessionFieldsSchema.extend({
   action: z.enum(SR_SESSION_ACTIONS).describe('What to do with the session.'),
});

const srSessionStartInputSchema = srSessionFieldsSchema
   .pick({
      target: true,
      allowVirtual: true,
      url: true,
      app: true,
      browser: true,
      recording: true,
      idleTimeoutMinutes: true,
      nativeInput: true,
      timeoutMs: true,
   })
   .extend({ action: z.literal('start') });
const srSessionOpenInputSchema = srSessionFieldsSchema
   .pick({ timeoutMs: true })
   .extend({ action: z.literal('open'), url: z.url() });
const srSessionStopInputSchema = srSessionFieldsSchema
   .pick({ sessionId: true, out: true, format: true, timeoutMs: true })
   .extend({ action: z.literal('stop') });
const srSessionStatusInputSchema = srSessionFieldsSchema
   .pick({ timeoutMs: true })
   .extend({ action: z.literal('status') });

const srSessionInputSchema = z.discriminatedUnion('action', [
   srSessionStartInputSchema,
   srSessionOpenInputSchema,
   srSessionStopInputSchema,
   srSessionStatusInputSchema,
]);
type SrSessionInput = z.infer<typeof srSessionInputSchema>;
type SrSessionResponse = ToolResponse<Record<string, unknown>>;

/*
 * The sessions this server process started. A session runs in its own process, so it
 * would stay alive, with a real screen reader running, after the client disconnects.
 */
const startedSessionIds = new Set<string>();

/** Stops the active session if this server started it. */
export async function stopStartedSession(): Promise<void> {
   if (startedSessionIds.size === 0) {
      return;
   }
   const active = await getActiveDriverSession();
   const isOwned = active !== undefined && startedSessionIds.has(active.sessionId);
   startedSessionIds.clear();
   if (isOwned) {
      await stopDriverSession({ sessionId: active.sessionId });
   }
}

const SESSION_ENDED_HINT =
   'The screen reader session ended because the page did not open. Start a new one with sr_session action "start".';

/** A failed open ends the session, and the next call would fail unexplained. */
function withSessionEndedHint(error: unknown): unknown {
   if (
      (error instanceof CliUsageError || error instanceof CliEnvironmentError) &&
      error.details?.sessionEnded === true
   ) {
      return new CliEnvironmentError(
         error.code,
         `${error.message} ${SESSION_ENDED_HINT}`,
         error.details,
      );
   }
   return error;
}

async function handleStart(
   input: z.infer<typeof srSessionStartInputSchema>,
): Promise<SrSessionResponse> {
   if (input.url !== undefined && input.app !== undefined) {
      throw new CliUsageError(
         'validation-error',
         'Pass a URL or an app, not both. A session reads one window.',
      );
   }
   const defaultTarget = input.target ? undefined : await resolveAvailableDefaultTarget(),
      target = input.target ?? defaultTarget?.target ?? 'virtual';
   if (input.target) {
      ensureVirtualTargetAllowed(target, input.allowVirtual);
   }
   const resolved = input.url
         ? await resolvePageTarget({ target: input.url }, 'sr_session')
         : undefined,
      warnings: CliMessage[] = [];
   const app = input.app === undefined ? undefined : { appName: input.app };
   const started = await startDriverSession({
      target,
      recordingPath: input.recording,
      url:
         resolved === undefined
            ? undefined
            : describePageReportTarget(resolved).resolvedUrl,
      app,
      browser: input.browser,
      nativeInput: input.nativeInput,
      idleTimeoutMinutes: input.idleTimeoutMinutes,
      timeoutMs: input.timeoutMs,
   });
   startedSessionIds.add(started.session.sessionId);
   return createToolResponse<Record<string, unknown>>({
      session: started.session,
      warnings,
   });
}

async function requireActiveSession(): Promise<AccessibilityDriverSession> {
   const session = await getActiveDriverSession();
   if (!session) {
      throw new Error(
         'No active screen reader session. Start one with sr_session action "start".',
      );
   }
   return session;
}

async function handleOpen(
   input: z.infer<typeof srSessionOpenInputSchema>,
): Promise<SrSessionResponse> {
   const resolved = await resolvePageTarget({ target: input.url }, 'sr_session'),
      session = await requireActiveSession(),
      warnings: CliMessage[] = [];
   try {
      const result = await attachDocumentToDriverSession(
         {
            html: session.engine === 'jsdom' ? await resolved.readHtml() : '',
            url: describePageReportTarget(resolved).resolvedUrl,
         },
         { timeoutMs: input.timeoutMs },
      );
      return createToolResponse<Record<string, unknown>>({ ...result, warnings });
   } catch (error) {
      throw withSessionEndedHint(error);
   }
}

async function writeStopTranscript(
   result: Awaited<ReturnType<typeof stopDriverSession>>,
   input: z.infer<typeof srSessionStopInputSchema>,
): Promise<Array<{ path: string; format: string }>> {
   const files: Array<{ path: string; format: string }> = [],
      transcript = buildDriverTranscript(result.session, result.state.transcript);
   if (result.session.recording) {
      files.push(
         await writeDriverTranscript({
            transcript,
            outPath: resolveRecordingTranscriptPath(result.session.recording.path),
         }),
      );
   }
   if (input.out) {
      files.push(
         await writeDriverTranscript({
            transcript,
            outPath: input.out,
            format: input.format,
         }),
      );
   }
   return files;
}

async function handleStop(
   input: z.infer<typeof srSessionStopInputSchema>,
): Promise<SrSessionResponse> {
   if (input.sessionId === undefined) {
      await requireActiveSession();
   }
   if (input.out) {
      await assertTranscriptPathWritable(input.out, input.format);
   }
   const result = await stopDriverSession({
         timeoutMs: input.timeoutMs,
         sessionId: input.sessionId,
      }),
      transcriptFiles = await writeStopTranscript(result, input);
   startedSessionIds.delete(result.session.sessionId);
   return createToolResponse<Record<string, unknown>>({ ...result, transcriptFiles });
}

async function handleStatus(
   input: z.infer<typeof srSessionStatusInputSchema>,
): Promise<SrSessionResponse> {
   const session = await getActiveDriverSession();
   if (!session) {
      return createToolResponse<Record<string, unknown>>({ noSession: true });
   }
   return createToolResponse<Record<string, unknown>>(
      await getDriverSessionStatus({ timeoutMs: input.timeoutMs }),
   );
}

async function dispatchSrSession(
   published: z.infer<typeof srSessionPublishedInputSchema>,
): Promise<SrSessionResponse> {
   const input: SrSessionInput = parseToolInput(srSessionInputSchema, published);
   if (input.action === 'start') {
      return handleStart(input);
   }
   if (input.action === 'open') {
      return handleOpen(input);
   }
   if (input.action === 'stop') {
      return handleStop(input);
   }
   return handleStatus(input);
}

const SR_SESSION_DESCRIPTION = generateSrSessionDescription();

export function registerSrSessionTool(server: McpServer): void {
   server.registerTool(
      'sr_session',
      {
         title: 'Screen reader session',
         description: SR_SESSION_DESCRIPTION,
         inputSchema: srSessionPublishedInputSchema,
         annotations: activeAnnotations,
      },
      dispatchSrSession,
   );
}
