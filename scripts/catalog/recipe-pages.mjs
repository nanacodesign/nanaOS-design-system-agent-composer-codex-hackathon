// Catalog component pages (catalog/components/*.html) rendered from recipe
// objects. scripts/build-catalog-pages.mjs reads the recipes from
// generated/registry and writes the pages; Playground code lives in
// ./recipe-pages/.

import { existsSync, promises as fs, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertCatalogPageRecipe } from "./catalog-page-recipe-schema.mjs";
import { CUSTOM_PLAYGROUND_SOURCE_CONTRACTS } from "./playground-source-contracts.mjs";
import { renderReferenceCatalogPage } from "./reference-page-builder.mjs";
import { patternCatalogHref } from "../lib/component-api-routing.mjs";
import { escapePreText, mapLinesOutsideRawText, renderRelationshipsSection } from "./page-renderer.mjs";
import { fieldSetGroupPlaygroundTemplate } from "../../src/catalog/pages/components/field-set-group.playground.mjs";
import {
  renderPlaygroundOutput,
  renderPlaygroundPattern,
} from "../../src/patterns/playground/playground.mjs";
import {
  escapeHtml,
  calloutSurface,
  calloutSize,
  calloutMarkup,
  propDefinitions,
  scopeName,
  scopeMarkupIds,
  genericMarkup,
  kebabAttrName,
  writeText,
} from "../lib/recipe-shared.mjs";
import {
  escapeCodeSurfaceText,
  isTextCompositionAddress,
  renderAddressCompositionMarkup,
  compositionHeadingMarkup,
  indent,
} from "./recipe-pages/markup.mjs";
import {
  displayPropName,
  renderControlFieldset,
  renderRadioControl,
  renderBooleanControl,
  recipePropDefault,
  renderContentSlotsControl,
  contentSlotsConstraintScript,
  playgroundDefaultProps,
  renderInitialPlaygroundTemplate,
  PREVIEW_ONLY_PLAYGROUND_PROPS,
} from "./recipe-pages/controls.mjs";
import { playgroundConfig } from "./recipe-pages/playground-config.mjs";
import { catalogPageScripts, catalogPageHeadExtras } from "./recipe-pages/page-scripts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");
const r = (...segments) => path.join(repoRoot, ...segments);

const CALLOUT_SURFACE_EXAMPLE_IDS = [
  "default",
  "surface-filled",
  "surface-elevated",
];
const CALLOUT_SLOT_COMBINATION_IDS = [
  "default",
  "description-only",
  "heading-only",
  "with-meta",
  "with-action",
  "all-slots",
  "heading-action",
  "no-icon",
];
const CALLOUT_SIZE_EXAMPLE_IDS = [
  "size-14",
  "size-16",
  "size-18",
];

function calloutSlots(example) {
  return [
    example.icon ? "icon" : null,
    example.heading ? "heading" : null,
    example.description ? "description" : null,
    example.metaText || example.metaHtml ? "meta" : null,
    example.actionText ? "action" : null,
  ].filter(Boolean);
}

function calloutSlotCombinationLabel(example) {
  return calloutSlots(example).join(" + ");
}

function calloutExampleCode(example) {
  const messageToneExamples = new Set(["note", "warning", "success", "danger"]);
  if (example.props?.appearance === "brand") {
    return "appearance=brand";
  }
  if (String(example.props?.toneText) === "true") {
    return `messageTone=${example.messageTone} toneText`;
  }
  if (example.id === "default") {
    return "default";
  }
  if (messageToneExamples.has(example.id)) {
    return `messageTone=${example.messageTone}`;
  }
  if (example.id.startsWith("surface-")) {
    return `surface=${calloutSurface(example)}`;
  }
  if (example.id.startsWith("size-")) {
    return `size=${calloutSize(example)}`;
  }
  if (example.props?.borderRadius != null) {
    return `border-radius=${example.props.borderRadius}`;
  }
  return `slots=${calloutSlots(example).join("+")}`;
}

const RECIPE_CATALOG_UPDATED = "2026-05-13";

// Catalog-only pattern relationships. Component recipes stay independent from
// the pattern layer; this presentation mapping makes their documented usage
// discoverable without reversing that dependency.
const CATALOG_COMPONENT_RELATIONSHIPS = {
  chip: {
    builtWith: [{ label: "Icon", href: "icon.html" }],
  },
  // A Drawer holds a Pane in its default slot. Pane ships in the
  // package but has no catalog page, so it is named without a link.
  drawer: {
    builtWith: [{ label: "Pane" }],
  },
};
let catalogComponentPatternUsage = new Map();

async function collectPatternGuideFiles(dir = r("src/patterns")) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectPatternGuideFiles(file)));
      continue;
    }
    if (entry.name.endsWith(".guide.json")) files.push(file);
  }
  return files.sort();
}

// A pattern that uses a companion (catalog.page "companion") is also listed on
// the page that documents it: the companion recipe's own targetSlug.
export async function loadCatalogComponentPatternUsage(recipes) {
  const companionTargets = new Map(
    recipes
      .filter((recipe) => recipe.catalog?.page === "companion")
      .map((recipe) => [recipe.slug, recipe.catalog.targetSlug]),
  );
  const usage = new Map();
  for (const file of await collectPatternGuideFiles()) {
    const guide = JSON.parse(await fs.readFile(file, "utf8"));
    const patternSlug = path.basename(path.dirname(file));
    const patternLabel = String(guide.name ?? patternSlug)
      .replace(/\s+Pattern$/, "")
      .trim();
    // A Pattern the catalog documents on no page is named without a link.
    const href = patternCatalogHref(patternSlug);
    const item = { label: patternLabel, ...(href ? { href } : {}) };

    for (const componentSlug of guide["components-used"] ?? []) {
      const targets = new Set([
        componentSlug,
        companionTargets.get(componentSlug),
      ]);
      for (const target of targets) {
        if (!target) continue;
        const current = usage.get(target) ?? new Map();
        current.set(patternSlug, item);
        usage.set(target, current);
      }
    }
  }

  catalogComponentPatternUsage = new Map(
    [...usage.entries()].map(([slug, items]) => [
      slug,
      [...items.values()].sort((a, b) => a.label.localeCompare(b.label)),
    ]),
  );
}

function componentRelationshipGroups(recipe) {
  return [
    ...(Array.isArray(recipe.relationships) ? recipe.relationships : []),
    {
      label: "Built with",
      items: CATALOG_COMPONENT_RELATIONSHIPS[recipe.slug]?.builtWith ?? [],
    },
    {
      label: "Used in",
      items: [
        ...(CATALOG_COMPONENT_RELATIONSHIPS[recipe.slug]?.usedIn ?? []),
        ...(catalogComponentPatternUsage.get(recipe.slug) ?? []),
      ].sort((a, b) => a.label.localeCompare(b.label)),
    },
  ];
}

// The "Code" deep link points VS Code at the recipe source, but vscode://file
// needs an absolute path that only exists on the reader's machine. Baking
// path.resolve(repoRoot, …) made the committed preview machine-specific, so CI
// (a different checkout path) saw every preview as stale. Instead we commit the
// machine-independent repo-relative path in data-recipe-source and resolve the
// absolute href at click time from the preview's own file:// location.
// Deterministic, machine-independent: derive the repo root from the preview's
// own file:// path (it sits at <root>/<dir>/<file>, and data-recipe-source ends
// with that same <dir>), then point the Code link at the absolute recipe path.
// No-op over http(s) — the browser cannot know the filesystem root there — so
// the committed href stays a stable placeholder.
function recipeSourceDir(recipe) {
  return recipe.source.replace(/\/[^/]+$/, "/");
}

function catalogHeroTags(recipe, extraTags = []) {
  return [
    `updated: ${RECIPE_CATALOG_UPDATED}`,
    `id: components-${recipe.slug}`,
    recipeSourceDir(recipe),
    ...(Array.isArray(recipe.catalogTags) ? recipe.catalogTags : []),
    ...extraTags,
    "",
    "",
  ];
}

function catalogHeroLede(recipe) {
  const ledes = {
    avatar:
      "Circular user representation with image, fallback, badge, and grouped avatar compositions.",
    badge:
      "Notification, count, or status indicator for icons and navigation items.",
    "block-quote": "Quoted statement with source attribution.",
    breadcrumb: "Page ancestry trail for navigation context.",
    button: "Action and navigation control with native button or anchor semantics.",
    callout: "Inline message block for guidance and status.",
    card: "Neutral surface for summaries and navigation.",
    chip: "Compact chip for actions, selection, filters, and removable inputs.",
    "chip-group": "Chip collection with keyboard focus and selection coordination.",
    filter: "Pill filter chip for compact faceted selection.",
    icon: "Local Material Symbols glyph for UI labels.",
    input: "Single-line text field with label and content description.",
    list: "Vertical row group for navigation, metadata, status, and content lists.",
    sort: "Sort trigger for list and table views.",
    table: "Responsive table wrapper for dense data.",
    "table-of-contents":
      "Table of Contents composes a Typography Text Composition with the List component for in-page navigation.",
    tabs: "Compact tabs for switching adjacent panels.",
    tag: "Passive metadata pill for categories.",
    toggle: TOGGLE_SWITCH_GUIDANCE.toggle.text,
    switch: TOGGLE_SWITCH_GUIDANCE.switch.text,
  };
  return ledes[recipe.slug] ?? recipe.description;
}

// Toggle and Switch answer adjacent questions, so each hero states the split and
// links to the other control instead of leaving readers to infer it.
const TOGGLE_SWITCH_GUIDANCE = {
  toggle: {
    text: "Use Toggle to choose between two or more options. To turn a single option on or off, use Switch.",
    html: 'Use Toggle to choose between two or more options. To turn a single option on or off, use <a href="switch.html">Switch</a>.',
  },
  switch: {
    text: "Use Switch to turn a single option on or off. To choose between two or more options, use Toggle.",
    html: 'Use Switch to turn a single option on or off. To choose between two or more options, use <a href="toggle.html">Toggle</a>.',
  },
};

function catalogHeroLedeHtml(recipe) {
  if (recipe.slug === "field") {
    return 'Field gives one input its label, help, and feedback. Fieldset groups related Fields under a shared title. Combine Fields and optional Fieldsets into one user task with the Form pattern.';
  }
  return TOGGLE_SWITCH_GUIDANCE[recipe.slug]?.html ?? "";
}

function codeTabButton(tab) {
  return `<n-button class="doc-code__tab" surface="transparent" size="14" shape="round" data-tab="${escapeHtml(
    tab.format
  )}"><span class="button__label">${escapeHtml(tab.label)}</span></n-button>`;
}

function codePanel(tab, active) {
  return `<pre class="doc-code__panel" data-panel-format="${escapeHtml(tab.format)}" role="tabpanel"${
    active ? "" : " hidden"
  }><code>${escapePreText(tab.code ?? "")}</code></pre>`;
}

function codeBlock({ codeFor = "", tabs }) {
  const normalizedTabs = tabs.map((tab, index) => ({
    active: index === 0,
    ...tab,
  }));
  const codeForAttr = codeFor ? ` data-code-for="${escapeHtml(codeFor)}"` : "";

  return `<div class="doc-code"${codeForAttr}>
  <div class="doc-code__toolbar">
    <div class="doc-code__tabs tab-group" role="tablist" aria-label="Code format">
${normalizedTabs
  .map((tab) => `      ${codeTabButton(tab)}`)
  .join("\n")}
    </div>
    <n-button class="doc-code__copy" surface="outlined" size="14" shape="round" data-copy><span class="button__label">Copy</span></n-button>
  </div>
  <div class="doc-code__panels">
${normalizedTabs.map((tab) => `    ${codePanel(tab, tab.active)}`).join("\n")}
  </div>
</div>`;
}

function singlePanelCodeBlock(label, format, code) {
  return codeBlock({ tabs: [{ label, format, code }] });
}

function buildUsageSection(recipe, example) {
  const html = genericMarkup(example);
  const webComponentHtml = genericMarkup(example, { customElement: true });
  const usageCode = `${html}

${webComponentHtml}`;

  return `<section class="content-layout__section" id="usage">
  <h2>Usage</h2>
  <p class="content-layout__intent">Start from the smallest canonical markup, then add axes or slots only when needed.</p>
${indent(singlePanelCodeBlock("HTML", "html", usageCode), 2)}
</section>`;
}

// Icon only: how a product draws glyphs beyond nanaOS's registry, from the
// recipe's distribution.productGlyphs. `backticks` render as code.
// Code lines join with &#10; so the page indentation never enters them.
function buildProductGlyphsSection(recipe) {
  const glyphs = recipe.distribution?.productGlyphs;
  if (!glyphs) return "";
  const prose = (text) => escapeHtml(text).replace(/`([^`]+)`/g, "<code>$1</code>");
  const block = (language, label, lines) =>
    `<n-code mode="read" actions="copy" language="${language}" label="${escapeHtml(label)}" copy-label="Copy ${escapeHtml(label)}">${lines.map((line) => escapeHtml(line)).join("&#10;")}</n-code>`;
  return `<section class="content-layout__section" id="product-glyphs">
  <h2>Product glyphs</h2>
  <p class="content-layout__intent">${prose(glyphs.intent)}</p>
  ${block("JSON", glyphs.list, JSON.stringify(glyphs.example, null, 2).split("\n"))}
  ${block("Shell", "nanaos-icons commands", glyphs.commands)}
  ${block("JavaScript", "product font faces", glyphs.fontFace)}
  <ul>
${glyphs.rules.map((rule) => `    <li>${prose(rule)}</li>`).join("\n")}
  </ul>
</section>`;
}

function buildOverviewSection(recipe) {
  const items = Array.isArray(recipe.markup?.overview)
    ? recipe.markup.overview.map((item) => String(item).trim()).filter(Boolean)
    : [];
  if (items.length === 0) return "";

  return `<section class="content-layout__section" id="overview">
  <ul>
${items.map((item) => `    <li>${escapeHtml(item)}</li>`).join("\n")}
  </ul>
</section>`;
}

function normalizeCompositionItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const selector = String(item.selector ?? item.name ?? "").trim();
      const href = String(item.href ?? "").trim();
      const status = String(item.status ?? "").trim();
      const description = String(item.description ?? "").trim();
      if (!selector || !description) return null;
      return { selector, href, status, description };
    })
    .filter(Boolean);
}

function renderCompositionItemList(
  items,
  { className = "content-layout__composition-list" } = {}
) {
  const normalized = normalizeCompositionItems(items);
  if (normalized.length === 0) return "";

  return `<dl class="${className}">
${normalized
  .map(
    (item) => `  <div>
    <dt>${
      item.href
        ? `<a href="${escapeHtml(item.href)}"><code>${escapeHtml(item.selector)}</code></a>`
        : `<code>${escapeHtml(item.selector)}</code>`
    }${
      item.status ? ` <span>${escapeHtml(item.status)}</span>` : ""
    }</dt>
    <dd>${escapeHtml(item.description)}</dd>
  </div>`
  )
  .join("\n")}
</dl>`;
}

function buildCompositionSection(recipe) {
  const customTrees = Array.isArray(recipe.markup?.compositionTrees)
    ? recipe.markup.compositionTrees
        .map((tree) => {
          if (!tree || typeof tree !== "object") return null;
          const name = String(tree.name ?? "").trim();
          const description = String(tree.description ?? "").trim();
          const textComposition = isTextCompositionAddress(tree.textComposition)
            ? tree.textComposition
            : null;
          const lines = Array.isArray(tree.lines)
            ? tree.lines.map((line) => String(line))
            : String(tree.lines ?? "").split(/\r?\n/);
          const filteredLines = lines.filter((line) => line.trim().length > 0);
          if (!name || filteredLines.length === 0) return null;
          return {
            name,
            description,
            includeInAnatomy: tree.includeInAnatomy !== false,
            textComposition,
            lines: filteredLines,
            items: normalizeCompositionItems(tree.items),
          };
        })
        .filter(Boolean)
    : [];

  let groups = customTrees;

  if (groups.length === 0) {
    const slots = Array.isArray(recipe.slots) ? recipe.slots : [];
    if (slots.length === 0) return "";

    groups = [
      {
        name: recipe.name,
        description: "",
        items: [],
        lines: [
          recipe.name,
          ...slots.map((slot, index) => {
            const branch = index === slots.length - 1 ? "└─" : "├─";
            const label = slot.name === "default" ? "default slot" : slot.name;
            const element =
              slots.length === 1 && slot.element ? slot.element : "";
            const classSelector =
              slots.length === 1 && slot.className
                ? `.${String(slot.className)
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .join(".")}`
                : "";
            const boundary = element ? ` (${element}${classSelector})` : "";
            return `${branch} ${label}${boundary}`;
          }),
        ],
      },
    ];
  }

  const blocks = groups
    .map((group) => {
      const tree = group.lines.map((line) => escapeHtml(line)).join("&#10;");
      const treeLabel = `${group.name} composition tree`;
      const treeMarkup = `<div class="content-layout__composition-tree">
  <n-code mode="read" actions="copy" language="Plain Text" label="${escapeHtml(
    treeLabel
  )}" copy-label="Copy ${escapeHtml(treeLabel)}">${tree}</n-code>
</div>`;
      const itemList = renderCompositionItemList(group.items);
      // Described block: h3 + description paragraph + tree when description provided.
      // Avatar-style block: shared "Use the following…" intent paragraph + tree as fallback.
      if (group.description) {
        const textStack = group.textComposition
          ? renderAddressCompositionMarkup(group.textComposition, {
              title: group.name,
              body: group.description,
            })
          : `<h3 class="content-layout__subheading">${escapeHtml(
              group.name
            )}</h3>
  <p class="content-layout__intent">${escapeHtml(
    group.description
  )}</p>`;
        return `<div class="content-layout__composition-block">
  ${textStack}
  ${treeMarkup}
${itemList ? indent(itemList, 2) : ""}
</div>`;
      }

      const article = /^[aeiou]/i.test(group.name) ? "an" : "a";
      const intent = `Use the following composition to build ${article} <code>${escapeHtml(
        group.name
      )}</code>:`;
      return `<div class="content-layout__composition-block">
  <p class="content-layout__intent">${intent}</p>
  ${treeMarkup}
${itemList ? indent(itemList, 2) : ""}
</div>`;
    })
    .join("\n");

  const sectionTitle = String(recipe.markup?.compositionTitle ?? "Composition").trim() || "Composition";

  return `<section class="content-layout__section" id="composition">
  <h2>${escapeHtml(sectionTitle)}</h2>
  <div class="content-layout__composition">
${indent(blocks, 4)}
  </div>
</section>`;
}

function apiValue(value) {
  if (value === "") return '""';
  if (value === null) return "null";
  return String(value);
}

function apiValuePill(value, isDefault = false) {
  const marker = isDefault
    ? `<span class="recipe-api__default-marker" aria-label="default">*</span>`
    : "";
  return `<span class="recipe-api__value"${
    isDefault ? " data-default" : ""
  }><code>${escapeHtml(apiValue(value))}</code>${marker}</span>`;
}

function apiTypeValues(prop) {
  const defaultValue = prop.default;
  if (prop.contentSlots) {
    return `<span>Space-separated selection:</span> ${prop.contentSlots.values.map((value) => apiValuePill(value)).join(" ")}${prop.contentSlots.allowEmpty ? '<span>Use <code>none</code> to hide all optional content.</span>' : ""}`;
  }
  if (Array.isArray(prop.type)) {
    return prop.type
      .map((value) =>
        apiValuePill(value, String(value) === String(defaultValue))
      )
      .join(" ");
  }

  if (prop.type === "boolean") {
    return [false, true]
      .map((value) =>
        apiValuePill(value, String(value) === String(defaultValue))
      )
      .join(" ");
  }

  const values = [`<code>${escapeHtml(String(prop.type ?? "unknown"))}</code>`];
  if (defaultValue !== undefined) values.push(apiValuePill(defaultValue, true));
  return values.join(" ");
}

function renderApiPropTable(
  recipeName,
  props,
  { columnSizing = false, ariaLabel = `${recipeName} API reference` } = {},
) {
  if (!props.length) return "";

  const rows = props
    .map(
      (prop) => `        <tr>
          <td><code>${escapeHtml(
            prop.displayName ?? displayPropName(prop.name)
          )}</code></td>
          <td class="recipe-api__values">${apiTypeValues(prop)}</td>
        </tr>`
    )
    .join("\n");
  const tableColumnSizing = columnSizing
    ? `      <colgroup>
        <col data-width="content">
        <col data-width="fill">
      </colgroup>
`
    : "";

  return `<n-table${columnSizing ? " column-sizing" : ""}>
    <table class="data-table recipe-api__table" aria-label="${escapeHtml(
      ariaLabel,
    )}">
${tableColumnSizing}      <thead>
        <tr><th scope="col">Prop</th><th scope="col">Type / value</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </n-table>`;
}

function renderApiReferenceBlock(
  recipe,
  { columnSizing = false } = {}
) {
  const props = [
    ...propDefinitions(recipe),
    ...(Array.isArray(recipe.apiProps) ? recipe.apiProps : []),
  ];
  if (props.length === 0) return "";

  const propTable = renderApiPropTable(recipe.name, props, { columnSizing });
  const summary =
    recipe.summary || recipe.description || `${recipe.name} public API.`;
  const apiComposition = compositionHeadingMarkup("g16/headline:16/body:16:dim1", {
    title: recipe.name,
    body: summary,
    titleId: `${recipe.slug}-api-title`,
  });

  return `<section class="recipe-api__block content-layout__flow" aria-labelledby="${escapeHtml(
    recipe.slug
  )}-api-title">
${indent(apiComposition, 2)}
${propTable ? indent(propTable, 2) : ""}
</section>`;
}

function previewMarkup(
  recipe,
  example,
  { customElement = false, scopeIds = "" } = {}
) {
  const markup = genericMarkup(example, { customElement, scopeIds });
  if (recipe.slug !== "card") return markup;

  const wideCardExamples = new Set(["event-card", "sortable-list"]);
  const frameClass = wideCardExamples.has(example.id)
    ? "card-preview-cell card-preview-cell--wide"
    : "card-preview-cell";
  return `<!--
  Preview-only sizing frame.
  Card intentionally owns no width, height, max-width, or max-height.
  Consumers size a card from outside: a grid cell, layout region, host class,
  or inline style on their own wrapper. This catalog frame only fixes the
  documented reference width and lets height follow content naturally.
-->
<div class="${frameClass}" data-preview-only="true">
${indent(markup, 2)}
</div>`;
}

function rewriteStandalonePreviewAssetPaths(markup) {
  return String(markup)
    .replace(
      /\bsrc="\/assets\/placeholders\//g,
      'src="../../../assets/placeholders/'
    )
    .replace(/\bsrc="\/assets\//g, 'src="../../../catalog/assets/')
    .replace(/\b(poster|srcset)="([^"]*)"/g, (_match, attribute, value) => {
      const rewritten = value.replace(/(^|,\s*)(\/assets\/[^\s,]+)/g, (_candidate, separator, source) =>
        separator + (source.startsWith("/assets/placeholders/") ? "../../.." : "../../../catalog") + source);
      return `${attribute}="${rewritten}"`;
    });
}

/** First sentence of a prop description, collapsed to one line. */
function firstSentence(text) {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return "";
  const match = clean.match(/^(.*?[.!?])(?:\s|$)/);
  return (match ? match[1] : clean).trim();
}

/** Machine-readable metadata the runtime uses to compose the AI prompt.
 *  Include only visible Playground controls so the runtime diffs the values
 *  users can configure against their defaults. */
function playgroundPromptMeta(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const props = propDefinitions(recipe)
    .filter((prop) => prop.name !== "open" && prop.playgroundControl !== false && !PREVIEW_ONLY_PLAYGROUND_PROPS.has(prop.name))
    .map((prop) => ({
      name: prop.name,
      attribute: prop.attribute || kebabAttrName(prop.name),
      description: firstSentence(prop.description),
      default: String(defaults[prop.name] ?? prop.default ?? ""),
      boolean: prop.type === "boolean",
    }));
  const hasSlot = (recipe.slots ?? []).some((slot) => slot.name === "default");
  const json = JSON.stringify({
    name: recipe.name,
    tag: recipe.tag,
    hasSlot,
    props,
  });
  // Guard the JSON so a stray "</script>" or "<" in a description cannot break
  // out of the embedding <script> element.
  return json.replace(/</g, "\\u003c");
}

function playgroundPromptCopySection(
  recipe,
  defaultExample,
  { includeMeta = recipe.slug !== "table" } = {},
) {
  const meta = playgroundPromptMeta(recipe, defaultExample);
  const initialPrompt = includeMeta
    ? `Build a nanaOS ${recipe.name} with every property left at its default.`
    : `Build a nanaOS ${recipe.name} from the exact generated HTML.`;
  const metaScript = includeMeta
    ? `\n  <script type="application/json" data-playground-prompt-meta>${meta}</script>`
    : "";

  return renderPlaygroundOutput({
    title: "Prompt for AI",
    attributes: {
      "data-playground-prompt": true,
    },
    content: `<n-code collapsible expand-label="View prompt" collapse-label="Collapse prompt" language="Plain Text" label="${escapeHtml(
    `${recipe.name} AI prompt`
  )}" copy-label="Copy prompt" copy-feedback="confetti" data-playground-prompt-output>${escapeHtml(
    initialPrompt
  )}</n-code>${metaScript}`,
  });
}

function playgroundCodeCopySection(
  recipe,
  defaultExample,
  {
    initialMarkup = genericMarkup(defaultExample, { customElement: true }),
  } = {},
) {
  const playgroundId = `${recipe.slug}-playground`;

  return renderPlaygroundOutput({
    title: "Code",
    attributes: {
      "data-playground-code": true,
    },
    content: `<n-code collapsible expand-label="View code" collapse-label="Collapse code" language="HTML" label="${escapeHtml(
    `${recipe.name} playground code`
  )}" copy-label="Copy code" copy-feedback="confetti" data-code-for="${escapeHtml(
    playgroundId
  )}">${escapeCodeSurfaceText(initialMarkup)}</n-code>`,
  });
}

function renderRecipeLivePreview(title, livePreview, slug = title) {
  const adapter = String(livePreview?.adapter ?? "").trim() || "component";
  return {
    attributes: ` data-pattern-live-preview="${escapeHtml(adapter)}" data-pattern-live-preview-pattern="${escapeHtml(
      String(slug).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    )}" data-pattern-live-preview-label="${escapeHtml(title)}"`,
    markup: `<div class="pattern-live-preview-launcher" data-pattern-live-preview-launcher>
  <n-button surface="outlined" size="14" shape="round" slots="label start-icon" start-icon="arrow_outward" label="Live Preview" data-pattern-live-preview-open></n-button>
  <span class="pattern-live-preview-launcher__status typography-body-14" role="status" aria-live="polite" data-pattern-live-preview-status>Ready to open a synchronized ${escapeHtml(title)} preview.</span>
</div>`,
  };
}

function buildPlaygroundSection(recipe, defaultExample, recipes = [], {
  isolateControls = false,
  stageHeader = "",
  configOverride = {},
} = {}) {
  const playgroundId = `${recipe.slug}-playground`;
  const livePreview = renderRecipeLivePreview(recipe.name, recipe.livePreview, recipe.slug);
  const {
    configRecipe = recipe,
    initialMarkup: initialMarkupOverride,
    handoffMarkup: handoffMarkupOverride,
    includePromptMeta = recipe.slug !== "table",
    ...playgroundConfigOverride
  } = configOverride ?? {};
  const config = {
    ...playgroundConfig(configRecipe, defaultExample, recipes),
    ...playgroundConfigOverride,
  };
  const playgroundDefaults = playgroundDefaultProps(recipe, defaultExample);
  const initialMarkup = initialMarkupOverride ?? (
    ["binary-selector", "table-of-contents"].includes(recipe.slug)
      ? renderInitialPlaygroundTemplate(config.html, playgroundDefaults)
      : genericMarkup(defaultExample, { customElement: true })
  );
  const handoffMarkup = handoffMarkupOverride ?? genericMarkup(defaultExample, {
    customElement: true,
    scopeIds: `${recipe.slug}-catalog-handoff`,
  });
  // The Toggle playground builds a Toggle Group, so the AI prompt has to diff
  // against the group's contract rather than the single Toggle's.
  const promptRecipe =
    (recipe.slug === "toggle" && !recipe.contentSlots
      ? recipes.find((entry) => entry.slug === "toggle-group")
      : null) ?? recipe;
  const promptExample =
    promptRecipe === recipe ? defaultExample : promptRecipe.examples?.[0] ?? {};
  const modes =
    Array.isArray(recipe.playgroundModes) && recipe.playgroundModes.length > 0
      ? recipe.playgroundModes
      : null;
  const initialMode = modes ? modes[0].value : null;
  const modesMarkup = modes
    ? `<div class="playground__modes tab-group" role="tablist" aria-label="Playground mode">
${modes
  .map((mode, index) => {
    const selected = index === 0;
    return `  <button type="button" class="playground__mode tab" data-mode-target="${escapeHtml(
      mode.value
    )}" role="tab" aria-selected="${selected ? "true" : "false"}" tabindex="${
      selected ? "0" : "-1"
    }">${escapeHtml(mode.label)}</button>`;
  })
  .join("\n")}
  </div>`
    : "";
  const playground = renderPlaygroundPattern({
    label: `${recipe.name} playground configuration`,
    playgroundId,
    side: "bottom",
    configurationKind: "controls",
    stageBefore: `${stageHeader}${config.stageBefore ?? ""}${modesMarkup}`,
    stageClass: "recipe-playground-preview",
    viewportAttributes:
      recipe.slug === "binary-selector"
        ? { "data-theme": playgroundDefaults.value ?? "light" }
        : {},
    stageAttributes: recipe.slug === "chip" ? { "data-layout": "bounded" } : {},
    handoff: `<div hidden data-catalog-handoff>${handoffMarkup}</div>`,
    configuration: `    <${isolateControls ? "form" : "div"} class="configuration__fields field-group" data-playground-controls${isolateControls ? ' data-catalog-configuration-form' : ""}>
${indent(config.controls, 6)}
    </${isolateControls ? "form" : "div"}>`,
    outputs: indent(
      [
        playgroundPromptCopySection(promptRecipe, promptExample, { includeMeta: includePromptMeta }),
        playgroundCodeCopySection(recipe, defaultExample, { initialMarkup }),
      ].join("\n"),
      4,
    ),
    templates: indent(
      `<script type="text/plain" data-format="html">${config.html}</script>
<script type="text/plain" data-format="scss">${config.scss}</script>
<script type="text/plain" data-format="json">${config.json}</script>`,
      2,
    ),
    attributes: {
      "data-playground-source-kind": config.sourceContract.kind,
      "data-playground-source": config.sourceContract.source,
      ...(recipe.slug === "table-of-contents" ? { "data-lane": "1200" } : {}),
      ...(initialMode ? { "data-mode": initialMode } : {}),
    },
  });

  return `<section class="content-layout__section" id="playground"${livePreview.attributes}>
  <h2>Playground</h2>
${livePreview.markup ? mapLinesOutsideRawText(livePreview.markup, (line) => `  ${line}`) : ""}
${indent(playground, 2)}
</section>`;
}

function exampleGroups(recipe) {
  const groups = new Map();
  for (const example of recipe.examples) {
    if (example.previewGroup === false) continue;
    const group = example.group ?? "Examples";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(example);
  }
  const order = Array.isArray(recipe.previewGroupOrder)
    ? recipe.previewGroupOrder
    : [];
  if (!order.length) return [...groups.entries()];
  return [...groups.entries()].sort(([a], [b]) => {
    const aIndex = order.indexOf(a);
    const bIndex = order.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return 0;
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });
}

// One row per data-focus mode the recipe demonstrates. The row's container
// carries the mode, so the example inside takes it.
function buildCapabilityDemos(recipe, defaultExample) {
  const demos = recipe.capabilities?.interaction?.demos;
  if (!demos || !defaultExample) return "";
  const focusModes = Array.isArray(demos.focus) ? demos.focus : [];
  if (focusModes.length === 0) return "";

  const rows = focusModes
    .map((focus) => previewTableRow(
      escapeHtml(`focus=${focus}`),
      `<div class="data-table__preview-items" data-focus="${escapeHtml(focus)}">${genericMarkup(defaultExample, {
        scopeIds: `${recipe.slug}-capability-${focus}`,
      })}</div>`,
    ))
    .join("\n");

  return previewTableSection({
    title: "Capability demos",
    sectionId: "preview-table-capability-demos",
    ariaLabel: "Capability demos",
    note: "Each row sets data-focus on the example's container.",
    dataPreview: "capability-demos",
    rows,
  });
}

// The component's catalog Examples markup (the former standalone preview's
// <main> body). Asset paths keep the rewrite the catalog has always received.
export function buildPreviewExamples(recipe) {
  const defaultExample =
    recipe.examples.find((example) => example.id === "default") ??
    recipe.examples[0];
  return rewriteStandalonePreviewAssetPaths(indent(
    renderPreviewMainContent(recipe, defaultExample, {
      customElement: recipe.previewCustomElement === true,
    }),
    4
  ));
}

function previewTableRow(label, content) {
  return `      <tr>
        <th scope="row">${label}</th>
        <td>${content}</td>
      </tr>`;
}

function previewTableSection({
  title,
  sectionId,
  ariaLabel,
  rows,
  note = "",
  dataPreview = "",
  columnSizing = false,
}) {
  return `<section class="preview-table"${dataPreview ? ` data-preview="${escapeHtml(dataPreview)}"` : ""} aria-labelledby="${escapeHtml(sectionId)}">
  <h4 id="${escapeHtml(sectionId)}" class="typography-title-16 preview-table__heading">${escapeHtml(title)}</h4>
${note ? `  <p class="preview-table__note">${escapeHtml(note)}</p>\n` : ""}  <n-table${columnSizing ? " column-sizing" : ""}>
    <table class="data-table data-table--preview" aria-label="${escapeHtml(ariaLabel)}">
${columnSizing ? `      <colgroup>
        <col data-width="fill" data-min-width="track-96" data-content-overflow="wrap">
        <col data-width="content" data-max-width="track-520">
      </colgroup>\n` : ""}      <tbody>
${rows}
      </tbody>
    </table>
  </n-table>
</section>`;
}

function previewPromptRows(prompts = [], groupLabel = "") {
  return prompts
    .filter((prompt) => prompt && prompt.title && prompt.prompt)
    .map((prompt) => {
      const title = String(prompt.title);
      const label = `${groupLabel} ${title} AI prompt`.trim();
      const code = `<n-code mode="read" actions="copy" language="Plain Text" label="${escapeHtml(
        label,
      )}" copy-label="Copy prompt">${escapeHtml(String(prompt.prompt))}</n-code>`;
      return previewTableRow(
        `Prompt for AI — ${escapeHtml(title)}`,
        `<div class="data-table__preview-items">${code}</div>`,
      );
    })
    .join("\n");
}

function renderPreviewDefaultSection(
  recipe,
  defaultExample,
  {
    customElement = false,
    headingTag = "h2",
    idSuffix = "default-style",
    title = "Default style",
  } = {}
) {
  const props = Object.entries(defaultExample.props ?? recipe.defaults ?? {})
    .map(([name, value]) => {
      const displayValue =
        name === "items" && typeof value === "string"
          ? "string"
          : String(value);
      return `        <div><dt>${escapeHtml(
        displayPropName(name)
      )}=</dt><dd>${escapeHtml(displayValue)}</dd></div>`;
    })
    .join("\n");

  const sectionId = `${recipe.slug}-${idSuffix}-title`;

  return previewTableSection({
    title,
    sectionId,
    ariaLabel: `${recipe.name} ${title.toLowerCase()} preview`,
    rows: [
      previewTableRow(
        "Preview",
        `<div class="data-table__preview-items">\n${indent(
          previewMarkup(recipe, defaultExample, {
            customElement,
            scopeIds: `${recipe.slug}-${idSuffix}`,
          }),
          10,
        )}\n        </div>`,
      ),
      previewTableRow(
        "Properties",
        `<dl class="data-table__preview-props" aria-label="${escapeHtml(
          `${recipe.name} ${title.toLowerCase()} properties`,
        )}">\n${props || "          <div><dt>state=</dt><dd>default</dd></div>"}\n        </dl>`,
      ),
    ].join("\n"),
  });
}

function renderPreviewDefaultSections(
  recipe,
  defaultExample,
  { customElement = false, headingTag = "h2" } = {}
) {
  const explicitDefaults = recipe.examples.filter(
    (example) => example.default === true
  );
  const defaultExamples = explicitDefaults.length
    ? explicitDefaults
    : [defaultExample];

  return defaultExamples
    .map((example, index) => {
      const idSuffix =
        index === 0 && example.id === "default"
          ? "default-style"
          : `default-${example.id
              .replace(/[^a-z0-9-]+/gi, "-")
              .toLowerCase()}-style`;
      const title =
        example.title === "Default" ? "Default style" : example.title;
      return renderPreviewDefaultSection(recipe, example, {
        customElement,
        headingTag,
        idSuffix,
        title,
      });
    })
    .join("\n\n");
}

function renderPreviewAnatomySection(recipe, { headingTag = "h2" } = {}) {
  const note = String(recipe.markup?.anatomyNote ?? "").trim();
  const items = Array.isArray(recipe.markup?.compositionTrees)
    ? recipe.markup.compositionTrees
        .filter((tree) => tree?.includeInAnatomy !== false)
        .flatMap((tree) => normalizeCompositionItems(tree?.items))
    : [];
  const anatomyExamples = Array.isArray(recipe.markup?.anatomyExamples)
    ? recipe.markup.anatomyExamples
        .map((example) => {
          if (!example || typeof example !== "object") return null;
          const selector = String(example.selector ?? "").trim();
          const label = String(example.label ?? selector).trim();
          const status = String(example.status ?? "").trim();
          const description = String(example.description ?? "").trim();
          const html = String(example.html ?? "").trim();
          if (!selector || !html) return null;
          return { selector, label, status, description, html };
        })
        .filter(Boolean)
    : [];
  if (!note && items.length === 0 && anatomyExamples.length === 0) return "";

  const props = items
    .map(
      (item) =>
        `    <div><dt><code>${escapeHtml(item.selector)}</code>${
          item.status
            ? ` <span class="card-anatomy-status">${escapeHtml(
                item.status
              )}</span>`
            : ""
        }</dt><dd>${escapeHtml(item.description)}</dd></div>`
    )
    .join("\n");
  const examples = anatomyExamples
    .map(
      (example) => `    <article class="card-anatomy-part" aria-labelledby="${
        recipe.slug
      }-anatomy-${scopeName(example.selector)}">
      <div class="card-anatomy-part__sample">
${indent(example.html, 8)}
      </div>
      <div class="card-anatomy-part__copy">
        <h3 id="${recipe.slug}-anatomy-${scopeName(
        example.selector
      )}"><code>${escapeHtml(example.selector)}</code>${
        example.status
          ? ` <span class="card-anatomy-status">${escapeHtml(
              example.status
            )}</span>`
          : ""
      }</h3>
        ${
          example.description ? `<p>${escapeHtml(example.description)}</p>` : ""
        }
      </div>
    </article>`
    )
    .join("\n");

  const rows = [
    note
      ? previewTableRow(
          "Overview",
          `<p class="card-anatomy-note">${escapeHtml(note)}</p>`,
        )
      : "",
    examples
      ? previewTableRow(
          "Examples",
          `<div class="card-anatomy-board" aria-label="${escapeHtml(
            `${recipe.name} anatomy UI examples`,
          )}">\n${examples}\n        </div>`,
        )
      : "",
    props
      ? previewTableRow(
          "Parts",
          `<dl class="data-table__preview-props card-anatomy-list" aria-label="${escapeHtml(
            `${recipe.name} anatomy list`,
          )}">\n${props}\n        </dl>`,
        )
      : "",
  ].filter(Boolean);

  return previewTableSection({
    title: "Anatomy",
    sectionId: `${recipe.slug}-anatomy-title`,
    ariaLabel: `${recipe.name} anatomy`,
    rows: rows.join("\n"),
  });
}

function supportedTokenMapGroups(recipe) {
  const map = recipe.supportedTokenMap;
  if (!map || !Array.isArray(map.groups)) return [];
  return map.groups
    .map((group) => {
      if (!group || typeof group !== "object") return null;
      const name = String(group.name ?? "").trim();
      const description = String(group.description ?? "").trim();
      const entries = Array.isArray(group.entries)
        ? group.entries
            .map((entry) => {
              if (!entry || typeof entry !== "object") return null;
              const tokenName = String(entry.name ?? "").trim();
              const value = String(entry.value ?? "").trim();
              const status = String(entry.status ?? "mapped").trim();
              const note = String(entry.note ?? "").trim();
              if (!tokenName || !value) return null;
              return { name: tokenName, value, status, note };
            })
            .filter(Boolean)
        : [];
      if (!name || entries.length === 0) return null;
      return { name, description, entries };
    })
    .filter(Boolean);
}

function renderPreviewSupportedTokenMapSection(
  recipe,
  { headingTag = "h2" } = {}
) {
  const groups = supportedTokenMapGroups(recipe);
  if (groups.length === 0) return "";
  const rows = groups
    .flatMap((group) =>
      group.entries.map(
        (entry) =>
          `    <div><dt><code>${escapeHtml(
            entry.name
          )}</code> <span class="card-anatomy-status">${escapeHtml(
            group.name
          )}</span></dt><dd><code>${escapeHtml(entry.value)}</code>${
            entry.note ? ` — ${escapeHtml(entry.note)}` : ""
          }</dd></div>`
      )
    )
    .join("\n");
  return previewTableSection({
    title: "Supported Token Map",
    sectionId: `${recipe.slug}-supported-token-map-title`,
    ariaLabel: `${recipe.name} supported token map`,
    rows: [
      previewTableRow(
        "Overview",
        `<p class="card-anatomy-note">${escapeHtml(
          recipe.supportedTokenMap.description,
        )}</p>`,
      ),
      previewTableRow(
        "Tokens",
        `<dl class="data-table__preview-props card-supported-token-list" aria-label="${escapeHtml(
          `${recipe.name} supported token map`,
        )}">\n${rows}\n        </dl>`,
      ),
    ].join("\n"),
  });
}

function previewExampleLabel(example) {
  const label = String(example.previewLabel ?? example.title ?? "");
  const isDefault = example.default === true || example.id === "default";
  return isDefault && !label.startsWith("*") ? `*${label}` : label;
}

function renderPreviewGroups(recipe, { customElement = false } = {}) {
  const groups = exampleGroups(recipe);
  const groupNotes =
    recipe.previewGroupNotes && typeof recipe.previewGroupNotes === "object"
      ? recipe.previewGroupNotes
      : {};
  const groupPrompts =
    recipe.previewGroupPrompts && typeof recipe.previewGroupPrompts === "object"
      ? recipe.previewGroupPrompts
      : {};
  return groups
    .map(([group, examples]) => {
      const sectionId = `${recipe.slug}-${group
        .toLowerCase()
        .replaceAll(" ", "-")}-preview-title`;
      const rows = examples
        .map((example, index) => {
          const label = example.labelValue
            ? `<span class="data-table__preview-label-stack"><span class="data-table__preview-label-value">${escapeHtml(
                example.labelValue,
              )}</span>${
                example.labelCaption
                  ? `<span class="data-table__preview-label-caption">${escapeHtml(
                      example.labelCaption,
                    )}</span>`
                  : ""
              }</span>`
            : escapeHtml(previewExampleLabel(example));
          return previewTableRow(
            label,
            `<div class="data-table__preview-items">\n${indent(
              previewMarkup(recipe, example, {
                customElement,
                scopeIds: `${recipe.slug}-${group}-${example.id}-${index}`,
              }),
              10,
            )}\n        </div>`,
          );
        })
        .join("\n");
      const prompts = previewPromptRows(groupPrompts[group], group);
      return previewTableSection({
        title: group,
        sectionId,
        ariaLabel: `${recipe.name} ${group.toLowerCase()} preview`,
        columnSizing: recipe.slug === "radio" && group === "Variants",
        note: groupNotes[group],
        dataPreview: group.toLowerCase().replaceAll(" ", "-"),
        rows: [rows, prompts].filter(Boolean).join("\n"),
      });
    })
    .join("\n\n");
}

function renderCatalogPreviewGroupsAsTables(
  recipe,
  { customElement = false } = {},
) {
  return renderPreviewGroups(recipe, { customElement });
}

function renderPreviewMainContent(
  recipe,
  defaultExample,
  { customElement = false, defaultHeadingTag = "h2" } = {}
) {
  if (recipe.slug === "chip") {
    return renderCatalogPreviewGroupsAsTables(recipe, { customElement });
  }

  return [
    renderPreviewDefaultSections(recipe, defaultExample, {
      customElement,
      headingTag: defaultHeadingTag,
    }),
    renderPreviewAnatomySection(recipe, { headingTag: defaultHeadingTag }),
    renderPreviewSupportedTokenMapSection(recipe, {
      headingTag: defaultHeadingTag,
    }),
    renderPreviewGroups(recipe, { customElement }),
    buildCapabilityDemos(recipe, defaultExample),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function renderCatalogExamples(
  recipe,
  defaultExample,
  previewMainContent = ""
) {
  const examples =
    previewMainContent || renderPreviewMainContent(recipe, defaultExample);
  const sourceLabel = "preview examples";
  return `<section class="content-layout__section" id="examples">
  <h2>Preview</h2>
  <div class="content-layout__examples recipe-preview-examples" aria-label="${escapeHtml(
    recipe.name
  )} ${escapeHtml(sourceLabel)}">
${indent(examples, 4)}
  </div>
</section>`;
}

function dataTableScrollAttrsToNTableAttrs(attrs = "") {
  const output = [];
  const getAttr = (name) => {
    const match = attrs.match(new RegExp(`\\s${name}(?:="([^"]*)")?`));
    if (!match) return undefined;
    return match[1] ?? "";
  };
  const copyAttr = (name) => {
    const value = getAttr(name);
    if (value !== undefined)
      output.push(value ? `${name}="${escapeHtml(value)}"` : name);
  };
  const mapAttr = (source, target) => {
    const value = getAttr(source);
    if (value !== undefined && value !== "")
      output.push(`${target}="${escapeHtml(value)}"`);
  };

  copyAttr("id");
  copyAttr("data-table-variable-preview");
  mapAttr("data-size", "size");
  mapAttr("data-stripe", "stripe");
  const borderRadius = getAttr("data-border-radius") ?? getAttr("data-radius");
  if (borderRadius) output.push(`border-radius="${escapeHtml(borderRadius)}"`);
  mapAttr("data-width", "width");
  mapAttr("data-size", "size");
  mapAttr("data-container-surface", "surface");

  return output.length ? ` ${output.join(" ")}` : "";
}

function tableCatalogPreviewMainContent(previewMainContent = "") {
  if (!previewMainContent.trim()) return "";

  return previewMainContent
    .replace(
      /<h2(\s+id="table-default-style-title"[^>]*)>([\s\S]*?)<\/h2>/,
      "<h3$1>$2</h3>"
    )
    .replace(
      /<div\b(?=[^>]*\bclass="data-table-scroll\b[^"]*")[^>]*>([\s\S]*?<\/table>)\s*<\/div>/g,
      (wrapper, tableMarkup) => `<n-table${dataTableScrollAttrsToNTableAttrs(
        wrapper
      )}>${tableMarkup}
        </n-table>`
    );
}

function renderIconAxisFieldset(
  label,
  axis,
  name,
  values,
  selected,
  labelForValue = (value) => value
) {
  return `<fieldset class="field-set material-axis" data-layout="inline">
  <legend class="field-legend material-axis__label" data-variant="caption">${escapeHtml(
    label
  )}</legend>
${indent(
  values
    .map((value) => {
      const checked = String(value) === String(selected) ? " checked" : "";
      return `<label class="material-axis__option"><input data-icon-axis="${escapeHtml(
        axis
      )}" name="${escapeHtml(name)}" type="radio" value="${escapeHtml(
        value
      )}"${checked}>${escapeHtml(labelForValue(value))}</label>`;
    })
    .join("\n"),
  2
)}
</fieldset>`;
}

function renderIconMaterialBrowserSection(recipe) {
  const livePreview = renderRecipeLivePreview(recipe.name, recipe.livePreview, recipe.slug);
  const axes = [
    renderIconAxisFieldset(
      "Fill",
      "fill",
      "icon-fill",
      ["0", "1"],
      "0",
      (value) => (value === "1" ? "true" : "false")
    ),
    renderIconAxisFieldset(
      "Weight",
      "weight",
      "icon-weight",
      ["100", "200", "300", "400", "500", "600", "700"],
      "300"
    ),
    renderIconAxisFieldset(
      "Size",
      "size",
      "icon-size",
      ["16", "20", "24", "32", "48"],
      "24",
      (value) => `${value}px`
    ),
  ].join("\n\n");

  return `<section class="content-layout__section" id="playground"${livePreview.attributes}>
  <h2>Material Symbols browser</h2>
${indent(livePreview.markup, 2)}
  <p class="content-layout__intent material-browser__source">
    <a href="https://m3.material.io/styles/icons/overview" target="_blank" rel="noopener"><span class="icon icon--symbol" aria-hidden="true">link</span>Material Design Icons</a>
  </p>

  <div class="material-browser" data-icon-browser data-initial-icon="search">
    <div class="material-browser__top">
      <aside class="material-preview" aria-label="Selected Material Symbol">
        <div class="material-preview__glyph" data-icon-preview data-component-live-preview-stage></div>
      </aside>

      <form class="material-axis-panel" data-icon-config autocomplete="off">
${indent(axes, 8)}
      </form>
    </div>

    <div class="material-browser__search">
      <label class="sr-only" for="material-icon-search">Material symbol</label>
      <div class="material-browser__search-control">
        <span class="icon" aria-hidden="true">search</span>
        <input id="material-icon-search" data-icon-search type="search" autocomplete="off" spellcheck="false" placeholder="Search Material Symbols">
        <span class="material-browser__count" data-icon-count></span>
      </div>
    </div>

    <div class="material-icon-grid" data-icon-grid aria-label="Material Symbols search results"></div>
  </div>
</section>`;
}

function renderIconCatalogExamples(
  recipe,
  defaultExample,
  previewMainContent = ""
) {
  const examples =
    previewMainContent ||
    renderPreviewMainContent(recipe, defaultExample, {
      customElement: true,
      defaultHeadingTag: "h3",
    });
  return `<section class="content-layout__section" id="examples">
  <h2>Preview</h2>
  <div class="content-layout__examples recipe-preview-examples" aria-label="${escapeHtml(
    recipe.name
  )} preview examples">
${indent(examples, 4)}

${indent(previewTableSection({
  title: "Bundled icons",
  sectionId: "preview-table-bundled-icons",
  ariaLabel: "Bundled icons",
  dataPreview: "bundled-icons",
  rows: [
    previewTableRow("Preview", `<div class="data-table__preview-items">Icons shipped with nanaOS. Click any icon to open it in the Material Symbols browser above.</div>`),
    previewTableRow("Details", `<div class="data-table__preview-items"><div data-bundled-icons></div></div>`),
  ].join("\n"),
}), 4)}
  </div>
</section>`;
}

function companionCatalogRecipes(recipe, recipes = []) {
  return recipes.filter(
    (candidate) =>
      candidate.catalog?.page === "companion" &&
      candidate.catalog.targetSlug === recipe.slug
  );
}

function toggleGroupSectionExamples(toggleGroupRecipe) {
  if (!toggleGroupRecipe) return [];
  const preferredIds = [
    "single",
    "grouped-layout",
    "multiple",
    "size-14",
    "horizontal",
    "vertical",
    "round-icon-only",
    "overflow-scroll",
    "overflow-joined",
    "overflow-separate",
  ];
  const examples = preferredIds
    .map((id) =>
      toggleGroupRecipe.examples.find((example) => example.id === id)
    )
    .filter(Boolean);
  return examples.length ? examples : toggleGroupRecipe.examples.slice(0, 3);
}

function renderToggleGroupCatalogSection(toggleGroupRecipe) {
  const examples = toggleGroupSectionExamples(toggleGroupRecipe);
  if (!toggleGroupRecipe || examples.length === 0) return "";
  const markup = examples
    .map((example) => previewTableSection({
      title: example.title,
      sectionId: `preview-table-toggle-group-${example.id}`,
      ariaLabel: example.title,
      dataPreview: `toggle-group-${example.id}`,
      rows: previewTableRow(escapeHtml(previewExampleLabel(example)), `<div class="data-table__preview-items">
${indent(
  previewMarkup(toggleGroupRecipe, example, {
    customElement: true,
    scopeIds: `toggle-group-catalog-${example.id}`,
  }),
  10
)}
        </div>`),
    }))
    .join("\n\n");

  return `<section class="content-layout__section" id="toggle-group">
  <h2>Toggle Group</h2>
  <p class="content-layout__intent">Grouped Toggle keeps related pressed buttons in one visible control set. Use single selection for filter operators such as AND / OR, and multiple selection for formatting tools.</p>
  <div class="content-layout__examples recipe-preview-examples" aria-label="Toggle Group examples">
${indent(markup, 4)}
  </div>
</section>`;
}

function componentCatalogPageRecipe(
  recipe,
  sectionsHtml,
  tocItems,
  {
    preview = {
      section: "playground",
      chrome: "playground",
      livePreview: recipe.livePreview ?? { adapter: "component" },
    },
    extraMetaTags = [],
  } = {},
) {
  const pageRecipe = {
    kind: "component",
    group: "components",
    slug: recipe.slug,
    title: recipe.name,
    description: recipe.description,
    heroLede: catalogHeroLede(recipe),
    heroLedeHtml: catalogHeroLedeHtml(recipe),
    dataPage: `components-${recipe.slug}`,
    source: [recipe.source],
    metaTags: catalogHeroTags(recipe, extraMetaTags),
    preview,
    sections: { html: sectionsHtml },
    toc: tocItems,
    relationships: componentRelationshipGroups(recipe),
  };
  assertCatalogPageRecipe(pageRecipe, recipe.source);
  return pageRecipe;
}

// A component page may carry authored sections, such as a composition shown
// without script: src/catalog/pages/components/<slug>.sections.html. They
// follow Preview and Relationships; the page's contents list reads each
// content-layout__section's id and h2, as it does for every other section.
function authoredComponentSections(recipe) {
  const file = r("src/catalog/pages/components", `${recipe.slug}.sections.html`);
  return existsSync(file) ? readFileSync(file, "utf8").trim() : "";
}

export function buildGenericCatalog(recipe, recipes = [], previewMainContent = "") {
  if (recipe.catalog?.page === "family") return buildFamilyCatalog(recipe, recipes);
  const defaultExample =
    recipe.examples.find((example) => example.id === "default") ??
    recipe.examples[0];
  if (!defaultExample)
    throw new Error(
      `Recipe ${recipe.slug} must define at least one catalog example.`
    );
  const livePreviewMainContent =
    recipe.slug === "table" && previewMainContent
      ? tableCatalogPreviewMainContent(previewMainContent)
      : renderPreviewMainContent(recipe, defaultExample, {
          customElement: recipe.slug !== "hover-card",
          defaultHeadingTag: "h3",
        });
  const examples =
    recipe.slug === "icon"
      ? renderIconCatalogExamples(
          recipe,
          defaultExample,
          livePreviewMainContent
        )
      : renderCatalogExamples(recipe, defaultExample, livePreviewMainContent);
  const contractExcerpt = renderApiReference(
    recipe,
    companionCatalogRecipes(recipe, recipes)
  );
  const overview = buildOverviewSection(recipe);
  const composition = buildCompositionSection(recipe);
  const companions = companionCatalogRecipes(recipe, recipes);
  const toggleGroupSection =
    recipe.slug === "toggle"
      ? renderToggleGroupCatalogSection(
          companions.find((candidate) => candidate.slug === "toggle-group")
        )
      : "";
  const supportedTokenMap = renderSupportedTokenMap(recipe);
  const usage =
    recipe.slug === "icon" ? buildUsageSection(recipe, defaultExample) : "";
  const productGlyphs =
    recipe.slug === "icon" ? buildProductGlyphsSection(recipe) : "";
  const playground =
    recipe.slug === "icon"
      ? renderIconMaterialBrowserSection(recipe)
      : buildPlaygroundSection(recipe, defaultExample, recipes);
  const authored = authoredComponentSections(recipe);
  const tocItems = [
    { id: "overview", label: "Overview", enabled: Boolean(overview) },
    {
      id: "playground",
      label: recipe.slug === "icon" ? "Material browser" : "Playground",
      enabled: true,
    },
    { id: "usage", label: "Usage", enabled: Boolean(usage) },
    { id: "product-glyphs", label: "Product glyphs", enabled: Boolean(productGlyphs) },
    {
      id: "composition",
      label: String(recipe.markup?.compositionTitle ?? "Composition").trim() || "Composition",
      enabled: Boolean(composition),
    },
    {
      id: "toggle-group",
      label: "Toggle Group",
      enabled: Boolean(toggleGroupSection),
    },
    {
      id: "supported-token-map",
      label: "Supported Tokens",
      enabled: Boolean(supportedTokenMap),
    },
    {
      id: "examples",
      label: "Preview",
      enabled: Boolean(examples),
    },
    {
      id: "relationships",
      label: "Relationships",
      enabled: true,
    },
    { id: "contract", label: "API Reference", enabled: Boolean(contractExcerpt) },
  ];
  const sectionsHtml = [
    overview,
    playground,
    usage,
    productGlyphs,
    composition,
    toggleGroupSection,
    supportedTokenMap,
    examples,
    authored,
    contractExcerpt,
  ]
    .filter(Boolean)
    .join("\n\n");
  const pageRecipe = componentCatalogPageRecipe(
    recipe,
    sectionsHtml,
    tocItems,
    {
      preview: {
        section: "playground",
        chrome: "playground",
        livePreview: recipe.livePreview ?? { adapter: "component" },
      },
    },
  );

  return renderReferenceCatalogPage({
    recipe: pageRecipe,
    generatedSource: recipe.source,
    // A companion's preview styles reach the page that documents it.
    headHtml: [recipe, ...companions].map((member) => catalogPageHeadExtras(member)).filter(Boolean).join("\n"),
    sectionsHtml,
    bodyEndHtml: catalogPageScripts(recipe),
  });
}

function buildFamilyCatalog(recipe, recipes) {
  const slugs = recipe.catalog.members;
  if (!Array.isArray(slugs) || slugs[0] !== recipe.slug || new Set(slugs).size !== slugs.length) {
    throw new Error(`${recipe.slug}: catalog family must list itself first and each member once.`);
  }
  const memberLabel = member => member.slug === "field-set" ? "Field Set" : member.name;
  const members = slugs.map((slug) => {
    const member = recipes.find((candidate) => candidate.slug === slug);
    if (!member) throw new Error(`${recipe.slug}: catalog family member ${slug} does not exist.`);
    if (slug !== recipe.slug && (member.catalog?.page !== "companion" || member.catalog.targetSlug !== recipe.slug)) {
      throw new Error(`${slug}: catalog family members must be companions of ${recipe.slug}.`);
    }
    return member;
  });
  const isFieldFamily = recipe.slug === "field";
  const fieldSetGroupMode = isFieldFamily
    ? [{ slug: "field-set-group", label: "Field Set Group" }]
    : [];
  const playgroundModes = [
    ...members.map((member) => ({ slug: member.slug, label: memberLabel(member) })),
    ...fieldSetGroupMode,
  ];
  const familyTabs = `<div class="catalog-family__playground-tabs playground__modes">
  <n-tabs data-catalog-family="${recipe.slug}" items="${escapeHtml(playgroundModes.map(({ label }) => label).join(","))}" value="${playgroundModes.map(({ slug }) => `catalog-family-${slug}`).join(",")}" active="catalog-family-${recipe.slug}" layout="grouped" size="4" label="${escapeHtml(isFieldFamily ? "Field composition examples" : `${recipe.name} family components`)}"></n-tabs>
</div>`;
  const rolePlaygrounds = members.map((member, index) => {
    const example = member.examples.find((candidate) => candidate.id === "default") ?? member.examples[0];
    if (!example) throw new Error(`${member.slug}: catalog family members need an example.`);
    const playgroundSection = buildPlaygroundSection(member, example, recipes, {
      isolateControls: true,
      stageHeader: index === 0 ? familyTabs : "",
    });
    const playgroundStart = playgroundSection.indexOf('<section class="playground"');
    const playgroundEnd = playgroundSection.lastIndexOf("</section>");
    if (playgroundStart === -1 || playgroundEnd === -1) {
      throw new Error(`${member.slug}: family playground could not be extracted from the shared Playground pattern.`);
    }
    // buildPlaygroundSection wraps the shared Playground in a documentation
    // section. Keep the inner Playground section and discard that wrapper's
    // closing tag before placing it in the family shell.
    const playgroundMarkup = playgroundSection
      .slice(playgroundStart, playgroundEnd + "</section>".length)
      .replace(/\n\s*<\/section>\s*$/u, "");
    return `<div class="catalog-family__playground-panel" id="catalog-family-${member.slug}-playground" role="region" aria-label="${escapeHtml(memberLabel(member))} playground" data-catalog-family-playground-member="${member.slug}"${index ? " hidden" : ""}>
${indent(playgroundMarkup, 2)}
</div>`;
  });
  const fieldSetGroupPlayground = isFieldFamily
    ? buildFieldSetGroupPlayground(members.find((member) => member.slug === "field-set"), recipes)
    : "";
  const familyPlaygrounds = [...rolePlaygrounds, ...(fieldSetGroupPlayground ? [fieldSetGroupPlayground] : [])];
  const livePreview = renderRecipeLivePreview("Field and Field Set", recipe.livePreview, recipe.slug);
  const familyPlayground = `<section class="content-layout__section" id="playground"${livePreview.attributes}>
  <h2>Playground</h2>
${indent(livePreview.markup, 2)}
  <div class="catalog-family__playground-frame">
    <div class="catalog-family__playground-panels">
${indent(familyPlaygrounds.join("\n\n"), 6)}
    </div>
  </div>
</section>`;
  const panels = members.map((member, index) => {
    const example = member.examples.find((candidate) => candidate.id === "default") ?? member.examples[0];
    if (!example) throw new Error(`${member.slug}: catalog family members need an example.`);
    const sections = [
      buildOverviewSection(member),
      buildUsageSection(member, example),
      buildCompositionSection(member),
      renderCatalogExamples(member, example, renderPreviewMainContent(member, example, {
        customElement: true,
        defaultHeadingTag: "h3",
      })),
      renderAccessibilityRules(member, { catalog: true }),
      renderApiReference(member),
    ].filter(Boolean).join("\n\n");
    // Each role keeps its own controls and examples. Scope every member's IDs
    // before composing a page; retain the first member's familiar section URLs.
    let scoped = scopeMarkupIds(sections, member.slug);
    if (index === 0) {
      for (const id of ["overview", "playground", "usage", "composition", "examples", "accessibility", "contract"]) {
        scoped = scoped.replaceAll(`id="${id}--${member.slug}"`, `id="${id}"`)
          .replaceAll(`href="#${id}--${member.slug}"`, `href="#${id}"`);
      }
    }
    return `<div class="catalog-family__panel content-layout" id="catalog-family-${member.slug}-panel" role="tabpanel" aria-labelledby="catalog-family-${member.slug}-tab" data-catalog-family-member="${member.slug}"${index ? " hidden" : ""}>
${indent(scoped, 2)}
</div>`;
  }).join("\n\n");
  const family = `<section class="content-layout__section" id="family">
  <h2>Field and Field Set</h2>
  <p>Field owns one control, its label, supporting text, and accessibility associations. Field Set groups related Fields under one shared legend and description. In the Playground, Field Set Group arranges existing Field Sets with twice the spacing between Fields. A Form combines Fields and optional Field Sets into a complete user task, including actions and submission.</p>
</section>`;
  const relationships = renderRelationshipsSection(recipe.name, componentRelationshipGroups(recipe));
  const sectionsHtml = `${family}\n\n${familyPlayground}\n\n${panels}\n\n${relationships}`;
  const pageRecipe = componentCatalogPageRecipe(recipe, sectionsHtml, [
    { id: "family", label: "Overview" },
    { id: "playground", label: "Playground" },
    ...members.map((member) => ({ id: `catalog-family-${member.slug}-panel`, label: memberLabel(member) })),
    { id: "relationships", label: "Relationships" },
  ]);
  pageRecipe.source = [
    ...members.map((member) => member.source),
    ...(isFieldFamily ? ["src/catalog/pages/components/field-set-group.playground.mjs"] : []),
  ];
  pageRecipe.title = "Field and Field Set";
  return renderReferenceCatalogPage({
    recipe: pageRecipe,
    generatedSource: pageRecipe.source,
    headHtml: members.map((member) => catalogPageHeadExtras(member)).filter(Boolean).join("\n"),
    sectionsHtml,
    bodyEndHtml: members.map((member) => catalogPageScripts(member)).filter(Boolean).join("\n"),
  });
}

function buildFieldSetGroupPlayground(fieldSetRecipe, recipes) {
  const example = fieldSetRecipe?.examples.find((candidate) => candidate.id === "default") ?? fieldSetRecipe?.examples[0];
  if (!fieldSetRecipe || !example) {
    throw new Error("Field Set Group needs the existing Field Set recipe and a Playground example.");
  }

  const config = playgroundConfig(fieldSetRecipe, example, recipes);
  const groupRecipe = { ...fieldSetRecipe, name: "Field Set Group composition", slug: "field-set-group" };
  const html = scopeMarkupIds(
    fieldSetGroupPlaygroundTemplate(config.html, fieldSetRecipe.variants.gap),
    "field-set-group",
  );
  // The Field Set gap always sets the group rhythm (twice the gap), so the
  // group keeps that control visible for every content choice.
  const controls = scopeMarkupIds(config.controls, "field-set-group")
    .replace(/(data-playground-control="gap")\s+data-playground-visible-when="[^"]*"(?: hidden)?/u, "$1");
  const defaults = playgroundDefaultProps(fieldSetRecipe, example);
  const initialState = { ...defaults };
  for (const key of ["showContentDescription", "showFieldDescription", "showOptionDescription"]) {
    initialState[key] = initialState[key] === true || initialState[key] === "true";
  }
  for (const key of ["content", "gap"]) {
    const suffix = String(defaults[key] ?? "")
      .trim()
      .split(/[^a-zA-Z0-9]+/u)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("");
    if (suffix) initialState[`${key}${suffix}`] = true;
  }
  const initialMarkup = renderInitialPlaygroundTemplate(html, initialState);
  const handoffMarkup = scopeMarkupIds(initialMarkup, "field-set-group-handoff").replace(
    /\bname="([^"]+)"/gu,
    (_, name) => `name="handoff-${name}"`,
  );
  const scss = config.scss.replaceAll(
    '[data-playground-id="field-set-playground"]',
    '[data-playground-id="field-set-group-playground"]',
  );
  const json = `{
  "example": "Field Set Group",
  "composition": { "fieldSetCount": 2, "content": "{{content}}" },
  "settings": {
    "fieldSize": "{{fieldSize}}",
    "fieldSetGap": "{{gap}}",
    "sharedDescription": {{#showContentDescription}}true{{/showContentDescription}}{{^showContentDescription}}false{{/showContentDescription}},
    {{#contentCheckbox}}"optionDescription": {{#showOptionDescription}}true{{/showOptionDescription}}{{^showOptionDescription}}false{{/showOptionDescription}}{{/contentCheckbox}}{{#contentSwitch}}"optionDescription": {{#showOptionDescription}}true{{/showOptionDescription}}{{^showOptionDescription}}false{{/showOptionDescription}}{{/contentSwitch}}{{^contentCheckbox}}{{^contentSwitch}}"fieldDescription": {{#showFieldDescription}}true{{/showFieldDescription}}{{^showFieldDescription}}false{{/showFieldDescription}}{{/contentSwitch}}{{/contentCheckbox}}
  }
}`;
  const groupSection = buildPlaygroundSection(groupRecipe, example, recipes, {
    isolateControls: true,
    configOverride: {
      configRecipe: fieldSetRecipe,
      controls,
      html,
      scss,
      json,
      sourceContract: {
        kind: "authored-pattern-section",
        source: "src/catalog/pages/components/field-set-group.playground.mjs",
      },
      initialMarkup,
      handoffMarkup,
      includePromptMeta: false,
    },
  });
  const playgroundStart = groupSection.indexOf('<section class="playground"');
  const playgroundEnd = groupSection.lastIndexOf("</section>");
  if (playgroundStart === -1 || playgroundEnd === -1) {
    throw new Error("Field Set Group playground could not be extracted from the shared Playground pattern.");
  }
  const playgroundMarkup = groupSection
    .slice(playgroundStart, playgroundEnd + "</section>".length)
    .replace(/\n\s*<\/section>\s*$/u, "");
  return `<div class="catalog-family__playground-panel" id="catalog-family-field-set-group-playground" role="region" aria-label="Field Set Group playground" data-catalog-family-playground-member="field-set-group" data-catalog-family-doc-member="field-set" hidden>
${indent(playgroundMarkup, 2)}
</div>`;
}

function renderTokenTrace(recipe) {
  const entries = Object.entries(recipe.tokens ?? {});
  if (entries.length === 0) return "";
  const rows = entries
    .map(
      ([key, value]) =>
        `        <tr><td><code>--${recipe.slug}-${escapeHtml(
          key
        )}</code></td><td><code>${escapeHtml(value)}</code></td></tr>`
    )
    .join("\n");
  return `<section class="content-layout__section" id="tokens">
  <h2>Tokens</h2>
  <p class="content-layout__intent">Component-private tokens and the semantic tokens they resolve to.</p>
  <n-table>
    <table class="data-table">
    <thead>
      <tr><th scope="col">Component token</th><th scope="col">Semantic source</th></tr>
    </thead>
    <tbody>
${rows}
    </tbody>
    </table>
  </n-table>
</section>`;
}

function renderSupportedTokenMap(recipe) {
  const groups = supportedTokenMapGroups(recipe);
  if (groups.length === 0) return "";
  const rows = groups
    .flatMap((group) =>
      group.entries.map(
        (entry) =>
          `        <tr><td>${escapeHtml(group.name)}</td><td><code>${escapeHtml(
            entry.name
          )}</code></td><td><code>${escapeHtml(
            entry.value
          )}</code></td><td>${escapeHtml(entry.status)}${
            entry.note ? ` — ${escapeHtml(entry.note)}` : ""
          }</td></tr>`
      )
    )
    .join("\n");
  const source = recipe.supportedTokenMap?.source
    ? ` <a href="${escapeHtml(
        recipe.supportedTokenMap.source
      )}">Material source</a>.`
    : "";
  return `<section class="content-layout__section" id="supported-token-map">
  <h2>Supported Token Map</h2>
  <p class="content-layout__intent">${escapeHtml(
    recipe.supportedTokenMap.description
  )}${source}</p>
  <n-table>
    <table class="data-table">
    <thead>
      <tr><th scope="col">Surface</th><th scope="col">Card-private role</th><th scope="col">nanaOS source</th><th scope="col">Status</th></tr>
    </thead>
    <tbody>
${rows}
    </tbody>
    </table>
  </n-table>
</section>`;
}

function renderAccessibilityRules(recipe, { catalog = false } = {}) {
  const a11y = recipe.accessibility ?? {};
  const ariaItems = (a11y.ariaRequirements ?? [])
    .map((line) => `      <li>${escapeHtml(line)}</li>`)
    .join("\n");

  const metaParts = [];
  if (a11y.minTargetSize) {
    metaParts.push(
      `<span>min-target-size: <code>${escapeHtml(
        a11y.minTargetSize
      )}</code></span>`
    );
  }
  if (a11y.requiresFocusVisible !== undefined) {
    metaParts.push(
      `<span>requires-focus-visible: <code>${a11y.requiresFocusVisible}</code></span>`
    );
  }
  const metaBlock = metaParts.length
    ? `    <div class="recipe-a11y__meta">${metaParts.join("\n      ")}</div>`
    : "";

  const keyboardEntries = Object.entries(a11y.keyboard ?? {});
  const keyboardBlock = keyboardEntries.length
    ? `${catalog ? "    <n-table>\n" : ""}    <table class="${catalog ? "data-table " : ""}recipe-a11y__keyboard">
      <thead><tr><th scope="col">Key</th><th scope="col">Effect</th></tr></thead>
      <tbody>
${keyboardEntries
  .map(
    ([key, effect]) =>
      `        <tr><td><code>${escapeHtml(key)}</code></td><td>${escapeHtml(
        String(effect)
      )}</td></tr>`
  )
  .join("\n")}
      </tbody>
    </table>${catalog ? "\n    </n-table>" : ""}`
    : "";

  return `<section class="content-layout__section" id="accessibility">
  <h2>Accessibility</h2>
  <p class="content-layout__intent">Aria requirements and keyboard contract from the recipe.</p>
  <div class="recipe-a11y">
    <ul class="recipe-a11y__list">
${ariaItems}
    </ul>
${metaBlock}
${keyboardBlock}
  </div>
</section>`;
}

function renderApiReference(recipe, companionRecipes = []) {
  const blocks = [recipe, ...companionRecipes]
    .map((apiRecipe) =>
      renderApiReferenceBlock(apiRecipe, {
        columnSizing: true,
      })
    )
    .filter(Boolean)
    .join("\n\n");

  return `<section class="content-layout__section recipe-api" id="contract">
  <div class="content-layout__section-heading-row">
    <h2 class="content-layout__section-heading">API Reference</h2>
    <n-tag size="14">* default</n-tag>
  </div>
${indent(blocks, 2)}
</section>`;
}

export function buildCatalog(recipe) {
  const defaultExample = recipe.examples.find(
    (example) => example.id === "default"
  );
  const playgroundSlotExamples = CALLOUT_SLOT_COMBINATION_IDS.map((id) =>
    recipe.examples.find((example) => example.id === id)
  ).filter(Boolean);
  const surfaceExamples = CALLOUT_SURFACE_EXAMPLE_IDS.map((id) =>
    recipe.examples.find((example) => example.id === id)
  ).filter(Boolean);
  const sizeExamples = CALLOUT_SIZE_EXAMPLE_IDS.map((id) =>
    recipe.examples.find((example) => example.id === id)
  ).filter(Boolean);
  const examples = recipe.examples
    .map(
      (example) => `<div class="callout-examples__item" data-preview-subject>
  <div class="typography-mono-14">${escapeHtml(
    calloutExampleCode(example)
  )}</div>
${indent(calloutMarkup(example), 2)}
</div>`
    )
    .join("\n\n");
  const surfaces = surfaceExamples
    .map(
      (example) => `<div class="callout-examples__item" data-preview-subject>
  <div class="typography-mono-14">${escapeHtml(
    `surface=${calloutSurface(example)}`
  )}</div>
${indent(calloutMarkup(example), 2)}
</div>`
    )
    .join("\n\n");
  const densities = sizeExamples
    .map(
      (example) => `<div class="callout-examples__item" data-preview-subject>
  <div class="typography-mono-14">${escapeHtml(
    `size=${calloutSize(example)}`
  )}</div>
${indent(calloutMarkup(example), 2)}
</div>`
    )
    .join("\n\n");
  const slotCombinations = playgroundSlotExamples
    .map(
      (example) => `<div class="callout-examples__item" data-preview-subject>
  <div class="typography-mono-14">${escapeHtml(
    calloutSlotCombinationLabel(example)
  )}</div>
${indent(calloutMarkup(example), 2)}
</div>`
    )
    .join("\n\n");
  const previewMarkup = calloutMarkup(defaultExample);
  const composition = buildCompositionSection(recipe);
  const tokenTrace = renderTokenTrace(recipe);
  const messageToneStateExamples = (recipe.variants.messageTone ?? []).map(
    (messageTone) => {
      const messageToneExample = recipe.examples.find(
        (example) => example.messageTone === messageTone && example.icon
      );
      return {
        ...defaultExample,
        id: `state-${messageTone}`,
        messageTone,
        role: messageTone === "danger" ? "alert" : "status",
        icon: messageToneExample?.icon ?? defaultExample.icon,
      };
    }
  );
  const stateMatrix = messageToneStateExamples.length
    ? `<section class="content-layout__section" id="states">
          <h2>States</h2>
          <p class="content-layout__intent">Message tone variants using the default callout content.</p>
          <div class="callout-examples">
${indent(
  messageToneStateExamples
    .map(
      (example) => `<div class="callout-examples__item" data-preview-subject>
  <div class="typography-mono-14">${escapeHtml(
    `messageTone=${example.messageTone}`
  )}</div>
${indent(calloutMarkup(example), 2)}
</div>`
    )
    .join("\n\n"),
  12
)}
          </div>
        </section>`
    : "";
  const stateMatrixLabel = stateMatrix ? "States" : "States";
  const accessibilityRules = renderAccessibilityRules(recipe);
  const contractExcerpt = renderApiReference(recipe);
  const tocItems = [
    { id: "playground", label: "Playground", enabled: true },
    { id: "composition", label: "Composition", enabled: Boolean(composition) },
    { id: "surfaces", label: "Surfaces", enabled: surfaceExamples.length > 0 },
    { id: "size", label: "Size", enabled: sizeExamples.length > 0 },
    {
      id: "slot-combinations",
      label: "Slot combinations",
      enabled: playgroundSlotExamples.length > 0,
    },
    { id: "examples", label: "Preview", enabled: true },
    { id: "states", label: stateMatrixLabel, enabled: Boolean(stateMatrix) },
    { id: "tokens", label: "Tokens", enabled: Boolean(tokenTrace) },
    { id: "accessibility", label: "Accessibility", enabled: true },
    { id: "contract", label: "API Reference", enabled: true },
  ];
  const defaultSlots = new Set(calloutSlots(defaultExample));
  const playgroundSourceContract = CUSTOM_PLAYGROUND_SOURCE_CONTRACTS.callout;
  const livePreview = renderRecipeLivePreview(recipe.name, recipe.livePreview, recipe.slug);

  const playground = `<section class="content-layout__section" id="playground"${livePreview.attributes}>
          <h2>Playground</h2>
${indent(livePreview.markup, 10)}

          <section class="playground" data-playground data-playground-id="${
            recipe.slug
          }-playground" data-playground-source-kind="${escapeHtml(
    playgroundSourceContract.kind
  )}" data-playground-source="${escapeHtml(
    playgroundSourceContract.source
  )}" data-side="bottom" data-configuration-kind="controls" aria-label="${recipe.name} playground configuration">
            <div class="playground__viewport" role="group" aria-label="Viewport">
              <div class="playground__stage">
                <div class="playground__preview" data-playground-stage></div>
              </div>
            </div>

            <div class="configuration" role="group" aria-label="Configuration" data-size="14">
              <div class="configuration__fields field-group" data-playground-controls>
              ${renderControlFieldset("appearance", renderRadioControl("appearance", recipe.variants.appearance ?? ["neutral", "brand"], recipe.defaults.appearance ?? "neutral"))}
              ${renderControlFieldset("messageTone", renderRadioControl("messageToneClass", (recipe.variants.messageTone ?? []).map(value => ({ value: `callout--${value}`, label: value })), `callout--${recipe.defaults.messageTone}`), { variantNote: "message-tone" })}
              ${renderControlFieldset("surface", renderRadioControl("surface", recipe.variants.surface ?? [], recipe.defaults.surface), { variantNote: "surface" })}
              ${renderControlFieldset("border-radius", renderRadioControl("borderRadius", recipe.variants.borderRadius ?? [], recipe.defaults.borderRadius, { defaultValue: recipePropDefault(recipe, "borderRadius") }))}
              ${renderControlFieldset("size", renderRadioControl("size", recipe.variants.size ?? [], recipe.defaults.size))}
              ${renderControlFieldset("toneText", renderBooleanControl("toneText", "toneText", recipe.defaults.toneText === true || recipe.defaults.toneText === "true"), { infoNote: "Paints the description and meta in the message tone's Status colour too, beside the icon and title. The note tone has no Status colour, so choose success, warning, or danger to see it." })}
              <input type="hidden" data-prop="heading" value="${escapeHtml(
                defaultExample.heading
              )}">
              <input type="hidden" data-prop="description" value="${escapeHtml(
                defaultExample.description
              )}">
              ${renderContentSlotsControl(recipe, "slots", { infoNote: "Choose slots independently. description is body copy; meta is secondary context such as a date, source, or Tag; action holds a Button. Slot contents belong to the consumer. Selecting none renders an empty container." })}
                <input type="hidden" data-prop="metaText" value="Updated today">
                <input type="hidden" data-prop="actionText" value="Review">
              </div>
            </div>

            <div class="playground__outputs" role="group" aria-label="Outputs">
${indent(
  [
    playgroundPromptCopySection(recipe, defaultExample, {
      includeMeta: false,
    }),
    playgroundCodeCopySection(recipe, defaultExample, {
      initialMarkup: previewMarkup,
    }),
  ].join("\n\n"),
  12
)}
            </div>

            <script type="text/plain" data-format="html">${recipe.playgroundStage.html}</script>

            <script type="text/plain" data-format="json">${escapeHtml(
              JSON.stringify(
                {
                  component: recipe.name,
                  tag: recipe.tag,
                  properties: { appearance: "{{appearance}}" },
                  capabilities: recipe.capabilities,
                },
                null,
                2
              )
            )}</script>
          </section>
        </section>`;

  const slotCombinationsSection = `<section class="content-layout__section" id="slot-combinations">
          <h2>Slot combinations</h2>
          <p class="content-layout__intent">Each label lists the exact public slots present. These are examples, not component variants; combine the five optional slots independently.</p>
          <div class="callout-examples">
${indent(slotCombinations, 12)}
          </div>
        </section>`;

  const examplesSection = `<section class="content-layout__section" id="examples">
          <h2>Preview</h2>
          <p class="content-layout__intent">Generated preview examples from the recipe metadata.</p>
          <div class="callout-examples recipe-preview-examples">
${indent(examples, 12)}
          </div>
        </section>`;
  const sectionsHtml = [
    playground,
    composition,
    surfaceExamples.length
      ? `<section class="content-layout__section" id="surfaces">
          <h2>Surfaces</h2>
          <p class="content-layout__intent">Callout shares Card's surface vocabulary while messageTone owns the message color.</p>
          <div class="callout-examples">
${indent(surfaces, 12)}
          </div>
        </section>`
      : "",
    sizeExamples.length
      ? `<section class="content-layout__section" id="size">
          <h2>Size</h2>
          <p class="content-layout__intent">Size 14, 16, or 18 anchors the base text and coordinates padding, internal spacing, and related anatomy. Size 16 is the default.</p>
          <div class="callout-examples">
${indent(densities, 12)}
          </div>
        </section>`
      : "",
    slotCombinationsSection,
    examplesSection,
    stateMatrix,
    tokenTrace,
    accessibilityRules,
    contractExcerpt,
  ]
    .filter(Boolean)
    .join("\n\n");
  const pageRecipe = componentCatalogPageRecipe(
    recipe,
    sectionsHtml,
    tocItems,
    { extraMetaTags: [""] },
  );

  return renderReferenceCatalogPage({
    recipe: pageRecipe,
    generatedSource: recipe.source,
    sectionsHtml,
    bodyEndHtml: contentSlotsConstraintScript(recipe),
  });
}

export async function writeGeneratedHtml(file, text) {
  try {
    const current = await fs.readFile(file, "utf8");
    if (!current.includes("AUTO-GENERATED from")) {
      console.error(
        `[build-catalog-pages] preserved authored ${path.relative(repoRoot, file)}`
      );
      return;
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  await writeText(file, text);
}

export async function removeGeneratedHtml(file) {
  let current = "";
  try {
    current = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return;
    throw error;
  }

  if (!current.includes("AUTO-GENERATED from")) {
    console.error(
      `[build-catalog-pages] preserved authored ${path.relative(repoRoot, file)}`
    );
    return;
  }

  await fs.unlink(file);
}
