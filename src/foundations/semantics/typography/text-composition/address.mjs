// Canonical Text Composition grammar and semantic scales shared by
// capabilities, components, and the pattern renderer. No rendering dependencies.

const GAP_VALUES = Object.freeze([
  "4",
  "6",
  "8",
  "10",
  "12",
  "14",
  "16",
  "20",
  "24",
  "28",
  "32",
  "40",
  "fluid-24-40",
]);

const FOREGROUND_VALUES = Object.freeze([
  "default",
  "dim1",
  "dim2",
  "dim3",
  "dim4",
  "dim5",
  "inverse",
]);

const TYPOGRAPHY_ROLES = Object.freeze({
  display: Object.freeze({
    sizes: Object.freeze(["48", "56", "64"]),
    defaultElement: "strong",
  }),
  headline: Object.freeze({
    sizes: Object.freeze(["16", "20", "24", "28", "36", "40", "48"]),
    defaultElement: "strong",
  }),
  title: Object.freeze({
    sizes: Object.freeze(["14", "16", "18", "20", "22", "24", "28", "36"]),
    defaultElement: "strong",
  }),
  body: Object.freeze({
    sizes: Object.freeze(["12", "14", "16", "18", "20"]),
    defaultElement: "span",
  }),
  label: Object.freeze({
    sizes: Object.freeze(["12", "14", "16", "18", "20", "24"]),
    defaultElement: "span",
  }),
  mono: Object.freeze({
    sizes: Object.freeze(["12", "14", "16", "18", "20"]),
    defaultElement: "span",
  }),
});

const COMPONENT_ROLES = Object.freeze({
  tag: Object.freeze({ sizes: Object.freeze(["14", "16", "18"]), component: "tag" }),
  avatar: Object.freeze({ sizes: Object.freeze(["16", "24", "32", "40", "44", "48", "56", "64"]), component: "avatar" }),
  icon: Object.freeze({ sizes: Object.freeze(["14", "16", "18", "20", "24", "28", "32"]), component: "icon" }),
  button: Object.freeze({ sizes: Object.freeze(["14", "16", "18"]), component: "button" }),
  checkbox: Object.freeze({ sizes: Object.freeze(["14", "16", "18"]), component: "checkbox" }),
});

// A record is addressed by what it is made of: the root gap, then each visual
// line's optional spacing marks and ordered slot role/size marks. A non-default
// typography foreground is an optional third mark on that slot; default
// foreground is implicit. There is no schema or line-box axis in the public
// address: every stack uses the canonical trimmed text box.
const ADDRESS_PATTERN = /^g(?:\d+|fluid-24-40)(?:\/(?:[biw]\d+(?:,[biw]\d+)*;)?(?:display:(?:\d+|fluid-28-64)(?::(?:dim[1-5]|inverse))?|(?:headline|title|body|label|mono):\d+(?::(?:dim[1-5]|inverse))?|(?:tag|avatar|icon|button|checkbox):\d+(?:~g\d+)?)(?:\+(?:display:(?:\d+|fluid-28-64)(?::(?:dim[1-5]|inverse))?|(?:headline|title|body|label|mono):\d+(?::(?:dim[1-5]|inverse))?|(?:tag|avatar|icon|button|checkbox):\d+(?:~g\d+)?))*?)+$/;
export const TEXT_COMPOSITION_ADDRESS_PATTERN = ADDRESS_PATTERN;
export const TEXT_COMPOSITION_SPACING_VALUES = Object.freeze(["0", "2", ...GAP_VALUES.filter((value) => !value.startsWith("fluid-"))]);
export const TEXT_COMPOSITION_SCALE_VALUES = Object.freeze(["fluid-28-64"]);

export const TEXT_COMPOSITION_GAP_VALUES = GAP_VALUES;
export const TEXT_COMPOSITION_FOREGROUND_VALUES = FOREGROUND_VALUES;
export const TEXT_COMPOSITION_TYPOGRAPHY_ROLES = TYPOGRAPHY_ROLES;
export const TEXT_COMPOSITION_COMPONENT_ROLES = COMPONENT_ROLES;

const PRETTY_ADDRESS_HINT = /^\s*gap\s*:/;
const PRETTY_LINE_SETTING_KEYS = Object.freeze({
  "gap-before": "gapBefore",
  "inline-gap": "inlineGap",
  "wrap-gap": "wrapGap",
});

const prettyAddressToCanonical = (value) => {
  const source = value.trim();
  if (!source.endsWith(";")) {
    throw new RangeError("Pretty Text Composition addresses must end every declaration with a semicolon");
  }

  const declarations = source
    .slice(0, -1)
    .split(";")
    .map((declaration) => declaration.trim());
  if (!declarations[0]) throw new RangeError("Pretty Text Composition address must start with gap");

  const root = declarations.shift().match(/^gap\s*:\s*(\d+|fluid-24-40)$/);
  if (!root) throw new RangeError("Pretty Text Composition address must start with gap:<value>");
  const gap = root[1];
  const lines = [];
  const slots = [];

  declarations.forEach((declaration, line) => {
    if (!declaration) throw new RangeError(`Pretty Text Composition line ${line + 1} is empty`);
    const settings = {};
    const lineSlots = [];

    declaration.split(",").forEach((rawField) => {
      const field = rawField.trim();
      if (!field) throw new RangeError(`Pretty Text Composition line ${line + 1} has an empty comma-separated field`);

      const setting = field.match(/^([a-z-]+)\s*:\s*(\S+)$/);
      const settingKey = setting && PRETTY_LINE_SETTING_KEYS[setting[1]];
      if (settingKey) {
        if (lineSlots.length) {
          throw new RangeError(`Pretty Text Composition line ${line + 1} must declare spacing before slots`);
        }
        if (hasOwn(settings, settingKey)) {
          throw new RangeError(`Pretty Text Composition line ${line + 1} repeats ${setting[1]}`);
        }
        settings[settingKey] = setting[2];
        return;
      }

      const modifierParts = field.split("~");
      if (modifierParts.length > 2) {
        throw new RangeError(`Pretty Text Composition line ${line + 1} has duplicate slot modifiers`);
      }
      const typeParts = modifierParts[0].split(":").map((part) => part.trim());
      if (typeParts.length < 2 || typeParts.length > 3 || typeParts.some((part) => !part)) {
        throw new RangeError(`Pretty Text Composition slot must look like role:size[:foreground] on line ${line + 1}`);
      }
      const [role, dimension, foreground = "default"] = typeParts;
      let groupGap;
      if (modifierParts[1] != null) {
        const modifier = modifierParts[1].match(/^group-gap\s*:\s*(\S+)$/);
        if (!modifier) {
          throw new RangeError(`Pretty Text Composition slot modifier must be group-gap:<value> on line ${line + 1}`);
        }
        groupGap = modifier[1];
      }
      lineSlots.push({
        role,
        ...(dimension.startsWith("fluid-") ? { scale: dimension } : { size: dimension }),
        foreground,
        ...(groupGap != null ? { groupGap } : {}),
        line,
      });
    });

    if (!lineSlots.length) throw new RangeError(`Pretty Text Composition line ${line + 1} must contain a slot`);
    lines.push(settings);
    slots.push(...lineSlots);
  });

  if (!slots.length) throw new RangeError("Pretty Text Composition address must contain at least one slot");
  return deriveTextCompositionAddress({ gap, lines, slots });
};

/** Parse and validate a canonical or human-readable Text Composition address. */
export function parseTextCompositionAddress(value) {
  const source = assertString(value, "Text Composition address");
  const address = PRETTY_ADDRESS_HINT.test(source) ? prettyAddressToCanonical(source) : source;
  if (!ADDRESS_PATTERN.test(address)) {
    throw new RangeError("Text Composition address must look like g4/headline:20/body:14");
  }
  const [gapMark, ...marks] = address.split("/");
  const gap = gapMark.slice(1);
  const lineSettings = [];
  const lines = marks.map((mark, line) => {
    const parts = mark.split(";");
    if (parts.length > 2) throw new RangeError("Text Composition address has duplicate line separators");
    const settings = {};
    if (parts.length === 2) {
      for (const field of parts[0].split(",")) {
        const key = { b: "gapBefore", i: "inlineGap", w: "wrapGap" }[field[0]];
        if (!key) throw new RangeError(`Unknown Text Composition line spacing mark ${field}`);
        if (hasOwn(settings, key)) throw new RangeError("Duplicate Text Composition line spacing mark");
        settings[key] = assertOneOf(field.slice(1), [...TEXT_COMPOSITION_SPACING_VALUES], `${key}`);
      }
    }
    lineSettings.push(Object.freeze(settings));
    return parts.at(-1).split("+").map((slotMark, index) => {
      const [typeMark, modifier] = slotMark.split("~");
      const [role, dimension, foreground = "default"] = typeMark.split(":");
      const parsed = {
        role,
        foreground,
        line,
        index,
        ...(dimension?.startsWith("fluid-") ? { scale: dimension } : { size: dimension }),
        ...(modifier?.startsWith("g") ? { groupGap: modifier.slice(1) } : {}),
      };
      const axes = normalizeTextCompositionAddressAxes(parsed, index);
      if (!TYPOGRAPHY_ROLES[role] && foreground !== "default") {
        throw new RangeError(`Text Composition address foreground is only valid for typography slots: ${role}`);
      }
      return Object.freeze({ role, foreground, line, index, ...axes });
    });
  });
  const slots = lines.flat();
  const canonical = deriveTextCompositionAddress({ gap, lines: lineSettings, slots });
  if (canonical !== address) throw new RangeError(`Text Composition address must be canonical: ${canonical}`);
  return Object.freeze({
    id: address, gap,
    lines: Object.freeze(lines.map((line) => Object.freeze(line.map(Object.freeze)))),
    slots: Object.freeze(slots.map(Object.freeze)),
    lineSettings: Object.freeze(lineSettings.map(Object.freeze)),
  });
}

const prettyAddressSlot = ({ role, size, scale, foreground, groupGap }) => (
  `${role}:${size ?? scale}${foreground !== "default" ? `:${foreground}` : ""}${groupGap ? `~group-gap:${groupGap}` : ""}`
);

/** Format a canonical Text Composition address for human-readable source. */
export function formatTextCompositionAddress(value) {
  const parsed = parseTextCompositionAddress(value);
  const lines = parsed.lines.map((slots, line) => {
    const settings = parsed.lineSettings?.[line] ?? {};
    const prefixes = [
      ["gapBefore", "gap-before"],
      ["inlineGap", "inline-gap"],
      ["wrapGap", "wrap-gap"],
    ].flatMap(([key, label]) => settings[key] == null ? [] : [`${label}:${settings[key]}`]);
    return `${[...prefixes, ...slots.map(prettyAddressSlot)].join(", ")};`;
  });
  return [`gap:${parsed.gap};`, ...lines].join("\n");
}

export const normalizeTextCompositionAddressAxes = (slot, index) => {
  const label = `slots[${index}]`;
  const role = assertString(slot.role, `${label}.role`);
  // A role is one of the two maps' own names. A plain lookup also finds what
  // every object inherits (constructor, toString), which then fails further
  // down with a TypeError instead of naming the role.
  const definition = hasOwn(TYPOGRAPHY_ROLES, role)
    ? TYPOGRAPHY_ROLES[role]
    : hasOwn(COMPONENT_ROLES, role)
      ? COMPONENT_ROLES[role]
      : undefined;
  if (!definition) throw new RangeError(`${label}.role is unsupported`);
  const fluid = hasOwn(slot, "scale");
  if (fluid && hasOwn(slot, "size")) throw new RangeError(`${label}.size and scale are mutually exclusive`);
  if (!fluid && !hasOwn(slot, "size")) throw new RangeError(`${label} requires size or scale`);
  if (fluid && role !== "display") throw new RangeError(`${label}.scale is only valid for display`);
  const axes = fluid
    ? { scale: assertOneOf(String(slot.scale), [...TEXT_COMPOSITION_SCALE_VALUES], `${label}.scale`) }
    : { size: assertOneOf(String(slot.size), definition.sizes, `${label}.size`) };
  if (hasOwn(slot, "groupGap")) {
    if (!COMPONENT_ROLES[role]) throw new RangeError(`${label}.groupGap is only valid for component slots`);
    const groupGap = assertOneOf(String(slot.groupGap), [...TEXT_COMPOSITION_SPACING_VALUES], `${label}.groupGap`);
    if (groupGap !== "6") axes.groupGap = groupGap;
  }
  return axes;
};

export const normalizeTextCompositionLineSettings = (settings, lineCount, gap) => {
  if (settings != null && (!Array.isArray(settings) || settings.length > lineCount)) {
    throw new RangeError("lines must be an array with at most one settings object per visual line");
  }
  return Object.freeze(Array.from({ length: lineCount }, (_, line) => {
    const raw = assertObject(settings?.[line] ?? {}, `lines[${line}]`);
    assertKnownKeys(raw, ["gapBefore", "inlineGap", "wrapGap"], `lines[${line}]`);
    const result = {};
    for (const key of ["gapBefore", "inlineGap", "wrapGap"]) {
      if (!hasOwn(raw, key)) continue;
      const value = assertOneOf(String(raw[key]), [...TEXT_COMPOSITION_SPACING_VALUES], `lines[${line}].${key}`);
      // The first line has no preceding boundary. Equal-to-root values are implicit.
      if ((key !== "gapBefore" || line > 0) && value !== gap) result[key] = value;
    }
    return Object.freeze(result);
  }));
};

export function deriveTextCompositionAddress(input) {
  const gap = assertOneOf(String(input.gap), [...GAP_VALUES], "gap");
  if (!Array.isArray(input.slots) || input.slots.length === 0) throw new TypeError("slots must contain at least one slot");
  let previousLine = -1;
  const lines = [];
  input.slots.forEach((slot, index) => {
    const line = resolveTextCompositionLine(slot.line, index, previousLine);
    const axes = normalizeTextCompositionAddressAxes(slot, index);
    const foreground = normalizeForeground(slot.foreground);
    if (!TYPOGRAPHY_ROLES[slot.role] && foreground !== "default") throw new RangeError("foreground is only valid for typography slots");
    const mark = `${slot.role}:${axes.size ?? axes.scale}${foreground === "default" ? "" : `:${foreground}`}${axes.groupGap ? `~g${axes.groupGap}` : ""}`;
    (lines[line] ??= []).push(mark);
    previousLine = line;
  });
  const settings = normalizeTextCompositionLineSettings(input.lines, lines.length, gap);
  return `g${gap}/${lines.map((slots, line) => {
    const prefixes = [["gapBefore", "b"], ["inlineGap", "i"], ["wrapGap", "w"]]
      .flatMap(([key, mark]) => settings[line][key] == null ? [] : [`${mark}${settings[line][key]}`]);
    return `${prefixes.length ? `${prefixes.join(",")};` : ""}${slots.join("+")}`;
  }).join("/")}`;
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

export const resolveTextCompositionLine = (value, index, previousLine) => {
  const fallback = index === 0 ? 0 : previousLine + 1;
  if (value == null || value === "") return fallback;

  const line = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(line) || line < 0) {
    throw new RangeError(`slots[${index}].line must be a non-negative integer`);
  }
  if (index === 0 && line !== 0) {
    throw new RangeError("slots[0].line must be 0");
  }
  if (index > 0 && line !== previousLine && line !== previousLine + 1) {
    throw new RangeError(
      `slots[${index}].line must equal the previous line or advance by one`,
    );
  }
  return line;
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
