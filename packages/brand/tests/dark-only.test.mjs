// Dark only Brands: the Seed stays the Dark rest, the checked Switch thumb is
// chosen by contrast, and states with no brighter readable step go darker.
// Run with `npm run test:brand`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveBrandTheme, formatOklch, renderBrandThemeCss } from "../index.js";
import { SWITCH_TRACK_CONSUMERS } from "../recipes.js";

const pastel = { seed: "#f7d4ea", brandCode: "na", themes: ["dark"] };
const pink = { seed: "oklch(56% 0.2305 354)", brandCode: "na" };
// Required Brand pairs; System baseline findings belong to the System.
const required = (theme, mode) => theme.report.checks.filter((check) =>
  check.theme === mode && check.required !== false && check.gamut === "srgb" && check.cause !== "system-baseline-failure");
const thumbChecks = (theme, mode) => theme.report.checks.filter((check) =>
  check.theme === mode && check.gamut === "srgb" && check.consumer === SWITCH_TRACK_CONSUMERS.join(", "));

test("a pale Dark only Seed keeps its rest and passes with the inverse thumb", () => {
  const theme = deriveBrandTheme(pastel);
  assert.equal(formatOklch(theme.semantic.primary.dark), "oklch(91% 0.0482 340)");
  assert.deepEqual(theme.thumb, { light: "background-thumb", dark: "foreground-inverse" });
  assert.deepEqual(theme.report.scope.thumb, theme.thumb);
  assert.deepEqual(required(theme, "dark").filter((check) => !check.passed).map((check) => check.id), []);
  const thumbs = thumbChecks(theme, "dark");
  assert.equal(thumbs.length, 3);
  assert.ok(thumbs.every((check) => check.foreground.role === "foreground-inverse" && check.passed && check.apca >= 30));
  const css = renderBrandThemeCss(theme);
  assert.match(css, /\[data-brand-color~="brand"\][^{]*\{[^}]*--brand-color-thumb: light-dark\(var\(--white\), var\(--neutral-20\)\);/);
  assert.match(css, /\[data-brand-color~="system"\][^{]*\{[^}]*--brand-color-thumb: var\(--background-thumb\);/);
});

test("hover and pressed step darker when the Seed sits at the lightness end", () => {
  const theme = deriveBrandTheme(pastel);
  const [rest, hover, pressed] = ["primary", "primary-hover", "primary-pressed"].map((role) => theme.semantic[role].dark.L);
  assert.ok(hover < pressed && pressed < rest, `${rest} ${hover} ${pressed}`);
  assert.ok(rest - pressed >= 2 && pressed - hover >= 2);
  assert.ok(theme.report.checks.filter((check) => check.id.endsWith("/state-separation")).every((check) => check.passed));
  assert.deepEqual(theme.derivationWarnings, []);
});

test("a Brand whose white thumb reads keeps it and emits no thumb binding", () => {
  const theme = deriveBrandTheme(pink);
  assert.deepEqual(theme.thumb, { light: "background-thumb", dark: "background-thumb" });
  assert.doesNotMatch(renderBrandThemeCss(theme), /--brand-color-thumb/);
  assert.ok(thumbChecks(theme, "dark").every((check) => check.foreground.role === "background-thumb" && check.passed));
  assert.ok(theme.semantic["primary-hover"].dark.L > theme.semantic.primary.dark.L && theme.semantic["primary-pressed"].dark.L > theme.semantic.primary.dark.L);
});

test("a WCAG Brand flips the Dark thumb its fitted tracks cannot carry in white", () => {
  const theme = deriveBrandTheme({ ...pink, contrastStandard: "wcag" });
  assert.equal(theme.thumb.dark, "foreground-inverse");
  const thumbs = thumbChecks(theme, "dark");
  assert.equal(thumbs.length, 3);
  assert.ok(thumbs.every((check) => check.passed && check.wcag >= 3));
});

test("a mid-lightness Dark only Seed still reports its failing pairs as entered", () => {
  const theme = deriveBrandTheme({ ...pink, themes: ["dark"] });
  assert.equal(formatOklch(theme.semantic.primary.dark), "oklch(56% 0.2305 354)");
  assert.equal(theme.report.scope.seedTheme, "dark");
  assert.equal(theme.thumb.dark, "background-thumb");
  assert.ok(required(theme, "dark").some((check) => !check.passed));
});
