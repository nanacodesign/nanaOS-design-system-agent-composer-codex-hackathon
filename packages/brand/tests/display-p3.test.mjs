// Display P3 support: chroma per gamut, twins, the media block, both-gamut
// contrast checks and the gamut warnings. Run with `npm run test:brand`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  BrandInputError, GAMUTS, apcaLc, brandThemeBlocks, deriveBrandSurface, deriveBrandTheme, deriveBrandTone, displayableChroma,
  inGamut, maxChromaInGamut, oklchToP3, oklchToSrgb, p3ToOklch, renderBrandThemeCss, srgbToOklch, wcagRatio,
} from "../index.js";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/srgb-baseline.json", import.meta.url), "utf8"));
const pink = fixture.themes.find((entry) => entry.label === "nana").config;
const withP3 = (config) => ({ ...config, gamuts: ["srgb", "p3"] });
const srgbOnly = (config) => ({ ...config, gamuts: ["srgb"] });
const red = { schemaVersion: 1, seed: "oklch(56% 0.2265 24)", name: "Red", customizations: [], exportPolicy: null };

// An HSL hue to its canonical OKLCH hue, the way the lightness lie demo picks its columns.
function hslHue(hue) {
  const channel = (n) => { const k = (n + hue / 30) % 12; return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return srgbToOklch({ r: channel(0), g: channel(8), b: channel(4) }).H;
}

test("Display P3 holds more chroma than sRGB at the same L and H", () => {
  for (const [name, hsl, expected] of [["Cyan", 180, 0.1146], ["Spring green", 150, 0.1873], ["Blue", 240, 0.2999], ["Red", 0, 0.2305]]) {
    const H = hslHue(hsl);
    assert.equal(displayableChroma(50, 1, H, "p3"), expected, name);
    assert.ok(displayableChroma(50, 1, H, "p3") > displayableChroma(50, 1, H), name + " gains chroma in P3");
  }
  for (let L = 5; L <= 95; L += 10) {
    for (let H = 0; H < 360; H += 20) {
      const srgb = maxChromaInGamut(L, H);
      const p3 = maxChromaInGamut(L, H, 28, "p3");
      assert.ok(p3 >= srgb, `L ${L} H ${H}: P3 never holds less than sRGB`);
      assert.ok(inGamut(L, p3, H, 1e-7, "p3") && !inGamut(L, p3 + 1e-3, H, 1e-7, "p3"), `L ${L} H ${H}: P3 boundary`);
      assert.ok(inGamut(L, srgb, H, 1e-7, "p3"), `L ${L} H ${H}: the sRGB boundary sits inside P3`);
    }
  }
  assert.equal(maxChromaInGamut(0, 180, 28, "p3"), 0);
  assert.equal(maxChromaInGamut(100, 180, 28, "p3"), 0);
  assert.throws(() => maxChromaInGamut(50, 180, 28, "rec2020"), (error) => error instanceof BrandInputError && error.code === "invalid-gamut");
});

test("P3 conversions round trip, share the sRGB transfer curve and score like sRGB on shared colors", () => {
  // A grey is the same grey in both gamuts, to matrix round-off.
  const greyP3 = oklchToP3(50, 0, 0);
  const greySrgb = oklchToSrgb(50, 0, 0);
  for (const channel of ["r", "g", "b"]) assert.ok(Math.abs(greyP3[channel] - greySrgb[channel]) < 1e-12, channel);
  for (const [L, C, H] of [[56, 0.2305, 354], [50, 0.1146, 195], [83, 0.1416, 354], [30, 0.05, 260]]) {
    const back = p3ToOklch(oklchToP3(L, C, H));
    assert.equal(back.L, L);
    assert.equal(back.H, H);
    assert.ok(Math.abs(back.C - C) <= 0.0001, `C ${C} round trips as ${back.C}`);
  }
  const white = { r: 1, g: 1, b: 1 };
  assert.ok(Math.abs(apcaLc(oklchToP3(30, 0, 0), white, "p3") - apcaLc(oklchToSrgb(30, 0, 0), white)) < 0.01);
  // The pink Seed is the same color in both gamuts, so both paths agree within the weights' precision.
  const seed = [56, 0.2305, 354];
  assert.ok(Math.abs(apcaLc(white, oklchToP3(...seed), "p3") - apcaLc(white, oklchToSrgb(...seed))) < 2);
  assert.ok(Math.abs(wcagRatio(white, oklchToP3(...seed), "p3") - wcagRatio(white, oklchToSrgb(...seed))) < 0.05);
});

test("a Brand that lists p3 keeps its sRGB values and adds P3 twins at the same L, H and alpha", () => {
  const theme = deriveBrandTheme(withP3(pink));
  const base = deriveBrandTheme(srgbOnly(pink));
  assert.deepEqual(theme.gamuts, ["srgb", "p3"]);
  assert.deepEqual(deriveBrandTheme(pink).gamuts, ["srgb", "p3"], "both gamuts by default");
  assert.deepEqual(base.config.gamuts, ["srgb"], "the opt out is echoed");
  assert.equal(base.semanticP3, null);
  assert.deepEqual(theme.semantic, base.semantic);
  assert.deepEqual(theme.semanticRefs, base.semanticRefs);
  const summary = ({ id, passed, actual }) => ({ id, passed, actual });
  assert.deepEqual(theme.report.checks.filter((check) => check.gamut === "srgb").map(summary), base.report.checks.map(summary));
  // The rest in the Seed's theme keeps the Seed; gamut-rule roles take the Seed's share of P3.
  const seed = theme.seed.requested;
  assert.equal(theme.seed.cusp, 0.23059869);
  assert.equal(theme.seed.cuspP3, 0.25894971);
  assert.deepEqual(theme.semanticP3.primary.light, seed);
  for (const role of Object.keys(theme.semantic)) {
    for (const mode of ["light", "dark"]) {
      const srgb = theme.semantic[role][mode];
      const p3 = theme.semanticP3[role][mode];
      assert.equal(p3.L, srgb.L, `${role} ${mode} L`);
      assert.equal(p3.H, srgb.H, `${role} ${mode} H`);
      assert.equal(p3.alpha, srgb.alpha, `${role} ${mode} alpha`);
      assert.ok(p3.C >= srgb.C, `${role} ${mode}: P3 chroma never below sRGB`);
      assert.ok(inGamut(p3.L, p3.C, p3.H, 1e-7, "p3"), `${role} ${mode} fits P3`);
    }
  }
  const hover = theme.semantic["primary-hover"].light;
  assert.deepEqual(theme.semanticP3["primary-hover"].light, deriveBrandTone(seed, hover.L, "p3"));
  assert.deepEqual(theme.semanticP3["primary-hover"].light, { L: 60, C: 0.2773, H: 354 });
  assert.deepEqual(theme.semanticP3.primary.dark, { L: 83, C: 0.1416, H: 354 });
  assert.deepEqual(theme.semanticP3["tone-dim2"].light, deriveBrandSurface(seed, { L: 96, C: 0, H: 0 }, { theme: "light", gamut: "p3" }));
  assert.deepEqual(theme.semanticP3["tone-dim2"].light, { L: 96, C: 0.0297, H: 354 });
  assert.deepEqual(theme.semanticP3["hover-background"].dark, deriveBrandSurface(seed, { L: 32, C: 0, H: 0 }, { theme: "dark", strength: 0.25, gamut: "p3" }));
  // The palette carries one P3 value per generated Primitive under the sRGB name.
  const primitives = theme.palette.primitives;
  assert.deepEqual(primitives.map(({ name, cssValue }) => ({ name, cssValue })), base.palette.primitives.map(({ name, cssValue }) => ({ name, cssValue })));
  const seedPrimitive = primitives.find((primitive) => primitive.name === "pink-56-na");
  assert.equal(seedPrimitive.cssValueP3, seedPrimitive.cssValue);
  assert.equal(primitives.filter((primitive) => primitive.cssValueP3 && primitive.cssValueP3 !== primitive.cssValue).length, 16);
  for (const primitive of primitives) {
    if (primitive.source === "system") { assert.equal(primitive.colorP3, null); continue; }
    assert.equal(primitive.colorP3.L, primitive.color.L, primitive.name);
    assert.equal(primitive.colorP3.H, primitive.color.H, primitive.name);
    assert.equal(primitive.cssValueP3, `oklch(${primitive.colorP3.L}% ${primitive.colorP3.C} ${primitive.colorP3.H})`);
  }
});

test("the export adds one Display P3 block after :root holding only the differing Primitives", () => {
  const theme = deriveBrandTheme(withP3(pink));
  const css = renderBrandThemeCss(theme);
  const blocks = brandThemeBlocks(theme);
  assert.equal(css.split("@media (color-gamut: p3) {").length, 2);
  const afterMedia = css.split("@media (color-gamut: p3) {")[1];
  const block = afterMedia.slice(0, afterMedia.indexOf("\n  }\n") + 5);
  assert.match(block, /^\n    :root \{\n(      --[\w-]+: oklch\([^)]*\);\n)+    \}\n  \}\n$/);
  const differing = theme.palette.primitives.filter((primitive) => primitive.cssValueP3 && primitive.cssValueP3 !== primitive.cssValue);
  assert.equal(blocks.primitivesP3.length, differing.length);
  for (const primitive of differing) assert.ok(block.includes(`--${primitive.name}: ${primitive.cssValueP3};`), primitive.name);
  for (const primitive of theme.palette.primitives.filter((candidate) => !differing.includes(candidate))) {
    assert.ok(!block.includes(`--${primitive.name}:`), primitive.name + " stays out of the P3 block");
  }
  const rootAt = css.indexOf("\n  :root {");
  const mediaAt = css.indexOf("\n  @media (color-gamut: p3) {");
  const brandAt = css.indexOf('[data-brand-color~="brand"]');
  assert.ok(rootAt > -1 && rootAt < mediaAt && mediaAt < brandAt, "order: :root, the P3 block, then the scopes");
  const semanticLines = (text) => text.split("\n").filter((line) => line.includes("light-dark(") || line.includes("var(--")).join("\n");
  assert.equal(semanticLines(css), semanticLines(renderBrandThemeCss(deriveBrandTheme(srgbOnly(pink)))));
  assert.equal(css, renderBrandThemeCss(deriveBrandTheme(pink)), "the default export is the P3 export");
  assert.match(css, /Display P3 screens repaint the Primitives under @media \(color-gamut: p3\)/);
  const scoped = renderBrandThemeCss(theme, { scope: ".portal-brand-preview", layer: null });
  assert.match(scoped, /@media \(color-gamut: p3\) \{\n    \.portal-brand-preview \{\n      --pink-98-na: oklch\(98% 0\.0146 354\);\n/);
  assert.doesNotMatch(scoped, /@layer/);
  assert.doesNotMatch(renderBrandThemeCss(deriveBrandTheme(srgbOnly(pink))), /color-gamut/);
  assert.deepEqual(brandThemeBlocks(deriveBrandTheme(srgbOnly(pink))).primitivesP3, []);
  // A supplied palette must carry the same P3 values.
  assert.throws(() => brandThemeBlocks(theme, { ...theme.palette, primitives: theme.palette.primitives.map((primitive) => ({ ...primitive, cssValueP3: primitive.cssValue })) }),
    (error) => error instanceof BrandInputError && error.code === "invalid-palette");
});

test("contrast is measured in both gamuts and every check names its gamut", () => {
  const theme = deriveBrandTheme(withP3(pink));
  const srgb = theme.report.checks.filter((check) => check.gamut === "srgb");
  const p3 = theme.report.checks.filter((check) => check.gamut === "p3");
  assert.deepEqual(theme.report.scope.gamuts, ["srgb", "p3"]);
  assert.equal(srgb.length + p3.length, theme.report.checks.length);
  assert.equal(srgb.length, deriveBrandTheme(srgbOnly(pink)).report.checks.length);
  // Every contrast pair is measured again in P3; the state separation rows are a family property measured once.
  assert.equal(p3.length, srgb.filter((check) => check.actual.apca != null).length);
  for (const check of p3) {
    assert.match(check.id, /\/p3$/);
    assert.ok(check.foreground.effectiveP3 && check.background.effectiveP3, check.id);
    assert.equal(check.foreground.effectiveSrgb, undefined);
    assert.match(check.message, /Measured in Display P3\.$/);
    assert.ok(["p3", "out-of-p3"].includes(check.foreground.gamut));
    const twin = srgb.find((candidate) => candidate.id === check.id.replace(/\/p3$/, ""));
    assert.ok(twin, check.id + " has an sRGB twin");
    assert.ok(Math.abs(check.actual.apca - twin.actual.apca) < 6, `${check.id}: Lc ${check.actual.apca} vs ${twin.actual.apca}`);
    assert.equal(Math.round(Math.abs(apcaLc(check.foreground.effectiveP3, check.background.effectiveP3, "p3")) * 10) / 10, check.actual.apca);
  }
  assert.ok(theme.report.baselineIssues.every((issue) => !issue.checkId.endsWith("/p3")), "System baseline findings are reported once");
  assert.deepEqual(theme.report.warnings, []);
  // The Red preset passes in sRGB and misses one pair only on a Display P3 screen.
  const redP3 = deriveBrandTheme(withP3(red));
  assert.equal(deriveBrandTheme(srgbOnly(red)).report.warnings.length, 0);
  assert.equal(redP3.report.warnings.length, 1);
  assert.equal(redP3.report.warnings[0].code, "contrast-warning");
  assert.match(redP3.report.warnings[0].checkId, /\/p3$/);
  assert.match(redP3.report.warnings[0].message, /Measured in Display P3\.$/);
});

test("a Seed or custom color outside Display P3 is reported beside the sRGB warning", () => {
  const wide = { schemaVersion: 1, seed: "oklch(56% 0.27 354)", name: "Wide", customizations: [], exportPolicy: null };
  const seedCodes = (theme) => theme.report.warnings.map((warning) => warning.code).filter((code) => code.startsWith("seed"));
  assert.deepEqual(seedCodes(deriveBrandTheme(withP3({ ...wide, seed: "oklch(56% 0.25 354)" }))), ["seed-out-of-srgb"]);
  assert.deepEqual(seedCodes(deriveBrandTheme(withP3(wide))), ["seed-out-of-srgb", "seed-out-of-p3"]);
  assert.deepEqual(seedCodes(deriveBrandTheme(srgbOnly(wide))), ["seed-out-of-srgb"]);
  const custom = withP3({ ...pink, customizations: [{ id: "wide-tone", targets: [{ role: "tone-dim2", theme: "light" }], color: "oklch(96% 0.08 354)" }] });
  const theme = deriveBrandTheme(custom);
  const codes = theme.report.warnings.map((warning) => warning.code);
  assert.ok(codes.includes("custom-color-out-of-srgb") && codes.includes("custom-color-out-of-p3"), codes.join());
  assert.ok(!deriveBrandTheme({ ...custom, gamuts: ["srgb"] }).report.warnings.some((warning) => warning.code === "custom-color-out-of-p3"));
  // An explicit color is painted as entered in both gamuts.
  assert.deepEqual(theme.semanticP3["tone-dim2"].light, theme.semantic["tone-dim2"].light);
});

test("gamuts must list srgb, optionally p3, without duplicates", () => {
  for (const gamuts of [[], ["p3"], ["srgb", "srgb"], ["srgb", "rec2020"], "p3"]) {
    assert.throws(() => deriveBrandTheme({ ...pink, gamuts }), (error) => error instanceof BrandInputError && error.code === "invalid-gamuts", JSON.stringify(gamuts));
  }
  assert.deepEqual(deriveBrandTheme({ ...pink, gamuts: ["p3", "srgb"] }).gamuts, ["srgb", "p3"]);
  const defaults = deriveBrandTheme(pink).gamuts;
  assert.equal(deriveBrandTheme({ ...pink, gamuts: defaults }).config.gamuts, undefined, "the default gamuts are not echoed");
  assert.deepEqual(GAMUTS, ["srgb", "p3"]);
});
