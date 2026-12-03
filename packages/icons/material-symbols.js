// Material Symbols font pipeline shared by nanaOS's own subset build
// (scripts/build-icon-subset.mjs) and the product bin (nanaos-icons).
//
// One source: icons.registry.json pins the upstream Google commit and the
// SHA-256 of every full font, and lists the glyphs nanaOS's own components
// draw. nanaOS's checkout keeps those exact bytes in
// src/components/icon/fonts/; a product fetches them once into
// node_modules/.cache/nanaos-icons/<commit>/. Every copy is checked against
// the pin before it is used, so nanaOS's subset, the catalog browser and
// every product subset are cut from the same bytes. Nothing is fetched at
// page runtime.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const NAME_PATTERN = /^[a-z0-9_]+$/;
// nanaOS draws one face, Outlined. FONT_KEY names its entry in the
// registry's source pin.
export const FAMILY = "Material Symbols Outlined";
export const FONT_KEY = "outlined";
export const CODEPOINTS_FILE = "material-symbols.codepoints";
// The product's own glyph list, at the product root.
export const LIST_FILE = "icons.json";
export const FULL_FONT_FILE = "material-symbols-outlined.full.woff2";
export const SUBSET_FONT_FILE = "material-symbols-outlined.subset.woff2";
// The axes the Icon component drives: fill and weight stay variable.
export const VARIATION_AXES = {
  wght: { min: 100, max: 700 },
  FILL: { min: 0, max: 1 },
};
// The axes nanaOS never moves, pinned in every subset.
export const PINNED_AXES = { GRAD: 0, opsz: 24 };

const here = dirname(fileURLToPath(import.meta.url));

// Published layout first (icons/, dist/, contracts/), then the checkout
// (src/, generated/). The checkout also holds the pinned full fonts.
export function nanaosPaths(root = resolve(here, "../..")) {
  const first = (...candidates) => candidates.map((p) => join(root, p)).find((p) => existsSync(p)) ?? null;
  return {
    root,
    registry: first("icons/material-symbols/icons.registry.json", "src/components/icon/icons.registry.json"),
    codepoints: first(`icons/material-symbols/fonts/${CODEPOINTS_FILE}`, `src/components/icon/fonts/${CODEPOINTS_FILE}`),
    css: first("dist/nanaos.css", "generated/dist/nanaos.css"),
    components: first("contracts/components.json", "generated/contracts/components.json"),
    fullFonts: first("src/components/icon/fonts"),
    version: JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version,
  };
}

export const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

export function readRegistry(path) {
  const registry = JSON.parse(readFileSync(path, "utf8"));
  const names = [...new Set(Object.values(registry.categories ?? {}).flat())].sort();
  if (!registry.source?.commit || !registry.source?.files) throw new Error(`${path} has no source pin.`);
  return { source: registry.source, names };
}

// The upstream codepoints file: one "name codepoint" pair per line.
export function readCodepoints(path) {
  return new Set(
    readFileSync(path, "utf8")
      .split("\n")
      .map((line) => line.trim().split(/\s+/)[0])
      .filter((name) => name && NAME_PATTERN.test(name)),
  );
}

// icons.json, validated against the codepoints. Returns null when the product
// has none; otherwise { path, errors, icons, out }.
export function readIconList(dir, codepoints) {
  const path = join(dir, LIST_FILE);
  if (!existsSync(path)) return null;
  let list;
  try {
    list = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    return { path, errors: [`${LIST_FILE} is not JSON: ${error.message}`] };
  }
  if (!list || typeof list !== "object" || Array.isArray(list)) return { path, errors: [`${LIST_FILE} must hold an object.`] };
  const errors = [];
  for (const key of Object.keys(list)) {
    if (key === "styles") errors.push(`${LIST_FILE}: "styles" is not a setting; nanaOS draws Outlined only. Delete the key.`);
    else if (!["$schema", "icons", "out"].includes(key)) errors.push(`${LIST_FILE}: unknown key "${key}"; the keys are icons and out.`);
  }
  if (!Array.isArray(list.icons)) errors.push(`${LIST_FILE}: "icons" must be a list of Material Symbols names.`);
  const icons = Array.isArray(list.icons) ? list.icons : [];
  const seen = new Set();
  for (const name of icons) {
    if (typeof name !== "string" || !NAME_PATTERN.test(name)) errors.push(`${LIST_FILE}: ${JSON.stringify(name)} is not a snake_case glyph name.`);
    else if (seen.has(name)) errors.push(`${LIST_FILE}: "${name}" is listed twice.`);
    else if (!codepoints.has(name)) errors.push(`${LIST_FILE}: "${name}" is not a Material Symbols glyph. Search https://fonts.google.com/icons for the exact name.`);
    seen.add(name);
  }
  if (typeof list.out !== "string" || !list.out.trim()) errors.push(`${LIST_FILE}: "out" names the directory, relative to ${LIST_FILE}, that receives the subset.`);
  return {
    path,
    errors,
    icons,
    out: typeof list.out === "string" && list.out.trim() ? resolve(dir, list.out) : null,
  };
}

export function sourceUrl(source, key) {
  const file = source.files[key];
  const path = file.path.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${source.repository}/${source.commit}/${path}`;
}

export function verifyPinned(buffer, source, key) {
  const file = source.files[key];
  const actual = sha256(buffer);
  if (buffer.length !== file.bytes || actual !== file.sha256) {
    return `expected ${file.bytes} bytes, sha256 ${file.sha256}; got ${buffer.length} bytes, sha256 ${actual}`;
  }
  return null;
}

// Returns the verified full Outlined font. Looks in each directory in order,
// then downloads into cacheDir. A file that fails the pin is never used.
export async function resolveFullFont({ source, dirs = [], cacheDir = null, fetchImpl = globalThis.fetch, log = () => {} }) {
  const name = FULL_FONT_FILE;
  for (const dir of dirs.filter(Boolean)) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    const buffer = readFileSync(path);
    const problem = verifyPinned(buffer, source, FONT_KEY);
    if (problem) throw new Error(`${path} does not match the pinned font: ${problem}.`);
    return { buffer, from: path };
  }
  if (!cacheDir) throw new Error(`No ${name} in ${dirs.filter(Boolean).join(", ") || "any source directory"}.`);
  const url = sourceUrl(source, FONT_KEY);
  log(`  fetching ${FONT_KEY} (${(source.files[FONT_KEY].bytes / 1024 / 1024).toFixed(1)} MB) from ${url}`);
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}.`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const problem = verifyPinned(buffer, source, FONT_KEY);
  if (problem) throw new Error(`${url} does not match the pin: ${problem}.`);
  mkdirSync(cacheDir, { recursive: true });
  const path = join(cacheDir, name);
  writeFileSync(`${path}.part`, buffer);
  renameSync(`${path}.part`, path);
  return { buffer, from: url };
}

let harfbuzzReady = null;
function harfbuzz() {
  harfbuzzReady ??= (async () => {
    const require = createRequire(import.meta.url);
    const shaper = await require("harfbuzzjs");
    const { instance } = await WebAssembly.instantiate(readFileSync(require.resolve("harfbuzzjs/hb-subset.wasm")));
    return { shaper, hb: instance.exports, fontverter: require("fontverter") };
  })();
  return harfbuzzReady;
}

// Every fill and weight corner at the pinned grade and optical size, plus the
// default instance. In Material Symbols only FILL swaps glyphs (a GSUB feature
// variation near FILL 1, for about two thirds of the names); weight moves
// points through gvar and never changes the glyph, so these points reach every
// glyph a name can draw.
const AXIS_POINTS = [{ FILL: 0, wght: 400, ...PINNED_AXES }];
for (const FILL of [0, 1]) for (const wght of [VARIATION_AXES.wght.min, VARIATION_AXES.wght.max]) AXIS_POINTS.push({ FILL, wght, ...PINNED_AXES });
const hbTag = (tag) => [...tag].reduce((value, char) => (value << 8) | char.charCodeAt(0), 0) >>> 0;

// The glyph each name shapes to at each axis point, through HarfBuzz, the
// shaper Chromium and Firefox use.
export function shapeNames(shaper, sfnt, names, points = AXIS_POINTS) {
  const blob = shaper.createBlob(sfnt);
  const face = shaper.createFace(blob, 0);
  const fonts = points.map((point) => {
    const font = shaper.createFont(face);
    font.setVariations(point);
    return font;
  });
  const glyphs = new Map();
  for (const name of names) {
    const ids = [];
    for (const font of fonts) {
      const buffer = shaper.createBuffer();
      buffer.addText(name);
      buffer.guessSegmentProperties();
      shaper.shape(font, buffer);
      const out = buffer.json();
      buffer.destroy();
      ids.push(out.length === 1 && out[0].g !== 0 ? out[0].g : null);
    }
    glyphs.set(name, ids);
  }
  for (const font of fonts) font.destroy();
  face.destroy();
  blob.destroy();
  return glyphs;
}

// Cuts a Material Symbols subset that draws exactly `names`, with FILL and
// wght variable and GRAD and opsz pinned. The glyphs come from
// shaping each name, not from a layout closure: Material Symbols forms every
// ligature from the same letters, so a closure keeps nearly the whole font.
// Pinning a named axis is a partial instance: the axis leaves fvar and gvar,
// and the others keep their deltas. An axis range instead makes HarfBuzz
// instance the whole font and drop gvar, which freezes fill and weight.
export async function subsetMaterialSymbols(buffer, names) {
  const { shaper, hb, fontverter } = await harfbuzz();
  const sfnt = await fontverter.convert(buffer, "truetype");
  const shaped = shapeNames(shaper, sfnt, names);
  const notLigatures = names.filter((name) => shaped.get(name).includes(null));
  if (notLigatures.length) throw new Error(`The font draws no single glyph for ${notLigatures.join(", ")}.`);

  const fontPtr = hb.malloc(sfnt.length);
  new Uint8Array(hb.memory.buffer).set(sfnt, fontPtr);
  const blob = hb.hb_blob_create(fontPtr, sfnt.length, 2 /* HB_MEMORY_MODE_WRITABLE */, 0, 0);
  const face = hb.hb_face_create(blob, 0);
  hb.hb_blob_destroy(blob);
  const input = hb.hb_subset_input_create_or_fail();
  if (!input) throw new Error("hb_subset_input_create_or_fail failed.");
  const features = hb.hb_subset_input_set(input, 6 /* HB_SUBSET_SETS_LAYOUT_FEATURE_TAG */);
  hb.hb_set_clear(features);
  hb.hb_set_invert(features);
  const nameIds = hb.hb_subset_input_set(input, 4 /* HB_SUBSET_SETS_NAME_ID */);
  for (const id of [1, 2, 3, 4, 6]) hb.hb_set_add(nameIds, id);
  // The letters stay mapped so the ligatures still form from typed text.
  const unicodes = hb.hb_subset_input_unicode_set(input);
  for (const char of new Set(names.join(""))) hb.hb_set_add(unicodes, char.codePointAt(0));
  const glyphSet = hb.hb_subset_input_glyph_set(input);
  for (const id of new Set([...shaped.values()].flat())) hb.hb_set_add(glyphSet, id);
  hb.hb_subset_input_set_flags(input, hb.hb_subset_input_get_flags(input) | 0x200 /* HB_SUBSET_FLAGS_NO_LAYOUT_CLOSURE */);
  for (const [axis, value] of Object.entries(PINNED_AXES)) {
    if (!hb.hb_subset_input_pin_axis_location(input, face, hbTag(axis), value)) {
      hb.hb_subset_input_destroy(input);
      hb.hb_face_destroy(face);
      hb.free(fontPtr);
      throw new Error(`HarfBuzz could not pin ${axis} at ${value}.`);
    }
  }
  const subset = hb.hb_subset_or_fail(face, input);
  hb.hb_subset_input_destroy(input);
  if (!subset) {
    hb.hb_face_destroy(face);
    hb.free(fontPtr);
    throw new Error("hb_subset_or_fail failed.");
  }
  const result = hb.hb_face_reference_blob(subset);
  const offset = hb.hb_blob_get_data(result, 0);
  const length = hb.hb_blob_get_length(result);
  const bytes = Buffer.from(new Uint8Array(hb.memory.buffer).subarray(offset, offset + length));
  hb.hb_blob_destroy(result);
  hb.hb_face_destroy(subset);
  hb.hb_face_destroy(face);
  hb.free(fontPtr);
  if (!length) throw new Error("HarfBuzz returned an empty subset.");

  // The subset must draw every name exactly as the full font does.
  const again = shapeNames(shaper, bytes, names);
  const full = shapeNames(shaper, sfnt, names);
  const drift = names.filter((name) => again.get(name).some((id, i) => (id === null) !== (full.get(name)[i] === null)));
  if (drift.length) throw new Error(`The subset lost the ligature for ${drift.join(", ")}.`);
  return fontverter.convert(bytes, "woff2", "truetype");
}

// Path of each name at each axis point, for parity checks against the full font.
export async function drawNames(buffer, names, points) {
  const { shaper, fontverter } = await harfbuzz();
  const sfnt = await fontverter.convert(buffer, "truetype");
  const blob = shaper.createBlob(sfnt);
  const face = shaper.createFace(blob, 0);
  const drawn = new Map(names.map((name) => [name, []]));
  for (const point of points) {
    const font = shaper.createFont(face);
    font.setVariations(point);
    for (const name of names) {
      const buffer2 = shaper.createBuffer();
      buffer2.addText(name);
      buffer2.guessSegmentProperties();
      shaper.shape(font, buffer2);
      const out = buffer2.json();
      buffer2.destroy();
      drawn.get(name).push(out.length === 1 && out[0].g !== 0 ? font.glyphToPath(out[0].g) : null);
    }
    font.destroy();
  }
  face.destroy();
  blob.destroy();
  return drawn;
}

// The product's @font-face rule: nanaOS's own descriptors, read from the
// installed stylesheet, with src pointing at the product file. It sits in
// nanaos.product, after nanaOS's layer order, so it wins over the
// nanaos.components face wherever the file loads.
export function productFontFaceCss(nanaosCss) {
  const order = nanaosCss.match(/@layer\s+nanaos\.reset\b[^;{]*;/)?.[0];
  if (!order) throw new Error("The nanaOS stylesheet has no layer order statement; read the published dist/nanaos.css (in the checkout, run npm run build:package).");
  const block = [...nanaosCss.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]).find((b) => b.includes(`"${FAMILY}"`));
  if (!block) throw new Error(`The nanaOS stylesheet has no @font-face for ${FAMILY}.`);
  const declarations = block
    .replace(/^@font-face\s*\{|\}$/g, "")
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => (d.startsWith("src:") ? `src: url("./${SUBSET_FONT_FILE}") format("woff2")` : d.replace(/\s*:\s*/, ": ")));
  const face = `  @font-face {\n${declarations.map((d) => `    ${d};`).join("\n")}\n  }`;
  return `/* Generated by nanaos-icons build from icons.json. Do not edit; edit icons.json and build again. */\n${order}\n\n@layer nanaos.product {\n${face}\n}\n`;
}

// What the installed contracts say about icon props: the attribute and prop
// names that take a glyph name (icon, start-icon, endIcon, ...), and the ones
// whose type is an enum instead (Table of Contents `icon="start"` is a
// placement), per tag and React name.
export function iconProps(componentsContractPath) {
  const glyph = new Set(["icon", "start-icon", "end-icon", "startIcon", "endIcon"]);
  const skip = new Map();
  if (!componentsContractPath) return { glyph, skip };
  const { components } = JSON.parse(readFileSync(componentsContractPath, "utf8"));
  for (const { contract } of Object.values(components ?? {})) {
    for (const prop of contract?.props ?? []) {
      if (!/icon$/i.test(prop.name)) continue;
      const names = [prop.attribute, prop.name].filter(Boolean);
      if (!Array.isArray(prop.type)) {
        for (const name of names) glyph.add(name);
        continue;
      }
      const react = String(contract.name ?? "").replace(/[^A-Za-z0-9]/g, "");
      for (const tag of [contract.tag, react].filter(Boolean)) {
        if (!skip.has(tag)) skip.set(tag, new Set());
        for (const name of names) skip.get(tag).add(name);
      }
    }
  }
  return { glyph, skip };
}

// Where a product names a glyph in source:
//  1. the text of an element whose class list holds `icon`, or of n-icon / Icon,
//     written as a word or as an expression child ({open ? "close" : "menu"}
//     in JSX, ${...} in a template);
//  2. a literal given to an icon prop, attribute or key (icon, startIcon,
//     end-icon, "icon": in JSON), including the literals of a ternary;
//  3. the string values of a map or list bound to a name ending in icon(s).
const ELEMENT_TEXT = /<([a-zA-Z][\w.-]*)((?:\s[^<>]*?)?)>\s*([a-z0-9_]+)\s*<\/\1\s*>/g;
const ELEMENT_EXPRESSION = /<([a-zA-Z][\w.-]*)((?:\s[^<>]*?)?)>\s*(?=\$?\{)/g;
const CLASS_ATTR = /\bclass(?:Name)?\s*=\s*(["'])([^"']*)\1/;
// An attribute (icon=, start-icon=, startIcon=) or a key (icon:, "endIcon":).
// A kebab name ending in -icon is an attribute only; as a key it is usually an id.
const ATTRIBUTE = /(?<![\w$.\-"'])(icon|[a-z][a-zA-Z0-9]*Icon|[a-z][a-z0-9]*(?:-[a-z0-9]+)*-icon)\s*=(?![=>])\s*/g;
const KEY = /(?<![\w$.-])(["']?)(icon|[a-z][a-zA-Z0-9]*Icon|[a-z][a-z0-9]*(?:-[a-z0-9]+)*-icon)\1\s*\??:\s*/g;
const TEXT_CONTENT = /(?<![\w$.])([A-Za-z_$][\w$]*[iI]con[\w$]*)\.textContent\s*=\s*/g;
const ICON_MAP = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*(?=[{[])/g;
const STRING = /(["'`])([a-z0-9_]+)\1/g;

// The literals an expression can evaluate to: the value itself, or the
// branches of a ternary or a ?? / || fallback. A ternary's condition is no
// value (`layout === "list" ? "list" : "grid_view"` is list and grid_view; the
// compared "list" is not). Call arguments, subscripts and structures are not
// values of the prop, and neither is prose (`icon: shows one action` in a
// note). An attribute value is quoted or braced ({...} in JSX, ${...} in a
// template); a key's value is not a structure.
function valueLiterals(expression, { attribute = false } = {}) {
  let text = expression.trim();
  if (attribute) {
    if (text.startsWith("${")) text = text.slice(1);
    if (text.startsWith("{") && text.endsWith("}")) text = text.slice(1, -1).trim();
    else if (!/^["']/.test(text)) return [];
  }
  if (text.startsWith("{") || text.startsWith("[")) return [];
  let flat = "";
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ((ch === '"' || ch === "'" || ch === "`") && depth === 0) {
      const end = text.indexOf(ch, i + 1);
      flat += end < 0 ? text.slice(i) : text.slice(i, end + 1);
      i = end < 0 ? text.length : end;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      const end = text.indexOf(ch, i + 1);
      i = end < 0 ? text.length : end;
    } else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (depth === 0) flat += ch;
  }
  // Split at the ternary's ? and : outside strings (never ?? or ?.). A part
  // followed by ? is a condition, so a chain or a nested consequent keeps
  // only its branches.
  const parts = [{ text: "", condition: false }];
  let fallback = false;
  for (let i = 0; i < flat.length; i += 1) {
    const ch = flat[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = flat.indexOf(ch, i + 1);
      const stop = end < 0 ? flat.length : end + 1;
      parts.at(-1).text += flat.slice(i, stop);
      i = stop - 1;
    } else if (ch === "?" && flat[i + 1] === "?") {
      fallback = true;
      parts.at(-1).text += "??";
      i += 1;
    } else if (ch === "?" && flat[i + 1] !== ".") {
      parts.at(-1).condition = true;
      parts.push({ text: "", condition: false });
    } else if (ch === ":" && parts.length > 1) parts.push({ text: "", condition: false });
    else {
      if (ch === "|" && flat[i + 1] === "|") fallback = true;
      parts.at(-1).text += ch;
    }
  }
  if (!/^["'`]/.test(text) && parts.length === 1 && !fallback) return [];
  return parts.filter((part) => !part.condition).flatMap((part) => [...part.text.matchAll(STRING)].map((m) => m[2]));
}

function lineIndex(text) {
  const starts = [0];
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

// The expression after `=` or `:`: a quoted value, a {...} JSX expression, or
// everything up to the next , ; } or line end outside brackets.
function expressionAt(text, start) {
  if (text[start] === "$" && text[start + 1] === "{") return `$${expressionAt(text, start + 1)}`;
  const open = text[start];
  if (open === '"' || open === "'") {
    const end = text.indexOf(open, start + 1);
    return end < 0 ? "" : text.slice(start, end + 1);
  }
  let depth = 0;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = text.indexOf(ch, i + 1);
      if (end < 0) return text.slice(start);
      i = end;
    } else if ("{[(".includes(ch)) depth += 1;
    else if ("}])".includes(ch)) {
      if (depth === 0) return text.slice(start, i);
      depth -= 1;
      if (depth === 0 && open === "{") return text.slice(start, i + 1);
    } else if (depth === 0 && (ch === "," || ch === ";" || ch === "\n" || ch === ">")) return text.slice(start, i);
  }
  return text.slice(start);
}

function enclosingTag(text, index) {
  const lt = text.lastIndexOf("<", index);
  if (lt < 0 || text.slice(lt, index).includes(">")) return null;
  return text.slice(lt + 1).match(/^([a-zA-Z][\w.-]*)/)?.[1] ?? null;
}

export function scanIconNames(source, { props = iconProps(null) } = {}) {
  // JSON inside a string literal (\"startIcon\":\"logout\") reads like JSON
  // once the backslashes go; no newline moves, so line numbers hold.
  const text = source.replace(/\\(["'])/g, "$1");
  const found = [];
  const lineAt = lineIndex(text);
  const add = (name, index, context) => found.push({ name, line: lineAt(index), context });

  const iconElement = (tag, attrs) => tag === "n-icon" || tag === "Icon" || (attrs.match(CLASS_ATTR)?.[2].split(/\s+/) ?? []).includes("icon");
  for (const m of text.matchAll(ELEMENT_TEXT)) {
    const [, tag, attrs, name] = m;
    if (iconElement(tag, attrs)) found.push({ name, line: lineAt(m.index), context: `<${tag}> text`, certain: true });
  }
  // The expression child is the element's whole text, so its literals render
  // as the glyph or as a word: {open ? "close" : "menu"}, ${done ? "check" : "add"}.
  for (const m of text.matchAll(ELEMENT_EXPRESSION)) {
    const [, tag, attrs] = m;
    if (!iconElement(tag, attrs)) continue;
    const start = m.index + m[0].length;
    const expression = expressionAt(text, start);
    if (!new RegExp(`^\\s*<\\/${tag.replace(/\./g, "\\.")}\\s*>`).test(text.slice(start + expression.length))) continue;
    for (const name of valueLiterals(expression, { attribute: true })) found.push({ name, line: lineAt(m.index), context: `<${tag}> text`, certain: true });
  }

  for (const m of text.matchAll(ATTRIBUTE)) {
    const tag = enclosingTag(text, m.index);
    if (tag && props.skip.get(tag)?.has(m[1])) continue;
    for (const name of valueLiterals(expressionAt(text, m.index + m[0].length), { attribute: true })) add(name, m.index, m[1]);
  }
  for (const m of text.matchAll(KEY)) {
    if (m[2].includes("-") && !props.glyph.has(m[2])) continue;
    for (const name of valueLiterals(expressionAt(text, m.index + m[0].length))) add(name, m.index, m[2]);
  }
  // Toggle Group items="Label:value:icon[:fill]|...".
  for (const m of text.matchAll(/(?<![\w$.-])items\s*=\s*(["'])([^"']*)\1/g)) {
    if (!["n-toggle-group", "ToggleGroup"].includes(enclosingTag(text, m.index))) continue;
    for (const item of m[2].split("|")) {
      const icon = item.split(":")[2]?.trim();
      if (icon) add(icon, m.index, "items");
    }
  }
  for (const m of text.matchAll(TEXT_CONTENT)) {
    for (const name of valueLiterals(expressionAt(text, m.index + m[0].length))) add(name, m.index, `${m[1]}.textContent`);
  }

  for (const m of text.matchAll(ICON_MAP)) {
    if (!/icons?$/i.test(m[1]) && !/^icons?(?:By|For|Map|_BY|_FOR|_MAP)/i.test(m[1])) continue;
    const body = expressionAt(text, m.index + m[0].length);
    // A list holds names; a map holds them as values, never as keys.
    const values = body.startsWith("[") ? STRING : /:\s*(["'`])([a-z0-9_]+)\1/g;
    for (const s of body.matchAll(values)) add(s[2], m.index + m[0].length + s.index, m[1]);
  }

  const seen = new Set();
  return found.filter(({ name, line }) => {
    const key = `${line}:${name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
