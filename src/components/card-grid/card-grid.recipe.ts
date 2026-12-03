import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

export type CardGridTemplateColumns =
  | "auto"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "11"
  | "12";
export type CardGridMinTrackSize = "160" | "200" | "240" | "320";
export type CardGridGap = "0" | "4" | "8" | "12" | "16" | "20" | "24" | "32" | "40";
export type CardGridAxisGap = "inherit" | CardGridGap;
export type CardGridAlignItems = "stretch" | "start" | "center" | "end";
export type CardGridAutoRows = "auto" | "1fr";

const CARD_GRID_TEMPLATE_COLUMNS = ["auto", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
const CARD_GRID_MIN_TRACK_SIZES = ["160", "200", "240", "320"] as const;
const CARD_GRID_GAPS = ["0", "4", "8", "12", "16", "20", "24", "32", "40"] as const;
const CARD_GRID_AXIS_GAPS = ["inherit", ...CARD_GRID_GAPS] as const;
const CARD_GRID_ALIGN_ITEMS = ["stretch", "start", "center", "end"] as const;
const CARD_GRID_AUTO_ROWS = ["auto", "1fr"] as const;

const CARD_GRID_STATIC_HTML =
  "<div class=\"card-grid\" role=\"list\" aria-label=\"Release cards\" data-grid-template-columns=\"auto\" data-gap=\"16\" data-align-items=\"stretch\"><article class=\"card\" data-container-surface=\"outlined\" data-surface role=\"listitem\" data-size=\"16\" data-media-placement=\"top\" data-media-ratio=\"16-9\" data-action-placement=\"none\" data-action-preset=\"icon\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Research brief</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Discovery notes and decisions for the next component pass.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><span class=\"tag\">Discovery</span></span></div></article><article class=\"card\" data-container-surface=\"outlined\" data-surface role=\"listitem\" data-size=\"16\" data-media-placement=\"top\" data-media-ratio=\"16-9\" data-action-placement=\"none\" data-action-preset=\"icon\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Interaction map</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">State, keyboard, and focus requirements for implementation.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><span class=\"tag\">Design</span></span></div></article><article class=\"card\" data-container-surface=\"outlined\" data-surface role=\"listitem\" data-size=\"16\" data-media-placement=\"top\" data-media-ratio=\"16-9\" data-action-placement=\"footer\" data-action-preset=\"button\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Handoff checklist</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Build artifacts, catalog previews, and verification notes.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><span class=\"tag\">Delivery</span></span></div><div class=\"card__footer\"><n-button size=\"14\" surface=\"filled\"><span class=\"button__label\">Open</span></n-button></div></article></div>";

const CARD_GRID_WEB_COMPONENT_HTML =
  "<n-card-grid label=\"Release cards\" grid-template-columns=\"auto\" gap=\"16\" align-items=\"stretch\"><n-card role=\"listitem\" surface=\"outlined\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Research brief</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Discovery notes and decisions for the next component pass.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><n-tag size=\"14\">Discovery</n-tag></span></div></n-card><n-card role=\"listitem\" surface=\"outlined\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Interaction map</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">State, keyboard, and focus requirements for implementation.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><n-tag size=\"14\">Design</n-tag></span></div></n-card><n-card role=\"listitem\" surface=\"outlined\" action-placement=\"footer\" action-preset=\"button\"><div class=\"typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16/tag:14\"><strong class=\"typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Handoff checklist</strong><span class=\"typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Build artifacts, catalog previews, and verification notes.</span><span class=\"typography-composition__tag-row\" data-composition-role=\"tag\" data-composition-slot=\"tag-row\"><n-tag size=\"14\">Delivery</n-tag></span></div><div class=\"card__footer\"><n-button size=\"14\" surface=\"filled\"><span class=\"button__label\">Open</span></n-button></div></n-card></n-card-grid>";

const CARD_GRID_TWO_COLUMN_HTML = `<n-card-grid label="Two column card grid" grid-template-columns="2" gap="12" align-items="stretch">
  <n-card role="listitem" surface="outlined">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Roadmap</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Prioritized component work.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Planning</n-tag></span></div>
  </n-card>
  <n-card role="listitem" surface="filled">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">QA queue</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Visual and interaction checks.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Quality</n-tag></span></div>
  </n-card>
  <n-card role="listitem" surface="outlined">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Release notes</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Changes ready to publish.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Delivery</n-tag></span></div>
  </n-card>
  <n-card role="listitem" surface="elevated">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Review</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Open design decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Design</n-tag></span></div>
  </n-card>
</n-card-grid>`;

const CARD_GRID_TWO_COLUMN_STATIC_HTML = `<div class="card-grid" role="list" aria-label="Two column card grid" data-grid-template-columns="2" data-gap="12" data-align-items="stretch">
  <article class="card" data-container-surface="outlined" data-surface role="listitem" data-size="16" data-media-placement="top" data-media-ratio="16-9" data-action-placement="none" data-action-preset="icon">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Roadmap</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Prioritized component work.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Planning</span></span></div>
  </article>
  <article class="card" data-container-surface="filled" data-surface role="listitem" data-size="16" data-media-placement="top" data-media-ratio="16-9" data-action-placement="none" data-action-preset="icon">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">QA queue</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Visual and interaction checks.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Quality</span></span></div>
  </article>
  <article class="card" data-container-surface="outlined" data-surface role="listitem" data-size="16" data-media-placement="top" data-media-ratio="16-9" data-action-placement="none" data-action-preset="icon">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Release notes</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Changes ready to publish.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Delivery</span></span></div>
  </article>
  <article class="card" data-container-surface="elevated" data-surface role="listitem" data-size="16" data-media-placement="top" data-media-ratio="16-9" data-action-placement="none" data-action-preset="icon">
    <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Review</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Open design decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Design</span></span></div>
  </article>
</div>`;

const CARD_GRID_PLAYGROUND_STAGE = `<n-card-grid grid-template-columns="{{gridTemplateColumns}}" min-track-size="{{minTrackSize}}" grid-auto-rows="{{gridAutoRows}}" gap="{{gap}}" column-gap="{{columnGap}}" row-gap="{{rowGap}}" align-items="{{alignItems}}" label="{{label}}">
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Research brief</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Next steps.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Discovery</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Interaction map</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">State, keyboard, and focus requirements for implementation.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Design</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Handoff checklist</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Build artifacts, catalog previews, package outputs, browser checks, and migration notes all need an owner before this release can move to sign-off.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Delivery</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Component inventory</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Ownership and status.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">System</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Token review</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Review semantic mappings against every component usage, then document any intentional exceptions so future changes do not reintroduce primitive values or ambiguous aliases.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Tokens</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Accessibility audit</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Roles, labels, contrast, and keyboard behavior are ready to verify.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">A11y</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Motion spec</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Reduced motion covered.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Motion</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Release notes and migration guidance</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Summarise the public API changes, include before-and-after markup, explain which generated packages need updating, call out known limitations, and give adopters a short verification checklist for both Web Components and React.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Release</n-tag></span></div></n-card>
  <n-card role="listitem" surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">QA summary</strong><span class="typography-body-16" data-composition-role="body" data-composition-slot="body">Visual and interaction results are ready for sign-off after one final responsive pass.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Quality</n-tag></span></div></n-card>
</n-card-grid>`;

const cardGridRecipe = defineRecipe({
  name: "Card Grid",
  slug: "card-grid",
  reconciliation: {
    signals: ["card-grid", "card-list", "tile-grid"],
  },
  tag: "n-card-grid",
  description:
    "Structural CSS Grid wrapper for related Card surfaces.",
  version: "1.0.0",
  source: "src/components/card-grid/card-grid.recipe.ts",
  livePreview: { adapter: "card-grid" },
  playgroundDefaults: { compositionLayout: "1200", cardCount: "6" },
  playgroundStage: {
    web: `<div class="content-layout" data-lane="{{compositionLayout}}"><div class="content-layout__block" data-content-layout-block data-content-kind="card-grid"><n-card-grid label="{{label}}" grid-template-columns="{{gridTemplateColumns}}" min-track-size="{{minTrackSize}}" grid-auto-rows="{{gridAutoRows}}" gap="{{gap}}" column-gap="{{columnGap}}" row-gap="{{rowGap}}" align-items="{{alignItems}}">{{cards}}</n-card-grid></div></div>`,
    samples: CARD_GRID_PLAYGROUND_STAGE,
  },
  summary:
    "Card Grid is a visually invisible companion to Card. Its public layout axes follow CSS Grid naming: gridTemplateColumns, gridAutoRows, gap, columnGap, rowGap, and alignItems. minTrackSize is the narrowest a track may be: auto fits as many tracks of at least that width as the grid holds, and a fixed count draws that many equal tracks while each is at least that wide, fewer where it would not be, down to one, and keeps a track with no Card, so fewer Cards than the count keep the width a full row gives them. Individual Card children keep their own surface, density, media, and action layout. Consumer compositions own navigation, selection, and availability; Card Grid owns layout only.",
  props: [
    {
      name: "gridTemplateColumns",
      typeName: "CardGridTemplateColumns",
      type: ["auto", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
      default: "auto",
      description:
        "CSS grid-template-columns axis. auto fits as many tracks of at least minTrackSize as the grid holds; a number from 1 to 12 draws that many equal tracks while each is at least minTrackSize, and fewer where it would not be, down to one; a track with no Card stays empty, so one Card in a grid of four is a quarter wide. The catalog playground accepts a custom whole-number value in that range.",
    },
    {
      name: "alignItems",
      type: ["stretch", "start", "center", "end"],
      default: "stretch",
      description:
        "CSS align-items axis. stretch fills each row; start, center, and end preserve natural Card height and place it within the row.",
    },
    {
      name: "minTrackSize",
      type: ["160", "200", "240", "320"],
      default: "240",
      description:
        "The narrowest a track may be, mapped to the --track-* semantic tokens. auto uses it as the minmax() floor of its auto-fit recipe; a fixed column count never draws a track narrower than it and drops to fewer columns instead, so a two column grid is one column on a phone.",
    },
    {
      name: "gridAutoRows",
      typeName: "CardGridAutoRows",
      type: ["auto", "1fr"],
      default: "auto",
      description:
        "CSS grid-auto-rows axis. auto keeps content-sized rows; 1fr gives implicit rows equal flexible sizing.",
    },
    {
      name: "gap",
      type: ["0", "4", "8", "12", "16", "20", "24", "32", "40"],
      default: "16",
      description:
        "Base spacing between cards, mapped directly to --spacing-{gap} semantic tokens. columnGap and rowGap can override each axis.",
    },
    {
      name: "columnGap",
      type: ["inherit", "0", "4", "8", "12", "16", "20", "24", "32", "40"],
      default: "inherit",
      description:
        "Inline gap override. inherit keeps the shared gap value; numeric values map to existing semantic spacing tokens.",
    },
    {
      name: "rowGap",
      type: ["inherit", "0", "4", "8", "12", "16", "20", "24", "32", "40"],
      default: "inherit",
      description:
        "Block gap override. inherit keeps the shared gap value; numeric values map to existing semantic spacing tokens.",
    },
    {
      name: "label",
      type: "string",
      default: "Card grid",
      description:
        "Accessible label forwarded to the internal role='list' wrapper.",
    },
  ],
  variants: {
    gridTemplateColumns: ["auto", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
    minTrackSize: ["160", "200", "240", "320"],
    gridAutoRows: ["auto", "1fr"],
    gap: ["0", "4", "8", "12", "16", "20", "24", "32", "40"],
    columnGap: ["inherit", "0", "4", "8", "12", "16", "20", "24", "32", "40"],
    rowGap: ["inherit", "0", "4", "8", "12", "16", "20", "24", "32", "40"],
    alignItems: ["stretch", "start", "center", "end"],
  },
  defaults: {
    gridTemplateColumns: "auto",
    minTrackSize: "240",
    gridAutoRows: "auto",
    gap: "16",
    columnGap: "inherit",
    rowGap: "inherit",
    alignItems: "stretch",
    label: "Card grid",
  },
  slots: [
    {
      name: "default",
      description:
        "Related Card children. Put role='listitem' on each Card host or static card when the group represents a list.",
      className: "card-grid",
      element: "div",
    },
  ],
  tokens: {},
  states: ["rest"],
  previewCss:
    '\n.preview-table[data-preview="layout"] .data-table__preview-items {\n  display: block;\n  inline-size: var(--container-full);\n  min-inline-size: var(--dimension-0);\n  padding-block-start: var(--spacing-12);\n}\n  ' + `
[data-playground-id="card-grid-playground"] [data-playground-stage] {
  inline-size: var(--container-full);
}
`,
  markup: {
    compositionTrees: [
      {
        name: "Responsive Card Grid",
        description:
          "A role='list' grid wrapper containing sibling Card list items.",
        lines: [
          "CardGrid[data-grid-template-columns][data-min-track-size][data-grid-auto-rows][data-gap][data-column-gap][data-row-gap][data-align-items]",
          "└─ Card[role='listitem'][]",
        ],
      },
    ],
  },
  capabilities: {
    interaction: {
      nativeControl: "none",
      roles: ["list", "listitem"],
      stateSync: ["data-grid-template-columns", "data-min-track-size", "data-grid-auto-rows", "data-gap", "data-column-gap", "data-row-gap", "data-align-items", "role", "aria-label"],
      events: [],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Card Grid renders role='list' with an accessible label.",
      "Each direct Card child should expose role='listitem' when the group represents a list of related objects.",
      "Card Grid does not create keyboard behavior; links, buttons, and checkable Cards keep their own semantics.",
    ],
  },
  semantics: {
    group: {
      element: "div",
      class: "card-grid",
      requiredAttributes: ["role='list'", "aria-label"],
    },
    item: {
      element: "n-card or article.card",
      requiredAttributes: ["role='listitem' when used as a list"],
    },
  },
  packageTypes: ["CardGridTemplateColumns", "CardGridMinTrackSize", "CardGridGap", "CardGridAxisGap", "CardGridAlignItems", "CardGridAutoRows"],
  constraints: [
    "Card Grid is structural and visually invisible. It must not paint a surface, border, or shadow around child cards.",
    "Use Card Grid for related sibling Cards, not for nesting cards inside another Card.",
    "Public layout props follow CSS property names: gridTemplateColumns, gridAutoRows, gap, columnGap, rowGap, and alignItems. Web Component attributes use their kebab-case CSS spellings.",
    "The responsive gridTemplateColumns='auto' recipe always uses auto-fit; minTrackSize configures its minmax() branch.",
    "A fixed gridTemplateColumns count from 1 through 12 is an upper bound: the grid draws that many equal tracks while each is at least minTrackSize and fewer where it would not be, down to one, through an auto-fill recipe with a floor of (width - gaps) / count. auto-fill keeps a track with no Card, so a part with fewer Cards than the count draws them as wide as a full row does, never stretched across the empty tracks. gridTemplateColumns='1' is always one track.",
    "The one track recipe reads two private custom properties written by the grid's own attributes, --_card-grid-min-track and --_card-grid-column-gap; consumers set minTrackSize, gap and columnGap, never those properties.",
    "gap is the shared spacing default. columnGap and rowGap override it only when their value is not inherit.",
    "gridAutoRows='1fr' equalizes implicit grid rows; alignItems controls Card placement inside each row.",
    "Do not use grid-auto-flow: dense for interactive Card grids because visual order would diverge from DOM and keyboard order.",
    "Card Grid does not override child Card props. Surface, density, media placement, actions, href, checkable, disabled, and dragged remain owned by each child Card.",
    "No new tokens are introduced; gap values map to existing semantic spacing tokens and track sizing uses existing layout/dimension tokens.",
  ],
  examples: [
    {
      id: "default",
      title: "Responsive",
      previewLabel: "*grid-template-columns=auto",
      group: "Layout",
      props: { gridTemplateColumns: "auto", gap: "16", alignItems: "stretch" },
      html: CARD_GRID_STATIC_HTML,
      webComponentHtml: CARD_GRID_WEB_COMPONENT_HTML,
    },
    {
      id: "two-columns",
      title: "Two columns",
      previewLabel: "grid-template-columns=2",
      group: "Layout",
      props: { gridTemplateColumns: "2", gap: "12", alignItems: "stretch" },
      html: CARD_GRID_TWO_COLUMN_STATIC_HTML,
      webComponentHtml: CARD_GRID_TWO_COLUMN_HTML,
    },
  ],
});

export class NCardGrid extends NanaosElement {
  static readonly tag = "n-card-grid";

  @property({ reflect: true }) gridTemplateColumns: CardGridTemplateColumns = "auto";
  @property({ reflect: true }) minTrackSize: CardGridMinTrackSize = "240";
  @property({ reflect: true }) gridAutoRows: CardGridAutoRows = "auto";
  @property({ reflect: true }) gap: CardGridGap = "16";
  @property({ reflect: true }) columnGap: CardGridAxisGap = "inherit";
  @property({ reflect: true }) rowGap: CardGridAxisGap = "inherit";
  @property({ reflect: true }) alignItems: CardGridAlignItems = "stretch";
  @property() label = "Card grid";

  private normalizedGridTemplateColumns(): CardGridTemplateColumns {
    return CARD_GRID_TEMPLATE_COLUMNS.includes(this.gridTemplateColumns)
      ? this.gridTemplateColumns
      : (cardGridRecipe.defaults.gridTemplateColumns as CardGridTemplateColumns);
  }

  private normalizedGap(): CardGridGap {
    return CARD_GRID_GAPS.includes(this.gap)
      ? this.gap
      : (cardGridRecipe.defaults.gap as CardGridGap);
  }

  private normalizedMinTrackSize(): CardGridMinTrackSize {
    return CARD_GRID_MIN_TRACK_SIZES.includes(this.minTrackSize)
      ? this.minTrackSize
      : (cardGridRecipe.defaults.minTrackSize as CardGridMinTrackSize);
  }

  private normalizedGridAutoRows(): CardGridAutoRows {
    return CARD_GRID_AUTO_ROWS.includes(this.gridAutoRows)
      ? this.gridAutoRows
      : (cardGridRecipe.defaults.gridAutoRows as CardGridAutoRows);
  }

  private normalizedAxisGap(value: CardGridAxisGap): CardGridAxisGap {
    return CARD_GRID_AXIS_GAPS.includes(value)
      ? value
      : "inherit";
  }

  private normalizedAlignItems(): CardGridAlignItems {
    return CARD_GRID_ALIGN_ITEMS.includes(this.alignItems)
      ? this.alignItems
      : (cardGridRecipe.defaults.alignItems as CardGridAlignItems);
  }

  render() {
    return html`<div class="card-grid" role="list" aria-label=${ifDefined(this.label || undefined)} data-grid-template-columns=${this.normalizedGridTemplateColumns()} data-min-track-size=${this.normalizedMinTrackSize()} data-grid-auto-rows=${this.normalizedGridAutoRows()} data-gap=${this.normalizedGap()} data-column-gap=${this.normalizedAxisGap(this.columnGap)} data-row-gap=${this.normalizedAxisGap(this.rowGap)} data-align-items=${this.normalizedAlignItems()}>${this.slotted()}</div>`;
  }
}
