import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import {
   driverFocusResultSchema,
   type DriverFocusResult,
   type DriverFocusTarget,
} from '@a11ied/contracts';

const scriptCache = new Map<string, string>();

/** Loads a script from this package's scripts directory, cached in memory. */
export function loadPackageScript(relativePath: string, baseUrl: string): string {
   const cached = scriptCache.get(relativePath);
   if (cached !== undefined) {
      return cached;
   }
   const candidates = [
      new URL(`../${relativePath}`, baseUrl),
      new URL(`../../${relativePath}`, baseUrl),
   ];
   try {
      const packageEntry = import.meta.resolve('@a11ied/guidepup');
      candidates.push(new URL(`../${relativePath}`, packageEntry));
   } catch {
      // Best-effort resolution via package entry.
   }
   for (const candidate of candidates) {
      const filePath = fileURLToPath(candidate);
      if (existsSync(filePath)) {
         const content = readFileSync(filePath, 'utf8');
         scriptCache.set(relativePath, content);
         return content;
      }
   }
   throw new Error(`Unable to locate script "${relativePath}" from base "${baseUrl}".`);
}

const execFileAsync = promisify(execFile);

/**
 * Runs a focus or foreground query. On Windows each run starts PowerShell, and without
 * `windowsHide` its console opens in Windows Terminal and takes the foreground, so every
 * check saw its own console in front instead of the browser.
 */
export function focusExecFile(
   file: string,
   args: readonly string[],
   options: { timeout: number },
): Promise<{ stdout: string; stderr: string }> {
   return execFileAsync(file, args, { ...options, encoding: 'utf8', windowsHide: true });
}
export const FOCUS_COMMAND_TIMEOUT_MS = 5000;

/** Escapes text for the inside of a double-quoted AppleScript string. */
export function escapeAppleScriptString(value: string): string {
   return value.replaceAll('\\', String.raw`\\`).replaceAll('"', String.raw`\"`);
}

export function escapePowerShellString(value: string): string {
   return value.replaceAll("'", "''");
}

export function buildFocusResult(args: {
   status: DriverFocusResult['status'];
   target: DriverFocusTarget;
   platform: DriverFocusResult['platform'];
   details?: string[];
}): DriverFocusResult {
   return driverFocusResultSchema.parse({
      status: args.status,
      target: args.target,
      platform: args.platform,
      details: args.details,
   });
}

export function buildFocusResultFromOutput(args: {
   output: string;
   stderr: string;
   target: DriverFocusTarget;
   platform: DriverFocusResult['platform'];
}): DriverFocusResult {
   if (args.output === 'focused') {
      return buildFocusResult({
         status: 'focused',
         target: args.target,
         platform: args.platform,
      });
   }
   if (args.output === 'not-found') {
      const detail = args.stderr || args.output || 'No matching window found.';
      return buildFocusResult({
         status: 'not-found',
         target: args.target,
         platform: args.platform,
         details: [String(detail)],
      });
   }
   return buildFocusResult({
      status: 'focused',
      target: args.target,
      platform: args.platform,
      details: [args.output].filter((value) => value.length > 0),
   });
}
