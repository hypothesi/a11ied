import { stripVTControlCharacters } from 'node:util';

import { CliEnvironmentError } from './cli-environment-error.js';

/**
 * Playwright appends a colored "Call log:" of its internal steps to an error message. It
 * repeats the message, so only the first part is kept, without the color codes.
 */
export function cleanErrorMessage(message: string): string {
   const [summary = ''] = stripVTControlCharacters(message).split(/\nCall log:/u);
   return summary.trim();
}

const NAVIGATION_FAILURE_PATTERN =
   /^page\.goto: (?<reason>net::ERR_[A-Z_]+|Timeout \d+ms exceeded)(?: at (?<url>\S+))?/u;

/**
 * Builds the error for a page that did not load, such as a server that is not running.
 * Returns nothing for an error that is not a failed navigation.
 */
export function toNavigationError(error: unknown): CliEnvironmentError | undefined {
   const message = cleanErrorMessage(
      error instanceof Error ? error.message : String(error),
   );
   const match = NAVIGATION_FAILURE_PATTERN.exec(message),
      reason = match?.groups?.reason,
      url = match?.groups?.url;
   if (reason === undefined) {
      return undefined;
   }
   const page = url === undefined ? 'the page' : `"${url}"`;
   return new CliEnvironmentError(
      'target-unavailable',
      `Could not load ${page}: ${reason}. Check the address, and that the server is running.`,
      { ...(url === undefined ? {} : { url }), cause: reason },
   );
}
