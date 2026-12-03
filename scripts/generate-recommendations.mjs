#!/usr/bin/env node
// =============================================================================
// scripts/generate-recommendations.mjs
//
// Emits generated/contracts/recommendations.json — the machine-readable
// consumer recommendation maps (intent → component or pattern), the graduated decision
// rule, and a11y notes: which component or pattern to reach for, written for
// agents and tools.
//
// Component recommendations are curated here. Pattern recommendations derive
// from authored guides through patterns.json. Every target is cross-checked
// against its inventory.
//
// Wired through package.json: the "contracts" script runs this after
// generate-contracts.mjs; build-package.mjs copies it into the published
// contracts/ directory; exports exposes it as "./contracts/recommendations".
//
// =============================================================================

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPatternContract, readPatternGuides, readPatternInterfaces, readPatternStyleClasses, validatePatternContract } from "./generate-pattern-contracts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const r = (...segments) => path.join(repoRoot, ...segments);
const log = (msg) => console.error(`[generate-recommendations] ${msg}`);

const VERSION = "1.1.0";

// The graduated decision rule: the first question that fits decides.
const DECISION_RULE = [
  {
    step: 1,
    title: "Check the inventory first",
    detail:
      "Look for an existing nanaOS component or composition pattern for the intent. Read contracts/components.json and contracts/patterns.json, then recommendations and patternRecommendations in contracts/recommendations.json. Match by intent, not only React export or element name.",
  },
  {
    step: 2,
    title: "Consume the published surface",
    detail:
      "Use existing components through .../react, .../web-components or .../css. For a pattern such as Header, compose its published anatomy and component dependencies, read its product-owned slots and examples, and mount its public helper when required. Patterns need no React component export to be reusable.",
  },
  {
    step: 3,
    title: "Build locally on nanaOS tokens",
    detail:
      "After checking both component and pattern inventories, if nothing fits and the need is product-specific, build it inside the product on nanaOS semantic tokens only — no raw hex/px. Use bare data-surface without a direct neutral resting background for a real neutral container; a background token alone does not adopt automatic levels. Layout wrappers stay transparent. data-surface-levels=off is a valid project/region/component design choice; nearest scope inherits and nested auto restores structural calculation. Strict audit covers statically resolvable evidence, so verify split-file/dynamic compositions and computed paint in both themes.",
  },
  {
    step: 4,
    title: "Request upstream",
    detail:
      "If the gap is systemic — needed by many products, or a missing capability on an existing component — file an upstream ask rather than forking.",
  },
];

// Intent → component map. `component` must be a real component slug (validated
// below). The tooltip, hover-card, and popover rows are the
// interactive-content policy, with 's interactive submenu exception.
const RECOMMENDATIONS = [
  {
    intent: "neutral-content-container",
    component: "card",
    use: "A framed neutral content container. Public Card/n-card supplies the automatic Surface marker; connect the canvas once and leave resting neutral paint to the package. For a custom Panel after inventory review, use bare data-surface on the real painted container.",
    avoid: "Every div, section, or grid wrapper becoming a surface; direct background-dim* on automatic neutral panels; number pins on every container. Use data-surface-levels=off for an intentional alternate design, with nested auto to restore levels.",
    a11y: "Keep readable foregrounds and normal focus/control states in both themes. Off scopes keep opaque neutral paint; test custom brand/media paint and portal destinations in the browser.",
  },
  {
    intent: "non-interactive-hint",
    component: "tooltip",
    use: "A brief, non-interactive hint: an icon-button label, truncated text, or a terse explanation.",
    avoid: "A popover (too heavy). Never put a link or control inside a tooltip — role=tooltip content is not in the focus order.",
    a11y: "role=tooltip; opens on hover and focus; content is advisory only — essential meaning stays visible outside it.",
  },
  {
    intent: "supplemental-hover",
    component: "hover-card",
    use: "Supplemental, richer hover-triggered content that is non-essential and has no required action (preview, profile card, inline definition). One narrow exception: an interactive Hover Card opened from a row of an open interactive overlay, with the row as its slot=trigger, may hold that overlay's further choices like a submenu (Composer More models); its positioner joins the top layer while shown.",
    avoid: "A tooltip (not for rich content) or a popover (no required action here). Outside the submenu exception, interactive content uses a popover, and a popover never nests inside another popover popup.",
    a11y: "Hover/focus triggered; the reader can ignore it; nothing essential lives only inside it. The interactive submenu opens on hover or press, never on focus alone; its row reports aria-expanded and aria-controls; focus inside keeps it open; Escape closes only the card and returns focus to the row.",
  },
  {
    intent: "interactive-hover",
    component: "popover",
    use: "Interactive or essential floating content: focusable controls, menus, forms, and upsell CTAs such as a 'Get more ↗' affordance.",
    avoid: "A tooltip with interactive content — it strands keyboard/AT users and fails WCAG 1.4.13.",
    a11y: "role=dialog; aria-haspopup/expanded/controls on the trigger; supports a custom slot=trigger; Escape and outside-press dismiss.",
  },
  {
    intent: "transient-confirmation",
    component: "toast",
    use: "A transient, auto-dismissing confirmation such as 'Saved' or 'Copied'.",
    avoid: "A dialog (blocking) or an inline banner (persistent).",
    a11y: "Announced politely; auto-dismisses; never the only place essential information appears.",
  },
  {
    intent: "persistent-inline-message",
    component: "callout",
    use: "A persistent inline message in page flow: a trial banner, a pro nudge, a note/warning/danger advisory.",
    avoid: "A toast (transient). Destructive emphasis uses the destructive presence attr, not a status=danger axis.",
    a11y: "Lives in the document flow; tone conveyed by more than color.",
  },
  {
    intent: "blocking-modal-flow",
    component: "dialog",
    use: "A blocking, modal flow that must be acknowledged before continuing.",
    avoid: "A popover (non-modal) for anything that must trap focus.",
    a11y: "role=dialog, modal focus trap, labelled by its heading, Escape to close.",
  },
  {
    intent: "single-value-select",
    component: "select",
    use: "A single closed value chosen from a predefined list. Pass structured options via the React array / JSON-string prop when labels/values contain ':' or '|'.",
    avoid: "A combobox unless typing-to-filter is required.",
    a11y: "Native button trigger with role=combobox + listbox popup; full keyboard listbox navigation.",
  },
  {
    intent: "command-menu",
    component: "dropdown-menu",
    use: "A command or action menu opened from a trigger.",
    avoid: "A select — that commits a value, this invokes a command.",
    a11y: "role=menu/menuitem with roving focus and type-ahead.",
  },
  {
    intent: "ui-icon",
    component: "icon",
    use: "Any UI icon, rendered through .icon (font-backed Material Symbols).",
    avoid: "Inline SVG, or rotating a semantically-wrong glyph. Missing glyphs go through npm run icon:add.",
    a11y: "Decorative icons carry aria-hidden; meaningful ones get an accessible label.",
  },
];

async function readComponents() {
  const raw = await fs.readFile(r("generated/contracts/components.json"), "utf8");
  const parsed = JSON.parse(raw);
  return parsed.components ?? parsed;
}

function validateShape() {
  for (const row of RECOMMENDATIONS) {
    for (const key of ["intent", "component", "use", "avoid", "a11y"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) {
        throw new Error(`recommendation "${row.intent ?? "?"}" is missing a non-empty "${key}".`);
      }
    }
  }
  const intents = RECOMMENDATIONS.map((row) => row.intent);
  const dupes = intents.filter((intent, i) => intents.indexOf(intent) !== i);
  if (dupes.length) throw new Error(`duplicate intents: ${[...new Set(dupes)].join(", ")}`);
}

export function createPatternRecommendations(patterns) {
  return Object.values(patterns).flatMap(pattern => {
    const guidance = pattern.guide.adoption?.recommendation;
    return pattern.intents.map(intent => ({
      intent,
      pattern: pattern.id,
      use: guidance?.use ?? pattern.intent,
      avoid: guidance?.avoid ?? "Do not rebuild a matching published composition without reading its guide, component dependencies, and product-owned behavior first.",
      a11y: guidance?.a11y ?? "Preserve the accessibility contracts of the composed components and follow the pattern guide for landmark, keyboard, focus, and motion requirements.",
    }));
  });
}

export function validatePatternRecommendations(rows, patterns) {
  const intents = new Set();
  for (const row of rows) {
    for (const key of ["intent", "pattern", "use", "avoid", "a11y"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) throw new Error(`Invalid pattern recommendation ${row.intent ?? "?"}.${key}`);
    }
    if (!patterns[row.pattern]) throw new Error(`Recommendation ${row.intent} points to missing pattern ${row.pattern}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.intent)) throw new Error(`Invalid pattern intent ${row.intent}`);
    if (intents.has(row.intent)) throw new Error(`Duplicate pattern intent ${row.intent}`);
    intents.add(row.intent);
  }
}

export async function main() {
  validateShape();
  const components = await readComponents();
  const slugs = new Set(Object.keys(components));
  const missing = RECOMMENDATIONS.filter((row) => !slugs.has(row.component));
  if (missing.length) {
    throw new Error(
      `recommendations point at component(s) not in components.json: ${missing
        .map((row) => `${row.intent}→${row.component}`)
        .join(", ")}. Fix the map or the component slug.`,
    );
  }

  const patternsDocument = JSON.parse(await fs.readFile(r("generated/contracts/patterns.json"), "utf8"));
  validatePatternContract(patternsDocument);
  const packageJson = JSON.parse(await fs.readFile(r("package.json"), "utf8"));
  const expectedPatterns = createPatternContract(await readPatternGuides(repoRoot), packageJson.version, await readPatternStyleClasses(repoRoot), await readPatternInterfaces(repoRoot));
  if (JSON.stringify(patternsDocument) !== JSON.stringify(expectedPatterns)) {
    throw new Error("patterns.json is stale; run generate-pattern-contracts.mjs before recommendations");
  }
  const patternRecommendations = createPatternRecommendations(patternsDocument.patterns);
  validatePatternRecommendations(patternRecommendations, patternsDocument.patterns);

  const doc = {
    $description:
      "Consumer recommendation maps: recommendations preserves intent → component; patternRecommendations adds intent → composition pattern. Read both inventories before building product UI.",
    _note: "Generated from scripts/generate-recommendations.mjs. Do not hand-edit (invariant 8).",
    version: VERSION,
    decisionRule: DECISION_RULE,
    recommendations: RECOMMENDATIONS,
    patternRecommendations,
  };

  const out = r("generated/contracts/recommendations.json");
  await fs.writeFile(`${out}.tmp`, `${JSON.stringify(doc, null, 2)}\n`);
  await fs.rename(`${out}.tmp`, out);
  log(`wrote ${RECOMMENDATIONS.length} component and ${patternRecommendations.length} pattern recommendations → ${path.relative(repoRoot, out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("[generate-recommendations] FAILED");
    console.error(err);
    process.exitCode = 1;
  });
}
