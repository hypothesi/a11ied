import { readFileSync } from 'node:fs';

import { CliUsageError } from '@a11ied/core';

/**
 * Reads a file whose path the user typed. A path that cannot be read is the user's to
 * correct, so it is a usage error and not an unclassified one.
 */
export function readInputFile(path: string): string {
   try {
      return readFileSync(path, 'utf8');
   } catch (error) {
      throw new CliUsageError(
         'file-not-found',
         `Could not read "${path}": ${error instanceof Error ? error.message : String(error)}`,
         { path },
      );
   }
}
