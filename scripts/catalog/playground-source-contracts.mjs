import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLAYGROUND_SOURCE_KINDS = Object.freeze({
  RECIPE_GENERATED_TEMPLATE: "recipe-generated-template",
  RECIPE_PLAYGROUND_STAGE: "recipe-playground-stage",
  LEGACY_BUILD_TEMPLATE: "legacy-build-template",
  AUTHORED_PATTERN_SECTION: "authored-pattern-section",
  AUTHORED_FOUNDATION_SECTION: "authored-foundation-section",
});

export const DEFAULT_PLAYGROUND_SOURCE_CONTRACT = Object.freeze({
  kind: PLAYGROUND_SOURCE_KINDS.RECIPE_GENERATED_TEMPLATE,
  source: "src/components/*/*.recipe.ts",
});

// The legacy Playground templates live in scripts/catalog/recipe-pages/*.mjs.
// Resolve the owning file by name so the label printed into the catalog page
// stays right when a template moves.
const PAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "recipe-pages");
let templateFiles;
function templateSource(templateName) {
  templateFiles ??= Object.fromEntries(
    fs.readdirSync(PAGES_DIR).filter((name) => name.endsWith(".mjs")).flatMap((name) =>
      [...fs.readFileSync(path.join(PAGES_DIR, name), "utf8").matchAll(/^(?:export )?function (\w+PlaygroundHtmlTemplate)\(/gm)]
        .map((match) => [match[1], `scripts/catalog/recipe-pages/${name}`]),
    ),
  );
  return `${templateFiles[templateName] ?? "scripts/catalog/recipe-pages.mjs"}#${templateName}`;
}

const legacy = (slug, templateName) =>
  Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.LEGACY_BUILD_TEMPLATE,
    source: templateSource(templateName),
    migration: `Move the HTML template into src/components/${slug}/${slug}.recipe.ts playgroundStage before changing its composition.`,
  });

export const CUSTOM_PLAYGROUND_SOURCE_CONTRACTS = Object.freeze({
  accordion: legacy("accordion", "accordionPlaygroundHtmlTemplate"),
  "binary-selector": Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/binary-selector/binary-selector.recipe.ts#playgroundStage",
  }),
  breadcrumb: legacy("breadcrumb", "breadcrumbPlaygroundHtmlTemplate"),
  button: legacy("button", "buttonPlaygroundHtmlTemplate"),
  callout: Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/callout/callout.recipe.ts#playgroundStage",
  }),
  card: legacy("card", "cardPlaygroundHtmlTemplate"),
  "card-grid": Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/card-grid/card-grid.recipe.ts#playgroundStage",
  }),
  checkbox: legacy("checkbox", "checkboxPlaygroundHtmlTemplate"),
  chip: legacy("chip", "chipPlaygroundHtmlTemplate"),
  combobox: legacy("combobox", "comboboxPlaygroundHtmlTemplate"),
  drawer: legacy("drawer", "drawerPlaygroundHtmlTemplate"),
  field: Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/field/field.recipe.ts#playgroundStage",
  }),
  "field-set": Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/field-set/field-set.recipe.ts#playgroundStage",
  }),
  "field-set-group": Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.AUTHORED_PATTERN_SECTION,
    source: "src/catalog/pages/components/field-set-group.playground.mjs",
    catalogFamily: "field",
    componentOwner: "field-set",
  }),
  "hover-card": legacy("hover-card", "hoverCardPlaygroundHtmlTemplate"),
  input: legacy("input", "inputPlaygroundHtmlTemplate"),
  list: legacy("list", "listPlaygroundHtmlTemplate"),
  progress: Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/progress/progress.recipe.ts#playgroundStage",
  }),
  radio: legacy("radio", "radioPlaygroundHtmlTemplate"),
  switch: Object.freeze({
    kind: PLAYGROUND_SOURCE_KINDS.RECIPE_PLAYGROUND_STAGE,
    source: "src/components/switch/switch.recipe.ts#playgroundStage",
  }),
  table: legacy("table", "tablePlaygroundHtmlTemplate"),
  "table-of-contents": legacy("table-of-contents", "genericPlaygroundHtmlTemplate"),
  tag: legacy("tag", "tagPlaygroundHtmlTemplate"),
  tabs: legacy("tabs", "genericPlaygroundHtmlTemplate"),
  toast: legacy("toast", "genericPlaygroundHtmlTemplate"),
  toggle: legacy("toggle", "togglePlaygroundHtmlTemplate"),
  tooltip: legacy("tooltip", "tooltipPlaygroundHtmlTemplate"),
});
