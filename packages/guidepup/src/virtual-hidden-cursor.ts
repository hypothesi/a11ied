import { repeatTimes } from './sequential.js';
import { isElementNode, type VirtualStepContext } from './virtual-steps.js';

const HIDDEN_ANCESTOR = '[hidden], [aria-hidden="true"], [inert]';
/** The reader updates its cursor one timer tick after a focus event. */
const FOCUS_SETTLE_TICKS = 2;

function isShown(node: Node): boolean {
   const element = isElementNode(node) ? node : node.parentElement;
   if (!element?.isConnected || element.closest(HIDDEN_ANCESTOR)) {
      return false;
   }
   // Jsdom has no layout, so it has no checkVisibility either.
   return typeof element.checkVisibility === 'function'
      ? element.checkVisibility({ visibilityProperty: true })
      : true;
}

function waitOneTick(): Promise<void> {
   return new Promise((resolve) => {
      setTimeout(resolve);
   });
}

/**
 * The reader keeps its cursor on a node after the page hides or removes it. When that
 * node was in a modal dialog, every later move stays on it, because the reader looks for
 * the next item in a dialog that has no items left. A real reader follows keyboard focus
 * when its item disappears, so this moves the cursor to the focused element, or to the
 * start of the page when focus was lost with the item.
 *
 * The reader moves its cursor only in answer to a focus event, so one is sent. It does
 * not bubble when it is sent to the page body, which keeps it away from the page's own
 * listeners on the document.
 */
export async function leaveHiddenNode(context: VirtualStepContext): Promise<void> {
   const { container, virtual, window } = context;
   const node = virtual.activeNode;
   if (!node || !container || isShown(node)) {
      return;
   }
   const focused = window.document.activeElement,
      view = window.document.defaultView;
   if (!view) {
      return;
   }
   const isFocusUsable =
      focused !== null && focused !== container && container.contains(focused);
   const target = isFocusUsable && isShown(focused) ? focused : container;

   target.dispatchEvent(
      new view.FocusEvent('focusin', { bubbles: target !== container }),
   );
   await repeatTimes(FOCUS_SETTLE_TICKS, waitOneTick);
}
