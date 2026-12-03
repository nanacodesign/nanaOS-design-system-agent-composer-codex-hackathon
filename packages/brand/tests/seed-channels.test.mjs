import assert from "node:assert/strict";
import { test } from "node:test";
import { BRAND_CODE_PATTERN, COLOR_FORMATS, colorChannels, parseColor, seedFromChannels, suggestedBrandCode } from "../index.js";

test("the brand export carries the Seed editor's formats", () => {
  assert.deepEqual(Object.keys(COLOR_FORMATS), ["HEX", "RGB", "HSL", "OKLCH"]);
  assert.deepEqual(COLOR_FORMATS.RGB.channels.map((channel) => channel.label), ["R", "G", "B"]);
  assert.ok(Object.isFrozen(COLOR_FORMATS.OKLCH.channels));
});

test("every format commits the colour parseColor reads from the same input", () => {
  assert.equal(seedFromChannels("HEX", ["f55db5"]), parseColor("#f55db5").css);
  assert.equal(seedFromChannels("RGB", ["245", "93", "181"]), parseColor("rgb(245 93 181)").css);
  assert.equal(seedFromChannels("HSL", ["325", "88", "66"]), parseColor("hsl(325 88% 66%)").css);
  assert.equal(seedFromChannels("OKLCH", ["70", "0.2059", "348"]), parseColor("oklch(70% 0.2059 348)").css);
  assert.equal(seedFromChannels("HEX", ["f55db580"]), parseColor("#f55db580").css);
  assert.equal(seedFromChannels("HEX", ["f55db580"], "25"), parseColor("#f55db540").css);
});

test("unchanged channels keep the source Seed's chroma", () => {
  const seed = "oklch(70% 0.3 348)";
  for (const format of ["HEX", "RGB", "HSL"]) {
    assert.equal(seedFromChannels(format, colorChannels(seed, format).channels, undefined, seed), parseColor(seed).css, format);
  }
});

test("channels out of range or incomplete are refused with a reader-facing message", () => {
  assert.throws(() => seedFromChannels("RGB", ["256", "0", "0"]), /R must be between 0 and 255/);
  assert.throws(() => seedFromChannels("HSL", ["", "50", "50"]), /Enter a complete H value/);
  assert.throws(() => seedFromChannels("HEX", ["12345"]), /hexadecimal digits/);
  assert.throws(() => colorChannels("#fff", "CMYK"), /Unknown color format/);
});

test("Brand codes follow the pattern the engine enforces", () => {
  assert.equal(suggestedBrandCode("Ácme Studio"), "ac");
  assert.equal(suggestedBrandCode("42"), "brand");
  assert.ok(BRAND_CODE_PATTERN.test("orbit2"));
  for (const code of ["a50", "Orbit", "2go", "or-bit"]) assert.ok(!BRAND_CODE_PATTERN.test(code), code);
});
