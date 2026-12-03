#!/usr/bin/env node
// npm run audit:contrast [-- --report] [-- --json]
// Measures every semantic foreground against every semantic background in
// Light and Dark and gates the canonical pairs at their APCA use-case tier:
// Body Lc 75, Content Lc 60, Large Lc 45, Spot Lc 30, Discernible Lc 15, and
// Lc 40 for a code comment.
// WCAG 2.2 ratios are reported beside each result as reference and never fail
// a pair. A pair listed in KNOWN_FINDINGS is an existing finding and only
// warns; any other failing pair stops the run, and so does a listed pair that
// passes again, so the list always names exactly the open findings.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { apcaLc, composite, inGamut, oklchToSrgb, wcagRatio } from "../packages/brand/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const r = (...segments) => path.join(root, ...segments);

// `_hsl.scss` is a fallback generated from `_oklch.scss` (npm run
// tokens:sync), so the OKLCH file is the only primitive source measured.
export const COLOR_SOURCES = Object.freeze([
  "src/foundations/primitives/color/_oklch.scss",
  "src/foundations/primitives/color/_brand.scss",
  "src/foundations/semantics/color/_foreground.scss",
  "src/foundations/semantics/color/_syntax.scss",
  "src/foundations/semantics/color/_background.scss",
  "src/foundations/semantics/color/_brand.scss",
  "src/foundations/semantics/color/_action.scss",
  "src/foundations/semantics/color/_border.scss",
  "src/foundations/semantics/color/_status.scss",
  "src/foundations/semantics/color/_diff.scss",
  "src/foundations/semantics/color/_writing.scss",
  "src/foundations/semantics/color/_chart.scss",
]);

const SURFACE_LADDER = [
  "background-default",
  "background-dim1",
  "background-dim2",
  "background-dim3",
  "background-dim4",
  "background-dim5",
  "background-dim6",
  "background-dim7",
];
// On the four shallowest surfaces in both themes each foreground rung is gated
// at the tier it serves: default/dim1 → Body (Lc 75); dim2 → Body on
// background-default and dim1 (the reading rung) and Content (Lc 60) on dim2
// and dim3; dim3 → Content; dim4 → Spot (Lc 30, disabled text);
// dim5 → Discernible (Lc 15, non-text).
const TEXT_HIERARCHY_SURFACES = SURFACE_LADDER.slice(0, 4);
const READING_SURFACES = SURFACE_LADDER.slice(0, 2);
const READING_FOREGROUNDS = ["foreground-dim2"];
const TEXT_HIERARCHY_FOREGROUNDS = ["foreground-dim2", "foreground-dim3"];
const BODY_FOREGROUNDS = ["foreground-default", "foreground-dim1"];
const SPOT_FOREGROUNDS = ["foreground-dim4"];
const DISCERNIBLE_FOREGROUNDS = ["foreground-dim5"];
// Translucent keylines are measured after compositing over each surface.
// `--border-a20` is not gated: Dark measures below Lc 15 (a known gap).
const DISCERNIBLE_KEYLINES = ["border-a40"];
const INVERSE_SURFACES = ["background-inverse", "background-inverse-dim1", "background-inverse-dim2"];
const SYNTAX_FOREGROUNDS = [
  "syntax-foreground",
  "syntax-comment",
  "syntax-keyword",
  "syntax-string",
  "syntax-number",
  "syntax-function",
  "syntax-variable",
  "syntax-type",
];
// Action colors are also link text, so rest and hover are measured on the
// text surfaces at the Content tier.
const LINK_FOREGROUNDS = ["action-primary", "action-primary-hover"];
const LINK_SURFACES = ["background-default", "background-dim1", "background-dim2"];
// Status signals are text ink (a toast title, an "Unsaved" label, a Callout's
// toneText description) as well as borders and marks, so each is measured on
// the text surfaces at the Content tier, and on its own container over the
// reading surfaces, where a filled Callout puts it.
const STATUS_FOREGROUNDS = ["status-success", "status-warning", "status-error"];
// A highlight is a translucent plane under body text: it is composited over
// the reading surfaces and the text on it is gated at the Body tier.
const HIGHLIGHT_PLANES = [
  "background-highlight",
  "background-highlight-current",
  "background-highlight-locked",
  "background-highlight-conflict",
];
// Diff ink reads on its own container, composited over the reading surfaces.
const DIFF_INKS = ["diff-insert", "diff-delete"];
// An outlined or transparent destructive Button keeps its --status-error ink
// through a hover and a press, on these translucent planes. They are gated
// where the Button stands on the page canvas; a tint is translucent, so over a
// dimmer plane it measures less.
const DANGER_CONTAINER_PLANES = ["action-danger-container-hover", "action-danger-container-active"];
// Writing colors: a writer's text color is text ink, gated at the
// Content tier on the text surfaces, the page, dim1 and the dim2 a selected
// block takes; a writer's background color is a translucent plane under the
// page's text, gated as a highlight is: the default ink at Body and the
// page's body ink (dim2) at Content, composited over the reading surfaces.
const WRITING_HUES = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"];
const WRITING_INKS = WRITING_HUES.map((hue) => `writing-${hue}`);
const WRITING_PLANES = WRITING_HUES.map((hue) => `writing-${hue}-container`);
// Chart series colors are data marks (a 2px line, a marker, a bar edge),
// never text. A categorical mark is gated at the Large tier (Lc 45) on the
// text surfaces; a sequential step only has to be discernible, because step 1
// sits nearest the surface by design and its value is also labelled. A
// categorical -fill (the pastel inside a bar) is not gated: it is never drawn
// without its 2px edge in the gated mark color, which carries the bar.
const CHART_CATEGORICAL = ["rose", "butter", "mint", "sky", "lilac", "peach"].map((hue) => `chart-categorical-${hue}`);
const CHART_SEQUENTIAL = [1, 2, 3, 4, 5].map((step) => `chart-sequential-${step}`);
const THEMES = ["light", "dark"];

const APCA_BODY_FLOOR = 75;
const APCA_CONTENT_FLOOR = 60;
const APCA_LARGE_FLOOR = 45;
const APCA_SYNTAX_COMMENT_FLOOR = 40;
const APCA_SPOT_FLOOR = 30;
const APCA_DISCERNIBLE_FLOOR = 15;
const APCA_ROUNDING_TOLERANCE = 0.5;
const WCAG_TEXT_REFERENCE = 4.5;
const WCAG_NON_TEXT_REFERENCE = 3;

// Gated pairs that fail their tier today and wait on a design decision, by
// check id. Each is reported as an existing finding and only warns.
export const KNOWN_FINDINGS = Object.freeze([
  // Light --action-primary-hover (--blue-63) as hover text on the dim1 and
  // dim2 surfaces: a link or a transparent Button label while it is hovered.
  "system/light/action-primary-hover/background-dim1",
  "system/light/action-primary-hover/background-dim2",
]);

function stripComments(value) {
  return value.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/g, "").trim();
}

function collectDeclarations(source, declarations) {
  // The System is measured in sRGB, every screen's base. A Display P3 block
  // restates Brand Primitives for wide gamut screens and is not a second source.
  const base = source.replace(/@media\s*\(color-gamut:\s*p3\)\s*\{[\s\S]*?\}\s*\}/g, "");
  for (const match of base.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    declarations.set(match[1], stripComments(match[2]));
  }
}

// A resolved color carries its OKLab coordinates (for oklab mixes), its
// clipped sRGB paint, and whether clipping changed it.
function fromOklch(Lpct, C, H, alpha = 1) {
  const h = (H * Math.PI) / 180;
  return {
    oklab: [Lpct / 100, C * Math.cos(h), C * Math.sin(h)],
    rgb: oklchToSrgb(Lpct, C, H),
    alpha,
    adjusted: !inGamut(Lpct, C, H, 1e-7),
  };
}

function fromOklab([L, a, b], alpha = 1) {
  const C = Math.hypot(a, b);
  const H = C < 1e-8 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return fromOklch(L * 100, C, H, alpha);
}

function fromSrgb(rgb, alpha = 1) {
  const decode = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const [lr, lg, lb] = [rgb.r, rgb.g, rgb.b].map(decode);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073963966 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    oklab: [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ],
    rgb,
    alpha,
    adjusted: false,
  };
}

function parseLiteral(value) {
  if (value === "transparent") return fromSrgb({ r: 0, g: 0, b: 0 }, 0);
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    const raw = hex[1].length === 3 ? [...hex[1]].map((digit) => digit + digit).join("") : hex[1];
    const [red, green, blue] = [0, 2, 4].map((index) => parseInt(raw.slice(index, index + 2), 16) / 255);
    const alpha = raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : 1;
    return fromSrgb({ r: red, g: green, b: blue }, alpha);
  }
  const oklch = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/i);
  if (oklch) {
    const L = Number(oklch[1]) * (oklch[2] ? 1 : 100);
    const alpha = oklch[5] == null ? 1 : Number(oklch[5]) / (oklch[6] ? 100 : 1);
    return fromOklch(L, Number(oklch[3]), Number(oklch[4]), alpha);
  }
  return null;
}

function compositeOver(foreground, background, alpha) {
  return fromSrgb(composite(foreground.rgb, alpha, background.rgb));
}

function splitColorArguments(value) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === "(") depth += 1;
    else if (value[index] === ")") depth -= 1;
    else if (value[index] === "," && depth === 0) {
      parts.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
}

export function resolveColor(name, theme, declarations, stack = new Set()) {
  if (stack.has(name)) throw new Error(`Circular color token reference: ${[...stack, name].join(" -> ")}`);
  const value = declarations.get(name);
  if (!value) throw new Error(`Unresolved color token: --${name}`);
  return resolveColorExpression(value, name, theme, declarations, new Set(stack).add(name));
}

function resolveColorExpression(value, name, theme, declarations, stack) {
  const themed = value.match(/^light-dark\(([\s\S]*)\)$/);
  if (themed) {
    const choices = splitColorArguments(themed[1]);
    if (choices.length !== 2) throw new Error(`Invalid light-dark color for --${name}: ${value}`);
    return resolveColorExpression(choices[theme === "light" ? 0 : 1], name, theme, declarations, stack);
  }

  const reference = value.match(/^var\(--([\w-]+)\)$/);
  if (reference) return resolveColor(reference[1], theme, declarations, stack);

  // The opaque Surface expression emitted by the Brand Machine: mix raw OKLab
  // coordinates before mapping the paint to sRGB, because the source Primitive
  // holds the Seed chroma and may sit outside the gamut.
  const surfaceMix = value.match(/^color-mix\(\s*in\s+oklab\s*,\s*oklch\(\s*from\s+var\(--([\w-]+)\)\s+l\s+c\s+h\s*\/\s*100%\s*\)\s+(\d+(?:\.\d+)?)%\s*,\s*var\(--([\w-]+)\)\s*\)$/);
  if (surfaceMix) {
    const share = Number(surfaceMix[2]) / 100;
    if (share < 0 || share > 1) throw new Error(`Invalid Brand surface mix share for --${name}: ${surfaceMix[2]}%`);
    const source = resolveColor(surfaceMix[1], theme, declarations, stack).oklab;
    const base = resolveColor(surfaceMix[3], theme, declarations, stack).oklab;
    return fromOklab(source.map((channel, index) => channel * share + base[index] * (1 - share)));
  }

  // A scrim over the page: composite it over background-default.
  const scrimMix = value.match(/^color-mix\(in oklab,\s*var\(--([\w-]+)\)\s+var\(--opacity-(\d+)\),\s*transparent\)$/);
  if (scrimMix) {
    const scrim = resolveColor(scrimMix[1], theme, declarations, stack);
    const surface = resolveColor("background-default", theme, declarations, stack);
    return compositeOver(scrim, surface, Number(scrimMix[2]) / 100);
  }

  const literal = parseLiteral(value);
  if (literal) return literal;
  throw new Error(`Cannot parse --${name}: ${value}`);
}

function metrics(background, foreground) {
  return {
    apca: Math.round(Math.abs(apcaLc(foreground.rgb, background.rgb)) * 10) / 10,
    wcag: Math.round(wcagRatio(foreground.rgb, background.rgb) * 100) / 100,
    gamut: { foregroundMapped: foreground.adjusted, backgroundMapped: background.adjusted },
  };
}

function compositedMetrics({ theme, foreground, background }, declarations) {
  const surface = resolveColor(background, theme, declarations);
  const keyline = resolveColor(foreground, theme, declarations);
  return metrics(surface, compositeOver(keyline, surface, keyline.alpha));
}

// Opaque ink on a translucent plane that sits over an opaque surface.
function planeMetrics({ theme, foreground, background, over }, declarations) {
  const surface = resolveColor(over, theme, declarations);
  const plane = resolveColor(background, theme, declarations);
  return metrics(compositeOver(plane, surface, plane.alpha), resolveColor(foreground, theme, declarations));
}

const meets = (apca, floor) => apca >= floor - APCA_ROUNDING_TOLERANCE;

function tier({ apca }) {
  if (meets(apca, APCA_BODY_FLOOR)) return "body";
  if (meets(apca, APCA_CONTENT_FLOOR)) return "content";
  if (meets(apca, APCA_LARGE_FLOOR)) return "large";
  if (meets(apca, APCA_SPOT_FLOOR)) return "spot";
  if (meets(apca, APCA_DISCERNIBLE_FLOOR)) return "discernible";
  return "none";
}

function canonicalPairs() {
  const pairs = [];
  for (const theme of THEMES) {
    for (const foreground of BODY_FOREGROUNDS) {
      for (const background of SURFACE_LADDER) pairs.push({ theme, foreground, background });
      for (const background of TEXT_HIERARCHY_SURFACES) {
        pairs.push({ theme, foreground, background, tier: "body", apcaFloor: APCA_BODY_FLOOR });
      }
    }
    for (const foreground of READING_FOREGROUNDS) {
      for (const background of READING_SURFACES) {
        pairs.push({ theme, foreground, background, tier: "body", apcaFloor: APCA_BODY_FLOOR });
      }
    }
    for (const foreground of TEXT_HIERARCHY_FOREGROUNDS) {
      for (const background of TEXT_HIERARCHY_SURFACES) pairs.push({ theme, foreground, background });
    }
    for (const foreground of SPOT_FOREGROUNDS) {
      for (const background of TEXT_HIERARCHY_SURFACES) {
        // SC 1.4.3 exempts inactive components, so disabled text has no WCAG reference.
        pairs.push({ theme, foreground, background, tier: "spot", apcaFloor: APCA_SPOT_FLOOR, wcagFloor: null });
      }
    }
    for (const foreground of [...DISCERNIBLE_FOREGROUNDS, ...DISCERNIBLE_KEYLINES]) {
      for (const background of TEXT_HIERARCHY_SURFACES) {
        pairs.push({
          theme,
          foreground,
          background,
          tier: "discernible",
          apcaFloor: APCA_DISCERNIBLE_FLOOR,
          wcagFloor: WCAG_NON_TEXT_REFERENCE,
          ...(DISCERNIBLE_KEYLINES.includes(foreground) ? { composited: true } : {}),
        });
      }
    }
    for (const background of INVERSE_SURFACES) pairs.push({ theme, foreground: "foreground-inverse", background });
    for (const foreground of SYNTAX_FOREGROUNDS) {
      pairs.push({
        theme,
        foreground,
        background: "background-default",
        ...(foreground === "syntax-comment" ? { tier: "syntax-comment", apcaFloor: APCA_SYNTAX_COMMENT_FLOOR } : {}),
      });
    }
    for (const foreground of LINK_FOREGROUNDS) {
      for (const background of LINK_SURFACES) pairs.push({ theme, foreground, background });
    }
    for (const foreground of STATUS_FOREGROUNDS) {
      for (const background of LINK_SURFACES) pairs.push({ theme, foreground, background });
    }
    for (const foreground of WRITING_INKS) {
      for (const background of LINK_SURFACES) pairs.push({ theme, foreground, background });
    }
    for (const over of READING_SURFACES) {
      for (const background of WRITING_PLANES) {
        pairs.push({ theme, foreground: "foreground-default", background, over, tier: "body", apcaFloor: APCA_BODY_FLOOR });
        pairs.push({ theme, foreground: "foreground-dim2", background, over });
      }
    }
    for (const over of READING_SURFACES) {
      for (const background of HIGHLIGHT_PLANES) {
        pairs.push({ theme, foreground: "foreground-default", background, over, tier: "body", apcaFloor: APCA_BODY_FLOOR });
      }
      for (const foreground of DIFF_INKS) pairs.push({ theme, foreground, background: `${foreground}-container`, over });
      for (const foreground of STATUS_FOREGROUNDS) pairs.push({ theme, foreground, background: `${foreground}-container`, over });
    }
    for (const background of DANGER_CONTAINER_PLANES) {
      pairs.push({ theme, foreground: "status-error", background, over: "background-default" });
    }
    for (const background of LINK_SURFACES) {
      for (const foreground of CHART_CATEGORICAL) {
        pairs.push({ theme, foreground, background, tier: "large", apcaFloor: APCA_LARGE_FLOOR, wcagFloor: WCAG_NON_TEXT_REFERENCE });
      }
      for (const foreground of CHART_SEQUENTIAL) {
        pairs.push({ theme, foreground, background, tier: "discernible", apcaFloor: APCA_DISCERNIBLE_FLOOR, wcagFloor: WCAG_NON_TEXT_REFERENCE });
      }
    }
  }
  return pairs;
}

export async function evaluateSystemContrast({ readSource = (file) => readFile(r(file), "utf8") } = {}) {
  const declarations = new Map();
  for (const file of COLOR_SOURCES) collectDeclarations(await readSource(file), declarations);

  const foregrounds = [...new Set([
    ...[...declarations.keys()].filter((name) => name.startsWith("foreground-") || name.startsWith("syntax-")),
    ...LINK_FOREGROUNDS,
    ...STATUS_FOREGROUNDS,
    ...CHART_CATEGORICAL,
    ...CHART_SEQUENTIAL,
    ...WRITING_INKS,
  ])];
  const backgrounds = [...declarations.keys()].filter((name) => name.startsWith("background-"));
  const matrix = new Map();
  for (const theme of THEMES) {
    for (const foreground of foregrounds) {
      for (const background of backgrounds) {
        matrix.set(
          `${theme}:${foreground}:${background}`,
          metrics(resolveColor(background, theme, declarations), resolveColor(foreground, theme, declarations)),
        );
      }
    }
  }

  const checks = canonicalPairs().map((pair) => {
    const measured = pair.over
      ? planeMetrics(pair, declarations)
      : pair.composited
        ? compositedMetrics(pair, declarations)
        : matrix.get(`${pair.theme}:${pair.foreground}:${pair.background}`);
    // An unmeasured pair would compare as undefined and pass silently.
    if (!measured) {
      throw new Error(`Declared contrast pair was never measured: ${pair.theme} --${pair.foreground} on --${pair.background}.`);
    }
    const tierName = pair.tier ?? "content";
    const apcaFloor = pair.apcaFloor ?? APCA_CONTENT_FLOOR;
    const wcagFloor = pair.wcagFloor === undefined ? WCAG_TEXT_REFERENCE : pair.wcagFloor;
    const suffix = tierName === "content" || tierName === "syntax-comment" ? "" : `/${tierName}`;
    return {
      ...pair,
      tier: tierName,
      id: `system/${pair.theme}/${pair.foreground}/${pair.background}${pair.over ? `/over-${pair.over}` : ""}${suffix}`,
      ...measured,
      apcaFloor,
      wcagFloor,
      passed: meets(measured.apca, apcaFloor),
      wcagReferenceMet: wcagFloor === null ? null : measured.wcag >= wcagFloor,
    };
  });

  return {
    measuredCombinations: THEMES.length * foregrounds.length * backgrounds.length,
    checks,
    failures: checks.filter(({ passed }) => !passed),
    matrix,
    foregrounds,
    backgrounds,
  };
}

function printMatrix({ matrix, foregrounds, backgrounds }) {
  for (const theme of THEMES) {
    console.log(`\n# Contrast matrix, ${theme}\n`);
    console.log(`| Foreground \\ Background | ${backgrounds.map((name) => `--${name}`).join(" | ")} |`);
    console.log(`|---|${backgrounds.map(() => "---").join("|")}|`);
    for (const foreground of foregrounds) {
      const cells = backgrounds.map((background) => {
        const result = matrix.get(`${theme}:${foreground}:${background}`);
        return `Lc ${result.apca.toFixed(1)} / ${result.wcag.toFixed(2)} (${tier(result)})`;
      });
      console.log(`| --${foreground} | ${cells.join(" | ")} |`);
    }
  }
}

function describe(finding) {
  const gamut = finding.gamut.foregroundMapped || finding.gamut.backgroundMapped ? " (clipped to sRGB)" : "";
  const wcag = finding.wcagFloor === null ? "" : `; WCAG 2.2 reference ${finding.wcag.toFixed(2)}:1`;
  const over = finding.over ? ` over --${finding.over}` : "";
  return `${finding.theme} --${finding.foreground} on --${finding.background}${over}: Lc ${finding.apca.toFixed(1)}, ${finding.tier} needs Lc ${finding.apcaFloor}${wcag}${gamut}`;
}

async function main() {
  const current = await evaluateSystemContrast();
  const listed = new Set(KNOWN_FINDINGS);
  const failing = new Set(current.failures.map(({ id }) => id));
  const known = current.failures.filter(({ id }) => listed.has(id));
  const regressions = current.failures.filter(({ id }) => !listed.has(id));
  // A listed pair that passes, or that is no longer gated, is no finding.
  const resolved = KNOWN_FINDINGS.filter((id) => !failing.has(id));

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({ checks: current.checks.length, known, regressions, resolved }, null, 2));
  } else {
    if (process.argv.includes("--report")) printMatrix(current);
    for (const finding of known) console.warn(`[contrast] existing ${describe(finding)}`);
    for (const finding of regressions) console.error(`[contrast] NEW ${describe(finding)}`);
    for (const id of resolved) console.error(`[contrast] RESOLVED ${id} no longer fails: remove it from KNOWN_FINDINGS in scripts/check-contrast.mjs.`);
    const status = regressions.length || resolved.length ? "FAIL" : "OK";
    console.log(`[contrast] ${status}: ${current.checks.length} gated pairs, ${current.measuredCombinations} combinations measured, ${known.length} existing findings, ${regressions.length} new, ${resolved.length} resolved.`);
  }
  if (regressions.length || resolved.length) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
