import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type { Page } from 'playwright';
import { CliUsageError } from '../errors/cli-errors.js';

/** Context kept around the element so a reader can see where it sits on the page. */
const CONTEXT_PX = 48;
/** A taller crop is cut off; the element's top is what a reader needs to find it. */
const MAX_CROP_HEIGHT_PX = 1600;
/** A small control is shown with at least this much of the page around it. */
const MIN_CROP_WIDTH_PX = 480;
const MIN_CROP_HEIGHT_PX = 200;
const CENTER_DIVISOR = 2;
const OUTLINE_PX = 3;
/** The ring is drawn outside the element on both sides. */
const OUTLINE_SIDES = 2;
/** A white halo keeps the ring visible on backgrounds close to its color. */
const HALO = '0 0 0 2px #ffffff';
const OUTLINE_COLOR = '#d6008f';
const FRAME_ID = 'a11ied-evidence-frame';

interface Box {
   left: number;
   top: number;
   width: number;
   height: number;
}

/** How far a fixed element extends past each edge of the viewport, in CSS pixels. */
export interface ViewportCutOff {
   top: number;
   right: number;
   bottom: number;
   left: number;
}

export interface ElementCapture {
   path: string;
   /** Set only for an element that stays in place while the page scrolls. */
   cutOffByViewport: ViewportCutOff | undefined;
}

interface Target {
   /** In viewport coordinates when `isFixed`, in document coordinates otherwise. */
   box: Box;
   /**
    * True when the element or an ancestor has `position: fixed`. No scroll position
    * brings the part outside the viewport into view, so the picture must not show it.
    */
   isFixed: boolean;
   viewport: { width: number; height: number };
}

async function getTarget(page: Page, selector: string): Promise<Target> {
   const locator = page.locator(selector).first();
   if ((await locator.count()) === 0) {
      throw new CliUsageError(
         'element-not-found',
         `No element matches "${selector}" on ${page.url()}.`,
      );
   }
   await locator.scrollIntoViewIfNeeded();
   const box = await locator.boundingBox();
   if (!box || box.width === 0 || box.height === 0) {
      throw new CliUsageError(
         'element-not-visible',
         `"${selector}" matches an element with no size on ${page.url()}. Open the state that shows it first.`,
      );
   }
   const placement = await locator.evaluate((element) => {
      let isFixed = false,
         node: Element | undefined = element;
      while (node && !isFixed) {
         const root = node.getRootNode();
         isFixed = getComputedStyle(node).position === 'fixed';
         node =
            node.parentElement ?? (root instanceof ShadowRoot ? root.host : undefined);
      }
      return {
         isFixed,
         scroll: { left: scrollX, top: scrollY },
         viewport: {
            width: document.documentElement.clientWidth,
            height: document.documentElement.clientHeight,
         },
      };
   });
   const offset = placement.isFixed ? { left: 0, top: 0 } : placement.scroll;
   return {
      box: {
         left: box.x + offset.left,
         top: box.y + offset.top,
         width: box.width,
         height: box.height,
      },
      isFixed: placement.isFixed,
      viewport: placement.viewport,
   };
}

function getViewportCutOff(target: Target): ViewportCutOff {
   const { box, viewport } = target;
   return {
      top: Math.max(0, Math.round(-box.top)),
      right: Math.max(0, Math.round(box.left + box.width - viewport.width)),
      bottom: Math.max(0, Math.round(box.top + box.height - viewport.height)),
      left: Math.max(0, Math.round(-box.left)),
   };
}

function assertInsideViewport(target: Target, selector: string): void {
   const { box, viewport } = target;
   const isInside =
      box.left < viewport.width &&
      box.top < viewport.height &&
      box.left + box.width > 0 &&
      box.top + box.height > 0;
   if (!isInside) {
      throw new CliUsageError(
         'element-not-visible',
         `"${selector}" is fixed in place outside the viewport, so no scroll position shows it.`,
      );
   }
}

/**
 * Adds a transparent frame over the area to capture, with a ring around the element
 * inside it. Photographing the frame element captures the page beneath it, so the crop
 * needs no coordinates of its own.
 */
async function drawFrame(
   page: Page,
   input: { box: Box; frame: Box; isFixed: boolean },
): Promise<void> {
   await page.evaluate(
      ({ box, frame, isFixed, id, ringWidth, sides, color, halo }) => {
         const area = document.createElement('div');
         const ring = document.createElement('div');
         area.id = id;
         Object.assign(area.style, {
            position: isFixed ? 'fixed' : 'absolute',
            inset: 'auto',
            left: `${String(frame.left)}px`,
            top: `${String(frame.top)}px`,
            width: `${String(frame.width)}px`,
            height: `${String(frame.height)}px`,
            zIndex: '2147483647',
            pointerEvents: 'none',
            margin: '0',
            border: '0',
            padding: '0',
            background: 'transparent',
            overflow: 'visible',
         });
         Object.assign(ring.style, {
            position: 'absolute',
            left: `${String(box.left - frame.left - ringWidth)}px`,
            top: `${String(box.top - frame.top - ringWidth)}px`,
            width: `${String(box.width + ringWidth * sides)}px`,
            height: `${String(box.height + ringWidth * sides)}px`,
            boxSizing: 'border-box',
            border: `${String(ringWidth)}px solid ${color}`,
            boxShadow: halo,
         });
         area.append(ring);
         document.documentElement.append(area);
         // A modal dialog is drawn above every z-index. A popover is drawn above the dialog.
         area.popover = 'manual';
         area.showPopover();
      },
      {
         ...input,
         id: FRAME_ID,
         ringWidth: OUTLINE_PX,
         sides: OUTLINE_SIDES,
         color: OUTLINE_COLOR,
         halo: HALO,
      },
   );
}

async function removeFrame(page: Page): Promise<void> {
   await page.evaluate((id) => {
      document.querySelector(`#${id}`)?.remove();
   }, FRAME_ID);
}

/** Centers a span of `size` on the element's span and keeps it inside the document. */
function fitSpan(input: { start: number; length: number; size: number; limit: number }): {
   start: number;
   length: number;
} {
   const length = Math.min(input.size, input.limit);
   const centered = input.start - (length - input.length) / CENTER_DIVISOR;
   const start = Math.min(Math.max(0, centered), Math.max(0, input.limit - length));
   return { start, length };
}

/**
 * The area to photograph: the element with a margin, at least large enough that a small
 * control shows the text around it, and no taller than the cap. For a fixed element the
 * area stays inside the viewport.
 */
async function getFrame(page: Page, target: Target): Promise<Box> {
   const { box, isFixed, viewport } = target;
   const size = isFixed
      ? viewport
      : await page.evaluate(() => ({
           width: document.documentElement.scrollWidth,
           height: document.documentElement.scrollHeight,
        }));
   const across = fitSpan({
      start: box.left,
      length: box.width,
      size: Math.max(box.width + CONTEXT_PX * OUTLINE_SIDES, MIN_CROP_WIDTH_PX),
      limit: size.width,
   });
   const down = fitSpan({
      start: box.top,
      length: box.height,
      size: Math.min(
         Math.max(box.height + CONTEXT_PX * OUTLINE_SIDES, MIN_CROP_HEIGHT_PX),
         MAX_CROP_HEIGHT_PX,
      ),
      limit: size.height,
   });
   // A crop shorter than the element keeps its top, where a reader looks first.
   const keepsTop = !isFixed && box.height > down.length;
   const top = keepsTop ? Math.max(0, box.top - CONTEXT_PX) : down.start;
   return { left: across.start, top, width: across.length, height: down.length };
}

/**
 * Saves a picture of one element as it appears in the page: outlined, with some of the
 * page around it. The picture includes a part that overflows the viewport when a person
 * could scroll to it, and leaves it out when the element is fixed in place. Works for
 * elements inside open shadow roots, since Playwright selectors reach into them.
 */
export async function screenshotElement(
   page: Page,
   selector: string,
   out: string,
): Promise<ElementCapture> {
   const path = resolve(out);
   await mkdir(dirname(path), { recursive: true });
   const target = await getTarget(page, selector);
   if (target.isFixed) {
      assertInsideViewport(target, selector);
   }
   await drawFrame(page, {
      box: target.box,
      frame: await getFrame(page, target),
      isFixed: target.isFixed,
   });
   try {
      await page.locator(`#${FRAME_ID}`).screenshot({ path });
   } finally {
      await removeFrame(page);
   }
   return {
      path,
      cutOffByViewport: target.isFixed ? getViewportCutOff(target) : undefined,
   };
}
