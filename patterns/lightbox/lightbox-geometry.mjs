const cssPixels = value => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

function positionOffset(value, freeSpace, axis) {
  const token = value?.trim().toLowerCase();
  if (!token || token === "center") return freeSpace / 2;
  if (token === "left" || token === "top") return 0;
  if (token === "right" || token === "bottom") return freeSpace;
  if (token.endsWith("%")) return freeSpace * (cssPixels(token) / 100);
  if (token.endsWith("px")) return cssPixels(token);
  return axis === "x" ? freeSpace / 2 : freeSpace / 2;
}

/** Return the visible image-content rect, excluding letterboxing from `contain`. */
export function getDisplayedImageRect(image) {
  const box = image.getBoundingClientRect();
  const style = image.ownerDocument.defaultView.getComputedStyle(image);
  const insetInline = cssPixels(style.borderLeftWidth) + cssPixels(style.borderRightWidth)
    + cssPixels(style.paddingLeft) + cssPixels(style.paddingRight);
  const insetBlock = cssPixels(style.borderTopWidth) + cssPixels(style.borderBottomWidth)
    + cssPixels(style.paddingTop) + cssPixels(style.paddingBottom);
  const left = box.left + cssPixels(style.borderLeftWidth) + cssPixels(style.paddingLeft);
  const top = box.top + cssPixels(style.borderTopWidth) + cssPixels(style.paddingTop);
  const width = Math.max(0, box.width - insetInline);
  const height = Math.max(0, box.height - insetBlock);
  const naturalWidth = Number(image.naturalWidth) || 0;
  const naturalHeight = Number(image.naturalHeight) || 0;
  const fit = style.objectFit || "fill";

  if (!width || !height || !naturalWidth || !naturalHeight) {
    return { left, top, width, height, right: left + width, bottom: top + height };
  }

  let contentWidth = width;
  let contentHeight = height;
  if (fit === "contain" || fit === "scale-down") {
    const scale = Math.min(width / naturalWidth, height / naturalHeight, fit === "scale-down" ? 1 : Infinity);
    contentWidth = naturalWidth * scale;
    contentHeight = naturalHeight * scale;
    const position = (style.objectPosition || "50% 50%").split(/\s+/u);
    const x = positionOffset(position[0], width - contentWidth, "x");
    const y = positionOffset(position[1] ?? "50%", height - contentHeight, "y");
    const contentLeft = left + x;
    const contentTop = top + y;
    return {
      left: contentLeft,
      top: contentTop,
      width: contentWidth,
      height: contentHeight,
      right: contentLeft + contentWidth,
      bottom: contentTop + contentHeight,
    };
  }

  if (fit === "none") {
    contentWidth = naturalWidth;
    contentHeight = naturalHeight;
    const position = (style.objectPosition || "50% 50%").split(/\s+/u);
    const contentLeft = left + positionOffset(position[0], width - contentWidth, "x");
    const contentTop = top + positionOffset(position[1] ?? "50%", height - contentHeight, "y");
    return {
      left: contentLeft,
      top: contentTop,
      width: contentWidth,
      height: contentHeight,
      right: contentLeft + contentWidth,
      bottom: contentTop + contentHeight,
    };
  }

  // `cover` clips the bitmap to the replaced element box, so the visible
  // thumbnail region is the box rather than the uncropped source dimensions.
  return { left, top, width, height, right: left + width, bottom: top + height };
}

export function isRectInViewport(rect, width, height) {
  return rect.width > 0 && rect.height > 0
    && rect.right > 0 && rect.left < width
    && rect.bottom > 0 && rect.top < height;
}
