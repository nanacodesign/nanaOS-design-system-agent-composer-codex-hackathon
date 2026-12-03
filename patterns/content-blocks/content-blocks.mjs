// Content Blocks owns the document-kind vocabulary and native text rendering.
// Rich blocks retain their owning component or pattern's complete public HTML;
// this registry is a presentation contract, not a CMS storage schema.

const definition = (kind, label, content, owner, relationship, element) => Object.freeze({
  kind, label, content, owner, relationship,
  ...(element ? { element } : {}),
});

/** Immutable document-kind definitions shared by renderers and catalogs. */
export const CONTENT_BLOCK_DEFINITIONS = Object.freeze(Object.fromEntries([
  definition("h1", "H1", "text", "typography", "h1", "h1"),
  definition("h2", "H2", "text", "typography", "h2", "h2"),
  definition("h3", "H3", "text", "typography", "h3", "h3"),
  definition("h4", "H4", "text", "typography", "h4", "h4"),
  definition("body", "Body", "text", "typography", "body", "p"),
  definition("caption", "Caption", "text", "typography", "body", "p"),
  definition("bulleted-list", "Bulleted list", "markup", "content-blocks", "block"),
  definition("numbered-list", "Numbered list", "markup", "content-blocks", "block"),
  definition("to-do-list", "To-do list", "markup", "checkbox", "block"),
  definition("collapsible-list", "Collapsible List", "markup", "collapsible", "block"),
  definition("illustrated-list", "Illustrated List", "markup", "content-blocks", "block"),
  definition("code", "Code", "markup", "code", "block"),
  definition("quote", "Quote", "markup", "quote", "block"),
  definition("callout", "Callout", "markup", "callout", "block"),
  definition("table", "Table", "markup", "table", "block"),
  definition("divider", "Divider", "markup", "divider", "block"),
  definition("image", "Image", "markup", "media", "block"),
  definition("video", "Video", "markup", "media", "block"),
  definition("gallery", "Gallery", "markup", "gallery", "block"),
  definition("carousel", "Carousel", "markup", "carousel", "block"),
  definition("card-grid", "Card grid", "markup", "card", "block"),
  definition("diagram", "Diagram", "markup", "diagram", "block"),
  // A row of actions in the flow: one Button Group with wrap.
  definition("button-group", "Button Group", "markup", "button-group", "block"),
  // A call to action closes its section: it opens on the section value and the
  // next section opens on the section value too, not the break.
  definition("subscribe", "Subscribe", "markup", "subscribe", "cta"),
].map((entry) => [entry.kind, entry])));

export const CONTENT_BLOCK_KINDS = Object.freeze(Object.keys(CONTENT_BLOCK_DEFINITIONS));
export const CONTENT_BLOCK_TEXT_KINDS = Object.freeze(CONTENT_BLOCK_KINDS.filter(
  (kind) => kind !== "caption" && CONTENT_BLOCK_DEFINITIONS[kind].content === "text",
));
export const CONTENT_BLOCK_MARKUP_KINDS = Object.freeze(CONTENT_BLOCK_KINDS.filter(
  (kind) => CONTENT_BLOCK_DEFINITIONS[kind].content === "markup",
));
export const CONTENT_BLOCK_SIZES = Object.freeze(["14", "16", "18"]);
export const CONTENT_BLOCK_HEADING_SIZES = Object.freeze(["large", "medium", "small"]);
// Illustrated List columns as picture : words; the first value is the default.
export const CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS = Object.freeze(["1-2", "1-1"]);
// Bulleted and Numbered List sibling opacity percentages; omit to disable.
export const CONTENT_BLOCK_DIM_SIBLINGS = Object.freeze(["50", "30"]);

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

const renderAttributes = (attributes) => Object.entries(attributes)
  .filter(([name, value]) => /^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(name) && value != null && value !== false)
  .map(([name, value]) => value === true || value === "" ? name : `${name}="${escapeHtml(value)}"`)
  .join(" ");

/**
 * Normalize one document block. Native text is plain text; rich markup is
 * trusted, already-authored public HTML and is never parsed or sanitized here.
 * The optional label provides a useful error path for composition renderers.
 */
export function normalizeContentBlock(block, label = "block") {
  if (!block || typeof block !== "object" || Array.isArray(block)) {
    throw new TypeError(`${label} must be an object`);
  }
  const kind = String(block.kind ?? "");
  if (!CONTENT_BLOCK_KINDS.includes(kind)) {
    throw new RangeError(`${label}.kind must be one of: ${CONTENT_BLOCK_KINDS.join(", ")}`);
  }
  const property = CONTENT_BLOCK_DEFINITIONS[kind].content;
  const value = block[property];
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${label}.${property} must be a non-empty ${property === "text" ? "text" : "HTML"} string`);
  }
  const headingSize = block.headingSize;
  if (headingSize !== undefined && (!/^h[1-4]$/.test(kind) || !CONTENT_BLOCK_HEADING_SIZES.includes(headingSize))) {
    throw new RangeError(`${label}.headingSize is only supported for h1-h4 and must be one of: ${CONTENT_BLOCK_HEADING_SIZES.join(", ")}`);
  }
  return Object.freeze({ kind, [property]: value, ...(headingSize ? { headingSize } : {}) });
}

/**
 * Render native text with Content Blocks' shared Typography rules. `size`
 * selects the body-size relationship (14, 16, or 18). An omitted size writes no
 * data-content-size: the block then reads the nearest size context, else its
 * 16 base. `attributes`
 * extends only the native element; canonical class/kind/size hooks always win.
 * Rich blocks return their exact public markup, including their own props,
 * semantics and attributes. Canonical heading kinds match their native element.
 * `headingSize` selects appearance independently without renaming the heading.
 * Content Layout owns any surrounding lane or margin.
 */
export function renderContentBlock(block, { size, attributes = {} } = {}) {
  const normalized = normalizeContentBlock(block);
  const definition = CONTENT_BLOCK_DEFINITIONS[normalized.kind];
  if (definition.content === "markup") return normalized.markup;
  const normalizedSize = size === undefined || size === null || String(size).trim() === ""
    ? undefined
    : CONTENT_BLOCK_SIZES.includes(String(size)) ? String(size) : "16";
  const nativeAttributes = attributes && typeof attributes === "object" && !Array.isArray(attributes)
    ? attributes
    : {};
  const semanticTypographyClass = normalized.kind === "caption" ? "typography-body-14" : "";
  const htmlAttributes = renderAttributes({
    ...nativeAttributes,
    class: ["content-block", semanticTypographyClass, nativeAttributes.class ?? ""].filter(Boolean).join(" "),
    "data-kind": normalized.kind,
    ...(normalizedSize ? { "data-content-size": normalizedSize } : {}),
    ...(normalized.headingSize ? { "data-heading-size": normalized.headingSize } : {}),
  });
  return `<${definition.element} ${htmlAttributes}>${escapeHtml(normalized.text)}</${definition.element}>`;
}
