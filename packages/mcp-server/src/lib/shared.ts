import type {
   AxeBaseline,
   AxeFailOnImpact,
   CriteriaByLevelResult,
   NormalizedCriterion,
   Platform,
} from '@a11ied/contracts';
import {
   CliUsageError,
   DEFAULT_FAIL_ON_IMPACT,
   describeResolvedTarget,
   listWcagCriteria,
   resolveDefaultTarget,
   resolveDocumentTarget,
   showWcagTestMethod,
   type DocumentLoad,
   type ResolveDocumentTargetInput,
   type ResolvedDocumentTarget,
} from '@a11ied/core';
import { z } from 'zod';

const JSON_INDENT = 2;

export const DEFAULT_WCAG_VERSION = '2.2' as const;
export const MAX_SEARCH_RESULTS = 50;
export const DEFAULT_SEARCH_RESULTS = 10;
export const SUPPORTED_WCAG_VERSIONS = ['2.1', '2.2'] as const;

export const readOnlyAnnotations = {
   readOnlyHint: true,
   destructiveHint: false,
   openWorldHint: false,
} as const;

export const activeAnnotations = {
   readOnlyHint: false,
   destructiveHint: false,
   openWorldHint: true,
} as const;

/**
 * The page target every `axe`, `tree`, and `audit` tool call accepts: an http(s) URL, a
 * local file path, or inline HTML. Mirrors the CLI's positional `<target>` and `--html`.
 */
export const pageTargetInputSchema = z.object({
   target: z.string().min(1).optional().describe('An http(s) URL or a local file path.'),
   html: z.string().optional().describe('Inline HTML markup to load instead of target.'),
   timeoutMs: z
      .number()
      .int()
      .positive()
      .optional()
      .describe('Timeout for loading the target, in milliseconds. Defaults to 10000.'),
});
type PageTargetInput = z.infer<typeof pageTargetInputSchema>;

export type SupportedWcagVersion = (typeof SUPPORTED_WCAG_VERSIONS)[number];

export interface ToolResponse<TPayload> {
   [key: string]: unknown;
   structuredContent: TPayload;
   content: Array<{ type: 'text'; text: string }>;
}

interface JsonResource {
   [key: string]: unknown;
   contents: Array<{ uri: string; mimeType: string; text: string }>;
}

/** The target a page-tool result reports: kind, the value given, and the resolved URL. */
export interface PageReportTarget {
   kind: string;
   value: string;
   resolvedUrl: string;
}

interface CriteriaResource {
   version: SupportedWcagVersion;
   criteria: CriteriaByLevelResult['criteria'];
}

interface LevelsResource {
   version: SupportedWcagVersion;
   levels: Array<{
      level: 'A' | 'AA' | 'AAA';
      criteria: CriteriaByLevelResult['criteria'];
   }>;
}

interface TestMethodResource {
   version: SupportedWcagVersion;
   testMethods: Array<ReturnType<typeof showWcagTestMethod>>;
}

function toJsonText(value: unknown): string {
   return JSON.stringify(value, undefined, JSON_INDENT);
}

export function createToolResponse<TPayload>(
   payload: TPayload,
   summary?: string,
): ToolResponse<TPayload> {
   return {
      structuredContent: payload,
      content: [{ type: 'text', text: summary ?? toJsonText(payload) }],
   };
}

/**
 * Applies a tool's rules for each action. A tool that takes a different set of fields for
 * each action publishes one object schema, because the MCP SDK publishes parameters only
 * for an object, and checks the input against its union of actions here.
 */
export function parseToolInput<TSchema extends z.ZodType>(
   schema: TSchema,
   input: unknown,
): z.output<TSchema> {
   const parsed = schema.safeParse(input);
   if (!parsed.success) {
      throw new CliUsageError('validation-error', z.prettifyError(parsed.error));
   }
   return parsed.data;
}

export function createJsonResource(uri: string, payload: unknown): JsonResource {
   return {
      contents: [
         {
            uri,
            mimeType: 'application/json',
            text: toJsonText(payload),
         },
      ],
   };
}

export function ensureVirtualTargetAllowed(
   target: Platform,
   allowVirtual?: boolean,
): void {
   if (target !== 'virtual') {
      return;
   }

   const fallback = resolveDefaultTarget();
   if (fallback.target === 'virtual') {
      return;
   }

   if (allowVirtual) {
      return;
   }

   throw new Error(
      'The virtual target is a simulation. Omit target to use VoiceOver/NVDA, or set allowVirtual=true to proceed.',
   );
}

const STDIN_TARGET = '-';

/** Resolves an `axe`/`tree`/`audit` page target the way the CLI's positional target does. */
export async function resolvePageTarget(
   input: PageTargetInput,
   toolName: string,
): Promise<ResolvedDocumentTarget> {
   const request: ResolveDocumentTargetInput = { commandName: toolName };
   // The server's standard input is the MCP message stream, so "-" would never finish.
   if (input.target === STDIN_TARGET) {
      throw new CliUsageError(
         'validation-error',
         'target "-" reads standard input, which an MCP tool does not have. Pass the markup in html.',
      );
   }
   if (input.target === undefined && input.html === undefined) {
      throw new CliUsageError(
         'missing-target',
         'Provide target, an http(s) URL or a file path, or html with inline markup.',
      );
   }
   if (input.target !== undefined) {
      request.target = input.target;
   }
   if (input.html !== undefined) {
      request.html = input.html;
   }
   if (input.timeoutMs !== undefined) {
      request.timeoutMs = input.timeoutMs;
   }
   return resolveDocumentTarget(request);
}

/** A resolved page target always has a `load`; only `app` targets (unused here) lack one. */
export function requireLoad(resolved: ResolvedDocumentTarget): DocumentLoad {
   if (!resolved.load) {
      throw new Error('This target has no page to load.');
   }
   return resolved.load;
}

export function describePageReportTarget(
   resolved: ResolvedDocumentTarget,
): PageReportTarget {
   return {
      kind: resolved.target.kind,
      value: resolved.target.value,
      resolvedUrl: describeResolvedTarget(resolved),
   };
}

/** Fills in the `--fail-on` default the way `axe` and `audit` both do. */
export function buildAxeVerdictInput(args: {
   failOn: AxeFailOnImpact | undefined;
   baseline: AxeBaseline | undefined;
}): { failOn: AxeFailOnImpact; baseline?: AxeBaseline } {
   const input: { failOn: AxeFailOnImpact; baseline?: AxeBaseline } = {
      failOn: args.failOn ?? DEFAULT_FAIL_ON_IMPACT,
   };
   if (args.baseline) {
      input.baseline = args.baseline;
   }
   return input;
}

function dedupeCriteria(
   criteria: CriteriaByLevelResult['criteria'],
): CriteriaByLevelResult['criteria'] {
   const index = new Map<string, NormalizedCriterion>(
      criteria.map((criterion: NormalizedCriterion) => [criterion.id, criterion]),
   );
   return [...index.values()].toSorted((left, right) => left.id.localeCompare(right.id));
}

function listAllCriteria(
   version: SupportedWcagVersion,
): CriteriaByLevelResult['criteria'] {
   return dedupeCriteria(
      (['A', 'AA', 'AAA'] as const).flatMap(
         (level) => listWcagCriteria(level, version).criteria,
      ),
   );
}

export function buildCriteriaResource(version: SupportedWcagVersion): CriteriaResource {
   return {
      version,
      criteria: listAllCriteria(version),
   };
}

export function buildLevelsResource(version: SupportedWcagVersion): LevelsResource {
   return {
      version,
      levels: (['A', 'AA', 'AAA'] as const).map((level) => ({
         level,
         criteria: listWcagCriteria(level, version).criteria,
      })),
   };
}

export function buildTestMethodResource(
   version: SupportedWcagVersion,
): TestMethodResource {
   return {
      version,
      testMethods: listAllCriteria(version).map((criterion: NormalizedCriterion) =>
         showWcagTestMethod(criterion.id, version),
      ),
   };
}
