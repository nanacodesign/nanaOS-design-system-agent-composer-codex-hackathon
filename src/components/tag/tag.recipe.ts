import { html, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { defineSurfaceValues } from "../axes/surface";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";

const TAG_SURFACES = defineSurfaceValues(["filled", "outlined", "inverse"]);
type TagSurface = (typeof TAG_SURFACES)[number];
const TAG_APPEARANCES = ["neutral", "brand", "success", "warning", "error"] as const;
type TagAppearance = (typeof TAG_APPEARANCES)[number];
const TAG_EMPHASES = ["base", "dim1", "dim2", "dim3"] as const;
type TagEmphasis = (typeof TAG_EMPHASES)[number];
const TAG_SHAPES = ["round", "rectangle"];
const TAG_SIZES = ["12", "14", "16", "18"];
type TagSize = "12" | "14" | "16" | "18";
const TAG_MARKS = ["none", "icon", "number"];

const tagRecipe = defineRecipe({
  name: "Tag",
  slug: "tag",
  reconciliation: {
    signals: ["tag", "label-chip", "category-label", "topic"],
  },
  tag: "n-tag",
  description: "Passive metadata tag for categories, built on semantic tokens.",
  version: "4.0.0",
  source: "src/components/tag/tag.recipe.ts",
  previewCustomElement: true,
  summary:
    "Passive metadata tag. Filled uses a parent-relative neutral fill without adding a structural Surface level; outlined remains transparent. Props: surface filled/outlined/inverse, appearance neutral/brand/success/warning/error, emphasis base/dim1/dim2/dim3, shape round/rectangle, size 12/14/16/18, and optional start/end marks for icons or compact counts. No interaction capability.",
  props: [
    {
      name: "slots",
      type: "string",
      default: "",
      description: "Space-separated content selection: label, start-icon, end-icon, start-number, end-number. The visible label is required for passive metadata. Omitted or blank shows the label only.",
    },
    {
      name: "surface",
      type: ["filled", "outlined", "inverse"],
      default: "filled",
      description: "Filled tags consume a parent-relative neutral fill from the nearest painted Surface context and do not change that parent's level. Both themes move two rungs toward the opposite ink, with a minimum visible separation at the black endpoint. Independent painted containers, including Tooltip popups, provide a fresh context. Outlined tags stay transparent and do not add a level. Inverse tags paint --background-inverse with the label and marks in --foreground-inverse, the same pair on every Surface and in every appearance, for a short mark such as a single letter.",
    },
    {
      name: "appearance",
      type: ["neutral", "brand", "success", "warning", "error"],
      default: "neutral",
      description: "neutral uses the System contextual fill; brand paints filled tags with the Brand primary fill and the inverse label through --brand-color-tag-background, the same pair as the filled Button. Outlined tags keep System colors. success, warning, and error mark a passed result, a result that needs attention, or a failed result with --status-success, --status-warning, or --status-error in place of the emphasis foreground: a filled tag takes the status fill and the inverse label, the same pair as the Brand fill, and an outlined tag turns its keyline, label, and marks the status color.",
    },
    {
      name: "emphasis",
      type: ["base", "dim1", "dim2", "dim3"],
      default: "base",
      description: "Foreground emphasis for passive metadata hierarchy. base, dim1, dim2, and dim3 use the default, secondary, reading, and quietest readable semantic foregrounds.",
    },
    {
      name: "shape",
      type: ["round", "rectangle"],
      default: "round",
      description: "Corner shape axis. Rectangle uses size-based semantic radii 4/6/8/8 for sizes 12/14/16/18.",
    },
    {
      name: "size",
      type: ["12", "14", "16", "18"],
      default: "16",
      description: "Label text size. 12 is the metadata-only step under the 14 control floor, such as a Callout meta Tag at callout size 14. An omitted size follows the nearest size context, else 16; 12 is never a context value, so it is always explicit.",
    },
    {
      name: "startIcon",
      type: "string",
      default: "",
      description: "Leading Material Symbols ligature, shown when slots includes start-icon.",
    },
    {
      name: "startNumber",
      type: "string",
      default: "",
      description: "Leading compact number or count text, shown when slots includes start-number.",
    },
    {
      name: "endIcon",
      type: "string",
      default: "",
      description: "Trailing Material Symbols ligature, shown when slots includes end-icon.",
    },
    {
      name: "endNumber",
      type: "string",
      default: "",
      description: "Trailing compact number or count text, such as CSS + 6, shown when slots includes end-number.",
    },
  ],
  contentSlots: {
    values: ["label", "start-icon", "end-icon", "start-number", "end-number"],
    defaults: ["label"],
    required: ["label"],
    exclusive: [["start-icon", "start-number"], ["end-icon", "end-number"]],
  },
  variants: {
    surface: ["filled", "outlined", "inverse"],
    appearance: ["neutral", "brand", "success", "warning", "error"],
    emphasis: ["base", "dim1", "dim2", "dim3"],
    shape: ["round", "rectangle"],
    size: ["12", "14", "16", "18"],
  },
  sizeRelations: {
  "axis": "size",
  "anchor": "labelTypography",
  "relations": {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "12": "--border-radius-4", "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Rectangle follows size 12/14/16/18 with radii 4/6/8/8. Round keeps its existing semantic radius.",
      },
    "blockPadding": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "strict",
      "values": { "12": "--spacing-2", "14": "--spacing-4", "16": "--spacing-6", "18": "--spacing-8" }
    },
    "labelTypography": {
      "kind": "typography-style",
      "family": "label",
      "progression": "strict",
      "values": {
        "12": "label-12-style",
        "14": "label-14-style",
        "16": "label-16-style",
        "18": "label-18-style"
      }
    },
    "inlinePadding": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "strict",
      "values": {
        "12": "--spacing-8",
        "14": "--spacing-10",
        "16": "--spacing-12",
        "18": "--spacing-14"
      }
    },
    "markEdgePadding": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "strict",
      "values": {
        "12": "--spacing-4",
        "14": "--spacing-6",
        "16": "--spacing-8",
        "18": "--spacing-10"
      }
    }
  },
  "invariants": {
    "markCondition": "Mark-edge padding applies only when a mark is present; external tag-list gaps remain consumer-owned."
  },
  context: {
    participates: true,
    fallback: "16",
    governs: "the tag: label, padding, mark edges and rectangle radius at 14, 16 and 18; 12 stays an explicit local step",
    markers: [".tag--{size}"],
  },
},
  defaults: {
    slots: "",
    surface: "filled",
    appearance: "neutral",
    emphasis: "base",
    shape: "round",
    size: "16",
    startIcon: "",
    startNumber: "",
    endIcon: "",
    endNumber: "",
  },
  previewGroupOrder: ["Style", "Appearance", "Emphasis", "Shape", "Size", "Slots", "Mark", "Collection"],
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [
    {
      name: "default",
      description: "Metadata text. A plain label centers its cap height inside the Tag's full label line. Authored rich content retains its own layout.",
      className: "tag__label",
      element: "span",
    },
    {
      name: "start",
      description: "Optional authored leading mark, shown when slots selects a start mark and its payload prop is empty. Use .tag__mark and .icon for icon glyphs.",
      className: "tag__mark",
      element: "span",
    },
    {
      name: "end",
      description: "Optional authored trailing mark, shown when slots selects an end mark and its payload prop is empty. Use .tag__mark for compact counts.",
      className: "tag__mark",
      element: "span",
    },
  ],
  tokens: {},
  markup: {
    overview: [
      "Use Tag for passive metadata only; interactive filtering belongs to the Filter Pattern, Chip, or Button.",
      "The catalog presents the surface axis as Style with filled, outlined, and inverse values. surface=inverse paints --background-inverse with the label and marks in --foreground-inverse; it ignores appearance and emphasis and does not follow the nearest Surface.",
      "Appearance defaults to neutral. appearance=brand paints filled tags with --brand-color-tag-background, the resting Brand primary, and sets the label and icons to --foreground-inverse, the same pair as the filled Button. The Brand fill does not follow nested Surface depth. Outlined tags keep System colors.",
      "appearance=success, appearance=warning, and appearance=error mark a passed result, a result that needs attention, or a failed result with the System status colors. A filled tag takes --status-success, --status-warning, or --status-error as its fill with the label and marks in --foreground-inverse; an outlined tag turns its keyline, label, and marks the same status color. Both replace the emphasis foreground. Pair the color with the check, warning, or error icon and words that say the result, so it never reads from color alone.",
      "Filled tags automatically follow the nearest painted context without joining the structural Surface ladder or requiring numeric level props. Both themes move two rungs toward the opposite ink, including independent Tooltip shells. Outlined tags and tag-list wrappers remain transparent. Standalone filled tags use the same page-relative fallback.",
      "Emphasis accepts four levels and applies the selected semantic foreground to the label and passive start/end marks: base uses --foreground-default, dim1 uses --foreground-dim1, dim2 uses --foreground-dim2, and dim3 uses --foreground-dim3.",
      "Shape defaults to round. Rectangle uses semantic radii 4/6/8/8 for sizes 12/14/16/18.",
      "Size classes change the label text size, not just the surrounding padding.",
      "Start and end marks are passive. Use icon props for Material Symbols glyphs and number props for compact counts.",
    ],
  },
  states: ["default", "start-icon", "start-number", "end-icon", "end-number", "both-marks"],
  capabilities: {
    surface: {
      role: "automatic",
      rootClass: "tag",
      mode: "contextual",
      structural: false,
      standaloneBackground: "--background-dim2",
      contextualBackground: {
        light: "--background-dim2",
        dark: "--background-dim2",
      },
      variants: {
        surface: {
          default: "filled",
          values: ["filled"],
          excludedClasses: ["tag--outlined"],
        },
      },
    },
  },
  semantics: { default: { element: "span" } },
  accessibility: {
    ariaRequirements: [
      "No role required for static metadata tags.",
      "If the tag becomes interactive, use button semantics via the Filter Pattern, Chip, or Button instead of .tag.",
    ],
  },
  constraints: [
    "Round is the default shape; use semantic tokens only.",
    "Static metadata only; do not apply interactive target-size rules to .tag.",
    "Filled Tag is a contextual paint leaf before and after hydration. Surface rules provide its nearest painted context; the Tag never adds a structural level or changes its parent. Do not assign levels per instance. Tag lists are transparent layout, and outlined tags do not change parent depth.",
    "Must remain single-line.",
    "Brand appearance changes the filled Tag's background and label only, through --brand-color-tag-background and --foreground-inverse. Do not paint Tags with Brand state tokens: a Tag is passive metadata, not a selected or interactive item.",
    "Status appearances replace the emphasis foreground. --status-error stays under the label's APCA Content tier (Lc 60) in Dark: Lc 53 as a fill under the inverse label and Lc 48 to 51 as outlined text, a known gap nana accepted on 2026-10-27. Warning passes the Content tier in both themes as a fill and as outlined text. Pair the color with a check, warning, or error mark and words that say the result.",
    "surface=inverse is one fixed pair, --background-inverse under --foreground-inverse, for a short mark that must stand out from the neutral Tags beside it. It is not a status and not a selected state; appearance and emphasis do not repaint it.",
    "Emphasis maps the label and passive start/end marks to base (--foreground-default), dim1 (--foreground-dim1), dim2 (--foreground-dim2), or dim3 (--foreground-dim3).",
    "Size scale maps to 12px, 14px, 16px, and 18px label text. 12 is for passive metadata beside smaller text, such as a Callout meta Tag at callout size 14; it sits under the 14 control floor.",
    "Shape values mirror Button naming: round or rectangle. Tag does not expose circle because it is text metadata.",
    "Mark values are passive metadata only. Use Tag counts for short, visible counts; interactive affordances belong to the Filter Pattern, Chip, or Button.",
    "The slots selection controls mark presence without changing payloads. label is always retained, and each edge accepts one mark. Blank or omitted slots shows the label only.",
    "When a mark is present, reduce inline padding on that side by one 4px spacing step from the size's normal inline padding and keep the label-mark gap at --spacing-4.",
    "UI icons render through .icon and the approved Material Symbols registry.",
  ],
  examples: [
    {
      id: "slots-both-marks",
      title: "Label, start icon, and end number",
      previewLabel: "label start-icon end-number",
      group: "Slots",
      props: { slots: "label start-icon end-number", startIcon: "palette", endNumber: "12", surface: "outlined", shape: "rectangle", size: "16" },
      html: '<span class="tag tag--outlined tag--rectangle tag--16 tag--has-start tag--has-end" data-slots="label start-icon end-number"><span class="tag__mark tag__mark--start tag__icon icon" aria-hidden="true">palette</span><span class="tag__label">Design</span><span class="tag__mark tag__mark--end tag__number">12</span></span>',
      webComponentHtml: '<n-tag slots="label start-icon end-number" start-icon="palette" end-number="12" surface="outlined" shape="rectangle" size="16">Design</n-tag>',
    },
    {
      id: "slots-label-only",
      title: "Label only",
      previewLabel: "label",
      group: "Slots",
      props: { slots: "label", startIcon: "palette", endNumber: "12" },
      html: '<span class="tag" data-slots="label">Design</span>',
      webComponentHtml: '<n-tag slots="label" start-icon="palette" end-number="12">Design</n-tag>',
    },
    {
      id: "automatic-surface",
      title: "Contextual surface",
      group: "Collection",
      props: { surface: "filled", size: "14" },
      html: '<article class="card" data-surface><div class="card__content"><aside class="card" data-surface><div class="card__content">Related panel</div></aside><div class="tag-list"><span class="tag tag--14">Design</span><span class="tag tag--14">Systems</span></div></div></article>',
      webComponentHtml: '<n-card><div class="card__content"><n-card><div class="card__content">Related panel</div></n-card><div class="tag-list"><n-tag size="14">Design</n-tag><n-tag size="14">Systems</n-tag></div></div></n-card>',
    },
    {
      id: "default",
      title: "Default",
      group: "Style",
      default: true,
      previewGroup: false,
      props: { surface: "filled", emphasis: "base", shape: "round", size: "16" },
      html: "<span class=\"tag\">tag</span>",
      webComponentHtml: "<n-tag>tag</n-tag>",
    },
    {
      id: "tag-group-default",
      title: "Group default style",
      group: "Collection",
      default: true,
      previewGroup: false,
      props: { surface: "filled", emphasis: "base", shape: "round", size: "14", gap: "12" },
      html: "<div class=\"tag-list tag-list--gap-12\">\n  <span class=\"tag\">design</span>\n  <span class=\"tag\">tokens</span>\n  <span class=\"tag\">catalog</span>\n  <span class=\"tag\">system</span>\n</div>",
      webComponentHtml: "<div class=\"tag-list tag-list--gap-12\">\n  <n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"14\">design</n-tag>\n  <n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"14\">tokens</n-tag>\n  <n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"14\">catalog</n-tag>\n  <n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"14\">system</n-tag>\n</div>",
    },
    {
      id: "style-filled",
      title: "Filled",
      previewLabel: "filled",
      group: "Style",
      props: { surface: "filled", emphasis: "base", shape: "round", size: "14" },
      html: "<span class=\"tag\">tag</span>\n<span class=\"tag tag--rectangle\">rectangle</span>\n<span class=\"tag tag--16\">16</span>",
      webComponentHtml: "<n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"14\">tag</n-tag>\n<n-tag surface=\"filled\" emphasis=\"base\" shape=\"rectangle\" size=\"14\">rectangle</n-tag>\n<n-tag surface=\"filled\" emphasis=\"base\" shape=\"round\" size=\"16\">16</n-tag>",
    },
    {
      id: "style-outlined",
      title: "Outlined",
      previewLabel: "outlined",
      group: "Style",
      props: { surface: "outlined", emphasis: "base", shape: "round", size: "14" },
      html: "<span class=\"tag tag--outlined\">tag</span>\n<span class=\"tag tag--outlined tag--rectangle\">rectangle</span>\n<span class=\"tag tag--outlined tag--16\">16</span>",
      webComponentHtml: "<n-tag surface=\"outlined\" emphasis=\"base\" shape=\"round\" size=\"14\">tag</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"base\" shape=\"rectangle\" size=\"14\">rectangle</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"base\" shape=\"round\" size=\"16\">16</n-tag>",
    },
    {
      id: "style-inverse",
      title: "Inverse",
      previewLabel: "inverse",
      group: "Style",
      props: { surface: "inverse", shape: "rectangle", size: "14" },
      html: "<span class=\"tag tag--inverse tag--rectangle tag--14\">V</span>\n<span class=\"tag tag--inverse tag--14\">inverse</span>\n<span class=\"tag tag--inverse tag--rectangle tag--16\">16</span>",
      webComponentHtml: "<n-tag surface=\"inverse\" shape=\"rectangle\" size=\"14\">V</n-tag>\n<n-tag surface=\"inverse\" size=\"14\">inverse</n-tag>\n<n-tag surface=\"inverse\" shape=\"rectangle\" size=\"16\">16</n-tag>",
    },
    {
      id: "appearance-neutral",
      title: "neutral",
      previewLabel: "neutral",
      group: "Appearance",
      props: { appearance: "neutral", surface: "filled", size: "14" },
      html: "<span class=\"tag tag--14\" data-appearance=\"neutral\">design</span>\n<span class=\"tag tag--outlined tag--14\" data-appearance=\"neutral\">outlined</span>",
      webComponentHtml: "<n-tag appearance=\"neutral\" size=\"14\">design</n-tag>\n<n-tag appearance=\"neutral\" surface=\"outlined\" size=\"14\">outlined</n-tag>",
    },
    {
      id: "appearance-brand",
      title: "brand",
      previewLabel: "brand",
      group: "Appearance",
      props: { appearance: "brand", surface: "filled", size: "14" },
      html: "<span class=\"tag tag--14\" data-appearance=\"brand\">design</span>\n<span class=\"tag tag--outlined tag--14\" data-appearance=\"brand\">outlined</span>",
      webComponentHtml: "<n-tag appearance=\"brand\" size=\"14\">design</n-tag>\n<n-tag appearance=\"brand\" surface=\"outlined\" size=\"14\">outlined</n-tag>",
    },
    {
      id: "appearance-success",
      title: "success",
      previewLabel: "success",
      group: "Appearance",
      props: { appearance: "success", surface: "filled", size: "14", slots: "label start-icon", startIcon: "check" },
      html: "<span class=\"tag tag--14 tag--has-start tag--start-icon\" data-appearance=\"success\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">check</span><span class=\"tag__label\">passed</span></span>\n<span class=\"tag tag--outlined tag--14 tag--has-start tag--start-icon\" data-appearance=\"success\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">check</span><span class=\"tag__label\">outlined</span></span>",
      webComponentHtml: "<n-tag appearance=\"success\" size=\"14\" slots=\"label start-icon\" start-icon=\"check\">passed</n-tag>\n<n-tag appearance=\"success\" surface=\"outlined\" size=\"14\" slots=\"label start-icon\" start-icon=\"check\">outlined</n-tag>",
    },
    {
      id: "appearance-warning",
      title: "warning",
      previewLabel: "warning",
      group: "Appearance",
      props: { appearance: "warning", surface: "filled", size: "14", slots: "label start-icon", startIcon: "warning" },
      html: "<span class=\"tag tag--14 tag--has-start tag--start-icon\" data-appearance=\"warning\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">warning</span><span class=\"tag__label\">stale</span></span>\n<span class=\"tag tag--outlined tag--14 tag--has-start tag--start-icon\" data-appearance=\"warning\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">warning</span><span class=\"tag__label\">outlined</span></span>",
      webComponentHtml: "<n-tag appearance=\"warning\" size=\"14\" slots=\"label start-icon\" start-icon=\"warning\">stale</n-tag>\n<n-tag appearance=\"warning\" surface=\"outlined\" size=\"14\" slots=\"label start-icon\" start-icon=\"warning\">outlined</n-tag>",
    },
    {
      id: "appearance-error",
      title: "error",
      previewLabel: "error",
      group: "Appearance",
      props: { appearance: "error", surface: "filled", size: "14", slots: "label start-icon", startIcon: "error" },
      html: "<span class=\"tag tag--14 tag--has-start tag--start-icon\" data-appearance=\"error\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">error</span><span class=\"tag__label\">failed</span></span>\n<span class=\"tag tag--outlined tag--14 tag--has-start tag--start-icon\" data-appearance=\"error\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">error</span><span class=\"tag__label\">outlined</span></span>",
      webComponentHtml: "<n-tag appearance=\"error\" size=\"14\" slots=\"label start-icon\" start-icon=\"error\">failed</n-tag>\n<n-tag appearance=\"error\" surface=\"outlined\" size=\"14\" slots=\"label start-icon\" start-icon=\"error\">outlined</n-tag>",
    },
    {
      id: "emphasis-base",
      title: "Base",
      previewLabel: "base",
      group: "Emphasis",
      props: { surface: "filled", emphasis: "base", shape: "round", size: "14" },
      html: "<span class=\"tag tag--emphasis-base\">base</span>\n<span class=\"tag tag--outlined tag--emphasis-base\">outlined</span>",
      webComponentHtml: "<n-tag emphasis=\"base\">base</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"base\">outlined</n-tag>",
    },
    {
      id: "emphasis-dim1",
      title: "Dim 1",
      previewLabel: "dim1",
      group: "Emphasis",
      props: { surface: "filled", emphasis: "dim1", shape: "round", size: "14" },
      html: "<span class=\"tag tag--emphasis-dim1\">dim1</span>\n<span class=\"tag tag--outlined tag--emphasis-dim1\">outlined</span>",
      webComponentHtml: "<n-tag emphasis=\"dim1\">dim1</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"dim1\">outlined</n-tag>",
    },
    {
      id: "emphasis-dim2",
      title: "Dim 2",
      previewLabel: "dim2",
      group: "Emphasis",
      props: { surface: "filled", emphasis: "dim2", shape: "round", size: "14" },
      html: "<span class=\"tag tag--emphasis-dim2\">dim2</span>\n<span class=\"tag tag--outlined tag--emphasis-dim2\">outlined</span>",
      webComponentHtml: "<n-tag emphasis=\"dim2\">dim2</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"dim2\">outlined</n-tag>",
    },
    {
      id: "emphasis-dim3",
      title: "Dim 3",
      previewLabel: "dim3",
      group: "Emphasis",
      props: { surface: "filled", emphasis: "dim3", shape: "round", size: "14" },
      html: "<span class=\"tag tag--emphasis-dim3\">dim3</span>\n<span class=\"tag tag--outlined tag--emphasis-dim3\">outlined</span>",
      webComponentHtml: "<n-tag emphasis=\"dim3\">dim3</n-tag>\n<n-tag surface=\"outlined\" emphasis=\"dim3\">outlined</n-tag>",
    },
    {
      id: "shape-round",
      title: "Round",
      previewLabel: "round",
      group: "Shape",
      props: { surface: "filled", shape: "round", size: "14" },
      html: "<span class=\"tag\">round</span>\n<span class=\"tag tag--outlined\">outlined</span>\n<span class=\"tag tag--18\">large</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"14\">round</n-tag>\n<n-tag surface=\"outlined\" shape=\"round\" size=\"14\">outlined</n-tag>\n<n-tag surface=\"filled\" shape=\"round\" size=\"18\">large</n-tag>",
    },
    {
      id: "shape-rectangle",
      title: "Rectangle",
      previewLabel: "rectangle",
      group: "Shape",
      props: { surface: "filled", shape: "rectangle", size: "14" },
      html: "<span class=\"tag tag--rectangle\">rectangle</span>\n<span class=\"tag tag--outlined tag--rectangle\">outlined</span>\n<span class=\"tag tag--rectangle tag--18\">large</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"rectangle\" size=\"14\">rectangle</n-tag>\n<n-tag surface=\"outlined\" shape=\"rectangle\" size=\"14\">outlined</n-tag>\n<n-tag surface=\"filled\" shape=\"rectangle\" size=\"18\">large</n-tag>",
    },
    {
      id: "size-filled",
      title: "Filled scale",
      previewLabel: "filled",
      group: "Size",
      props: { surface: "filled", shape: "round", size: "14" },
      html: "<span class=\"tag tag--12\">12</span>\n<span class=\"tag tag--14\">14</span>\n<span class=\"tag tag--16\">16</span>\n<span class=\"tag tag--18\">18</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"12\">12</n-tag>\n<n-tag surface=\"filled\" shape=\"round\" size=\"14\">14</n-tag>\n<n-tag surface=\"filled\" shape=\"round\" size=\"16\">16</n-tag>\n<n-tag surface=\"filled\" shape=\"round\" size=\"18\">18</n-tag>",
    },
    {
      id: "size-outlined",
      title: "Outlined scale",
      previewLabel: "outlined",
      group: "Size",
      props: { surface: "outlined", shape: "round", size: "14" },
      html: "<span class=\"tag tag--outlined tag--12\">12</span>\n<span class=\"tag tag--outlined tag--14\">14</span>\n<span class=\"tag tag--outlined tag--16\">16</span>\n<span class=\"tag tag--outlined tag--18\">18</span>",
      webComponentHtml: "<n-tag surface=\"outlined\" shape=\"round\" size=\"12\">12</n-tag>\n<n-tag surface=\"outlined\" shape=\"round\" size=\"14\">14</n-tag>\n<n-tag surface=\"outlined\" shape=\"round\" size=\"16\">16</n-tag>\n<n-tag surface=\"outlined\" shape=\"round\" size=\"18\">18</n-tag>",
    },
    {
      id: "size-rectangle",
      title: "Rectangle scale",
      previewLabel: "rectangle",
      group: "Size",
      props: { surface: "filled", shape: "rectangle", size: "14" },
      html: "<span class=\"tag tag--rectangle tag--12\">12</span>\n<span class=\"tag tag--rectangle tag--14\">14</span>\n<span class=\"tag tag--rectangle tag--16\">16</span>\n<span class=\"tag tag--rectangle tag--18\">18</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"rectangle\" size=\"12\">12</n-tag>\n<n-tag surface=\"filled\" shape=\"rectangle\" size=\"14\">14</n-tag>\n<n-tag surface=\"filled\" shape=\"rectangle\" size=\"16\">16</n-tag>\n<n-tag surface=\"filled\" shape=\"rectangle\" size=\"18\">18</n-tag>",
    },
    {
      id: "filled-12",
      title: "Filled 12",
      group: "Size",
      previewGroup: false,
      props: { surface: "filled", shape: "round", size: "12" },
      html: "<span class=\"tag tag--12\">12</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"12\">12</n-tag>",
    },
    {
      id: "outlined-12",
      title: "Outlined 12",
      group: "Size",
      previewGroup: false,
      props: { surface: "outlined", shape: "round", size: "12" },
      html: "<span class=\"tag tag--outlined tag--12\">12</span>",
      webComponentHtml: "<n-tag surface=\"outlined\" shape=\"round\" size=\"12\">12</n-tag>",
    },
    {
      id: "size-14",
      title: "14",
      group: "Size",
      previewGroup: false,
      props: { surface: "filled", shape: "round", size: "14" },
      html: "<span class=\"tag tag--14\">14</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"14\">14</n-tag>",
    },
    {
      id: "filled-16",
      title: "Filled 16",
      group: "Size",
      previewGroup: false,
      props: { surface: "filled", shape: "round", size: "16" },
      html: "<span class=\"tag tag--16\">16</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"16\">16</n-tag>",
    },
    {
      id: "size-18",
      title: "18",
      group: "Size",
      previewGroup: false,
      props: { surface: "filled", shape: "round", size: "18" },
      html: "<span class=\"tag tag--18\">18</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"18\">18</n-tag>",
    },
    {
      id: "outlined-18",
      title: "Outlined 18",
      group: "Size",
      previewGroup: false,
      props: { surface: "outlined", shape: "round", size: "18" },
      html: "<span class=\"tag tag--outlined tag--18\">18</span>",
      webComponentHtml: "<n-tag surface=\"outlined\" shape=\"round\" size=\"18\">18</n-tag>",
    },
    {
      id: "mark-none",
      title: "None",
      previewLabel: "none",
      group: "Mark",
      props: { surface: "filled", shape: "round", size: "14" },
      html: "<span class=\"tag\">metadata</span>\n<span class=\"tag tag--outlined\">static</span>",
      webComponentHtml: "<n-tag surface=\"filled\" shape=\"round\" size=\"14\">metadata</n-tag>\n<n-tag surface=\"outlined\" shape=\"round\" size=\"14\">static</n-tag>",
    },
    {
      id: "start-icon",
      title: "Start icon",
      previewLabel: "start icon",
      group: "Mark",
      props: { surface: "filled", shape: "round", size: "14", slots: "label start-icon", startIcon: "code" },
      html: "<span class=\"tag tag--has-start tag--start-icon\" data-slots=\"label start-icon\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">code</span><span class=\"tag__label\">CSS</span></span>",
      webComponentHtml: "<n-tag slots=\"label start-icon\" start-icon=\"code\">CSS</n-tag>",
    },
    {
      id: "start-number",
      title: "Start number",
      previewLabel: "start number",
      group: "Mark",
      props: { surface: "filled", shape: "round", size: "14", slots: "label start-number", startNumber: "3" },
      html: "<span class=\"tag tag--has-start tag--start-number\" data-slots=\"label start-number\"><span class=\"tag__mark tag__mark--start tag__number\">3</span><span class=\"tag__label\">Refs</span></span>",
      webComponentHtml: "<n-tag slots=\"label start-number\" start-number=\"3\">Refs</n-tag>",
    },
    {
      id: "end-icon",
      title: "End icon",
      previewLabel: "end icon",
      group: "Mark",
      props: { surface: "outlined", shape: "round", size: "14", slots: "label end-icon", endIcon: "chevron_right" },
      html: "<span class=\"tag tag--outlined tag--has-end tag--end-icon\" data-slots=\"label end-icon\"><span class=\"tag__label\">Docs</span><span class=\"tag__mark tag__mark--end tag__icon icon\" aria-hidden=\"true\">chevron_right</span></span>",
      webComponentHtml: "<n-tag surface=\"outlined\" slots=\"label end-icon\" end-icon=\"chevron_right\">Docs</n-tag>",
    },
    {
      id: "end-number",
      title: "End number",
      previewLabel: "end number",
      group: "Mark",
      props: { surface: "filled", shape: "round", size: "14", slots: "label end-number", endNumber: "6" },
      html: "<span class=\"tag tag--has-end tag--end-number\" data-slots=\"label end-number\"><span class=\"tag__label\">CSS</span><span class=\"tag__mark tag__mark--end tag__number\">6</span></span>",
      webComponentHtml: "<n-tag slots=\"label end-number\" end-number=\"6\">CSS</n-tag>",
    },
    {
      id: "start-icon-end-number",
      title: "Start icon + count",
      previewLabel: "both sides",
      group: "Mark",
      props: { surface: "outlined", shape: "rectangle", size: "16", slots: "label start-icon end-number", startIcon: "palette", endNumber: "12" },
      html: "<span class=\"tag tag--outlined tag--rectangle tag--16 tag--has-start tag--start-icon tag--has-end tag--end-number\" data-slots=\"label start-icon end-number\"><span class=\"tag__mark tag__mark--start tag__icon icon\" aria-hidden=\"true\">palette</span><span class=\"tag__label\">Tokens</span><span class=\"tag__mark tag__mark--end tag__number\">12</span></span>",
      webComponentHtml: "<n-tag surface=\"outlined\" shape=\"rectangle\" size=\"16\" slots=\"label start-icon end-number\" start-icon=\"palette\" end-number=\"12\">Tokens</n-tag>",
    },
    {
      id: "tag-list",
      title: "Filled list",
      group: "Collection",
      props: { surface: "filled", shape: "round", size: "14", gap: "12" },
      html: "<div class=\"tag-list tag-list--gap-12\">\n  <span class=\"tag tag--14\">design</span>\n  <span class=\"tag tag--14\">tokens</span>\n  <span class=\"tag tag--14\">catalog</span>\n  <span class=\"tag tag--14\">passive</span>\n</div>",
      webComponentHtml: "<div class=\"tag-list tag-list--gap-12\">\n  <n-tag size=\"14\">design</n-tag>\n  <n-tag size=\"14\">tokens</n-tag>\n  <n-tag size=\"14\">catalog</n-tag>\n  <n-tag size=\"14\">passive</n-tag>\n</div>",
    },
    {
      id: "tag-list-mixed",
      title: "Mixed list",
      group: "Collection",
      props: { surface: "filled", shape: "rectangle", size: "14", gap: "12" },
      html: "<div class=\"tag-list tag-list--gap-12\">\n  <span class=\"tag tag--rectangle\">filled</span>\n  <span class=\"tag tag--outlined tag--rectangle\">outlined</span>\n  <span class=\"tag tag--16\">round</span>\n  <span class=\"tag tag--outlined tag--16\">static</span>\n</div>",
      webComponentHtml: "<div class=\"tag-list tag-list--gap-12\">\n  <n-tag shape=\"rectangle\">filled</n-tag>\n  <n-tag surface=\"outlined\" shape=\"rectangle\">outlined</n-tag>\n  <n-tag size=\"16\">round</n-tag>\n  <n-tag surface=\"outlined\" size=\"16\">static</n-tag>\n</div>",
    },
  ],
});

export class NTag extends NanaosElement {
  static readonly tag = "n-tag";

  @property() slots?: string;
  @property({ reflect: true }) surface: TagSurface = "filled";
  @property({ reflect: true }) appearance: TagAppearance = "neutral";
  @property({ reflect: true }) emphasis: TagEmphasis = "base";
  @property({ reflect: true }) shape: "round" | "rectangle" = "round";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: TagSize;
  @property() startIcon = "";
  @property() startNumber = "";
  @property() endIcon = "";
  @property() endNumber = "";

  private authoredContent: Node[] | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncHost();
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.authoredContent = snapshotAuthoredChildNodes(this.host);
    this.syncHost();
  }

  protected syncHost(): void {
    const surface = this.normalizeSurface(this.surface);
    const emphasis = this.normalizeEmphasis(this.emphasis);
    const shape = this.normalizeShape(this.shape);
    const size = this.size == null ? undefined : this.normalizeSize(this.size);
    const start = this.resolveMark("start");
    const end = this.resolveMark("end");
    const hasStart = Boolean(start) || this.hasSlottedMark("start");
    const hasEnd = Boolean(end) || this.hasSlottedMark("end");
    this.host.dataset.slots = this.selectedSlots().join(" ");

    this.host.classList.add("tag");
    this.host.dataset.appearance = this.normalizeAppearance(this.appearance);
    this.host.classList.toggle("tag--outlined", surface === "outlined");
    this.host.classList.toggle("tag--inverse", surface === "inverse");
    this.host.classList.toggle("tag--rectangle", shape === "rectangle");
    this.host.classList.toggle("tag--has-start", hasStart);
    this.host.classList.toggle("tag--start-icon", start?.kind === "icon");
    this.host.classList.toggle("tag--start-number", start?.kind === "number");
    this.host.classList.toggle("tag--has-end", hasEnd);
    this.host.classList.toggle("tag--end-icon", end?.kind === "icon");
    this.host.classList.toggle("tag--end-number", end?.kind === "number");
    this.syncDataAttribute("start", start?.kind);
    this.syncDataAttribute("end", end?.kind);
    // An omitted size writes no size class: the Tag reads --size-context, else 16.
    for (const option of TAG_SIZES) {
      this.host.classList.toggle(`tag--${option}`, option === size);
    }
    for (const option of TAG_EMPHASES) {
      this.host.classList.toggle(`tag--emphasis-${option}`, option === emphasis);
    }
  }

  private normalizeSurface(value: string): TagSurface {
    return TAG_SURFACES.includes(value as TagSurface) ? (value as TagSurface) : "filled";
  }

  private normalizeAppearance(value: string): TagAppearance {
    return TAG_APPEARANCES.includes(value as TagAppearance) ? (value as TagAppearance) : "neutral";
  }

  private normalizeEmphasis(value: string): TagEmphasis {
    return TAG_EMPHASES.includes(value as TagEmphasis) ? (value as TagEmphasis) : "base";
  }

  private normalizeShape(value: string): "round" | "rectangle" {
    return TAG_SHAPES.includes(value) ? (value as "round" | "rectangle") : "round";
  }

  private normalizeSize(value: string): TagSize {
    return TAG_SIZES.includes(value) ? (value as TagSize) : "16";
  }

  private text(value: string): string {
    return String(value ?? "").trim();
  }

  private resolveMark(position: "start" | "end"): { kind: "icon" | "number"; value: string } | null {
    const slots = this.selectedSlots();
    const kind = (["icon", "number"] as const).find((mark) => slots.includes(`${position}-${mark}`));
    if (!kind) return null;
    const value = this.text(kind === "icon"
      ? (position === "start" ? this.startIcon : this.endIcon)
      : (position === "start" ? this.startNumber : this.endNumber));
    return value ? { kind, value } : null;
  }

  private hasSlottedMark(position: "start" | "end"): boolean {
    if (!this.selectedSlots().some((slot) => slot.startsWith(`${position}-`))) return false;
    const children = new Set([...(this.authoredContent ?? snapshotAuthoredChildNodes(this.host)), ...Array.from(this.host.childNodes)]);
    return Array.from(children).some((child) =>
      child.nodeType === 1 && this.host.contains(child) && (child as Element).getAttribute("slot") === position,
    );
  }

  /** A blank or omitted selection shows the recipe defaults. */
  private selectedSlots(): string[] {
    return resolveContentSlots(this.slots, tagRecipe.contentSlots!) ?? [...tagRecipe.contentSlots!.defaults];
  }

  private syncDataAttribute(name: "start" | "end", value?: string): void {
    if (value && TAG_MARKS.includes(value)) {
      this.host.dataset[name] = value;
      return;
    }
    delete this.host.dataset[name];
  }

  private renderMark(position: "start" | "end") {
    const mark = this.resolveMark(position);
    if (!mark) return this.hasSlottedMark(position) ? this.slotted(position) : null;

    const classes = [
      "tag__mark",
      `tag__mark--${position}`,
      mark.kind === "icon" ? "tag__icon icon" : "tag__number",
    ].join(" ");

    return html`<span class=${classes} aria-hidden=${ifDefined(mark.kind === "icon" ? "true" : undefined)}>${mark.value}</span>`;
  }

  render() {
    const start = this.renderMark("start");
    const end = this.renderMark("end");
    const content = this.slotted();
    const plainText = content.every(node => node.nodeType === 3 || node.nodeType === 8);
    const label = plainText
      ? html`<span class="tag__label tag__label--text"><span class="tag__text">${content}</span></span>`
      : start || end ? html`<span class="tag__label">${content}</span>` : content;

    return html`${start}${label}${end}`;
  }
}
