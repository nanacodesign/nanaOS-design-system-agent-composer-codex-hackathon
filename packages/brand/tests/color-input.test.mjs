import assert from "node:assert/strict";
import { test } from "node:test";
import { BrandInputError, canonicalColor, deriveBrandTheme, parseColor } from "../index.js";

const sameColour = (input, expected) => {
  const actual = parseColor(input);
  const reference = parseColor(expected);
  assert.deepEqual(canonicalColor(actual), canonicalColor(reference), input);
  assert.equal(actual.css, reference.css, input);
  assert.equal(actual.sourceGamut, reference.sourceGamut, input);
};

test("RGB numeric and percentage forms share HEX's canonical colour", () => {
  for (const input of [
    "rgb(51 102 153)", "rgba(51 102 153)", "rgb(51, 102, 153)",
    "rgba(51, 102, 153)", "rgb(20% 40% 60%)", "rgb(20%, 40%, 60%)",
    "rgb(20% 102 60%)", "RGB(+5.1e1\t1.02e2\n153)",
  ]) sameColour(input, "#336699");
  for (const [input, hex] of [
    ["rgb(0 0 0)", "#000"], ["rgb(100% 100% 100%)", "#fff"],
    ["rgb(102 102 102)", "#666"], ["rgb(2.55e2 0 0)", "#f00"],
  ]) sameColour(input, hex);
});

test("HSL forms and hue units share HEX's canonical colour", () => {
  for (const input of [
    "hsl(210 50% 40%)", "hsla(210 50% 40%)", "hsl(210, 50%, 40%)",
    "hsla(210, 50%, 40%)", "hsl(210 50 40)", "hsl(210 50% 40)",
    "HSL(2.1e2DEG 50% 40%)", "hsl(-150 50% 40%)", "hsl(570 50% 40%)",
    "hsl(233.33333333333334grad 50% 40%)", "hsl(3.665191429188092rad 50% 40%)",
    "hsl(.5833333333333334turn 50% 40%)",
  ]) sameColour(input, "#336699");
  for (const [input, hex] of [
    ["hsl(0 100% 50%)", "#f00"], ["hsl(120 100% 50%)", "#0f0"],
    ["hsl(240 100% 50%)", "#00f"], ["hsl(360 100% 50%)", "#f00"],
    ["hsl(87 0% 40%)", "#666"], ["hsl(87 100% 0%)", "#000"],
    ["hsl(87 100% 100%)", "#fff"],
  ]) sameColour(input, hex);
});

test("alpha syntax retains nanaOS's whole-percent canonical precision", () => {
  for (const input of [
    "rgb(51 102 153 / 50%)", "rgba(51 102 153/.5)", "rgb(51,102,153,.5)",
    "rgba(20%,40%,60%,50%)", "hsl(210 50% 40% / .5)",
    "hsla(210,50%,40%,50%)", "hsl(210,50%,40%,.5)",
  ]) sameColour(input, "#33669980");
  sameColour("rgb(51 102 153 / 0)", "#33669900");
  sameColour("hsl(210 50% 40% / 1)", "#336699");
  assert.equal(parseColor("rgb(51 102 153 / .509)").alpha, .5);
  assert.equal(parseColor("hsl(210 50% 40% / 50.9%)").alpha, .5);
});

test("CSS channel and alpha clamping happens before colour conversion", () => {
  sameColour("rgb(300 -20 0)", "#f00");
  sameColour("rgb(120% -10% 0%)", "#f00");
  sameColour("rgb(51 102 153 / 150%)", "#336699");
  sameColour("hsla(210,50%,40%,-.2)", "#33669900");
  sameColour("hsl(210 -20% 40%)", "#666");
});

test("RGB and HSL preserve authored input with normalised format metadata", () => {
  for (const [input, sourceFormat] of [
    ["  RGBA(51, 102, 153, .5)  ", "rgb"],
    ["\nHSLA(210 50% 40% / 50%)\t", "hsl"],
  ]) {
    const parsed = parseColor(input);
    assert.equal(parsed.sourceInput, input.trim());
    assert.equal(parsed.sourceFormat, sourceFormat);
  }
  assert.equal(parseColor("#336699").sourceFormat, "hex");
  assert.equal(parseColor("oklch(50% 0.1 210)").sourceFormat, "oklch");
});

test("invalid or unsupported colour grammar fails without partial parsing", () => {
  for (const input of [
    "rgb()", "rgb(1 2)", "rgb(1 2 3 4)", "rgb(1,2,3,4,5)",
    "rgb(1,2 3)", "rgb(1 2,3)", "rgb(1%,2,3%)", "rgb(1 2 3, .5)",
    "rgb(1,2,3 / .5)", "rgb(1 2 3 /)", "rgb(1 2 3 / .5 / .2)",
    "rgb(1..2 2 3)", "rgb(1. 2 3)", "rgb(0x10 2 3)", "rgb(NaN 2 3)",
    "rgb(Infinity 2 3)", "rgb(1e999 2 3)", "rgb(1 2 3 / 1e999)",
    "rgb(1px 2 3)", "rgb(1 2 3) trailing", "rgb (1 2 3)", "rgb(1 2 3))",
    "hsl(210 50%)", "hsl(210,50,40)", "hsl(210,50%,40)", "hsl(210%,50%,40%)",
    "hsl(210foo 50% 40%)", "hsl(210 deg 50% 40%)", "hsl(1e999 50% 40%)",
    "hsl(210 1e999% 40%)", "hsl(210 50% 40% .5)", "hsl(210,50%,40% / .5)",
    "rgb(none 0 0)", "hsl(none 50% 40%)", "rgb(1 2 3 / none)",
    "rgb(calc(1 + 2) 2 3)", "rgb(var(--red) 2 3)", "rgb(from red r g b)",
  ]) {
    assert.throws(() => parseColor(input), (error) =>
      error instanceof BrandInputError && error.code === "invalid-color", input);
  }
});

test("equivalent HEX, RGB and HSL seeds generate the same Brand palette and semantics", () => {
  const config = { seed: "#336699", name: "Input formats", brandCode: "if", gamuts: ["srgb"] };
  const reference = deriveBrandTheme(config);
  for (const seed of ["rgb(51 102 153)", "hsl(210 50% 40%)"]) {
    const actual = deriveBrandTheme({ ...config, seed });
    assert.deepEqual(actual.seed.requested, reference.seed.requested, seed);
    assert.deepEqual(actual.semantic, reference.semantic, seed);
    assert.deepEqual(actual.palette.primitives, reference.palette.primitives, seed);
    assert.deepEqual(actual.palette.references, reference.palette.references, seed);
    assert.deepEqual(actual.config, reference.config, seed);
    assert.equal(actual.revision, reference.revision, seed);
  }
});
