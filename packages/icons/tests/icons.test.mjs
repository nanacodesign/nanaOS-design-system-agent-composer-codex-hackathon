// npm run test:icons
// The Material Symbols pipeline: the pin, the subsetter, the icons.json
// reader, the source scan and the nanaos-icons bin end to end. The end to
// end test reads the published stylesheet, so run `npm run build:package`
// first in a fresh checkout.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CODEPOINTS_FILE,
  FONT_KEY,
  FULL_FONT_FILE,
  PINNED_AXES,
  drawNames,
  iconProps,
  productFontFaceCss,
  readCodepoints,
  readIconList,
  readRegistry,
  resolveFullFont,
  scanIconNames,
  sha256,
  subsetMaterialSymbols,
  verifyPinned,
} from "../material-symbols.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const FONTS = join(ROOT, "src/components/icon/fonts");
const BIN = join(ROOT, "packages/icons/index.js");
const registry = readRegistry(join(ROOT, "src/components/icon/icons.registry.json"));
const codepoints = readCodepoints(join(FONTS, CODEPOINTS_FILE));
const names = (text, props) => scanIconNames(text, props ? { props } : undefined).map((hit) => hit.name);

test("the checkout's full fonts and codepoints are the pinned bytes", () => {
  for (const key of [FONT_KEY, "codepoints"]) {
    const file = key === "codepoints" ? CODEPOINTS_FILE : FULL_FONT_FILE;
    assert.equal(verifyPinned(readFileSync(join(FONTS, file)), registry.source, key), null, file);
  }
  const missing = registry.names.filter((name) => !codepoints.has(name));
  assert.deepEqual(missing, [], "every registered glyph is in the pinned font");
});

test("the subset draws each requested name like the full font at the pinned grade and optical size, on every fill and weight, and nothing else", async () => {
  const full = readFileSync(join(FONTS, FULL_FONT_FILE));
  const wanted = ["search", "sports_esports", "category", "home"];
  const subset = await subsetMaterialSymbols(full, wanted);
  assert.ok(subset.length < 8_000, `four glyphs stay small (${subset.length} bytes)`);
  const points = [];
  for (const FILL of [0, 0.5, 0.995, 1]) for (const wght of [100, 400, 700]) points.push({ FILL, wght, ...PINNED_AXES });
  const a = await drawNames(full, [...wanted, "pets"], points);
  const b = await drawNames(subset, [...wanted, "pets"], points);
  // Pinning merges the deltas that mixed weight with grade or optical size into
  // whole font units, so a point may sit up to one unit (under 0.03px at 24px)
  // from the full font's at a weight corner. The outline is otherwise identical.
  const NUMBER = /-?\d+(?:\.\d+)?/g;
  const near = (path, reference) => {
    if (path === null || reference === null) return path === reference;
    const [x, y] = [path.match(NUMBER) ?? [], reference.match(NUMBER) ?? []];
    return path.replace(NUMBER, "#") === reference.replace(NUMBER, "#") && x.every((value, i) => Math.abs(value - y[i]) <= 1);
  };
  for (const name of wanted) assert.ok(b.get(name).every((path, i) => near(path, a.get(name)[i])), name);
  assert.ok(b.get("pets").every((path) => path === null), "an unrequested glyph is not in the subset");
  const [thin, bold] = [b.get("search")[0], b.get("search")[2]];
  assert.notEqual(thin, bold, "weight still varies");
  assert.notEqual(b.get("home")[1], b.get("home")[10], "fill still varies");
  // Grade and optical size are pinned: moving them changes the full font, never the subset.
  const moved = [{ FILL: 0, wght: 400, GRAD: 200, opsz: 48 }];
  assert.notEqual((await drawNames(full, ["search"], moved)).get("search")[0], a.get("search")[1], "the full font still has grade and optical size");
  assert.equal((await drawNames(subset, ["search"], moved)).get("search")[0], b.get("search")[1], "the subset ignores grade and optical size");
});

test("resolveFullFont downloads into the cache once, verifies the pin, and refuses other bytes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nanaos-icons-cache-"));
  const bytes = readFileSync(join(FONTS, FULL_FONT_FILE));
  let calls = 0;
  const fetchImpl = async (url) => {
    calls += 1;
    assert.match(url, /^https:\/\/raw\.githubusercontent\.com\/google\/material-design-icons\/[0-9a-f]{40}\/variablefont\/MaterialSymbolsOutlined%5BFILL%2CGRAD%2Copsz%2Cwght%5D\.woff2$/);
    return new Response(bytes);
  };
  const first = await resolveFullFont({ source: registry.source, dirs: [dir], cacheDir: dir, fetchImpl });
  const second = await resolveFullFont({ source: registry.source, dirs: [dir], cacheDir: dir, fetchImpl });
  assert.equal(calls, 1);
  assert.equal(sha256(first.buffer), registry.source.files[FONT_KEY].sha256);
  assert.equal(second.from, join(dir, FULL_FONT_FILE));
  const bad = mkdtempSync(join(tmpdir(), "nanaos-icons-bad-"));
  await assert.rejects(resolveFullFont({ source: registry.source, dirs: [], cacheDir: bad, fetchImpl: async () => new Response("nope") }), /does not match the pin/);
  writeFileSync(join(bad, FULL_FONT_FILE), "tampered");
  await assert.rejects(resolveFullFont({ source: registry.source, dirs: [bad] }), /does not match the pinned font/);
});

test("readIconList validates icons.json", () => {
  const dir = mkdtempSync(join(tmpdir(), "nanaos-icons-list-"));
  assert.equal(readIconList(dir, codepoints), null);
  writeFileSync(join(dir, "icons.json"), JSON.stringify({ icons: ["article", "article", "Bad-Name", "not_a_glyph_at_all"], styles: ["outlined"], extra: 1 }));
  const errors = readIconList(dir, codepoints).errors.join("\n");
  for (const expected of ['unknown key "extra"', '"article" is listed twice', '"Bad-Name" is not a snake_case', '"not_a_glyph_at_all" is not a Material Symbols glyph', '"styles" is not a setting', '"out" names']) {
    assert.ok(errors.includes(expected), expected);
  }
  writeFileSync(join(dir, "icons.json"), JSON.stringify({ icons: ["article"], out: "fonts" }));
  const ok = readIconList(dir, codepoints);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.out, join(dir, "fonts"));
});

test("the scan finds glyph names where a product names them", () => {
  assert.deepEqual(names('<span class="list__item-icon icon" aria-hidden="true">token</span>'), ["token"]);
  assert.deepEqual(names("<n-icon size=\"24\">pets</n-icon> <Icon>home</Icon>"), ["pets", "home"]);
  assert.deepEqual(names('<n-button start-icon="open_in_new" end-icon=\'north_east\'>'), ["open_in_new", "north_east"]);
  assert.deepEqual(names('<Button startIcon={open ? "expand_less" : "expand_more"} />'), ["expand_less", "expand_more"]);
  assert.deepEqual(names("html`<n-button end-icon=${done ? \"check\" : \"\"}>`"), ["check"]);
  assert.deepEqual(names('{ label: "Notes", icon: "chat_bubble" }, { "endIcon": "arrow_forward" }'), ["chat_bubble", "arrow_forward"]);
  assert.deepEqual(names('options=\'[{"value":"light","icon":"light_mode"}]\''), ["light_mode"]);
  assert.deepEqual(names('"<n-menu options=\'[{\\"startIcon\\":\\"logout\\"}]\'>"'), ["logout"]);
  assert.deepEqual(names('button(doc, "Save", { "start-icon": "save" })'), ["save"]);
  assert.deepEqual(names('const KIND_ICONS = { article: "article", note: "chat_bubble" } as const;'), ["article", "chat_bubble"]);
  assert.deepEqual(names('const POPULAR_ICONS = ["favorite", "delete"];'), ["favorite", "delete"]);
  assert.deepEqual(names('glyphIcon.textContent = "chevron_right";'), ["chevron_right"]);
  assert.deepEqual(names('<n-toggle-group items="Grid:grid:grid_view|List:list:view_list|Plain:plain">'), ["grid_view", "view_list"]);
  // An expression child of an icon element: its branches render as the glyph or as a word.
  assert.deepEqual(names('<span slot="icon-only" className="icon icon--fill">{layout === "list" ? "list" : "grid_view"}</span>'), ["list", "grid_view"]);
  assert.deepEqual(names('<span className="icon">{\n  open\n    ? "close"\n    : "menu"\n}</span>'), ["close", "menu"]);
  assert.deepEqual(names('<span className="callout__icon icon" aria-hidden="true">{block.icon ?? "bookmark"}</span>'), ["bookmark"]);
  assert.deepEqual(names('<Icon>{open ? "expand_less" : "expand_more"}</Icon>'), ["expand_less", "expand_more"]);
  assert.deepEqual(names('html`<span class="icon">${done ? "check" : "add"}</span>`'), ["check", "add"]);
  // A ternary's condition is no value, in a child, a prop or a key.
  assert.deepEqual(names('<Button startIcon={theme === "dark" ? "dark_mode" : "light_mode"} />'), ["dark_mode", "light_mode"]);
  assert.deepEqual(names('{ icon: kind === "note" ? "chat_bubble" : kind === "list" ? "list" : "article" }'), ["chat_bubble", "list", "article"]);
  assert.deepEqual(names('{ icon: item?.icon ?? "home" }'), ["home"]);
});

test("the scan skips what is not a glyph name", () => {
  assert.deepEqual(names('"components-icon": "done"'), [], "a kebab id ending in -icon is not an icon key");
  assert.deepEqual(names('icon: { brand: "github", size: "14" }'), [], "a structure is not a value");
  assert.deepEqual(names('const icon = document.createElement("span");'), [], "call arguments are not values");
  assert.deepEqual(names('"note": "• icon: shows one icon-only action, \'commit\' in prose"'), [], "prose is not a value");
  assert.deepEqual(names('previewLabel: "track-size=40 icon=volume_up"'), [], "an unquoted attribute inside a string is prose");
  assert.deepEqual(names('<span class="list__item-icon">token</span> .icon:hover { color: red }'), [], "a class that only contains icon is not .icon");
  assert.deepEqual(names('<span className="label">{open ? "close" : "menu"}</span>'), [], "the child of a non-icon element is text");
  assert.deepEqual(names('<span className="icon">{VIEWS[id].icon}</span> <span className="icon">{t("menu")}</span>'), [], "no literal, or only a call argument");
  assert.deepEqual(names('<span className="icon">{open ? "close" : "menu"} more</span>'), [], "an expression that is not the whole text");
  // No shipped component has an enum-typed icon prop, so a contract written
  // here gives one a placement enum: its values are placements, never glyphs.
  const contract = join(mkdtempSync(join(tmpdir(), "nanaos-icons-contract-")), "components.json");
  writeFileSync(contract, JSON.stringify({ components: {
    "placement-demo": { contract: { name: "Placement Demo", tag: "n-placement-demo", props: [{ name: "icon", attribute: "icon", type: ["start", "end", "none"] }] } },
  } }));
  const placement = iconProps(contract);
  assert.deepEqual(names('<n-placement-demo icon="start">', placement), [], "an enum-typed icon prop is a placement");
  assert.deepEqual(names('<PlacementDemo icon="start" />', placement), [], "the React name of an enum-typed icon prop is a placement too");
  assert.deepEqual(names('<n-button icon="start">', placement), ["start"], "another element's icon prop still names a glyph");
  // The shipped contracts type every icon prop as a glyph name.
  const props = iconProps(join(ROOT, "generated/contracts/components.json"));
  assert.deepEqual(names('<n-button icon="start">', props), ["start"]);
});

test("the product @font-face keeps nanaOS's descriptors and its layer order", () => {
  // The published dist/nanaos.css: layer order first, the face in nanaos.components.
  const css = `@layer nanaos.reset, nanaos.base, nanaos.tokens, nanaos.rules, nanaos.capabilities, nanaos.components, nanaos.patterns, nanaos.product;\n@layer nanaos.components {\n@font-face {\n  font-family: "Material Symbols Outlined";\n  font-weight: 100 700;\n  src: url("../icons/material-symbols/fonts/material-symbols-outlined.subset.woff2") format("woff2");\n  font-display: block;\n}\n}`;
  assert.throws(() => productFontFaceCss(css.split("\n").slice(1).join("\n")), /no layer order statement/);
  const out = productFontFaceCss(css);
  assert.match(out, /^@layer nanaos\.reset,.*nanaos\.product;$/m);
  assert.match(out, /@layer nanaos\.product \{/);
  assert.match(out, /font-family: "Material Symbols Outlined";\n\s+font-weight: 100 700;\n\s+src: url\("\.\/material-symbols-outlined\.subset\.woff2"\) format\("woff2"\);\n\s+font-display: block;/);
  assert.equal(out.match(/@font-face/g).length, 1);
});

test("nanaos-icons build and check, end to end", () => {
  const product = mkdtempSync(join(tmpdir(), "nanaos-icons-product-"));
  const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { cwd: product, encoding: "utf8" });
  mkdirSync(join(product, "app"));
  writeFileSync(join(product, "app/search.tsx"), 'const KIND_ICONS = { article: "article", note: "chat_bubble", experiment: "sports_esports" };\n');
  assert.equal(run("build").status, 2, "no icons.json is a usage error");
  assert.equal(run("check").status, 1, "nanaOS's subset lacks chat_bubble and sports_esports");

  writeFileSync(join(product, "icons.json"), JSON.stringify({ icons: ["chat_bubble", "sports_esports"], out: "app/fonts" }));
  const built = run("build", "--source", FONTS);
  assert.equal(built.status, 0, built.stderr);
  const manifest = JSON.parse(readFileSync(join(product, "app/fonts/material-symbols.subset.json"), "utf8"));
  assert.equal(manifest.font.file, "material-symbols-outlined.subset.woff2");
  assert.ok(manifest.icons.includes("sports_esports") && registry.names.every((name) => manifest.icons.includes(name)));
  const checked = run("check");
  assert.equal(checked.status, 0, checked.stderr);

  writeFileSync(join(product, "app/row.tsx"), '<n-icon icon="pets"></n-icon>\n');
  const missing = run("check");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /app\/row\.tsx:1: "pets" \(icon\) is not in the subset/);
  writeFileSync(join(product, "app/row.tsx"), '<n-icon icon="pets"></n-icon> {/* nanaos-allow-icon */}\n');
  assert.equal(run("check").status, 0, "an allow comment skips the line");
  writeFileSync(join(product, "app/row.tsx"), '<span className="icon" aria-hidden="true">{open ? "pets" : "chat_bubble"}</span>\n');
  assert.match(run("check").stderr, /app\/row\.tsx:1: "pets" \(<span> text\) is not in the subset/, "a glyph in an expression child is checked");

  writeFileSync(join(product, "icons.json"), JSON.stringify({ icons: ["chat_bubble", "sports_esports", "pets"], out: "app/fonts" }));
  const stale = run("check");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /the subset lacks pets/);
  writeFileSync(join(product, "app/fonts/material-symbols-outlined.subset.woff2"), "edited");
  assert.match(run("check").stderr, /does not match material-symbols\.subset\.json/);
});
