// With Display P3 off, the engine's sRGB output is byte identical to the
// engine before P3 support: fixtures/srgb-baseline.json holds that engine's
// CSS, revisions and maxChromaInGamut grid, captured on 2026-10-27.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { deriveBrandTheme, displayableChroma, inGamut, maxChromaInGamut, renderBrandThemeCss } from "../index.js";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/srgb-baseline.json", import.meta.url), "utf8"));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");

test("every fixture Brand renders the same CSS, revision and check count with P3 off", () => {
  for (const entry of fixture.themes) {
    const configs = [{ ...entry.config, gamuts: ["srgb"] }];
    // Omitting gamuts is the same contract while the default is sRGB only.
    if (deriveBrandTheme(entry.config).gamuts.length === 1) configs.push(entry.config);
    for (const config of configs) {
      const theme = deriveBrandTheme(config);
      assert.equal(renderBrandThemeCss(theme), entry.css, entry.label);
      assert.equal(sha256(renderBrandThemeCss(theme, { scope: ".portal-brand-preview", layer: null })), entry.scopedCssSha256, entry.label + " scoped");
      assert.equal(theme.revision, entry.revision, entry.label + " revision");
      assert.equal(theme.report.checks.length, entry.checkCount, entry.label + " checks");
      assert.deepEqual(theme.report.warnings.map((warning) => warning.code), entry.warnings, entry.label + " warnings");
      assert.equal(theme.semanticP3, null);
      assert.ok(theme.palette.primitives.every((primitive) => primitive.colorP3 === null && primitive.cssValueP3 === null));
      assert.ok(theme.report.checks.every((check) => check.gamut === "srgb" && !check.id.endsWith("/p3")));
    }
  }
});

test("the sRGB chroma ceiling is unchanged across the lightness and hue grid", () => {
  for (const [L, H, max] of fixture.grid) {
    assert.equal(maxChromaInGamut(L, H), max, `L ${L} H ${H}`);
    assert.equal(maxChromaInGamut(L, H, 28, "srgb"), max, `L ${L} H ${H} explicit`);
    assert.equal(displayableChroma(L, 0.4, H), Math.floor((max + 1e-9) * 1e4) / 1e4);
    assert.equal(inGamut(L, max, H, 1e-7), true);
  }
});
