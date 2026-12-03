import { normalizePatternAppearance, forwardPatternAppearance } from "../pattern-appearance.mjs";
// =============================================================================
// Content Layout Pattern renderer
//
// This module owns the framework-neutral transport shape for a Content Layout
// composition. It deliberately does not know the API of a child component:
// callers pass the public component markup they want to use, and this renderer
// adds only the pattern-owned lane and content-kind hooks around it.
// =============================================================================

import {
  CONTENT_BLOCK_DEFINITIONS,
  CONTENT_BLOCK_KINDS,
  CONTENT_BLOCK_SIZES,
  CONTENT_BLOCK_TEXT_KINDS,
  normalizeContentBlock,
  renderContentBlock,
} from "../content-blocks/content-blocks.mjs";

// Numeric lanes map 1:1 to the --lane-* tokens; `full` is 100% of the
// available pattern width and is never an alias for a fixed number.
export const CONTENT_LAYOUT_LANES = Object.freeze(["600", "720", "800", "1000", "1200", "1600", "2000", "full"]);
export const CONTENT_LAYOUT_TEXT_SIZES = CONTENT_BLOCK_SIZES;
export const CONTENT_LAYOUT_TEXT_KINDS = CONTENT_BLOCK_TEXT_KINDS;
export const CONTENT_LAYOUT_RADII = Object.freeze([
  "0",
  "4",
  "8",
  "12",
  "16",
  "24",
  "32",
]);
export const CONTENT_LAYOUT_LEAF_BLOCK_KINDS = Object.freeze([
  "header",
  ...CONTENT_BLOCK_KINDS,
  "text-composition",
]);
export const CONTENT_LAYOUT_TEXT_SLOTS = Object.freeze(["prose"]);
export const CONTENT_LAYOUT_BLOCK_KINDS = Object.freeze([
  ...CONTENT_LAYOUT_LEAF_BLOCK_KINDS,
  "section",
  "columns",
]);
// A columns block holds two or three columns; more is a table or a grid.
export const CONTENT_LAYOUT_COLUMN_COUNTS = Object.freeze([2, 3]);
// How columns of unequal height sit beside each other: from the top, or centered.
export const CONTENT_LAYOUT_COLUMN_ALIGNMENTS = Object.freeze(["start", "center"]);
const COLUMN_SHARE_PROPERTY = "--content-layout-column-share";

// borderRadius has no default: an omitted value writes no data-border-radius,
// so every block keeps its own radius.
const DEFAULTS = Object.freeze({
  appearance: "neutral",
  size: "16",
  lane: "720",
});

const normalizeEnum = (value, values, fallback) => {
  const normalized = String(value ?? "");
  return values.includes(normalized) ? normalized : fallback;
};

const assertObject = (value, label) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
};

const assertMarkup = (value, label) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${label} must be a non-empty HTML string`);
  }
  return value;
};

const assertSectionId = (value, label) => {
  const id = assertMarkup(value, label).trim();
  if (!/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(id)) {
    throw new TypeError(`${label} must be a stable HTML id`);
  }
  return id;
};

const assertKind = (value, values, label) => {
  const normalized = String(value ?? "");
  if (!values.includes(normalized)) {
    throw new RangeError(
      `${label} must be one of: ${values.join(", ")}`,
    );
  }
  return normalized;
};

const normalizeContentLayoutSlot = (value, kind, label) => {
  if (value == null) return undefined;
  if (kind !== "text-composition") {
    throw new RangeError(`${label}.slot is only supported for text-composition blocks`);
  }
  return assertKind(value, CONTENT_LAYOUT_TEXT_SLOTS, `${label}.slot`);
};

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

const renderAttribute = ([name, value]) => {
  if (value === false || value == null) return "";
  if (value === true || value === "") return name;
  return `${name}="${escapeHtml(value)}"`;
};

const renderAttributes = (attributes = {}) => Object.entries(attributes)
  .filter(([name]) => /^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(name))
  .map(renderAttribute)
  .filter(Boolean)
  .join(" ");

/**
 * Body size coordinates typography and rhythm; lane sets the width of the
 * blocks. borderRadius is optional. When given, the root carries
 * data-border-radius and sets --border-radius-context, which Media, Card,
 * Callout, Table and Diagram paint in place of their own radius. When omitted
 * (or not one of CONTENT_LAYOUT_RADII), it stays undefined and every block
 * keeps its own radius.
 */
export function normalizeContentLayoutConfig(config = {}) {
  const source = config && typeof config === "object" && !Array.isArray(config)
    ? config
    : {};

  return Object.freeze({
    appearance: normalizePatternAppearance(source.appearance),
    size: normalizeEnum(source.size, CONTENT_LAYOUT_TEXT_SIZES, DEFAULTS.size),
    lane: normalizeEnum(source.lane, CONTENT_LAYOUT_LANES, DEFAULTS.lane),
    borderRadius: normalizeEnum(source.borderRadius, CONTENT_LAYOUT_RADII, undefined),
  });
}

/**
 * Normalize one pattern-owned block wrapper.
 *
 * `markup` is intentionally opaque. The caller remains responsible for
 * passing public child markup inside the wrapper. The text-composition kind
 * places an address-backed Text Composition as such a child; with slot prose,
 * a composition rendered with format prose takes the layout's article
 * typography and margins.
 */
const normalizeContentLayoutLeafBlockAt = (block, label) => {
  const source = assertObject(block, label);
  const kind = assertKind(
    source.kind,
    CONTENT_LAYOUT_LEAF_BLOCK_KINDS,
    `${label}.kind`,
  );
  const slot = normalizeContentLayoutSlot(source.slot, kind, label);
  const registered = CONTENT_BLOCK_KINDS.includes(kind)
    ? normalizeContentBlock(source, label)
    : null;
  const nativeText = CONTENT_LAYOUT_TEXT_KINDS.includes(kind) || kind === "caption";
  const content = registered
    ? (nativeText
      ? { text: registered.text, ...(registered.headingSize ? { headingSize: registered.headingSize } : {}) }
      : { markup: registered.markup })
    : { markup: assertMarkup(source.markup, `${label}.markup`) };
  const attributes = source.attributes && typeof source.attributes === "object"
    && !Array.isArray(source.attributes)
    ? { ...source.attributes }
    : {};

  const lane = source.lane;

  return Object.freeze({
    kind,
    ...(slot ? { slot } : {}),
    // An omitted block lane is meaningful: the block inherits the root lane.
    // Explicit values are rendered as data-lane and override that lane.
    ...(lane == null || String(lane).trim() === ""
      ? {}
      : { lane: normalizeEnum(lane, CONTENT_LAYOUT_LANES, DEFAULTS.lane) }),
    ...content,
    attributes: Object.freeze(attributes),
  });
};

export function normalizeContentLayoutLeafBlock(block, index = 0) {
  return normalizeContentLayoutLeafBlockAt(block, `blocks[${index}]`);
}

/**
 * Render a pattern-owned block wrapper around existing public component HTML.
 *
 * The wrapper carries `data-content-kind` for catalogs and authoring tools;
 * it is not a component prop and must not be forwarded to the child host.
 */
export function renderContentLayoutLeafBlock(block, index = 0, { size } = {}) {
  const normalized = normalizeContentLayoutLeafBlock(block, index);
  const classNames = [
    "content-layout__block",
    CONTENT_BLOCK_DEFINITIONS[normalized.kind]?.owner === "media" ? "content-layout__media" : "",
    normalized.slot === "prose" ? "content-layout__block--prose" : "",
    normalized.attributes.class ?? "",
  ].filter(Boolean).join(" ");
  const attributes = {
    ...normalized.attributes,
    class: classNames,
    "data-content-layout-block": "",
    "data-content-kind": normalized.kind,
    ...(normalized.headingSize ? { "data-heading-size": normalized.headingSize } : {}),
    ...(CONTENT_BLOCK_DEFINITIONS[normalized.kind]
      ? { "data-content-flow": CONTENT_BLOCK_DEFINITIONS[normalized.kind].relationship }
      : {}),
    ...(normalized.slot ? { "data-content-layout-slot": normalized.slot } : {}),
    ...(normalized.lane ? { "data-lane": normalized.lane } : {}),
  };

  const markup = CONTENT_BLOCK_KINDS.includes(normalized.kind)
    ? renderContentBlock(normalized, {
      size,
      attributes: {
        class: "content-layout__text",
        "data-content-layout-text": normalized.kind,
      },
    })
    : normalized.markup;

  return `<div ${renderAttributes(attributes)}>${markup}</div>`;
}

/**
 * Normalize one columns block: two or three columns side by side, each a flow
 * of leaf blocks with a share of the width. Columns hold leaf blocks only
 * (never a section or another columns block), so the schema stays one level
 * deep. `share` is a positive number; only the proportions matter and an
 * omitted share is 1. `alignItems` is start (default) or center: center puts
 * a shorter column at the middle of a taller one, as words beside an image.
 */
const normalizeContentLayoutColumnsAt = (block, label) => {
  const source = assertObject(block, label);
  assertKind(source.kind, ["columns"], `${label}.kind`);
  if (!Array.isArray(source.columns) || !CONTENT_LAYOUT_COLUMN_COUNTS.includes(source.columns.length)) {
    throw new RangeError(`${label}.columns must hold ${CONTENT_LAYOUT_COLUMN_COUNTS.join(" or ")} columns`);
  }
  const columns = source.columns.map((column, columnIndex) => {
    const columnLabel = `${label}.columns[${columnIndex}]`;
    const columnSource = assertObject(column, columnLabel);
    const share = columnSource.share == null ? 1 : Number(columnSource.share);
    if (!Number.isFinite(share) || share <= 0) {
      throw new RangeError(`${columnLabel}.share must be a positive number`);
    }
    if (!Array.isArray(columnSource.blocks)) {
      throw new TypeError(`${columnLabel}.blocks must be an array`);
    }
    return Object.freeze({
      share,
      blocks: Object.freeze(columnSource.blocks.map((leaf, leafIndex) =>
        normalizeContentLayoutLeafBlockAt(leaf, `${columnLabel}.blocks[${leafIndex}]`))),
    });
  });
  const attributes = source.attributes && typeof source.attributes === "object"
    && !Array.isArray(source.attributes)
    ? { ...source.attributes }
    : {};
  const lane = source.lane;
  const alignItems = source.alignItems == null
    ? "start"
    : assertKind(source.alignItems, CONTENT_LAYOUT_COLUMN_ALIGNMENTS, `${label}.alignItems`);

  return Object.freeze({
    kind: "columns",
    alignItems,
    ...(lane == null || String(lane).trim() === ""
      ? {}
      : { lane: normalizeEnum(lane, CONTENT_LAYOUT_LANES, DEFAULTS.lane) }),
    columns: Object.freeze(columns),
    attributes: Object.freeze(attributes),
  });
};

export function normalizeContentLayoutColumns(block, index = 0) {
  return normalizeContentLayoutColumnsAt(block, `blocks[${index}]`);
}

const renderNormalizedContentLayoutColumns = (normalized, options = {}) => {
  const attributes = {
    ...normalized.attributes,
    class: ["content-layout__columns", normalized.attributes.class ?? ""].filter(Boolean).join(" "),
    "data-content-layout-columns": "",
    "data-content-kind": "columns",
    "data-content-flow": "block",
    ...(normalized.alignItems === "center" ? { "data-align-items": "center" } : {}),
    ...(normalized.lane ? { "data-lane": normalized.lane } : {}),
  };
  const columns = normalized.columns.map((column) => {
    const leaves = column.blocks
      .map((leaf, leafIndex) => renderContentLayoutLeafBlock(leaf, leafIndex, options))
      .join("\n");
    // One share is the stylesheet's fallback, so only another share is written.
    const share = column.share === 1 ? "" : ` style="${COLUMN_SHARE_PROPERTY}:${column.share}"`;
    return `<div class="content-layout__column"${share}>${leaves ? `\n${leaves}\n` : ""}</div>`;
  }).join("\n");

  return `<div ${renderAttributes(attributes)}>\n${columns}\n</div>`;
};

/**
 * Render a columns block. Reading order is source order: the first column's
 * blocks, then the next column's; a narrow layout stacks them in that order.
 */
export function renderContentLayoutColumns(block, index = 0, options = {}) {
  return renderNormalizedContentLayoutColumns(normalizeContentLayoutColumns(block, index), options);
}

/**
 * Normalize one semantic section. Sections can contain leaf blocks and
 * columns blocks only, so Content Layout cannot drift into a recursive
 * page-builder schema.
 */
export function normalizeContentLayoutSection(section, index = 0) {
  const source = assertObject(section, `blocks[${index}]`);
  assertKind(source.kind, ["section"], `blocks[${index}].kind`);
  const id = assertSectionId(source.id, `blocks[${index}].id`);
  const introMarkup = source.introMarkup == null || String(source.introMarkup).trim() === ""
    ? ""
    : assertMarkup(source.introMarkup, `blocks[${index}].introMarkup`);
  if (!Array.isArray(source.blocks)) {
    throw new TypeError(`blocks[${index}].blocks must be an array`);
  }
  const blocks = source.blocks.map((block, blockIndex) => (block?.kind === "columns"
    ? normalizeContentLayoutColumnsAt(block, `blocks[${index}].blocks[${blockIndex}]`)
    : normalizeContentLayoutLeafBlockAt(block, `blocks[${index}].blocks[${blockIndex}]`)));
  const attributes = source.attributes && typeof source.attributes === "object"
    && !Array.isArray(source.attributes)
    ? { ...source.attributes }
    : {};
  const ariaLabel = typeof attributes["aria-label"] === "string"
    ? attributes["aria-label"].trim()
    : "";
  const ariaLabelledBy = typeof attributes["aria-labelledby"] === "string"
    ? attributes["aria-labelledby"].trim()
    : "";
  if (!ariaLabel && !ariaLabelledBy) {
    throw new TypeError(
      `blocks[${index}].attributes must provide aria-labelledby or aria-label`,
    );
  }

  return Object.freeze({
    kind: "section",
    id,
    introMarkup,
    blocks: Object.freeze(blocks),
    attributes: Object.freeze(attributes),
  });
}

export function renderContentLayoutSection(section, index = 0, options = {}) {
  const normalized = normalizeContentLayoutSection(section, index);
  const attributes = {
    ...normalized.attributes,
    id: normalized.id,
    class: [
      "content-layout__section",
      normalized.attributes.class ?? "",
    ].filter(Boolean).join(" "),
    "data-content-layout-section": "",
    "data-content-kind": "section",
  };
  const children = [
    normalized.introMarkup,
    ...normalized.blocks.map((block, blockIndex) => (block.kind === "columns"
      ? renderNormalizedContentLayoutColumns(block, options)
      : renderContentLayoutLeafBlock(block, blockIndex, options))),
  ].filter(Boolean).join("\n");

  return `<section ${renderAttributes(attributes)}>${children ? `\n${children}\n` : ""}</section>`;
}

export function normalizeContentLayoutBlock(block, index = 0) {
  if (block?.kind === "section") return normalizeContentLayoutSection(block, index);
  if (block?.kind === "columns") return normalizeContentLayoutColumns(block, index);
  return normalizeContentLayoutLeafBlock(block, index);
}

export function renderContentLayoutBlock(block, index = 0, options = {}) {
  if (block?.kind === "section") return renderContentLayoutSection(block, index, options);
  if (block?.kind === "columns") return renderContentLayoutColumns(block, index, options);
  return renderContentLayoutLeafBlock(block, index, options);
}

/** The text size the config requested, or undefined when it is to follow the context. */
export function requestedContentLayoutSize(config) {
  const value = config?.size;
  return value != null && CONTENT_LAYOUT_TEXT_SIZES.includes(String(value)) ? String(value) : undefined;
}

/**
 * Render a Content Layout composition from global axes and block markup.
 *
 * Size is a context: the `n-content-layout` host carries the
 * requested size and the width container; the inner root resolves its size
 * from the host and exports it, so it never carries data-size, and a leaf
 * carries data-content-size only when a size was requested. `host: false`
 * returns the inner root alone, for an element that already is the host.
 */
export function renderContentLayout({ config, blocks = [], attributes = {}, host = true } = {}) {
  const normalized = normalizeContentLayoutConfig(config);
  const requested = requestedContentLayoutSize(config);
  const nodes = Array.isArray(blocks) ? blocks : [];
  const rootAttributes = {
    ...attributes,
    class: ["content-layout", attributes.class ?? ""].filter(Boolean).join(" "),
    "data-lane": normalized.lane,
    // Written only when given: an undefined attribute is not rendered.
    "data-border-radius": normalized.borderRadius,
    "data-appearance": normalized.appearance,
  };
  delete rootAttributes["data-size"];
  const children = nodes
    .map((block, index) => renderContentLayoutBlock(block, index, { size: requested }))
    .join("\n");

  const root = forwardPatternAppearance(`<div ${renderAttributes(rootAttributes)}>${children ? `\n${children}\n` : ""}</div>`, normalized.appearance);
  if (!host) return root;
  return `<n-content-layout${requested ? ` size="${requested}"` : ""}>${root}</n-content-layout>`;
}

/** Return the public axis and hook metadata for catalogs and authoring tools. */
export function getContentLayoutMetadata() {
  return Object.freeze({
    defaults: DEFAULTS,
    textSizes: CONTENT_LAYOUT_TEXT_SIZES,
    lanes: CONTENT_LAYOUT_LANES,
    textKinds: CONTENT_LAYOUT_TEXT_KINDS,
    borderRadii: CONTENT_LAYOUT_RADII,
    appearances: Object.freeze(["neutral", "brand"]),
    blockKinds: CONTENT_LAYOUT_BLOCK_KINDS,
    columnCounts: CONTENT_LAYOUT_COLUMN_COUNTS,
    columnAlignments: CONTENT_LAYOUT_COLUMN_ALIGNMENTS,
    leafBlockKinds: CONTENT_LAYOUT_LEAF_BLOCK_KINDS,
    textSlots: CONTENT_LAYOUT_TEXT_SLOTS,
    public: Object.freeze({
      rootClass: "content-layout",
      appearanceAttribute: "data-appearance",
      textSizeAttribute: "data-size",
      laneAttribute: "data-lane",
      borderRadiusAttribute: "data-border-radius",
      blockAttribute: "data-content-layout-block",
      sectionAttribute: "data-content-layout-section",
      columnsAttribute: "data-content-layout-columns",
      columnsClass: "content-layout__columns",
      columnClass: "content-layout__column",
      columnShareProperty: COLUMN_SHARE_PROPERTY,
      kindAttribute: "data-content-kind",
      slotAttribute: "data-content-layout-slot",
      proseClass: "content-layout__block--prose",
    }),
  });
}
