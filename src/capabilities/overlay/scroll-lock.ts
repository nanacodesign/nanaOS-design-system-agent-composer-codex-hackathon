// =============================================================================
// Scroll-lock capability: stop the page scrolling while a modal overlay is
// open, without moving the layout.
//
// The lock goes on the root element, not on body. CSS hands body's overflow to
// the viewport only while html's own overflow is visible in both axes, and the
// reset clips html's inline axis. Overflow on body then only clips
// the body box: the page keeps scrolling under the overlay on every engine,
// and body turns into a scroll container that unsticks position: sticky
// content behind the backdrop. Overflow on html always reaches the viewport.
//
// A classic scrollbar goes away with the overflow. `scrollbar-gutter: stable`
// keeps its space, so neither the page nor fixed elements move. Overlay
// scrollbars (phones, the macOS default) take no space and need nothing.
//
// Reference-counted so nested modals work: each install bumps a counter, each
// release decrements it, the actual lock is applied only when the counter
// transitions 0 → 1 and removed only on 1 → 0.
// =============================================================================

export type ScrollLockHandle = {
  release(): void;
};

let lockCount = 0;
let originalOverflow = "";
let originalScrollbarGutter = "";

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined" && Boolean(document.documentElement);
}

export function lockBodyScroll(): ScrollLockHandle {
  if (!canUseDom()) {
    return { release: () => {} };
  }

  lockCount += 1;

  if (lockCount === 1) {
    const root = document.documentElement;
    // Measured before the lock: the width a classic scrollbar takes right now.
    const scrollbarWidth = window.innerWidth - root.clientWidth;

    originalOverflow = root.style.overflow;
    originalScrollbarGutter = root.style.scrollbarGutter;

    if (scrollbarWidth > 0) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
  }

  let released = false;
  return {
    release(): void {
      if (released) return;
      released = true;
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        const root = document.documentElement;
        root.style.overflow = originalOverflow;
        root.style.scrollbarGutter = originalScrollbarGutter;
        originalOverflow = "";
        originalScrollbarGutter = "";
      }
    },
  };
}
