/**
 * A box that scrolls sideways has to be reachable by keyboard to be scrolled. Whether it
 * scrolls changes with the window width and the zoom level, so it is checked again
 * whenever the box's size changes. The observer runs after layout, and all widths are
 * read before any attribute is written, so no extra layout is forced.
 */
const labels = new WeakMap<Element, string>();

function setScrollable(element: Element, isScrollable: boolean): void {
   if (!(element instanceof HTMLElement)) {
      return;
   }

   if (isScrollable) {
      element.tabIndex = 0;
      element.setAttribute('role', 'group');
      element.setAttribute('aria-label', labels.get(element) ?? '');
      return;
   }

   // -1, not removed, so that an element that has focus keeps it.
   if (element.tabIndex === 0) {
      element.tabIndex = -1;
   }
   element.removeAttribute('role');
   element.removeAttribute('aria-label');
}

const observer = new ResizeObserver((entries) => {
   const changes = entries.map(
      ({ target }) => [target, target.scrollWidth > target.clientWidth] as const,
   );

   for (const [element, isScrollable] of changes) {
      setScrollable(element, isScrollable);
   }
});

export function watchSideScroll(element: HTMLElement, label: string): void {
   labels.set(element, label);
   observer.observe(element);
}

for (const wrap of document.querySelectorAll<HTMLElement>('.table-wrap')) {
   const heading = wrap.closest('section')?.querySelector('h2, h3')?.textContent?.trim();

   watchSideScroll(wrap, heading ? `Table: ${heading}` : 'Table');
}
