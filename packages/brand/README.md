# Brand colour inputs

`parseColor()` normalises an authored colour to nanaOS's canonical OKLCH
precision. The same parser accepts a Brand seed and custom role colours.

| Input | Example |
| --- | --- |
| HEX, including alpha | `#f55db5`, `#f55db580` |
| RGB or RGBA | `rgb(245 93 181)`, `rgba(245, 93, 181, 0.5)` |
| HSL or HSLA | `hsl(325 88% 66%)`, `hsla(325, 88%, 66%, 50%)` |
| OKLCH | `oklch(70% 0.2059 348 / 50%)` |

RGB and HSL accept absolute numeric values in space/slash syntax or comma
syntax. RGB channels can be numbers or percentages; only space syntax allows
mixing those units. HSL hue accepts degrees, `deg`, `grad`,
`rad` or `turn` and wraps around a full turn. HSL saturation and lightness
require percentages in comma syntax; space syntax also accepts numbers.
RGB channels and alpha are clamped to their CSS ranges. Negative HSL
saturation becomes zero. Decimal and exponent notation are accepted.

These forms follow [CSS Color 4](https://www.w3.org/TR/css-color-4/), sections
4.2, 4.3, 5.1 and 7. The parser accepts resolved values, so `calc()`, `var()`,
relative colours, `none`, named colours and other colour functions are not
supported.

The result retains `sourceInput` and a `sourceFormat` of `hex`, `rgb`, `hsl`
or `oklch`. RGB and HSL convert through sRGB before normalisation: L and H
round to integers, C truncates to four decimals, and alpha truncates to a
whole percent. Opaque alpha is omitted. `sourceGamut` describes the normalised
colour, which may move outside sRGB after rounding.

## Seed channels

A Seed editor shows one format at a time. `COLOR_FORMATS` lists HEX, RGB,
HSL and OKLCH with each channel's label, range, step and unit.
`colorChannels(seed, format)` gives the channels to show and the native
picker's HEX. HEX, RGB, HSL and the picker show a clipped sRGB conversion;
the Seed itself keeps its OKLCH. `seedFromChannels(format, channels, alpha,
sourceSeed)` validates edited channels and returns the canonical OKLCH Seed.
When the channels still equal `sourceSeed`'s display conversion, it returns
`sourceSeed`, so a round trip through RGB or HSL never truncates chroma.

`BRAND_CODE_PATTERN` is the shape of a Brand code (`ac`, `orbit2`), and
`suggestedBrandCode(name)` proposes one from a Brand name.

Run `npm run test:brand` for parser, generation and output regression checks.

## Seeds that pass

`BRAND_SEEDS` is a short list of Seeds a product can offer in a plain colour
picker, so an owner chooses a Brand colour without a builder:

```js
import { BRAND_SEEDS, deriveBrandTheme, renderBrandThemeCss } from "nanaos/brand";

const { seed } = BRAND_SEEDS.find((entry) => entry.id === "blue");
const css = renderBrandThemeCss(deriveBrandTheme({ seed, name: "Your product" }));
```

Each entry has `id`, `label`, `seed` (canonical OKLCH), `hex` (the Seed clipped
to sRGB, for a swatch) and what the engine measured:

- `checks`: the report of `deriveBrandTheme({ seed, exportPolicy: "strict" })`
  with the APCA gate, for Light and Dark, in sRGB and Display P3. Every listed
  seed has `exportStatus: "ready"`, 0 errors and 0 warnings. `requiredPairs`
  and `requiredPairsPassed` count the pairs the engine marks required;
  `systemBaselineFailures` are required pairs the System fails by itself, which
  no seed can change; `advisories` are findings on opt-in Brand tones.
- `wcag`: the same seed with WCAG 2.2 as the gate. It is reference only: most
  seeds that pass APCA do not pass WCAG 2.2 strictly.

The list is generated, never typed: `node scripts/build-brand-seeds.mjs` takes,
for each hue, the most chromatic seed that passes, and
`packages/brand/tests/seeds.test.mjs` runs the report again on every entry. A
seed outside the list is still valid input; run it through `deriveBrandTheme`
and read `report.exportStatus` before offering it. A passing report does not
certify all accessibility.
