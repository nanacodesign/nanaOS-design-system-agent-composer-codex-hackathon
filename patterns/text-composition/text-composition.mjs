import {
  TEXT_COMPOSITION_ADDRESS_PATTERN,
  TEXT_COMPOSITION_GAP_VALUES as GAP_VALUES,
  TEXT_COMPOSITION_FOREGROUND_VALUES as FOREGROUND_VALUES,
  TEXT_COMPOSITION_TYPOGRAPHY_ROLES as TYPOGRAPHY_ROLES,
  TEXT_COMPOSITION_COMPONENT_ROLES as COMPONENT_ROLES,
  parseTextCompositionAddress,
  formatTextCompositionAddress,
  deriveTextCompositionAddress,
  normalizeTextCompositionAddressAxes as normalizeAddressAxes,
  normalizeTextCompositionLineSettings as normalizeLineSettings,
  resolveTextCompositionLine,
} from "../../foundations/semantics/typography/text-composition/address.mjs";

export {
  TEXT_COMPOSITION_ADDRESS_PATTERN,
  TEXT_COMPOSITION_SPACING_VALUES,
  TEXT_COMPOSITION_SCALE_VALUES,
  TEXT_COMPOSITION_GAP_VALUES,
  TEXT_COMPOSITION_FOREGROUND_VALUES,
  TEXT_COMPOSITION_TYPOGRAPHY_ROLES,
  TEXT_COMPOSITION_COMPONENT_ROLES,
  parseTextCompositionAddress,
  formatTextCompositionAddress,
  deriveTextCompositionAddress,
} from "../../foundations/semantics/typography/text-composition/address.mjs";

const CATEGORY_VALUES = new Set([
  "display",
  "heading",
  "title",
  "label",
  "body",
  "mono",
  "mixed",
]);

const ELEMENT_VALUES = new Set(["strong", "span"]);
const RENDER_ELEMENT_VALUES = Object.freeze([
  "strong",
  "span",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
]);
const AVATAR_IMAGE_SRC = "/assets/placeholders/avatars/nana.png";
const TAG_SURFACES = Object.freeze(["filled", "outlined"]);
const TAG_EMPHASES = Object.freeze(["base", "dim1", "dim2", "dim3"]);
const TAG_SHAPES = Object.freeze(["round", "rectangle"]);
const BUTTON_SURFACES = Object.freeze(["filled", "outlined", "transparent", "link"]);
const BUTTON_CONTENT_SLOTS = Object.freeze(["label", "start-icon", "end-icon", "icon-only"]);
const COMPONENT_PROP_KEYS = Object.freeze({
  tag: Object.freeze(["count", "surface", "emphasis", "shape", "size", "startIcon", "endIcon"]),
  avatar: Object.freeze(["src", "fallback", "alt", "size", "textRole", "textSize", "textForeground"]),
  icon: Object.freeze(["icon", "size", "fill", "decorative", "label", "textRole", "textSize", "textForeground"]),
  button: Object.freeze(["as", "type", "href", "surface", "shape", "size", "slots", "label", "icon", "startIcon", "endIcon", "destructive", "disabled"]),
  checkbox: Object.freeze(["appearance", "size", "name", "value", "required", "checked", "disabled", "invalid", "label", "description", "textForeground"]),
});
const PROSE_BLOCK_VALUES = Object.freeze(["h2", "h3", "h4", "p", "ol", "ul", "li"]);
const PROSE_INLINE_VALUES = Object.freeze(["a", "strong", "em", "code", "sup"]);
const PROSE_BREAKPOINT_VALUES = Object.freeze(["600", "1200"]);
const PROSE_SPACING_VALUES = Object.freeze([
  "0",
  "1",
  "2",
  "4",
  "6",
  "8",
  "10",
  "12",
  "14",
  "16",
  "20",
  "24",
  "32",
  "36",
  "40",
  "44",
  "48",
  "56",
  "60",
  "64",
  "72",
  "80",
  "96",
  "160",
  "200",
  "320",
  "400",
]);
const PROSE_BOUNDARY_OWNER_VALUES = Object.freeze([
  "content-layout",
  "text-composition",
  "typography",
  "native-html",
  "media",
  "diagram",
  "table",
  "callout",
  "card-grid",
  "quote",
  "code",
]);
const PROSE_FORMAT_VALUES = Object.freeze(["stack", "prose"]);
export const TEXT_COMPOSITION_FORMAT_VALUES = PROSE_FORMAT_VALUES;

const ADDRESS_COPY = Object.freeze({
  display: "Clear systems, thoughtfully composed",
  headline: "A clear hierarchy",
  title: "Shared structure",
  body: "Supporting copy brings the idea into focus.",
  label: "Recommended",
  mono: "npm run build",
  tag: "Reusable",
  avatar: "N",
  icon: "auto_awesome",
  button: "Continue",
  checkbox: "Receive updates",
});

const categoryForAddress = (parsed) => {
  const roles = new Set(parsed.slots.map(({ role }) => role));
  if (roles.has("display")) return "display";
  if (roles.has("headline")) return "heading";
  if (roles.size === 1 && roles.has("body")) return "body";
  if (roles.size === 1 && roles.has("mono")) return "mono";
  if (roles.has("title")) return "title";
  return "mixed";
};

const addressSlotId = (role, counts) => {
  const next = (counts.get(role) ?? 0) + 1;
  counts.set(role, next);
  if (role === "tag") return next === 1 ? "tag-row" : `tag-row-${next}`;
  if (role === "title" && next > 1) return `title-${next}`;
  return next === 1 ? role : `${role}-${next}`;
};

/**
 * Materialize an address for a renderer or agent without creating a registry
 * identity or a framework-specific component.
 */
export function createTextCompositionRecordFromAddress(address, options = {}) {
  const parsed = parseTextCompositionAddress(address);
  const counts = new Map();
  const slots = parsed.slots.map(({ role, size, scale, groupGap, foreground, line }) => {
    const id = addressSlotId(role, counts);
    const component = COMPONENT_ROLES[role];
    return {
      id,
      line,
      kind: component ? "component" : "typography",
      role,
      ...(scale ? { scale } : { size }),
      ...(groupGap ? { groupGap } : {}),
      contentKey: id,
      ...(component
        ? role === "tag"
          ? {
            props: {
              count: "1",
              surface: "filled",
              emphasis: "dim1",
              shape: "round",
              size,
              startIcon: "none",
              endIcon: "none",
            },
          }
          : {}
        : {
          element: ["display", "headline", "title"].includes(role) ? "strong" : "span",
          foreground,
        }),
    };
  });
  const category = options.category ?? categoryForAddress(parsed);
  const copy = Object.fromEntries(slots.map((slot) => [
    slot.contentKey,
    ADDRESS_COPY[slot.role] ?? slot.role,
  ]));
  const hasLineSettings = parsed.lineSettings.some((line) => Object.keys(line).length > 0);
  return {
    id: parsed.id,
    name: options.name ?? parsed.id,
    ...(options.description ? { description: options.description } : {}),
    category,
    purpose: options.purpose ?? ["reusable semantic shape"],
    gap: parsed.gap,
    slots,
    ...(hasLineSettings ? { lines: parsed.lineSettings } : {}),
    copy: { ...copy, ...(options.copy ?? {}) },
    keywords: options.keywords ?? [...new Set([parsed.id, category, ...slots.map((slot) => slot.role)])],
  };
}

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const assertString = (value, label) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${label} must be a non-empty string`);
  }
  return value;
};

const assertOneOf = (value, values, label) => {
  if (!values.includes(value)) {
    throw new RangeError(`${label} must be one of: ${values.join(", ")}`);
  }
  return value;
};

const normalizeForeground = (value) => {
  const foreground = value == null || value === "" ? "default" : String(value);
  return assertOneOf(foreground, [...FOREGROUND_VALUES], "foreground");
};

const titleCase = (value) => String(value ?? "")
  .split("-")
  .map((part) => part ? `${part[0].toUpperCase()}${part.slice(1)}` : "")
  .join(" ");

const normalizeBoolean = (value, fallback) => {
  if (value == null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new TypeError("component property must be a boolean");
};

const normalizeComponentSize = (value, slotSize, label) => {
  const size = value == null || value === "" ? slotSize : String(value);
  if (size !== slotSize) {
    throw new Error(`${label} must match the component slot size ${slotSize}`);
  }
  return size;
};

const normalizeAdjacentTypography = (props, index, component) => {
  const role = String(props.textRole ?? "label");
  const size = String(props.textSize ?? "14");
  const foreground = normalizeForeground(props.textForeground);
  typographyUtilityFor(role, size);
  return Object.freeze({
    role,
    size,
    foreground,
    utility: typographyUtilityFor(role, size),
    component,
  });
};

const assertKnownComponentProps = (role, props, index) => {
  const known = new Set(COMPONENT_PROP_KEYS[role]);
  Object.keys(props).forEach((key) => {
    if (!known.has(key)) {
      throw new Error(`slots[${index}].props.${key} is not supported for ${role}`);
    }
  });
};

const normalizeComponentProps = (role, rawProps, slotSize, index) => {
  if (rawProps == null) {
    if (role !== "button" && role !== "checkbox") return null;
    rawProps = {};
  }
  if (!rawProps || typeof rawProps !== "object" || Array.isArray(rawProps)) {
    throw new TypeError(`slots[${index}].props must be an object`);
  }
  assertKnownComponentProps(role, rawProps, index);

  if (role === "checkbox") {
    const label = `slots[${index}].props`;
    return Object.freeze({
      appearance: assertOneOf(String(rawProps.appearance ?? "neutral"), ["neutral", "brand"], `${label}.appearance`),
      size: normalizeComponentSize(rawProps.size, slotSize, `${label}.size`),
      name: String(rawProps.name ?? ""),
      value: String(rawProps.value ?? "on"),
      required: normalizeBoolean(rawProps.required, false),
      checked: normalizeBoolean(rawProps.checked, false),
      disabled: normalizeBoolean(rawProps.disabled, false),
      invalid: normalizeBoolean(rawProps.invalid, false),
      label: String(rawProps.label ?? ""),
      description: String(rawProps.description ?? ""),
      textForeground: normalizeForeground(rawProps.textForeground),
    });
  }

  if (role === "button") {
    const label = `slots[${index}].props`;
    const as = assertOneOf(String(rawProps.as ?? "button"), ["button", "a"], `${label}.as`);
    const surface = assertOneOf(String(rawProps.surface ?? "filled"), [...BUTTON_SURFACES], `${label}.surface`);
    const destructive = normalizeBoolean(rawProps.destructive, false);
    const href = String(rawProps.href ?? "");
    if (as === "a" && !href.trim()) throw new Error(`${label}.href is required when as=a`);
    if (surface === "link" && as !== "a") throw new Error(`${label}.surface=link requires as=a and href`);
    if (surface === "link" && destructive) throw new Error(`${label}.surface=link cannot be destructive`);

    const incoming = String(rawProps.slots ?? "label").trim().split(/[\s,]+/).filter(Boolean);
    if (!incoming.length) incoming.push("label");
    incoming.forEach((slot) => assertOneOf(slot, [...BUTTON_CONTENT_SLOTS], `${label}.slots`));
    const selected = new Set(incoming);
    if (selected.has("icon-only") && selected.size > 1) {
      throw new RangeError(`${label}.slots icon-only must be used alone`);
    }
    if (!selected.has("label") && selected.size > 1) {
      selected.clear();
      selected.add(incoming.at(-1));
    }
    return Object.freeze({
      as,
      type: assertOneOf(String(rawProps.type ?? "button"), ["button", "submit", "reset"], `${label}.type`),
      href,
      surface,
      shape: assertOneOf(String(rawProps.shape ?? "round"), ["rectangle", "round"], `${label}.shape`),
      size: normalizeComponentSize(rawProps.size, slotSize, `${label}.size`),
      slots: BUTTON_CONTENT_SLOTS.filter((slot) => selected.has(slot)).join(" "),
      label: String(rawProps.label ?? ""),
      icon: String(rawProps.icon ?? ""),
      startIcon: String(rawProps.startIcon ?? ""),
      endIcon: String(rawProps.endIcon ?? ""),
      destructive,
      disabled: normalizeBoolean(rawProps.disabled, false),
    });
  }

  if (role === "tag") {
    const count = Number.parseInt(String(rawProps.count ?? "1"), 10);
    if (!Number.isInteger(count) || count < 1 || count > 3) {
      throw new RangeError(`slots[${index}].props.count must be between 1 and 3`);
    }
    return Object.freeze({
      count: String(count),
      surface: assertOneOf(String(rawProps.surface ?? "filled"), [...TAG_SURFACES], `slots[${index}].props.surface`),
      emphasis: assertOneOf(String(rawProps.emphasis ?? "dim1"), [...TAG_EMPHASES], `slots[${index}].props.emphasis`),
      shape: assertOneOf(String(rawProps.shape ?? "round"), [...TAG_SHAPES], `slots[${index}].props.shape`),
      size: normalizeComponentSize(rawProps.size, slotSize, `slots[${index}].props.size`),
      startIcon: String(rawProps.startIcon ?? "none"),
      endIcon: String(rawProps.endIcon ?? "none"),
    });
  }

  if (role === "avatar") {
    const text = normalizeAdjacentTypography(rawProps, index, "avatar");
    return Object.freeze({
      size: normalizeComponentSize(rawProps.size, slotSize, `slots[${index}].props.size`),
      src: String(rawProps.src ?? AVATAR_IMAGE_SRC),
      fallback: String(rawProps.fallback ?? "N"),
      alt: String(rawProps.alt ?? "Nana"),
      textRole: text.role,
      textSize: text.size,
      textForeground: text.foreground,
    });
  }

  const text = normalizeAdjacentTypography(rawProps, index, "icon");
  const decorative = normalizeBoolean(rawProps.decorative, true);
  const label = String(rawProps.label ?? "");
  if (!decorative && label.trim() === "") {
    throw new Error(`slots[${index}].props.label is required for a non-decorative icon`);
  }
  return Object.freeze({
    icon: String(rawProps.icon ?? "check"),
    size: normalizeComponentSize(rawProps.size, slotSize, `slots[${index}].props.size`),
    fill: normalizeBoolean(rawProps.fill, false),
    decorative,
    label,
    textRole: text.role,
    textSize: text.size,
    textForeground: text.foreground,
  });
};

const typographyUtilityFor = (role, size) => {
  const roleDefinition = TYPOGRAPHY_ROLES[role];
  if (!roleDefinition) {
    throw new RangeError(`slot.role must be one of: ${Object.keys(TYPOGRAPHY_ROLES).join(", ")}`);
  }
  assertOneOf(size, roleDefinition.sizes, `slot.size for ${role}`);
  return `typography-${role}-${size}`;
};

const assertObject = (value, label) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
};

const assertKnownKeys = (value, keys, label) => {
  const allowed = new Set(keys);
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (unknown.length) {
    throw new Error(`${label} has unsupported keys: ${unknown.join(", ")}`);
  }
};

const assertRequiredKeys = (value, keys, label) => {
  const missing = keys.filter((key) => !hasOwn(value, key));
  if (missing.length) {
    throw new TypeError(`${label} is missing required keys: ${missing.join(", ")}`);
  }
};

const assertInteger = (value, label, minimum = 0) => {
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(`${label} must be an integer >= ${minimum}`);
  }
  return value;
};

const assertNumber = (value, label, minimum = 0) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum) {
    throw new RangeError(`${label} must be a finite number >= ${minimum}`);
  }
  return value;
};

const normalizeProseTypography = (value, label) => {
  const typography = assertObject(value, label);
  assertKnownKeys(typography, ["role", "size", "utility"], label);
  assertRequiredKeys(typography, ["role", "size"], label);
  const role = assertString(typography.role, `${label}.role`);
  const size = assertString(String(typography.size), `${label}.size`);
  const utility = typographyUtilityFor(role, size);
  if (hasOwn(typography, "utility") && typography.utility !== utility) {
    throw new Error(`${label}.utility must equal ${utility}`);
  }
  return Object.freeze({
    role,
    size,
    utility,
  });
};

const normalizeProseMargin = (value, label) => {
  const margin = assertObject(value, label);
  assertKnownKeys(margin, ["blockStart", "blockEnd", "tokens"], label);
  assertRequiredKeys(margin, ["blockStart", "blockEnd"], label);
  const blockStart = assertOneOf(String(margin.blockStart), [...PROSE_SPACING_VALUES], `${label}.blockStart`);
  const blockEnd = assertOneOf(String(margin.blockEnd), [...PROSE_SPACING_VALUES], `${label}.blockEnd`);
  const tokens = {
    blockStart: `--spacing-${blockStart}`,
    blockEnd: `--spacing-${blockEnd}`,
  };
  if (hasOwn(margin, "tokens")) {
    const suppliedTokens = assertObject(margin.tokens, `${label}.tokens`);
    assertKnownKeys(suppliedTokens, ["blockStart", "blockEnd"], `${label}.tokens`);
    assertRequiredKeys(suppliedTokens, ["blockStart", "blockEnd"], `${label}.tokens`);
    if (suppliedTokens.blockStart !== tokens.blockStart || suppliedTokens.blockEnd !== tokens.blockEnd) {
      throw new Error(`${label}.tokens must match its spacing values`);
    }
  }
  return Object.freeze({
    blockStart,
    blockEnd,
    tokens: Object.freeze(tokens),
  });
};

const normalizeProseBlock = (value, blockName) => {
  const label = `prose.blocks.${blockName}`;
  const block = assertObject(value, label);
  assertKnownKeys(block, ["typography", "foreground", "margin", "listStyleType"], label);
  assertRequiredKeys(block, ["typography", "foreground", "margin"], label);
  const normalized = {
    typography: normalizeProseTypography(block.typography, `${label}.typography`),
    foreground: normalizeForeground(block.foreground),
    margin: normalizeProseMargin(block.margin, `${label}.margin`),
  };
  if (["ol", "ul"].includes(blockName)) {
    assertRequiredKeys(block, ["listStyleType"], label);
    normalized.listStyleType = assertOneOf(
      String(block.listStyleType),
      [blockName === "ol" ? "decimal" : "disc"],
      `${label}.listStyleType`,
    );
  } else if (hasOwn(block, "listStyleType")) {
    throw new Error(`${label} list-only properties are only supported for ol and ul`);
  }
  return Object.freeze(normalized);
};

const normalizeProseBlocks = (value) => {
  const blocks = assertObject(value, "prose.blocks");
  assertKnownKeys(blocks, [...PROSE_BLOCK_VALUES], "prose.blocks");
  assertRequiredKeys(blocks, [...PROSE_BLOCK_VALUES], "prose.blocks");
  return Object.freeze(Object.fromEntries(
    PROSE_BLOCK_VALUES.map((blockName) => [blockName, normalizeProseBlock(blocks[blockName], blockName)]),
  ));
};

const normalizeProseInline = (value) => {
  const inline = assertObject(value, "prose.inline");
  assertKnownKeys(inline, [...PROSE_INLINE_VALUES], "prose.inline");
  assertRequiredKeys(inline, [...PROSE_INLINE_VALUES], "prose.inline");

  const link = assertObject(inline.a, "prose.inline.a");
  assertKnownKeys(link, ["foreground", "hoverForeground", "textDecoration", "textDecorationThickness", "textUnderlineOffset", "textDecorationSkipInk", "motion"], "prose.inline.a");
  assertRequiredKeys(link, ["foreground", "hoverForeground", "textDecoration", "textDecorationThickness", "textUnderlineOffset", "textDecorationSkipInk", "motion"], "prose.inline.a");
  const normalizedLink = Object.freeze({
    foreground: assertOneOf(String(link.foreground), ["action-link"], "prose.inline.a.foreground"),
    hoverForeground: assertOneOf(String(link.hoverForeground), ["action-link-hover"], "prose.inline.a.hoverForeground"),
    textDecoration: assertOneOf(String(link.textDecoration), ["underline"], "prose.inline.a.textDecoration"),
    textDecorationThickness: assertOneOf(String(link.textDecorationThickness), ["0.08em"], "prose.inline.a.textDecorationThickness"),
    textUnderlineOffset: assertOneOf(String(link.textUnderlineOffset), ["0.18em"], "prose.inline.a.textUnderlineOffset"),
    textDecorationSkipInk: assertOneOf(String(link.textDecorationSkipInk), ["none"], "prose.inline.a.textDecorationSkipInk"),
    motion: assertOneOf(String(link.motion), ["enter-150"], "prose.inline.a.motion"),
  });

  const strong = assertObject(inline.strong, "prose.inline.strong");
  assertKnownKeys(strong, ["fontWeight"], "prose.inline.strong");
  assertRequiredKeys(strong, ["fontWeight"], "prose.inline.strong");
  const normalizedStrong = Object.freeze({
    fontWeight: assertOneOf(String(strong.fontWeight), ["600"], "prose.inline.strong.fontWeight"),
  });

  const em = assertObject(inline.em, "prose.inline.em");
  assertKnownKeys(em, ["fontStyle"], "prose.inline.em");
  assertRequiredKeys(em, ["fontStyle"], "prose.inline.em");
  const normalizedEm = Object.freeze({
    fontStyle: assertOneOf(String(em.fontStyle), ["italic"], "prose.inline.em.fontStyle"),
  });

  const code = assertObject(inline.code, "prose.inline.code");
  assertKnownKeys(code, ["typography"], "prose.inline.code");
  assertRequiredKeys(code, ["typography"], "prose.inline.code");
  const normalizedCodeTypography = normalizeProseTypography(code.typography, "prose.inline.code.typography");
  if (normalizedCodeTypography.role !== "mono" || normalizedCodeTypography.size !== "14") {
    throw new RangeError("prose.inline.code.typography must be mono-14");
  }

  const sup = assertObject(inline.sup, "prose.inline.sup");
  assertKnownKeys(sup, ["typography", "foreground"], "prose.inline.sup");
  assertRequiredKeys(sup, ["typography", "foreground"], "prose.inline.sup");
  const normalizedSupTypography = normalizeProseTypography(sup.typography, "prose.inline.sup.typography");
  if (normalizedSupTypography.role !== "label" || normalizedSupTypography.size !== "14") {
    throw new RangeError("prose.inline.sup.typography must be label-14");
  }
  const normalizedSup = Object.freeze({
    typography: normalizedSupTypography,
    foreground: assertOneOf(String(sup.foreground), ["dim1"], "prose.inline.sup.foreground"),
  });

  return Object.freeze({
    a: normalizedLink,
    strong: normalizedStrong,
    em: normalizedEm,
    code: Object.freeze({ typography: normalizedCodeTypography }),
    sup: normalizedSup,
  });
};

const normalizeProseOverrideBlock = (value, label) => {
  const block = assertObject(value, label);
  assertKnownKeys(block, ["typography", "margin"], label);
  if (!hasOwn(block, "typography") && !hasOwn(block, "margin")) {
    throw new TypeError(`${label} must define typography or margin`);
  }
  return Object.freeze({
    ...(hasOwn(block, "typography") ? { typography: normalizeProseTypography(block.typography, `${label}.typography`) } : {}),
    ...(hasOwn(block, "margin") ? { margin: normalizeProseMargin(block.margin, `${label}.margin`) } : {}),
  });
};

const normalizeProseOverride = (value, name) => {
  const label = `prose.responsive.${name}`;
  const override = assertObject(value, label);
  assertKnownKeys(override, ["breakpoint", "blocks"], label);
  assertRequiredKeys(override, ["breakpoint", "blocks"], label);
  const breakpoint = assertOneOf(String(override.breakpoint), [...PROSE_BREAKPOINT_VALUES], `${label}.breakpoint`);
  const blocks = assertObject(override.blocks, `${label}.blocks`);
  assertKnownKeys(blocks, ["h2", "h3", "h4"], `${label}.blocks`);
  assertRequiredKeys(blocks, ["h2", "h3", "h4"], `${label}.blocks`);
  return Object.freeze({
    breakpoint,
    blocks: Object.freeze(Object.fromEntries(
      ["h2", "h3", "h4"].map((blockName) => [
        blockName,
        normalizeProseOverrideBlock(blocks[blockName], `${label}.blocks.${blockName}`),
      ]),
    )),
  });
};

const normalizeProseBoundary = (value) => {
  const boundary = assertObject(value, "prose.componentBoundary");
  const keys = ["measure", "residual", "flow", "typography", "footnote", "list", "link", "media", "diagram", "table", "callout", "cardGrid", "quote", "code"];
  assertKnownKeys(boundary, keys, "prose.componentBoundary");
  assertRequiredKeys(boundary, keys, "prose.componentBoundary");
  return Object.freeze(Object.fromEntries(
    keys.map((key) => [
      key,
      assertOneOf(String(boundary[key]), [...PROSE_BOUNDARY_OWNER_VALUES], `prose.componentBoundary.${key}`),
    ]),
  ));
};

const normalizeProseSource = (value, index) => {
  const label = `prose.evidence.sources[${index}]`;
  const source = assertObject(value, label);
  assertKnownKeys(source, ["id", "url"], label);
  assertRequiredKeys(source, ["id", "url"], label);
  const id = assertString(source.id, `${label}.id`);
  const url = assertString(source.url, `${label}.url`);
  if (!/^https:\/\/[^\s]+$/.test(url)) throw new RangeError(`${label}.url must be an https URL`);
  return Object.freeze({ id, url });
};

const normalizeProseViewport = (value, index, source) => {
  const label = `prose.evidence.viewports.${source}[${index}]`;
  const viewport = assertObject(value, label);
  const keys = ["source", "viewportPx", "body", "reading", "residualPx", "pageWrapper", "firstFigure"];
  assertKnownKeys(viewport, keys, label);
  assertRequiredKeys(viewport, ["source", "viewportPx", "body", "reading", "residualPx"], label);
  const normalizeBox = (valueForBox, boxLabel) => {
    const box = assertObject(valueForBox, boxLabel);
    assertKnownKeys(box, ["xPx", "widthPx"], boxLabel);
    assertRequiredKeys(box, ["xPx", "widthPx"], boxLabel);
    return Object.freeze({
      xPx: assertInteger(box.xPx, `${boxLabel}.xPx`),
      widthPx: assertInteger(box.widthPx, `${boxLabel}.widthPx`, 1),
    });
  };
  const normalized = {
    source: assertString(viewport.source, `${label}.source`),
    viewportPx: assertInteger(viewport.viewportPx, `${label}.viewportPx`, 1),
    body: normalizeBox(viewport.body, `${label}.body`),
    reading: normalizeBox(viewport.reading, `${label}.reading`),
    residualPx: assertInteger(viewport.residualPx, `${label}.residualPx`),
  };
  if (hasOwn(viewport, "pageWrapper")) {
    const pageWrapper = assertObject(viewport.pageWrapper, `${label}.pageWrapper`);
    assertKnownKeys(pageWrapper, ["xPx", "widthPx", "paddingInlinePx"], `${label}.pageWrapper`);
    assertRequiredKeys(pageWrapper, ["xPx", "widthPx", "paddingInlinePx"], `${label}.pageWrapper`);
    normalized.pageWrapper = Object.freeze({
      xPx: assertInteger(pageWrapper.xPx, `${label}.pageWrapper.xPx`),
      widthPx: assertInteger(pageWrapper.widthPx, `${label}.pageWrapper.widthPx`, 1),
      paddingInlinePx: assertInteger(pageWrapper.paddingInlinePx, `${label}.pageWrapper.paddingInlinePx`),
    });
  }
  if (hasOwn(viewport, "firstFigure")) {
    normalized.firstFigure = normalizeBox(viewport.firstFigure, `${label}.firstFigure`);
  }
  return Object.freeze(normalized);
};

const normalizeProseEvidence = (value) => {
  const evidence = assertObject(value, "prose.evidence");
  const keys = ["measuredOn", "sources", "referenceMeasurePx", "body", "viewports", "headingResponsive", "rhythm", "observations"];
  assertKnownKeys(evidence, keys, "prose.evidence");
  assertRequiredKeys(evidence, keys, "prose.evidence");
  const measuredOn = assertString(evidence.measuredOn, "prose.evidence.measuredOn");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(measuredOn)) throw new RangeError("prose.evidence.measuredOn must be an ISO date");
  if (!Array.isArray(evidence.sources) || evidence.sources.length < 1) {
    throw new TypeError("prose.evidence.sources must contain at least one source");
  }
  const sources = evidence.sources.map(normalizeProseSource);
  const referenceMeasurePx = assertInteger(evidence.referenceMeasurePx, "prose.evidence.referenceMeasurePx", 1);

  const body = assertObject(evidence.body, "prose.evidence.body");
  assertKnownKeys(body, ["fontSizePx", "lineHeight", "lineHeightPx"], "prose.evidence.body");
  assertRequiredKeys(body, ["fontSizePx", "lineHeight", "lineHeightPx"], "prose.evidence.body");
  const normalizedBody = Object.freeze({
    fontSizePx: assertNumber(body.fontSizePx, "prose.evidence.body.fontSizePx"),
    lineHeight: assertString(body.lineHeight, "prose.evidence.body.lineHeight"),
    lineHeightPx: assertNumber(body.lineHeightPx, "prose.evidence.body.lineHeightPx"),
  });
  if (!Array.isArray(evidence.viewports) || evidence.viewports.length < 1) {
    throw new TypeError("prose.evidence.viewports must contain at least one measured sample");
  }
  const viewports = Object.freeze(evidence.viewports.map((sample, index) => normalizeProseViewport(sample, index, "sample")));

  const headingResponsive = assertObject(evidence.headingResponsive, "prose.evidence.headingResponsive");
  assertKnownKeys(headingResponsive, ["breakpointPx", "compact", "wide"], "prose.evidence.headingResponsive");
  assertRequiredKeys(headingResponsive, ["breakpointPx", "compact", "wide"], "prose.evidence.headingResponsive");
  const breakpointPx = assertInteger(headingResponsive.breakpointPx, "prose.evidence.headingResponsive.breakpointPx", 1);
  const normalizeHeadingSet = (value, name) => {
    const headingSet = assertObject(value, `prose.evidence.headingResponsive.${name}`);
    const fontKeys = ["h2FontSizePx", "h3FontSizePx", "h4FontSizePx"];
    const lineHeightKeys = ["h2LineHeightPx", "h3LineHeightPx", "h4LineHeightPx"];
    const headingKeys = [...fontKeys, ...lineHeightKeys];
    assertKnownKeys(headingSet, headingKeys, `prose.evidence.headingResponsive.${name}`);
    assertRequiredKeys(headingSet, headingKeys, `prose.evidence.headingResponsive.${name}`);
    const normalized = Object.fromEntries(fontKeys.map((key) => [
      key,
      assertInteger(headingSet[key], `prose.evidence.headingResponsive.${name}.${key}`, 1),
    ]).concat(lineHeightKeys.map((key) => [
      key,
      assertNumber(headingSet[key], `prose.evidence.headingResponsive.${name}.${key}`, 0),
    ])));
    return Object.freeze(normalized);
  };
  const normalizedHeadingResponsive = Object.freeze({
    breakpointPx,
    compact: normalizeHeadingSet(headingResponsive.compact, "compact"),
    wide: normalizeHeadingSet(headingResponsive.wide, "wide"),
  });

  const rhythm = assertObject(evidence.rhythm, "prose.evidence.rhythm");
  const rhythmKeys = ["headings", "postText", "list", "link", "sup"];
  assertKnownKeys(rhythm, rhythmKeys, "prose.evidence.rhythm");
  assertRequiredKeys(rhythm, rhythmKeys, "prose.evidence.rhythm");
  const headings = assertObject(rhythm.headings, "prose.evidence.rhythm.headings");
  assertKnownKeys(headings, ["h2", "h3", "h4"], "prose.evidence.rhythm.headings");
  assertRequiredKeys(headings, ["h2", "h3", "h4"], "prose.evidence.rhythm.headings");
  const normalizedHeadingMargins = Object.freeze(Object.fromEntries(
    ["h2", "h3", "h4"].map((name) => {
    const valueForHeading = assertObject(headings[name], `prose.evidence.rhythm.headings.${name}`);
    assertKnownKeys(valueForHeading, ["marginBlockStartPx", "marginBlockEndPx"], `prose.evidence.rhythm.headings.${name}`);
    assertRequiredKeys(valueForHeading, ["marginBlockStartPx", "marginBlockEndPx"], `prose.evidence.rhythm.headings.${name}`);
    return [name, Object.freeze({
      marginBlockStartPx: assertInteger(valueForHeading.marginBlockStartPx, `prose.evidence.rhythm.headings.${name}.marginBlockStartPx`),
      marginBlockEndPx: assertInteger(valueForHeading.marginBlockEndPx, `prose.evidence.rhythm.headings.${name}.marginBlockEndPx`),
    })];
  }),
  ));

  const postText = assertObject(rhythm.postText, "prose.evidence.rhythm.postText");
  assertKnownKeys(postText, ["firstMarginBlockStartPx", "marginBlockEndPx", "adjacentMarginBlockStartPx", "marginsCollapse"], "prose.evidence.rhythm.postText");
  assertRequiredKeys(postText, ["firstMarginBlockStartPx", "marginBlockEndPx", "adjacentMarginBlockStartPx", "marginsCollapse"], "prose.evidence.rhythm.postText");
  const normalizedPostText = Object.freeze({
    firstMarginBlockStartPx: assertInteger(postText.firstMarginBlockStartPx, "prose.evidence.rhythm.postText.firstMarginBlockStartPx"),
    marginBlockEndPx: assertInteger(postText.marginBlockEndPx, "prose.evidence.rhythm.postText.marginBlockEndPx"),
    adjacentMarginBlockStartPx: assertInteger(postText.adjacentMarginBlockStartPx, "prose.evidence.rhythm.postText.adjacentMarginBlockStartPx"),
    marginsCollapse: postText.marginsCollapse,
  });
  if (typeof postText.marginsCollapse !== "boolean") {
    throw new TypeError("prose.evidence.rhythm.postText.marginsCollapse must be a boolean");
  }

  const list = assertObject(rhythm.list, "prose.evidence.rhythm.list");
  assertKnownKeys(list, ["marginBlockStartPx", "marginBlockEndPx", "itemMarginBlockEndPx", "indent", "markerInheritsBody"], "prose.evidence.rhythm.list");
  assertRequiredKeys(list, ["marginBlockStartPx", "marginBlockEndPx", "itemMarginBlockEndPx", "indent", "markerInheritsBody"], "prose.evidence.rhythm.list");
  const normalizedList = Object.freeze({
    marginBlockStartPx: assertInteger(list.marginBlockStartPx, "prose.evidence.rhythm.list.marginBlockStartPx"),
    marginBlockEndPx: assertInteger(list.marginBlockEndPx, "prose.evidence.rhythm.list.marginBlockEndPx"),
    itemMarginBlockEndPx: assertInteger(list.itemMarginBlockEndPx, "prose.evidence.rhythm.list.itemMarginBlockEndPx"),
    indent: assertString(list.indent, "prose.evidence.rhythm.list.indent"),
    markerInheritsBody: list.markerInheritsBody,
  });
  if (typeof list.markerInheritsBody !== "boolean" || !/^\d+ch$/.test(normalizedList.indent)) {
    throw new TypeError("prose.evidence.rhythm.list must use a character-relative indent and boolean marker inheritance");
  }

  const link = assertObject(rhythm.link, "prose.evidence.rhythm.link");
  const linkKeys = ["foreground", "hoverForeground", "underline", "thickness", "offset", "skipInk", "transition"];
  assertKnownKeys(link, linkKeys, "prose.evidence.rhythm.link");
  assertRequiredKeys(link, linkKeys, "prose.evidence.rhythm.link");
  const normalizedLink = Object.freeze({
    foreground: assertString(link.foreground, "prose.evidence.rhythm.link.foreground"),
    hoverForeground: assertString(link.hoverForeground, "prose.evidence.rhythm.link.hoverForeground"),
    underline: link.underline,
    thickness: assertString(link.thickness, "prose.evidence.rhythm.link.thickness"),
    offset: assertString(link.offset, "prose.evidence.rhythm.link.offset"),
    skipInk: assertString(link.skipInk, "prose.evidence.rhythm.link.skipInk"),
    transition: assertString(link.transition, "prose.evidence.rhythm.link.transition"),
  });
  if (typeof link.underline !== "boolean") {
    throw new TypeError("prose.evidence.rhythm.link.underline must be a boolean");
  }

  const sup = assertObject(rhythm.sup, "prose.evidence.rhythm.sup");
  const supKeys = ["fontSizePx", "lineHeightPx", "trackingPx", "foreground", "decoration"];
  assertKnownKeys(sup, supKeys, "prose.evidence.rhythm.sup");
  assertRequiredKeys(sup, supKeys, "prose.evidence.rhythm.sup");
  const normalizedSup = Object.freeze({
    fontSizePx: assertNumber(sup.fontSizePx, "prose.evidence.rhythm.sup.fontSizePx"),
    lineHeightPx: assertNumber(sup.lineHeightPx, "prose.evidence.rhythm.sup.lineHeightPx"),
    trackingPx: assertNumber(sup.trackingPx, "prose.evidence.rhythm.sup.trackingPx"),
    foreground: assertString(sup.foreground, "prose.evidence.rhythm.sup.foreground"),
    decoration: assertString(sup.decoration, "prose.evidence.rhythm.sup.decoration"),
  });

  const observations = assertObject(evidence.observations, "prose.evidence.observations");
  const observationKeys = ["summary", "footnote", "componentOwned"];
  assertKnownKeys(observations, observationKeys, "prose.evidence.observations");
  assertRequiredKeys(observations, observationKeys, "prose.evidence.observations");
  const normalizedObservations = Object.freeze(Object.fromEntries(
    observationKeys.map((key) => [key, assertString(observations[key], `prose.evidence.observations.${key}`)]),
  ));

  return Object.freeze({
    measuredOn,
    sources: Object.freeze(sources),
    referenceMeasurePx,
    body: normalizedBody,
    viewports: Object.freeze(viewports),
    headingResponsive: normalizedHeadingResponsive,
    rhythm: Object.freeze({
      headings: normalizedHeadingMargins,
      postText: normalizedPostText,
      list: normalizedList,
      link: normalizedLink,
      sup: normalizedSup,
    }),
    observations: normalizedObservations,
  });
};

const normalizeProsePostText = (value) => {
  const postText = assertObject(value, "prose.postText");
  assertKnownKeys(postText, ["elements", "adjacentMarginBlockStart", "token"], "prose.postText");
  assertRequiredKeys(postText, ["elements", "adjacentMarginBlockStart"], "prose.postText");
  if (!Array.isArray(postText.elements) || postText.elements.length !== 3) {
    throw new TypeError("prose.postText.elements must contain p, ol, and ul");
  }
  const elements = postText.elements.map((element, index) => assertOneOf(
    String(element),
    ["p", "ol", "ul"],
    `prose.postText.elements[${index}]`,
  ));
  if (new Set(elements).size !== elements.length || !["p", "ol", "ul"].every((element) => elements.includes(element))) {
    throw new RangeError("prose.postText.elements must contain p, ol, and ul exactly once");
  }
  const adjacentMarginBlockStart = assertOneOf(
    String(postText.adjacentMarginBlockStart),
    [...PROSE_SPACING_VALUES],
    "prose.postText.adjacentMarginBlockStart",
  );
  const token = `--spacing-${adjacentMarginBlockStart}`;
  if (hasOwn(postText, "token") && postText.token !== token) {
    throw new Error("prose.postText.token must match adjacentMarginBlockStart");
  }
  return Object.freeze({
    elements: Object.freeze(elements),
    adjacentMarginBlockStart,
    token,
  });
};

const normalizeProseProfile = (value) => {
  const prose = assertObject(value, "prose");
  const keys = ["kind", "layoutSlot", "edgeMargins", "postText", "blocks", "inline", "responsive", "componentBoundary", "evidence"];
  assertKnownKeys(prose, keys, "prose");
  assertRequiredKeys(prose, keys, "prose");
  const profileKind = assertOneOf(String(prose.kind), ["reading-flow"], "prose.kind");
  const layoutSlot = assertOneOf(String(prose.layoutSlot), ["prose"], "prose.layoutSlot");
  const edgeMargins = assertOneOf(String(prose.edgeMargins), ["trim"], "prose.edgeMargins");
  const responsive = assertObject(prose.responsive, "prose.responsive");
  assertKnownKeys(responsive, ["compact", "wide"], "prose.responsive");
  assertRequiredKeys(responsive, ["compact", "wide"], "prose.responsive");
  return Object.freeze({
    kind: profileKind,
    layoutSlot,
    edgeMargins,
    postText: normalizeProsePostText(prose.postText),
    blocks: normalizeProseBlocks(prose.blocks),
    inline: normalizeProseInline(prose.inline),
    responsive: Object.freeze({
      compact: normalizeProseOverride(responsive.compact, "compact"),
      wide: normalizeProseOverride(responsive.wide, "wide"),
    }),
    componentBoundary: normalizeProseBoundary(prose.componentBoundary),
    evidence: normalizeProseEvidence(prose.evidence),
  });
};

const assertCopyString = (value, label) => {
  if (typeof value !== "string") throw new TypeError(`${label} must be a string`);
  return value;
};

const normalizeCopy = (copy) => {
  if (!copy || typeof copy !== "object" || Array.isArray(copy)) {
    throw new TypeError("copy must be an object of contentKey to string values");
  }

  return Object.fromEntries(
    Object.entries(copy).map(([key, value]) => [key, assertCopyString(value, `copy.${key}`)]),
  );
};

const normalizeSlot = (slot, index, copy, line) => {
  if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
    throw new TypeError(`slots[${index}] must be an object`);
  }

  const id = assertString(slot.id, `slots[${index}].id`);
  const role = assertString(slot.role, `slots[${index}].role`);
  const axes = normalizeAddressAxes(slot, index);
  const size = axes.size;
  const inferredKind = TYPOGRAPHY_ROLES[role] ? "typography" : COMPONENT_ROLES[role] ? "component" : "";
  const kind = slot.kind ?? inferredKind;
  assertOneOf(kind, ["typography", "component"], `slots[${index}].kind`);
  const roleDefinition = kind === "typography" ? TYPOGRAPHY_ROLES[role] : COMPONENT_ROLES[role];
  if (!roleDefinition) {
    const choices = kind === "typography" ? Object.keys(TYPOGRAPHY_ROLES) : Object.keys(COMPONENT_ROLES);
    throw new RangeError(`slot.role for ${kind} must be one of: ${choices.join(", ")}`);
  }
  if (size) assertOneOf(size, roleDefinition.sizes, `slot.size for ${role}`);
  const utility = kind === "typography"
    ? typographyUtilityFor(roleDefinition.utilityRole ?? role, size ?? "48")
    : null;
  const element = kind === "typography" ? slot.element ?? roleDefinition.defaultElement : null;
  if (kind === "typography") assertOneOf(element, [...ELEMENT_VALUES], `slots[${index}].element`);
  const foreground = kind === "typography" ? normalizeForeground(slot.foreground) : null;
  const props = kind === "component"
    ? normalizeComponentProps(role, slot.props, size, index)
    : null;
  const contentKey = assertString(slot.contentKey, `slots[${index}].contentKey`);
  if (!hasOwn(copy, contentKey)) {
    throw new Error(`slots[${index}].contentKey "${contentKey}" is missing from copy`);
  }

  return Object.freeze({
    id,
    line,
    kind,
    role,
    ...axes,
    element,
    contentKey,
    utility,
    foreground,
    component: kind === "component" ? roleDefinition.component : null,
    ...(kind === "component" && props ? { props } : {}),
  });
};

/**
 * Validate an address-backed composition input and add the derived public utility/token
 * metadata used by catalog tables and code generation.
 *
 * Derived token names point only to existing nanaOS semantics. This function
 * never creates CSS custom properties for an individual composition.
 */
export function normalizeTextComposition(record) {
  if (typeof record === "string") {
    record = createTextCompositionRecordFromAddress(record);
  }
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError("Text Composition record must be an object");
  }

  const id = assertString(record.id, "id");
  if (!TEXT_COMPOSITION_ADDRESS_PATTERN.test(id)) {
    throw new RangeError("id must be a derived address such as g4/headline:20/body:14");
  }

  const name = record.name == null ? id : assertString(record.name, "name");
  const category = record.category ?? "mixed";
  assertOneOf(category, [...CATEGORY_VALUES], "category");

  const gap = assertOneOf(String(record.gap), [...GAP_VALUES], "gap");
  const copy = normalizeCopy(record.copy);

  if (!Array.isArray(record.slots) || record.slots.length === 0) {
    throw new TypeError("slots must contain at least one slot");
  }

  const slotIds = new Set();
  let previousLine = -1;
  const slots = record.slots.map((slot, index) => {
    const line = resolveTextCompositionLine(slot?.line, index, previousLine);
    const normalized = normalizeSlot(slot, index, copy, line);
    if (slotIds.has(normalized.id)) {
      throw new Error(`duplicate slot id "${normalized.id}"`);
    }
    slotIds.add(normalized.id);
    previousLine = line;
    return normalized;
  });
  const lines = normalizeLineSettings(record.lines, previousLine + 1, gap);
  const derivedId = deriveTextCompositionAddress({ gap, slots, lines });
  if (id !== derivedId) {
    throw new Error(`id must equal the derived Text Composition address ${derivedId}`);
  }
  const prose = hasOwn(record, "prose")
    ? normalizeProseProfile(record.prose)
    : null;

  const utilities = slots.flatMap((slot) => slot.utility ? slot.utility.split(" ") : []);
  const slotSignature = slots
    .map((slot, index) => {
      const mark = `${slot.role}-${slot.size ?? slot.scale}${slot.foreground && slot.foreground !== "default" ? `-${slot.foreground}` : ""}`;
      if (index === 0) return mark;
      return `${slot.line === slots[index - 1].line ? "+" : "/"}${mark}`;
    })
    .join("");
  const foregrounds = [...new Set(slots.flatMap((slot) => {
    const foreground = slot.kind === "typography" ? slot.foreground
      : slot.component === "checkbox" ? slot.props.textForeground : null;
    return foreground ? [`--foreground-${foreground}`] : [];
  }))];
  const metadata = Object.freeze({
    id,
    category,
    gap: Object.freeze({
      value: gap,
      token: `--spacing-${gap}`,
    }),
    utilities: Object.freeze([...utilities]),
    foregrounds: Object.freeze([...foregrounds]),
    tokens: Object.freeze({
      gap: `--spacing-${gap}`,
      foregrounds: Object.freeze([...foregrounds]),
    }),
    slotSignature,
    public: Object.freeze({
      rootClass: "typography-composition",
      gapAttribute: "data-gap",
      idAttribute: "data-composition-id",
      roleAttribute: "data-composition-role",
      slotAttribute: "data-composition-slot",
      foregroundAttribute: "data-composition-foreground",
      formatAttribute: "data-composition-format",
    }),
  });

  return Object.freeze({
    ...record,
    ...(lines.some((line) => Object.keys(line).length > 0) ? { lines } : {}),
    id,
    name,
    category,
    gap,
    copy: Object.freeze(copy),
    slots: Object.freeze(slots),
    ...(prose ? { prose } : {}),
    metadata,
  });
}

/** Return the copyable existing semantic utilities and tokens for a record. */
export function getTextCompositionMetadata(record) {
  return normalizeTextComposition(record).metadata;
}

export const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

const renderText = (value) => escapeHtml(value).replace(/\r\n?|\n/g, "<br>");

const typographyElementFor = (role) => ["display", "headline", "title"].includes(role)
  ? "strong"
  : "span";

const renderAdjacentTypography = (slot, props, copy) => {
  if (!props) return "";
  const utility = typographyUtilityFor(props.textRole, props.textSize);
  const element = typographyElementFor(props.textRole);
  return `<${element} class="${utility}" data-composition-foreground="${escapeHtml(props.textForeground)}">${renderText(copy[slot.contentKey])}</${element}>`;
};

const normalizeRenderElements = (elements, slots) => {
  if (elements == null) return Object.freeze({});
  if (typeof elements !== "object" || Array.isArray(elements)) {
    throw new TypeError("elements must be an object keyed by typography slot id");
  }

  const typographySlotIds = new Set(
    slots.filter((slot) => slot.kind === "typography").map((slot) => slot.id),
  );
  const normalized = Object.create(null);
  Object.entries(elements).forEach(([slotId, element]) => {
    if (!typographySlotIds.has(slotId)) {
      throw new RangeError(`elements.${slotId} must name a typography slot id`);
    }
    normalized[slotId] = assertOneOf(
      String(element),
      RENDER_ELEMENT_VALUES,
      `elements.${slotId}`,
    );
  });
  return Object.freeze(normalized);
};

const normalizeRenderIds = (ids, slots) => {
  if (ids == null) return Object.freeze({});
  if (typeof ids !== "object" || Array.isArray(ids)) {
    throw new TypeError("ids must be an object keyed by typography slot id");
  }

  const typographySlotIds = new Set(
    slots.filter((slot) => slot.kind === "typography").map((slot) => slot.id),
  );
  const normalized = Object.create(null);
  const seenIds = new Set();
  Object.entries(ids).forEach(([slotId, id]) => {
    if (!typographySlotIds.has(slotId)) {
      throw new RangeError(`ids.${slotId} must name a typography slot id`);
    }
    const value = assertString(id, `ids.${slotId}`);
    if (!/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(value)) {
      throw new RangeError(`ids.${slotId} must be a stable HTML id`);
    }
    if (seenIds.has(value)) {
      throw new RangeError(`ids must be unique; received duplicate "${value}"`);
    }
    seenIds.add(value);
    normalized[slotId] = value;
  });
  return Object.freeze(normalized);
};

const renderCompositionSlot = (slot, copy, elements, ids) => {
    const content = renderText(copy[slot.contentKey]);
    const attributeContent = escapeHtml(copy[slot.contentKey]);
    const hooks = `data-composition-role="${escapeHtml(slot.role)}" data-composition-slot="${escapeHtml(slot.id)}"${slot.groupGap ? ` data-composition-group-gap="${slot.groupGap}"` : ""}${slot.scale ? ` data-type-scale="${slot.scale}"` : ""}`;
    if (slot.kind === "component" && slot.component === "checkbox") {
      const checkbox = slot.props;
      const attributes = ["appearance", "size", "name", "value"]
        .filter((key) => checkbox[key] !== "")
        .map((key) => ` ${key}="${escapeHtml(checkbox[key])}"`).join("");
      const label = escapeHtml(checkbox.label || copy[slot.contentKey]);
      const description = checkbox.description ? ` description="${escapeHtml(checkbox.description)}"` : "";
      const states = ["required", "checked", "disabled", "invalid"].filter((key) => checkbox[key]).map((key) => ` ${key}`).join("");
      return `<span class="typography-composition__checkbox" ${hooks} data-composition-foreground="${escapeHtml(checkbox.textForeground)}"><n-checkbox${attributes} label="${label}"${description}${states}></n-checkbox></span>`;
    }
    if (slot.kind === "component" && slot.component === "button") {
      const button = slot.props;
      const attributes = ["as", "type", "surface", "shape", "size", "slots"]
        .filter((key) => key !== "type" || button.as === "button")
        .map((key) => ` ${key}="${escapeHtml(button[key])}"`).join("");
      const payload = [["href", "href"], ["label", "label"], ["icon", "icon"], ["startIcon", "start-icon"], ["endIcon", "end-icon"]]
        .filter(([key]) => button[key] !== "" && (key !== "href" || button.as === "a"))
        .map(([key, attribute]) => ` ${attribute}="${escapeHtml(button[key])}"`).join("");
      const states = `${button.destructive ? " destructive" : ""}${button.disabled ? " disabled" : ""}`;
      return `<span class="typography-composition__button" ${hooks}><n-button${attributes}${payload}${states}>${content}</n-button></span>`;
    }
    if (slot.kind === "component" && slot.component === "tag") {
      if (!slot.props) {
        return `<span class="typography-composition__tag-row" ${hooks}><n-tag size="${slot.size}" emphasis="dim1">${content}</n-tag></span>`;
      }
      const tag = slot.props;
      const startIcon = tag.startIcon === "none" ? "" : ` start-icon="${escapeHtml(tag.startIcon)}"`;
      const endIcon = tag.endIcon === "none" ? "" : ` end-icon="${escapeHtml(tag.endIcon)}"`;
      const tagSlots = ["label", startIcon && "start-icon", endIcon && "end-icon"].filter(Boolean).join(" ");
      const values = String(copy[slot.contentKey])
        .split(/[·,\n]/)
        .map((value) => value.trim())
        .filter(Boolean);
      const visibleValues = Array.from({ length: Number(tag.count) }, (_, index) => values[index] ?? "");
      return `<span class="typography-composition__tag-row" ${hooks}>${visibleValues.map((value) =>
        `<n-tag surface="${escapeHtml(tag.surface)}" emphasis="${escapeHtml(tag.emphasis)}" shape="${escapeHtml(tag.shape)}" size="${escapeHtml(tag.size)}" slots="${tagSlots}"${startIcon}${endIcon}>${renderText(value)}</n-tag>`
      ).join("")}</span>`;
    }
    if (slot.kind === "component" && slot.component === "avatar") {
      const avatar = slot.props;
      const src = avatar?.src ?? AVATAR_IMAGE_SRC;
      const fallback = avatar?.fallback ?? attributeContent;
      const alt = avatar?.alt ?? "Nana";
      return `<span class="typography-composition__avatar" ${hooks}><n-avatar size="${escapeHtml(slot.size)}" src="${escapeHtml(src)}" fallback="${escapeHtml(fallback)}" alt="${escapeHtml(alt)}"></n-avatar>${renderAdjacentTypography(slot, avatar, copy)}</span>`;
    }
    if (slot.kind === "component" && slot.component === "icon") {
      const icon = slot.props;
      const glyph = icon?.icon ?? attributeContent.replaceAll("-", "_");
      const foreground = icon?.textForeground ?? "default";
      const fill = icon?.fill ? " fill" : "";
      const semantics = icon?.decorative === false
        ? ` decorative="false" label="${escapeHtml(icon.label)}"`
        : " aria-hidden=\"true\"";
      return `<span class="typography-composition__icon" ${hooks}><n-icon size="${escapeHtml(slot.size)}" data-composition-foreground="${escapeHtml(foreground)}"${fill}${semantics} icon="${escapeHtml(glyph)}"></n-icon>${renderAdjacentTypography(slot, icon, copy)}</span>`;
    }
    const element = hasOwn(elements, slot.id) ? elements[slot.id] : slot.element;
    const id = hasOwn(ids, slot.id) ? ` id="${escapeHtml(ids[slot.id])}"` : "";
    return `<${element}${id} class="${slot.utility}" ${hooks} data-composition-foreground="${escapeHtml(slot.foreground)}">${content}</${element}>`;
};

const normalizeHiddenSlots = (value, normalized) => {
  if (value == null) return new Set();
  if (!Array.isArray(value)) throw new TypeError("hiddenSlots must be an array of slot ids");
  const known = new Set(normalized.slots.map((slot) => slot.id));
  for (const id of value) if (!known.has(id)) throw new RangeError(`hiddenSlots contains unknown slot ${id}`);
  return new Set(value);
};

const renderCompositionMarkup = (normalized, copy, elements, ids, format, hiddenSlots = new Set()) => {
  const lines = normalized.slots.filter((slot) => !hiddenSlots.has(slot.id)).reduce((groups, slot) => {
    const current = groups.at(-1);
    if (current?.line === slot.line) {
      current.slots.push(slot);
      return groups;
    }
    groups.push({ line: slot.line, slots: [slot] });
    return groups;
  }, []);
  const children = format === "prose"
    ? lines.flatMap(({ slots }) => slots.map((slot) => `  ${renderCompositionSlot(slot, copy, elements, ids)}`))
    : lines.flatMap(({ line, slots }, visibleIndex) => {
      const settings = normalized.lines?.[line] ?? {};
      const gapBefore = visibleIndex === 0 ? "0" : settings.gapBefore ?? normalized.gap;
      return [
        `  <div class="typography-composition__line" data-composition-line="${line}" data-composition-gap-before="${gapBefore}" data-composition-inline-gap="${settings.inlineGap ?? normalized.gap}" data-composition-wrap-gap="${settings.wrapGap ?? normalized.gap}">`,
        ...slots.map((slot) => `    ${renderCompositionSlot(slot, copy, elements, ids)}`),
        "  </div>",
      ];
    });

  const formatAttribute = format === "prose" ? ` data-composition-format="prose"` : "";
  return [
    `<div class="typography-composition" data-gap="${normalized.gap}" data-composition-id="${escapeHtml(normalized.id)}"${formatAttribute}>`,
    ...children,
    "</div>",
  ].join("\n");
};

/**
 * Render only the public Text Composition root. Parent layout, flow, and
 * positioning are supplied by the consumer, such as Content Layout.
 */
export function renderTextComposition(record, options = {}) {
  const normalized = normalizeTextComposition(record);
  const format = options.format ?? "stack";
  assertOneOf(format, [...PROSE_FORMAT_VALUES], "format");
  if (format === "prose" && !normalized.prose) {
    throw new Error("format=prose requires a prose profile");
  }

  const copy = Object.freeze({
    ...normalized.copy,
    ...(options.copy ?? {}),
  });
  Object.entries(copy).forEach(([key, value]) => assertCopyString(value, `copy.${key}`));
  const elements = normalizeRenderElements(options.elements, normalized.slots);
  const ids = normalizeRenderIds(options.ids, normalized.slots);

  const hiddenSlots = normalizeHiddenSlots(options.hiddenSlots, normalized);
  const html = renderCompositionMarkup(normalized, copy, elements, ids, format, hiddenSlots);

  return Object.freeze({
    id: normalized.id,
    format,
    metadata: normalized.metadata,
    html,
  });
}

/** Return only the generated markup for callers that do not need metadata. */
export function renderTextCompositionMarkup(record, options = {}) {
  return renderTextComposition(record, options).html;
}

const describeSlotForPrompt = (slot, copy) => {
  if (slot.kind === "typography") {
    return `Typography (${slot.role}-${slot.size ?? slot.scale}, foreground-${slot.foreground}): ${JSON.stringify(copy[slot.contentKey])}`;
  }
  if (slot.component === "tag") {
    const tag = slot.props ?? {
      count: "1",
      surface: "filled",
      emphasis: "dim1",
      shape: "round",
      size: slot.size,
    };
    return `Tag (${tag.count} tags, ${tag.surface}, ${tag.emphasis}, ${tag.shape}, ${tag.size}): ${JSON.stringify(copy[slot.contentKey])}`;
  }
  if (slot.component === "avatar") {
    const avatar = slot.props;
    if (!avatar) {
      return `Avatar (${slot.size}, fallback ${copy[slot.contentKey]}, alt "Nana")`;
    }
    return `Avatar (${avatar.size}, fallback ${avatar.fallback}, alt ${JSON.stringify(avatar.alt)}, text ${JSON.stringify(copy[slot.contentKey])}, ${avatar.textRole}-${avatar.textSize}, foreground-${avatar.textForeground})`;
  }
  if (slot.component === "button") {
    const button = slot.props;
    return `Button (as=${button.as}${button.as === "button" ? `, type=${button.type}` : `, href=${JSON.stringify(button.href)}`}, ${button.surface}, ${button.shape}, ${button.size}, slots=${button.slots}${button.icon ? `, icon=${JSON.stringify(button.icon)}` : ""}${button.startIcon ? `, startIcon=${JSON.stringify(button.startIcon)}` : ""}${button.endIcon ? `, endIcon=${JSON.stringify(button.endIcon)}` : ""}, destructive=${button.destructive}, disabled=${button.disabled}): ${JSON.stringify(copy[slot.contentKey])}`;
  }
  if (slot.component === "checkbox") {
    const checkbox = slot.props;
    return `Checkbox (${checkbox.appearance}, ${checkbox.size}, name=${JSON.stringify(checkbox.name)}, value=${JSON.stringify(checkbox.value)}, required=${checkbox.required}, checked=${checkbox.checked}, disabled=${checkbox.disabled}, invalid=${checkbox.invalid}, foreground-${checkbox.textForeground}${checkbox.description ? `, description=${JSON.stringify(checkbox.description)}` : ""}): ${JSON.stringify(checkbox.label || copy[slot.contentKey])}`;
  }
  const icon = slot.props;
  if (!icon) {
    return `Icon (${copy[slot.contentKey]}, ${slot.size}, decorative)`;
  }
  return `Icon (${icon.icon}, ${icon.size}${icon.fill ? ", filled" : ""}${icon.decorative ? ", decorative" : ", labelled"}, text ${JSON.stringify(copy[slot.contentKey])}, ${icon.textRole}-${icon.textSize}, foreground-${icon.textForeground})`;
};

export function renderTextCompositionPrompt(record, options = {}) {
  const normalized = normalizeTextComposition(record);
  const format = options.format ?? "stack";
  assertOneOf(format, [...PROSE_FORMAT_VALUES], "format");
  if (format === "prose" && !normalized.prose) {
    throw new Error("format=prose requires a prose profile");
  }
  const copy = {
    ...normalized.copy,
    ...(options.copy ?? {}),
  };
  Object.entries(copy).forEach(([key, value]) => assertCopyString(value, `copy.${key}`));

  const hiddenSlots = normalizeHiddenSlots(options.hiddenSlots, normalized);
  const slots = normalized.slots.filter((slot) => !hiddenSlots.has(slot.id));
  return [
    "Build a nanaOS Text Composition with the following configuration:",
    "",
    `Composition ID: ${normalized.id}.`,
    "Human-readable address:",
    "```text",
    formatTextCompositionAddress(normalized.id),
    "```",
    `Category: ${normalized.category}.`,
    ...(format === "prose" ? ["Format: prose; render this root in a Content Layout block with slot=prose."] : []),
    `Slot count: ${slots.length}.`,
    `Order: ${slots.map((slot) => slot.kind === "typography" ? "Typography" : titleCase(slot.component)).join(" → ")}.`,
    ...slots.map((slot, index) => `- Item ${index + 1} — ${describeSlotForPrompt(slot, copy)}`),
    `- Gap: ${normalized.gap}.`,
    "- Text boxes: text-box: trim-both cap alphabetic.",
    ...((normalized.lines ?? []).map((line, index) => `- Line ${index + 1}: space before ${index === 0 ? "0" : line.gapBefore ?? normalized.gap}, inline gap ${line.inlineGap ?? normalized.gap}, wrap gap ${line.wrapGap ?? normalized.gap}.`)),
    ...slots.filter((slot) => slot.kind === "component").map((slot) => `- ${slot.id} group gap: ${slot.groupGap ?? "6"}.`),
    ...((normalized.gap === "fluid-24-40" || slots.some((slot) => slot.scale)) ? ['Place the fluid Text Composition root inside a width-owning parent with data-type-container="display". The composition does not own containment.'] : []),
    ...(hiddenSlots.size ? [`- Hidden slots: ${[...hiddenSlots].join(", ")}. Recalculate spacing from the remaining visible rows.`] : []),
    "",
    "Use Content Layout, semantic typography utilities, and the public components shown in the generated code.",
  ].join("\n");
}

export function createTextCompositionOutput(record, options = {}) {
  const normalized = normalizeTextComposition(record);
  const rendered = renderTextComposition(normalized, options);
  return Object.freeze({
    id: normalized.id,
    metadata: normalized.metadata,
    html: rendered.html,
    prompt: renderTextCompositionPrompt(normalized, options),
  });
}
