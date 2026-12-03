import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";

export type AccordionBorderRadius = "0" | "4" | "8" | "16" | "32";
export type AccordionSize = "14" | "16" | "18";
export type AccordionOpenMode = "single" | "multiple";

export type AccordionChangeDetail = {
  open: string[];
};

const ACCORDION_RADII = ["0", "4", "8", "16", "32"] as const;
const ACCORDION_SIZES = ["14", "16", "18"] as const;
const ACCORDION_OPEN_MODES = ["single", "multiple"] as const;
const ACCORDION_CARD_HEADER_TEXT_COMPOSITION = "g16/headline:20/body:16:dim1" as const;
const ACCORDION_CARD_HEADER_SIZE = {
  address: ACCORDION_CARD_HEADER_TEXT_COMPOSITION,
  baseSize: "16",
  anchor: "body",
} as const;

const defaultItems = "What are design tokens?,When should I create a component for a reusable pattern?,How are variants documented?,Where do accessibility rules live?,How do previews stay current?";
const defaultOpen = "what-are-design-tokens";

const accordionRecipe = defineRecipe({
  name: "Accordion",
  slug: "accordion",
  reconciliation: {
    signals: ["accordion", "expandable-list", "faq-list"],
  },
  tag: "n-accordion",
  description:
    "Vertically stacked disclosure of grouped content. Each item is independently expandable through a button header and a region panel.",
  version: "4.0.0",
  source: "src/components/accordion/accordion.recipe.ts",
  summary:
    "Disclosure group with optional multi-open behavior, framing, radius, and size controls.",
  previewCustomElement: true,
  externalSource: {
    baseUi: "https://base-ui.com/react/components/accordion",
  },
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System trigger feedback; brand uses readable ink with generated Seed-tinted hover and pressed backgrounds." },
    {
      name: "items",
      type: "string",
      default: "What are design tokens?,When should I create a component for a reusable pattern?,How are variants documented?,Where do accessibility rules live?,How do previews stay current?",
      description: "Comma-separated trigger labels. Item ids are normalized from labels.",
    },
    {
      name: "open",
      type: "string",
      default: "what-are-design-tokens",
      description: "Comma-separated list of currently open item ids.",
    },
    {
      name: "openMode",
      attribute: "open-mode",
      typeName: "AccordionOpenMode",
      type: ["single", "multiple"],
      default: "single",
      description: "How many items may be open at once. single closes the open item when another opens; multiple lets several stay open. The same axis as Tree's open-mode.",
    },
    {
      name: "disabled",
      type: "boolean",
      default: false,
      description: "Disable interaction across all items.",
    },
    {
      name: "loopFocus",
      type: "boolean",
      default: true,
      description: "Wrap keyboard focus at the first / last trigger.",
    },
    {
      name: "disabledItems",
      type: "string",
      default: "",
      description: "Comma-separated item ids to disable while leaving the rest of the accordion interactive.",
    },
    {
      name: "border",
      type: "boolean",
      default: false,
      description: "Draw the outer frame.",
    },
    {
      name: "borderRadius",
      attribute: "border-radius",
      type: ["0", "4", "8", "16", "32"],
      default: "16",
      description: "Outer corner radius in semantic radius scale steps. Omitted uses 16 at every size, the block radius Code, Media, and Callout use, so a framed Accordion matches the blocks around it. An explicit value overrides it.",
    },
    {
      name: "card",
      type: "boolean",
      default: false,
      description: "Render the accordion as a raised card surface.",
    },
    {
      name: "heading",
      type: "string",
      default: "",
      description: "Optional card heading rendered inside the accordion when card is enabled.",
    },
    {
      name: "description",
      type: "string",
      default: "",
      description: "Optional supporting text rendered below the card title when card is enabled.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16." },
  ],
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    compositions: {
      cardHeader: ACCORDION_CARD_HEADER_SIZE,
    },
    "relations": {
      "textTypography": {
        "kind": "typography-style",
        "family": "title",
        "progression": "strict",
        "values": {
          "14": "title-14-style",
          "16": "title-16-style",
          "18": "title-18-style"
        }
      },
      "inlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      },
      "contentGap": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10"
        }
      },
      "blockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-8",
          "16": "--spacing-12",
          "18": "--spacing-16"
        }
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the accordion: trigger type and padding, indicator, panel text and padding, and the card header",
      markers: ['.accordion[data-size="{size}"]'],
    },
  },
  variants: {
    appearance: ["neutral", "brand"],
    borderRadius: ["0", "4", "8", "16", "32"],
    size: ["14", "16", "18"],
  },
  defaults: {
    appearance: "neutral",
    items: "What are design tokens?,When should I create a component for a reusable pattern?,How are variants documented?,Where do accessibility rules live?,How do previews stay current?",
    open: "what-are-design-tokens",
    openMode: "single",
    disabled: "false",
    loopFocus: "true",
    disabledItems: "",
    border: "false",
    borderRadius: "16",
    card: "false",
    heading: "",
    description: "",
    size: "16",
  },
  markup: {
    compositionTrees: [
      {
        name: "Accordion",
        description: "",
        lines: [
          "Accordion",
          "├─ AccordionItem",
          "│  ├─ AccordionTrigger",
          "│  └─ AccordionContent",
          "└─ AccordionItem",
          "   ├─ AccordionTrigger",
          "   └─ AccordionContent",
        ],
      },
      {
        name: "Card Header",
        description:
          "When card is enabled with both title and description, the card header resolves its baseline Text Composition through the shared size capability.",
        textComposition: ACCORDION_CARD_HEADER_TEXT_COMPOSITION,
        lines: [
          "Card",
          "└─ CardHeader",
          "   ├─ Headline",
          "   └─ Body",
        ],
      },
    ],
  },
  slots: [
    {
      name: "panel",
      description:
        "Numbered panel slots panel-0, panel-1, ... receive each item's content. The Web Component places them inside .accordion__panel-inner under the matching trigger.",
      className: "accordion__panel-inner",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "open", "closed", "hover", "active", "focus-visible", "disabled"],
  capabilities: {
    surface: { surfaceState: { source: "src/capabilities/surface/state/_index.scss", states: ["hover", "pressing", "disabled"], selection: "expanded is disclosure, not selected" } },
    interaction: {
      nativeControl: "button",
      roles: ["region"],
      keyboard: ["Enter", "Space", "ArrowDown", "ArrowUp", "Home", "End"],
      event: "accordion-change",
      stateSync: ["data-open", "data-panel-open", "data-disabled", "data-index", "aria-expanded", "aria-controls", "aria-labelledby"],
    },
    motion: {
      enter: { hook: "panel-dimension", semantic: "panel-expand-500", dimension: "height" },
      exit: { hook: "panel-dimension", semantic: "panel-collapse-500", dimension: "height" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Each trigger is a native <button> placed inside its header (default <h3 class=\"accordion__header\">).",
      "Trigger aria-expanded mirrors [data-panel-open]; absent / 'false' when closed, 'true' when open.",
      "Trigger aria-controls points to the corresponding panel id.",
      "Panel uses role='region' and aria-labelledby points to its trigger id.",
      "Disabled items mark the trigger with the native disabled attribute and aria-disabled='true'.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Enter": "Toggle the focused item.",
      "trigger.Space": "Toggle the focused item.",
      "trigger.ArrowDown": "Move focus to the next trigger (wraps when loop-focus is enabled).",
      "trigger.ArrowUp": "Move focus to the previous trigger (wraps when loop-focus is enabled).",
      "trigger.Home": "Move focus to the first trigger.",
      "trigger.End": "Move focus to the last trigger.",
    },
  },
  semantics: {
    trigger: {
      element: "button",
      requiredAttributes: ["type", "aria-expanded", "aria-controls"],
      activation: ["Enter", "Space"],
      disabledPattern: "disabled + aria-disabled='true'",
    },
    panel: {
      element: "div",
      requiredAttributes: ["role='region'", "aria-labelledby", "id"],
    },
  },
  packageTypes: ["AccordionChangeDetail"],
  constraints: [
    "appearance=brand uses --brand-color-ink with the generated --state-hover-background and --state-active-background for enabled trigger feedback. Panel content, disabled triggers, and keyboard focus retain their existing System treatment.",
    "Express state with presence attributes: data-open on item and panel, data-panel-open on trigger, and data-disabled on disabled controls.",
    "Each item must have a unique normalized id within its accordion.",
    "Header default element is <h3 class=\"accordion__header\">. Consumers may render a different heading level by changing the element while keeping the class and inner button.",
    "Panel uses role='region' and must be associated with its trigger through aria-labelledby / aria-controls.",
    "Panel height interpolates between closed and measured content size through [data-open] and the shared --panel-height capability variable.",
    "Indicator glyphs render through the .icon Material Symbols path with chevron_right. CSS rotates the glyph; no inline SVG.",
    "Use open-mode=\"multiple\" for the public multiple-open behavior. Do not expose a multiple prop in nanaOS docs.",
    "Use boolean border and card props. Do not reintroduce default / bordered / card as a variant axis.",
    "Card title and description render inside the accordion root when card is enabled. When both are present, sizeRelations.compositions.cardHeader resolves g16/headline:20/body:16:dim1 from the size 16 baseline, preserving the headline/body hierarchy and gap; the Accordion size branches paint each role's per size type, so an omitted size follows the nearest size context. Do not wrap a card variant in n-card.",
    "Use border-radius values 0, 4, 8, 16, and 32. Do not fallback or synthesize missing radius values.",
    "Size is numeric: use 4, 8, 12, 16, or 20 only. The value maps to trigger block padding; do not reintroduce default / compact / comfortable labels or the removed 24 step.",
    "RTL examples are documentation-only: they use dir and data-lang because the catalog page is not RTL by default. Applications should set direction at the app/provider layer.",
    "Components reference semantic tokens only - never primitives, no calc() spacing.",
  ],
  events: [
    { name: "accordion-change", detail: "{ open: string[] }", description: "Fires when the set of open accordion items changes." },
  ],
  examples: [
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", items: "Overview,Details", open: "overview" },
      html: '<n-accordion appearance="brand" items="Overview,Details" open="overview"></n-accordion>',
      webComponentHtml: '<n-accordion appearance="brand" items="Overview,Details" open="overview"></n-accordion>',
    },
    {
      "id": "size-14",
      "title": "Size 14",
      "previewLabel": "size=14",
      "group": "Sizes",
      "props": {
        "size": "14"
      },
      "html": "<n-accordion size=\"14\" items=\"Account settings,Notifications\"></n-accordion>",
      "webComponentHtml": "<n-accordion size=\"14\" items=\"Account settings,Notifications\"></n-accordion>"
    },
    {
      "id": "size-16",
      "title": "Size 16",
      "previewLabel": "size=16",
      "group": "Sizes",
      "props": {
        "size": "16"
      },
      "html": "<n-accordion size=\"16\" items=\"Account settings,Notifications\"></n-accordion>",
      "webComponentHtml": "<n-accordion size=\"16\" items=\"Account settings,Notifications\"></n-accordion>"
    },
    {
      "id": "size-18",
      "title": "Size 18",
      "previewLabel": "size=18",
      "group": "Sizes",
      "props": {
        "size": "18"
      },
      "html": "<n-accordion size=\"18\" items=\"Account settings,Notifications\"></n-accordion>",
      "webComponentHtml": "<n-accordion size=\"18\" items=\"Account settings,Notifications\"></n-accordion>"
    },
    {
      id: "default",
      title: "Default",
      group: "Accordion",
      props: { items: "What are design tokens?,When should I create a component for a reusable pattern?,How are variants documented?,Where do accessibility rules live?,How do previews stay current?", open: "what-are-design-tokens", borderRadius: "16", size: "16" },
      html: "<div class=\"accordion\" data-border-radius=\"16\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"what-are-design-tokens\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"what-are-design-tokens-trigger\" aria-expanded=\"true\" aria-controls=\"what-are-design-tokens-panel\" data-panel-open><span>What are design tokens?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"what-are-design-tokens-panel\" role=\"region\" aria-labelledby=\"what-are-design-tokens-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">Design tokens are named decisions for color, spacing, type, motion, and shape. Components read semantic tokens instead of raw values.</div></div></div><div class=\"accordion__item\" data-value=\"when-should-i-create-a-component-for-a-reusable-pattern\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"when-should-i-create-a-component-for-a-reusable-pattern-trigger\" aria-expanded=\"false\" aria-controls=\"when-should-i-create-a-component-for-a-reusable-pattern-panel\"><span>When should I create a component for a reusable pattern?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"when-should-i-create-a-component-for-a-reusable-pattern-panel\" role=\"region\" aria-labelledby=\"when-should-i-create-a-component-for-a-reusable-pattern-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Create a component when a pattern needs reusable behavior, accessibility guarantees, and a stable API surface.</div></div></div><div class=\"accordion__item\" data-value=\"how-are-variants-documented\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"how-are-variants-documented-trigger\" aria-expanded=\"false\" aria-controls=\"how-are-variants-documented-panel\"><span>How are variants documented?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"how-are-variants-documented-panel\" role=\"region\" aria-labelledby=\"how-are-variants-documented-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">Variants live in recipe metadata so previews, contracts, and package wrappers stay in sync.</div></div></div><div class=\"accordion__item\" data-value=\"where-do-accessibility-rules-live\" data-index=\"3\"><h3 class=\"accordion__header\" data-index=\"3\"><button class=\"accordion__trigger\" type=\"button\" id=\"where-do-accessibility-rules-live-trigger\" aria-expanded=\"false\" aria-controls=\"where-do-accessibility-rules-live-panel\"><span>Where do accessibility rules live?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"where-do-accessibility-rules-live-panel\" role=\"region\" aria-labelledby=\"where-do-accessibility-rules-live-trigger\" data-index=\"3\"><div class=\"accordion__panel-inner\">Accessibility rules live in src/rules and are treated as system rules, not optional styling.</div></div></div><div class=\"accordion__item\" data-value=\"how-do-previews-stay-current\" data-index=\"4\"><h3 class=\"accordion__header\" data-index=\"4\"><button class=\"accordion__trigger\" type=\"button\" id=\"how-do-previews-stay-current-trigger\" aria-expanded=\"false\" aria-controls=\"how-do-previews-stay-current-panel\"><span>How do previews stay current?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"how-do-previews-stay-current-panel\" role=\"region\" aria-labelledby=\"how-do-previews-stay-current-trigger\" data-index=\"4\"><div class=\"accordion__panel-inner\">Recipe previews are generated from component recipes and verified through catalog handoff checks.</div></div></div></div>",
      webComponentHtml: "<n-accordion><span slot=\"panel-0\">Design tokens are named decisions for color, spacing, type, motion, and shape. Components read semantic tokens instead of raw values.</span><span slot=\"panel-1\">Create a component when a pattern needs reusable behavior, accessibility guarantees, and a stable API surface.</span><span slot=\"panel-2\">Variants live in recipe metadata so previews, contracts, and package wrappers stay in sync.</span><span slot=\"panel-3\">Accessibility rules live in src/rules and are treated as system rules, not optional styling.</span><span slot=\"panel-4\">Recipe previews are generated from component recipes and verified through catalog handoff checks.</span></n-accordion>",
    },
    {
      id: "open-mode-multiple",
      title: "Open mode multiple",
      group: "Accordion",
      props: { items: "Tokens,Components,Patterns,Accessibility,Release notes", open: "tokens,accessibility", openMode: "multiple", size: "14" },
      html: "<div class=\"accordion\" data-border-radius=\"16\" data-size=\"14\" data-open-mode=\"multiple\"><div class=\"accordion__item\" data-value=\"tokens\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"tokens-trigger\" aria-expanded=\"true\" aria-controls=\"tokens-panel\" data-panel-open><span>Tokens</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"tokens-panel\" role=\"region\" aria-labelledby=\"tokens-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">Semantic tokens keep color, spacing, type, and motion decisions reusable across components.</div></div></div><div class=\"accordion__item\" data-value=\"components\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"components-trigger\" aria-expanded=\"false\" aria-controls=\"components-panel\"><span>Components</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"components-panel\" role=\"region\" aria-labelledby=\"components-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Components package anatomy, interaction behavior, accessibility, and styling contracts.</div></div></div><div class=\"accordion__item\" data-value=\"patterns\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"patterns-trigger\" aria-expanded=\"false\" aria-controls=\"patterns-panel\"><span>Patterns</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"patterns-panel\" role=\"region\" aria-labelledby=\"patterns-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">Patterns compose components into larger workflows without introducing new primitives.</div></div></div><div class=\"accordion__item\" data-value=\"accessibility\" data-index=\"3\" data-open><h3 class=\"accordion__header\" data-index=\"3\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"accessibility-trigger\" aria-expanded=\"true\" aria-controls=\"accessibility-panel\" data-panel-open><span>Accessibility</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"accessibility-panel\" role=\"region\" aria-labelledby=\"accessibility-trigger\" data-index=\"3\" data-open><div class=\"accordion__panel-inner\">Accessibility rules define focus, target size, contrast, and reduced-motion expectations.</div></div></div><div class=\"accordion__item\" data-value=\"release-notes\" data-index=\"4\"><h3 class=\"accordion__header\" data-index=\"4\"><button class=\"accordion__trigger\" type=\"button\" id=\"release-notes-trigger\" aria-expanded=\"false\" aria-controls=\"release-notes-panel\"><span>Release notes</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"release-notes-panel\" role=\"region\" aria-labelledby=\"release-notes-trigger\" data-index=\"4\"><div class=\"accordion__panel-inner\">Release notes explain contract changes, migration notes, and adoption guidance.</div></div></div></div>",
      webComponentHtml: "<n-accordion size=\"14\" items=\"Tokens,Components,Patterns,Accessibility,Release notes\" open=\"tokens,accessibility\" open-mode=\"multiple\"><span slot=\"panel-0\">Semantic tokens keep color, spacing, type, and motion decisions reusable across components.</span><span slot=\"panel-1\">Components package anatomy, interaction behavior, accessibility, and styling contracts.</span><span slot=\"panel-2\">Patterns compose components into larger workflows without introducing new primitives.</span><span slot=\"panel-3\">Accessibility rules define focus, target size, contrast, and reduced-motion expectations.</span><span slot=\"panel-4\">Release notes explain contract changes, migration notes, and adoption guidance.</span></n-accordion>",
    },
    {
      id: "disabled",
      title: "Disabled",
      group: "Accordion",
      props: { items: "Account,Billing,Plan", open: "account", disabledItems: "billing" },
      html: "<div class=\"accordion\" data-border-radius=\"16\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"account\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"account-trigger\" aria-expanded=\"true\" aria-controls=\"account-panel\" data-panel-open><span>Account</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"account-panel\" role=\"region\" aria-labelledby=\"account-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">Profile, password, and email preferences.</div></div></div><div class=\"accordion__item\" data-value=\"billing\" data-index=\"1\" data-disabled><h3 class=\"accordion__header\" data-index=\"1\" data-disabled><button class=\"accordion__trigger\" type=\"button\" id=\"billing-trigger\" aria-expanded=\"false\" aria-controls=\"billing-panel\" aria-disabled=\"true\" data-disabled disabled><span>Billing</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"billing-panel\" role=\"region\" aria-labelledby=\"billing-trigger\" data-index=\"1\" data-disabled><div class=\"accordion__panel-inner\">Available after your trial ends.</div></div></div><div class=\"accordion__item\" data-value=\"plan\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"plan-trigger\" aria-expanded=\"false\" aria-controls=\"plan-panel\"><span>Plan</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"plan-panel\" role=\"region\" aria-labelledby=\"plan-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">Switch between Starter, Pro, and Team tiers.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Account,Billing,Plan\" open=\"account\" disabled-items=\"billing\"><span slot=\"panel-0\">Profile, password, and email preferences.</span><span slot=\"panel-1\">Available after your trial ends.</span><span slot=\"panel-2\">Switch between Starter, Pro, and Team tiers.</span></n-accordion>",
    },
    {
      id: "border",
      title: "Border",
      group: "Frame",
      props: { items: "Overview,Details,History", open: "overview", border: "true" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"16\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"overview-trigger\" aria-expanded=\"true\" aria-controls=\"overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"overview-panel\" role=\"region\" aria-labelledby=\"overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">High-level summary of the section contents.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"details-trigger\" aria-expanded=\"false\" aria-controls=\"details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"details-panel\" role=\"region\" aria-labelledby=\"details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Deeper specifics revealed when the panel opens.</div></div></div><div class=\"accordion__item\" data-value=\"history\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"history-trigger\" aria-expanded=\"false\" aria-controls=\"history-panel\"><span>History</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"history-panel\" role=\"region\" aria-labelledby=\"history-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">Changes and revisions over time.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details,History\" open=\"overview\" border><span slot=\"panel-0\">High-level summary of the section contents.</span><span slot=\"panel-1\">Deeper specifics revealed when the panel opens.</span><span slot=\"panel-2\">Changes and revisions over time.</span></n-accordion>",
    },
    {
      id: "border-radius-0",
      title: "Border Radius 0",
      group: "Border Radius",
      props: { items: "Overview,Details", open: "overview", border: "true", borderRadius: "0" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"0\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"radius-0-overview-trigger\" aria-expanded=\"true\" aria-controls=\"radius-0-overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-0-overview-panel\" role=\"region\" aria-labelledby=\"radius-0-overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">The outer frame uses radius 0.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"radius-0-details-trigger\" aria-expanded=\"false\" aria-controls=\"radius-0-details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-0-details-panel\" role=\"region\" aria-labelledby=\"radius-0-details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Radius is a semantic shape scale step.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details\" open=\"overview\" border border-radius=\"0\"><span slot=\"panel-0\">The outer frame uses radius 0.</span><span slot=\"panel-1\">Radius is a semantic shape scale step.</span></n-accordion>",
    },
    {
      id: "border-radius-4",
      title: "Border Radius 4",
      group: "Border Radius",
      props: { items: "Overview,Details", open: "overview", border: "true", borderRadius: "4" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"4\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"radius-4-overview-trigger\" aria-expanded=\"true\" aria-controls=\"radius-4-overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-4-overview-panel\" role=\"region\" aria-labelledby=\"radius-4-overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">The outer frame uses radius 4.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"radius-4-details-trigger\" aria-expanded=\"false\" aria-controls=\"radius-4-details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-4-details-panel\" role=\"region\" aria-labelledby=\"radius-4-details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Radius is a semantic shape scale step.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details\" open=\"overview\" border border-radius=\"4\"><span slot=\"panel-0\">The outer frame uses radius 4.</span><span slot=\"panel-1\">Radius is a semantic shape scale step.</span></n-accordion>",
    },
    {
      id: "border-radius-8",
      title: "Border Radius 8",
      group: "Border Radius",
      props: { items: "Overview,Details", open: "overview", border: "true", borderRadius: "8" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"8\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"radius-8-overview-trigger\" aria-expanded=\"true\" aria-controls=\"radius-8-overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-8-overview-panel\" role=\"region\" aria-labelledby=\"radius-8-overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">The outer frame uses radius 8.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"radius-8-details-trigger\" aria-expanded=\"false\" aria-controls=\"radius-8-details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-8-details-panel\" role=\"region\" aria-labelledby=\"radius-8-details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Radius is a semantic shape scale step.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details\" open=\"overview\" border border-radius=\"8\"><span slot=\"panel-0\">The outer frame uses radius 8.</span><span slot=\"panel-1\">Radius is a semantic shape scale step.</span></n-accordion>",
    },
    {
      id: "border-radius-16",
      title: "Border Radius 16",
      group: "Border Radius",
      props: { items: "Overview,Details", open: "overview", border: "true", borderRadius: "16" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"16\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"radius-16-overview-trigger\" aria-expanded=\"true\" aria-controls=\"radius-16-overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-16-overview-panel\" role=\"region\" aria-labelledby=\"radius-16-overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">The outer frame uses radius 16.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"radius-16-details-trigger\" aria-expanded=\"false\" aria-controls=\"radius-16-details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-16-details-panel\" role=\"region\" aria-labelledby=\"radius-16-details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Radius is a semantic shape scale step.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details\" open=\"overview\" border border-radius=\"16\"><span slot=\"panel-0\">The outer frame uses radius 16.</span><span slot=\"panel-1\">Radius is a semantic shape scale step.</span></n-accordion>",
    },
    {
      id: "border-radius-32",
      title: "Border Radius 32",
      group: "Border Radius",
      props: { items: "Overview,Details", open: "overview", border: "true", borderRadius: "32" },
      html: "<div class=\"accordion\" data-border data-border-radius=\"32\" data-size=\"16\"><div class=\"accordion__item\" data-value=\"overview\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"radius-32-overview-trigger\" aria-expanded=\"true\" aria-controls=\"radius-32-overview-panel\" data-panel-open><span>Overview</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-32-overview-panel\" role=\"region\" aria-labelledby=\"radius-32-overview-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">The outer frame uses radius 32.</div></div></div><div class=\"accordion__item\" data-value=\"details\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"radius-32-details-trigger\" aria-expanded=\"false\" aria-controls=\"radius-32-details-panel\"><span>Details</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"radius-32-details-panel\" role=\"region\" aria-labelledby=\"radius-32-details-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Radius is a semantic shape scale step.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"Overview,Details\" open=\"overview\" border border-radius=\"32\"><span slot=\"panel-0\">The outer frame uses radius 32.</span><span slot=\"panel-1\">Radius is a semantic shape scale step.</span></n-accordion>",
    },
    {
      id: "card",
      title: "Card",
      group: "Frame",
      props: { items: "What subscription plans do you offer?,How does billing work?,How do I cancel my subscription?", open: "what-subscription-plans-do-you-offer", card: "true", heading: "Subscription & Billing", description: "Common questions about your account, plans, payments and cancellations.", borderRadius: "16", size: "16" },
      html: "<div class=\"accordion\" data-card data-border-radius=\"16\" data-size=\"16\"><div class=\"accordion__card-header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/headline:20/body:16:dim1\"><div class=\"typography-composition__line\" data-composition-line=\"0\" data-composition-gap-before=\"0\" data-composition-inline-gap=\"16\" data-composition-wrap-gap=\"16\"><strong class=\"accordion__card-title typography-headline-20\" data-composition-role=\"headline\" data-composition-slot=\"headline\" data-composition-foreground=\"default\">Subscription & Billing</strong></div><div class=\"typography-composition__line\" data-composition-line=\"1\" data-composition-gap-before=\"16\" data-composition-inline-gap=\"16\" data-composition-wrap-gap=\"16\"><span class=\"accordion__card-description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\" data-composition-foreground=\"dim1\">Common questions about your account, plans, payments and cancellations.</span></div></div><div class=\"accordion__item\" data-value=\"what-subscription-plans-do-you-offer\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"plans-trigger\" aria-expanded=\"true\" aria-controls=\"plans-panel\" data-panel-open><span>What subscription plans do you offer?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"plans-panel\" role=\"region\" aria-labelledby=\"plans-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">We offer three subscription tiers: Starter ($9/month), Professional ($29/month), and Enterprise ($99/month). Each plan includes increasing storage limits, API access, priority support, and team collaboration features.</div></div></div><div class=\"accordion__item\" data-value=\"how-does-billing-work\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"billing-trigger\" aria-expanded=\"false\" aria-controls=\"billing-panel\"><span>How does billing work?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"billing-panel\" role=\"region\" aria-labelledby=\"billing-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">Billing occurs automatically at the start of each billing cycle. We accept all major credit cards, PayPal, and ACH transfers for enterprise customers. You'll receive an invoice via email after each payment.</div></div></div><div class=\"accordion__item\" data-value=\"how-do-i-cancel-my-subscription\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"cancel-trigger\" aria-expanded=\"false\" aria-controls=\"cancel-panel\"><span>How do I cancel my subscription?</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"cancel-panel\" role=\"region\" aria-labelledby=\"cancel-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">You can cancel your subscription anytime from your account settings. There are no cancellation fees or penalties. Your access will continue until the end of your current billing period.</div></div></div></div>",
      webComponentHtml: "<n-accordion items=\"What subscription plans do you offer?,How does billing work?,How do I cancel my subscription?\" open=\"what-subscription-plans-do-you-offer\" card heading=\"Subscription & Billing\" description=\"Common questions about your account, plans, payments and cancellations.\" border-radius=\"16\" size=\"16\"><span slot=\"panel-0\">We offer three subscription tiers: Starter ($9/month), Professional ($29/month), and Enterprise ($99/month). Each plan includes increasing storage limits, API access, priority support, and team collaboration features.</span><span slot=\"panel-1\">Billing occurs automatically at the start of each billing cycle. We accept all major credit cards, PayPal, and ACH transfers for enterprise customers. You'll receive an invoice via email after each payment.</span><span slot=\"panel-2\">You can cancel your subscription anytime from your account settings. There are no cancellation fees or penalties. Your access will continue until the end of your current billing period.</span></n-accordion>",
    },
    {
      id: "rtl",
      title: "RTL",
      group: "Direction",
      props: { items: "كيف يمكنني إعادة تعيين كلمة المرور؟,هل يمكنني تغيير خطة الاشتراك الخاصة بي؟,ما هي طرق الدفع التي تقبلونها؟", open: "كيف-يمكنني-إعادة-تعيين-كلمة-المرور", dir: "rtl", dataLang: "ar" },
      html: "<div class=\"accordion\" data-border-radius=\"16\" data-size=\"16\" dir=\"rtl\" data-lang=\"ar\"><div class=\"accordion__item\" data-value=\"كيف-يمكنني-إعادة-تعيين-كلمة-المرور\" data-index=\"0\" data-open><h3 class=\"accordion__header\" data-index=\"0\" data-open><button class=\"accordion__trigger\" type=\"button\" id=\"rtl-password-trigger\" aria-expanded=\"true\" aria-controls=\"rtl-password-panel\" data-panel-open><span>كيف يمكنني إعادة تعيين كلمة المرور؟</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"rtl-password-panel\" role=\"region\" aria-labelledby=\"rtl-password-trigger\" data-index=\"0\" data-open><div class=\"accordion__panel-inner\">انقر على نسيت كلمة المرور في صفحة تسجيل الدخول، أدخل عنوان بريدك الإلكتروني، وسنرسل لك رابطا لإعادة تعيين كلمة المرور.</div></div></div><div class=\"accordion__item\" data-value=\"هل-يمكنني-تغيير-خطة-الاشتراك-الخاصة-بي\" data-index=\"1\"><h3 class=\"accordion__header\" data-index=\"1\"><button class=\"accordion__trigger\" type=\"button\" id=\"rtl-plan-trigger\" aria-expanded=\"false\" aria-controls=\"rtl-plan-panel\"><span>هل يمكنني تغيير خطة الاشتراك الخاصة بي؟</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"rtl-plan-panel\" role=\"region\" aria-labelledby=\"rtl-plan-trigger\" data-index=\"1\"><div class=\"accordion__panel-inner\">يمكنك تغيير الخطة من إعدادات الحساب، وسيتم تطبيق التغيير على دورة الفوترة التالية.</div></div></div><div class=\"accordion__item\" data-value=\"ما-هي-طرق-الدفع-التي-تقبلونها\" data-index=\"2\"><h3 class=\"accordion__header\" data-index=\"2\"><button class=\"accordion__trigger\" type=\"button\" id=\"rtl-payment-trigger\" aria-expanded=\"false\" aria-controls=\"rtl-payment-panel\"><span>ما هي طرق الدفع التي تقبلونها؟</span><span class=\"icon accordion__indicator\" aria-hidden=\"true\">chevron_right</span></button></h3><div class=\"accordion__panel\" id=\"rtl-payment-panel\" role=\"region\" aria-labelledby=\"rtl-payment-trigger\" data-index=\"2\"><div class=\"accordion__panel-inner\">نقبل بطاقات الائتمان الرئيسية والتحويلات البنكية لعملاء المؤسسات.</div></div></div></div>",
      webComponentHtml: "<n-accordion dir=\"rtl\" data-lang=\"ar\" items=\"كيف يمكنني إعادة تعيين كلمة المرور؟,هل يمكنني تغيير خطة الاشتراك الخاصة بي؟,ما هي طرق الدفع التي تقبلونها؟\" open=\"كيف-يمكنني-إعادة-تعيين-كلمة-المرور\"><span slot=\"panel-0\">انقر على نسيت كلمة المرور في صفحة تسجيل الدخول، أدخل عنوان بريدك الإلكتروني، وسنرسل لك رابطا لإعادة تعيين كلمة المرور.</span><span slot=\"panel-1\">يمكنك تغيير الخطة من إعدادات الحساب، وسيتم تطبيق التغيير على دورة الفوترة التالية.</span><span slot=\"panel-2\">نقبل بطاقات الائتمان الرئيسية والتحويلات البنكية لعملاء المؤسسات.</span></n-accordion>",
    },
  ],
});

export class NAccordion extends NanaosElement {
  static readonly tag = "n-accordion";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";

  @property() items = defaultItems;
  @property({ reflect: true }) open = defaultOpen;
  @property({ attribute: "open-mode", reflect: true }) openMode: AccordionOpenMode = "single";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "loop-focus" }) loopFocus = true;
  @property({ attribute: "disabled-items" }) disabledItems = "";
  @property({ type: Boolean, reflect: true }) border = false;
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: AccordionBorderRadius;
  @property({ type: Boolean, reflect: true }) card = false;
  @property() heading = "";
  @property() description = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: AccordionSize;

  private instanceId = `n-accordion-${++accordionIdCounter}`;

  private labels(): string[] {
    return this.items.split(",").map((item) => item.trim()).filter(Boolean);
  }

  private normalizeId(label: string): string {
    return label
      .trim()
      .toLocaleLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-|-$/g, "") || "item";
  }

  private normalizeOption<T extends string>(value: string, options: readonly T[], fallback: T): T {
    return options.includes(value as T) ? value as T : fallback;
  }

  private openSet(): Set<string> {
    return new Set(
      this.open
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    );
  }

  private disabledSet(): Set<string> {
    return new Set(
      this.disabledItems
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    );
  }

  private setOpen(next: Set<string>): void {
    const ordered = this.labels().map((label) => this.normalizeId(label)).filter((id) => next.has(id));
    const previous = this.open;
    this.open = ordered.join(",");
    if (this.open !== previous) {
      this.emit<AccordionChangeDetail>("accordion-change", { open: ordered });
    }
  }

  private toggleId(id: string): void {
    if (this.disabled || this.disabledSet().has(id)) return;
    const current = this.openSet();
    if (current.has(id)) {
      current.delete(id);
    } else {
      if (this.normalizeOption(this.openMode, ACCORDION_OPEN_MODES, "single") !== "multiple") current.clear();
      current.add(id);
    }
    this.setOpen(current);
  }

  private enabledTriggers(): HTMLButtonElement[] {
    return Array.from(this.host.querySelectorAll<HTMLButtonElement>(".accordion__trigger")).filter(
      (trigger) => !trigger.disabled,
    );
  }

  private focusTrigger(index: number): void {
    const triggers = this.enabledTriggers();
    const total = triggers.length;
    if (total === 0) return;
    let target = index;
    if (target < 0) target = this.loopFocus ? total - 1 : 0;
    if (target >= total) target = this.loopFocus ? 0 : total - 1;
    triggers[target]?.focus();
  }

  private panelContentObserver?: ResizeObserver;

  override connectedCallback(): void {
    super.connectedCallback();
    this.observePanelContent();
  }

  // Runs after every render, the first included.
  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.observePanelContent();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.panelContentObserver?.disconnect();
    this.panelContentObserver = undefined;
  }

  private observePanelContent(): void {
    this.panelContentObserver?.disconnect();
    // Observe intrinsic content, not the animated panel: font loading,
    // viewport changes and slotted content can resize without a prop update.
    if (typeof ResizeObserver === "function") {
      this.panelContentObserver ??= new ResizeObserver(() => this.syncOpenPanels());
      this.host.querySelectorAll<HTMLElement>(".accordion__panel-inner").forEach((content) => {
        if (content.closest<HTMLElement>("n-accordion") === this.host) this.panelContentObserver?.observe(content);
      });
    }
    this.syncOpenPanels();
  }

  private syncOpenPanels(): void {
    // Measure closed panels too: the first opening must transition to a
    // resolved height rather than jump to the CSS auto fallback.
    this.host.querySelectorAll<HTMLElement>(".accordion__panel").forEach((panel) => {
      if (panel.closest<HTMLElement>("n-accordion") !== this.host) return;
      const content = panel.querySelector<HTMLElement>(".accordion__panel-inner");
      const height = content?.scrollHeight ?? panel.scrollHeight;
      panel.style.setProperty("--panel-height", `${height}px`);
      panel.style.setProperty("--accordion-panel-height", `${height}px`);
    });
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    const triggers = this.enabledTriggers();
    const currentIndex = triggers.indexOf(event.currentTarget as HTMLButtonElement);
    const index = currentIndex >= 0 ? currentIndex : 0;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.focusTrigger(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.focusTrigger(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      this.focusTrigger(0);
    } else if (event.key === "End") {
      event.preventDefault();
      this.focusTrigger(triggers.length - 1);
    }
  };

  render() {
    const labels = this.labels();
    const ids = labels.map((label) => this.normalizeId(label));
    const openIds = this.openSet();
    const disabledIds = this.disabledSet();
    const explicitRadius = this.borderRadius;
    const radius = ACCORDION_RADII.includes(explicitRadius as AccordionBorderRadius) ? explicitRadius : undefined;
    const size = this.size == null ? undefined : this.normalizeOption(this.size, ACCORDION_SIZES, "16");

    const children: TemplateResult[] = labels.map((label, index) => {
        const id = ids[index];
        const isOpen = openIds.has(id);
        const isItemDisabled = this.disabled || disabledIds.has(id);
        const triggerId = `${this.instanceId}-${id}-trigger`;
        const panelId = `${this.instanceId}-${id}-panel`;
        const dataOpen = ifDefined(isOpen ? "" : undefined);
        const dataDisabled = ifDefined(isItemDisabled ? "" : undefined);

        return html`<div class="accordion__item" data-value=${id} data-index=${String(index)} data-open=${dataOpen} data-disabled=${dataDisabled}><h3 class="accordion__header" data-index=${String(index)} data-open=${dataOpen} data-disabled=${dataDisabled}><button class="accordion__trigger" type="button" id=${triggerId} aria-expanded=${String(isOpen)} aria-controls=${panelId} @click=${() => this.toggleId(id)} @keydown=${(event: KeyboardEvent) => this.handleKeyDown(event)} data-panel-open=${dataOpen} ?disabled=${isItemDisabled} aria-disabled=${ifDefined(isItemDisabled ? "true" : undefined)} data-disabled=${dataDisabled}><span>${label}</span><span class="icon accordion__indicator" aria-hidden="true">chevron_right</span></button></h3><div class="accordion__panel" id=${panelId} role="region" aria-labelledby=${triggerId} data-index=${String(index)} data-open=${dataOpen} data-disabled=${dataDisabled}><div class="accordion__panel-inner">${this.slotted(`panel-${index}`)}</div></div></div>`;
      });

    if (this.card && (this.heading.trim() || this.description.trim())) {
      const heading = this.heading.trim();
      const description = this.description.trim();
      const hasCardHeaderComposition = Boolean(heading && description);
      // The roles and gap stay in the markup; the per size type of each role is
      // painted by the Accordion size branches, so an omitted header follows the
      // context. An omitted size names the baseline composition.
      const composition = resolveTextCompositionSize(ACCORDION_CARD_HEADER_SIZE, size ?? ACCORDION_CARD_HEADER_SIZE.baseSize);
      const [headline, body] = composition.slots;
      const cardHeaderChildren = hasCardHeaderComposition
        ? html`<div class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap=${composition.gap} data-composition-wrap-gap=${composition.gap}><strong class="accordion__card-title" data-composition-role=${headline.role} data-composition-slot="headline" data-composition-foreground=${ifDefined(headline.foreground)}>${heading}</strong></div><div class="typography-composition__line" data-composition-line="1" data-composition-gap-before=${composition.gap} data-composition-inline-gap=${composition.gap} data-composition-wrap-gap=${composition.gap}><span class="accordion__card-description" data-composition-role=${body.role} data-composition-slot="body" data-composition-foreground=${ifDefined(body.foreground)}>${description}</span></div>`
        : html`${heading ? html`<strong class="accordion__card-title">${heading}</strong>` : nothing}${description ? html`<span class="accordion__card-description">${description}</span>` : nothing}`;

      children.unshift(
        html`<div class=${`accordion__card-header${hasCardHeaderComposition ? " typography-composition" : ""}`} data-gap=${ifDefined(hasCardHeaderComposition ? composition.gap : undefined)} data-composition-id=${ifDefined(hasCardHeaderComposition ? composition.id : undefined)}>${cardHeaderChildren}</div>`,
      );
    }

    return html`<div class="accordion" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-surface="" data-surface-part="" data-border-radius=${ifDefined(radius)} data-size=${ifDefined(size)} data-border=${ifDefined(this.border ? "" : undefined)} data-card=${ifDefined(this.card ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-open-mode=${this.normalizeOption(this.openMode, ACCORDION_OPEN_MODES, "single")}>${children}</div>`;
  }
}

let accordionIdCounter = 0;
