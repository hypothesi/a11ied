import type { CliMessage, DriverActionResult } from '@a11ied/contracts';

/** Fails `find` when the reader did not land on the text. */
function findVerdict(result: DriverActionResult): CliMessage | undefined {
   if (result.details?.found !== false) {
      return undefined;
   }
   const text = String(result.details.text ?? '');
   return {
      code: 'text-not-found',
      message: `"${text}" was not found on the page from the cursor onward.`,
      details: { text, target: result.session.target },
   };
}

/** Fails `goto` when no item matched before the end or the cap. */
function gotoVerdict(result: DriverActionResult): CliMessage | undefined {
   if (result.details?.found !== false) {
      return undefined;
   }
   const wanted = [
      result.details.role === undefined ? '' : `role ${String(result.details.role)}`,
      result.details.name === undefined ? '' : `name "${String(result.details.name)}"`,
   ]
      .filter(Boolean)
      .join(' and ');
   return {
      code: 'item-not-found',
      message: `No item with ${wanted} after the cursor (stopped at the ${String(result.details.stoppedAt)} after ${String(result.details.steps)} steps).`,
      details: result.details,
   };
}

/** Fails `wait` for a phrase when the phrase never arrived. */
function waitVerdict(result: DriverActionResult): CliMessage | undefined {
   if (result.details?.matched !== false) {
      return undefined;
   }
   return {
      code: 'phrase-not-announced',
      message: `${String(result.details.for)} was not announced within ${String(result.details.waitedMs)} ms.`,
      details: result.details,
   };
}

const VERDICTS = new Map([
   ['find', findVerdict],
   ['goto', gotoVerdict],
   ['wait', waitVerdict],
]);

/**
 * `find`, `goto`, and `wait` for a phrase are checks as well as actions: the action runs,
 * and its details say whether it found what was asked for. Returns the failure when it
 * did not, which every caller reports with exit code 4. Returns undefined for a hit and
 * for every other action.
 */
export function getActionVerdict(result: DriverActionResult): CliMessage | undefined {
   return VERDICTS.get(result.action)?.(result);
}
