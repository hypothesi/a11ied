import type { Platform } from '@a11ied/contracts';

/** Actions that step up to `payload.max` times, so their time budget scales with it. */
export const LOOP_ACTIONS: ReadonlySet<string> = new Set([
   'elements',
   'read-all',
   'goto',
]);

/**
 * How long the simulated reader's activation may take: the click, then the page's
 * reaction to it. The client waits this long on top of its base timeout.
 */
export const VIRTUAL_ACTIVATION_BUDGET_MS = 10_000;

const REAL_TARGET_LOOP_STEP_MS = 1500;
const VIRTUAL_LOOP_STEP_MS = 50;
/**
 * The least time a simulated reader's loop gets. One jump by kind, such as to the next
 * control, walks the page item by item, so it can take far longer than one step. Without
 * this floor, a short list on a long page or on a busy machine came back cut off.
 */
const VIRTUAL_LOOP_MIN_BUDGET_MS = 30_000;

/**
 * How long a bounded loop may run before it returns what it has. The client waits this
 * long plus its base timeout, so the broker answers before the client gives up on it.
 */
export function resolveLoopBudgetMs(target: Platform, max: number): number {
   const isReal = target === 'voiceover' || target === 'nvda';
   if (isReal) {
      return max * REAL_TARGET_LOOP_STEP_MS;
   }
   return Math.max(max * VIRTUAL_LOOP_STEP_MS, VIRTUAL_LOOP_MIN_BUDGET_MS);
}
