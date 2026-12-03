// =============================================================================
// Fit capability — the inline size at which a floating surface's content ends.
//
// CSS sizes a box that wraps text to the width it was offered, so a wrapped
// description leaves a strip of empty surface after its longest line, and no
// CSS width (fit-content included) shrinks it. This measures where the content
// actually ends: every text line box, and every element with no element
// children and no text of its own (an indicator, an icon path, an input). The
// size it returns ends at the longest of them, so every line breaks at the
// same word: each line already fit in the width it was offered, and the next
// word on it did not.
//
// Content that fills its line (a full-width input, end-aligned actions)
// reaches the edge, so the size it returns is the size the surface has.
// =============================================================================

const px = (value: string): number => Number.parseFloat(value) || 0;

/** The border-box inline size that ends at the surface's content, or null before it lays out. */
export function contentInlineSize(surface: HTMLElement): number | null {
  const view = surface.ownerDocument.defaultView;
  if (!view) return null;
  const box = surface.getBoundingClientRect();
  if (box.width === 0) return null;
  const style = view.getComputedStyle(surface);
  const rtl = style.direction === "rtl";
  const startInset = px(rtl ? style.borderRightWidth : style.borderLeftWidth) + px(rtl ? style.paddingRight : style.paddingLeft);
  const endInset = px(rtl ? style.borderLeftWidth : style.borderRightWidth) + px(rtl ? style.paddingLeft : style.paddingRight);
  const start = rtl ? box.right - startInset : box.left + startInset;

  let extent = 0;
  const reach = (rects: DOMRectList): void => {
    for (const rect of rects) {
      if (rect.width === 0 && rect.height === 0) continue;
      extent = Math.max(extent, rtl ? start - rect.left : rect.right - start);
    }
  };
  const range = surface.ownerDocument.createRange();
  const walker = surface.ownerDocument.createTreeWalker(surface, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const hasText = Boolean(node.textContent?.trim());
    if (node.nodeType === Node.TEXT_NODE) {
      if (!hasText) continue;
      range.selectNodeContents(node);
      reach(range.getClientRects());
    } else if ((node as Element).childElementCount === 0 && !hasText) {
      reach((node as Element).getClientRects());
    }
  }
  range.detach();
  if (extent <= 0) return null;
  // Round up, so subpixel text never wraps its longest line.
  return Math.ceil(extent + startInset + endInset);
}
