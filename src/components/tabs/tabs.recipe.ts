import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";

const TABS_ORIENTATIONS = ["horizontal", "vertical"] as const;
const TABS_LAYOUTS = ["standalone", "grouped"] as const;
const TABS_SURFACES = ["filled", "transparent"] as const;
const TABS_SHAPES = ["rectangle", "round"] as const;
const TABS_SIZES = ["14", "16", "18"] as const;
let tabsInstanceSequence = 0;
const reservedTabDomIds = new WeakMap<Document, Set<string>>();
// An element outside the Tabs that their tabs switch (controls).
// Every Tabs that names the same element shares one record: the role, the
// aria-labelledby and the tabindex the Tabs wrote there (null when they wrote
// none), and the Tabs that name it, the one used last at the end.
type ControlledPanelRecord = {
  claimants: NTabs[];
  role: string | null;
  labelledby: string | null;
  tabindex: string | null;
};
const controlledPanels = new WeakMap<Element, ControlledPanelRecord>();
const TABS_CONTENT_SLOTS = {
  values: ["label", "start-icon", "start-number", "end-number"],
  defaults: ["label"],
  required: ["label"],
  exclusive: [["start-icon", "start-number"]],
} as const;

export type TabsOrientation = (typeof TABS_ORIENTATIONS)[number];
export type TabsLayout = (typeof TABS_LAYOUTS)[number];
export type TabsSurface = (typeof TABS_SURFACES)[number];
const TABS_INDICATORS = ["fill", "line"] as const;
export type TabsIndicator = (typeof TABS_INDICATORS)[number];
export type TabsShape = (typeof TABS_SHAPES)[number];
export type TabsSize = "14" | "16" | "18";

type TabsItem = {
  label: string;
  id: string;
  icon?: string;
  count?: string;
};

const tabsRecipe = defineRecipe({
  name: "Tabs",
  slug: "tabs",
  reconciliation: {
    signals: ["tabs", "tab-bar", "tabbar", "segmented-tabs"],
  },
  tag: "n-tabs",
  description:
    "Compact tab strip for switching adjacent content panels or views.",
  version: "4.0.0",
  source: "src/components/tabs/tabs.recipe.ts",
  previewCustomElement: true,
  summary:
    "Recipe-backed tab group. Web Component renders native .tab buttons with horizontal / vertical orientation, a filled or transparent surface, optional decorative Material Symbols icons, and one active panel slot, or names a panel outside it with controls; a horizontal strip wider than its line shows a Select with the same choices instead, never a scroll.",
  contentSlots: TABS_CONTENT_SLOTS,
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps System selection paint; brand uses the filled Button primary and inverse foreground pair for the selected tab. surface=transparent uses Brand primary without a fill." },
    {
      name: "slots",
      type: "string",
      default: "",
      description:
        "Space-separated tab content: label, start-icon, start-number, end-number. label is required; omitting slots shows labels only. start-number numbers each tab by its position, for ordered steps, and replaces start-icon.",
    },
    {
      name: "items",
      type: "string",
      default: "Overview,Details,History",
      description: "Comma-separated tab labels.",
    },
    {
      name: "active",
      type: "string",
      default: "overview",
      description: "Active tab id. IDs are normalized from labels.",
    },
    {
      name: "value",
      type: "string",
      default: "",
      description:
        "Optional comma-separated stable tab ids aligned with items.",
    },
    {
      name: "label",
      type: "string",
      default: "Tabs",
      description: "Accessible tablist label.",
    },
    {
      name: "controls",
      type: "string",
      default: "",
      systemIndex: true,
      playgroundControl: false,
      description:
        "ID of the element outside the Tabs that their tabs switch, for content that does not sit in the panel slot. Every tab gets aria-controls with this ID, and the element becomes their tabpanel, named by the selected tab, and a Tab stop (tabindex='0') unless its author set a tabindex. A slotted panel takes precedence.",
    },
    {
      name: "layout",
      type: ["standalone", "grouped"],
      default: "standalone",
      description:
        "Shared Toggle Group frame. standalone separates triggers with a borderless moving Surface State selected background; grouped joins them inside one bordered rail with dividers.",
    },
    {
      name: "surface",
      type: ["filled", "transparent"],
      default: "filled",
      description:
        "filled uses the standard selected fill; transparent keeps every tab unfilled and emphasizes the selected label.",
    },
    {
      name: "indicator",
      type: ["fill", "line"],
      default: "fill",
      description:
        "How the selected tab is marked. fill keeps the selected Surface State fill (standalone) or rail cell (grouped). line draws no fill: the tab group ends in a --border-a20 rail and the selected tab carries a --border-width-2 line in the label color on that rail, the tab-bar form that tells page tabs apart from a Toggle Group. Pairs with surface='transparent'.",
    },
    {
      name: "shape",
      type: ["rectangle", "round"],
      default: "rectangle",
      description:
        "Tab corner shape. In standalone layout, round gives each tab and its moving selection and hover fills a pill shape; in grouped layout, it rounds the rail ends.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16." },
    {
      name: "orientation",
      type: ["horizontal", "vertical"],
      default: "horizontal",
      description:
        "Tablist orientation. Vertical tabs expose aria-orientation and use ArrowUp / ArrowDown.",
    },
    { name: "icon", type: "string", default: "", description: "Comma-separated Material Symbols glyphs aligned with items when slots includes start-icon." },
    {
      name: "counts",
      type: "string",
      default: "",
      description: "Comma-separated compact counts aligned with items, styled like Toggle number marks. With explicit slots, visible only when end-number is selected.",
    },
  ],
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "relations": {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius, round shapes, and joined interior corners retain their own geometry.",
      },
      "frame": {
        "kind": "semantic-token",
        "family": "dimension",
        "progression": "strict",
        "values": { "14": "--dimension-32", "16": "--dimension-40", "18": "--dimension-44" }
      },
      "textTypography": {
        "kind": "typography-style",
        "family": "label",
        "progression": "strict",
        "values": {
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
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10"
        }
      },
      standInSelect: {
        kind: "component-size",
        resolution: "inherit",
        family: "select.size",
        progression: "strict",
        values: { "14": "14", "16": "16", "18": "18" },
        note: "The hidden Select stand-in matches the tabs. An explicit Tabs size passes to it; an omitted one passes nothing, so the stand-in reads the same size context.",
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the tab strip: tab labels, frames, padding, gaps, start numbers, corner radii and the Select stand-in",
      markers: ['.tabs[data-size="{size}"]', '.tab-group[data-size="{size}"]'],
    },
  },
  variants: {
    appearance: ["neutral", "brand"],
    layout: ["standalone", "grouped"],
    surface: ["filled", "transparent"],
    indicator: ["fill", "line"],
    shape: ["rectangle", "round"],
    size: ["14", "16", "18"],
    orientation: ["horizontal", "vertical"],
  },
  defaults: {
    appearance: "neutral",
    slots: "",
    items: "Overview,Details,History",
    active: "overview",
    value: "",
    label: "Tabs",
    controls: "",
    layout: "standalone",
    surface: "filled",
    indicator: "fill",
    shape: "rectangle",
    size: "16",
    orientation: "horizontal",
    icon: "",
    counts: "",
  },
  slots: [
    {
      name: "panel",
      description: "Active panel content rendered inside .tabs__panel, a Tab stop while it shows something. Takes precedence over controls.",
      className: "tabs__panel",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "active", "selected", "disabled"],
  capabilities: {
    motion: { reducedMotion: "instant" },
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["selected", "hover", "active", "disabled"],
        selection: "aria-selected=true marks the selected tab; pointer :active is transient pressing. The selected marker stays on its tab while another tab is hovered or focused.",
      },
    },
    interaction: {
      nativeControl: "button",
      roles: ["tablist", "tab", "tabpanel"],
      keyboard: [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "Enter",
        "Space",
      ],
      event: "tabs-change",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Internal native buttons use role='tab'.",
      "Active tab is marked with aria-selected='true'.",
      "Active panel is associated with the selected tab.",
      "Vertical tablists set aria-orientation='vertical'.",
      "Tab icons are decorative .icon glyphs with aria-hidden='true'; the visible label remains the accessible name.",
      "Tab numbers are aria-hidden: the tablist already announces each tab's position, and the label remains the accessible name.",
      "While a horizontal strip is wider than its line, the tablist is display:none and the Select stand-in (combobox named by the tablist label) is the only control; the panel stays labelled by the selected tab. Focus on a tab moves to the Select trigger when the strip swaps, and back to the selected tab when it returns.",
      "controls names a panel outside the Tabs (WCAG 2.2 1.3.1 and 4.1.2): every tab has aria-controls with its ID, and the element has role='tabpanel' and aria-labelledby with the selected tab's ID, rewritten on every selection. No tab has aria-controls while no element in the Tabs' document or shadow root has that ID. A role, aria-labelledby or aria-label the author set on the element stays.",
      "Every panel the Tabs own is a Tab stop while it is the panel (WCAG 2.2 2.4.3 and 2.1.1, WAI-ARIA APG Tabs): the slotted .tabs__panel while it shows something, a controls element while the Tabs are shown. The Tabs write tabindex='0' and remove only what they wrote; a tabindex the author set, whatever its value, stays, and tabindex='-1' opts out. The focused panel draws the system focus ring inside its edge on keyboard focus (WCAG 2.2 2.4.7), and a sticky Page Header above it keeps it out from under the band (2.4.11).",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      ArrowLeft:
        "Move focus to the previous tab when orientation='horizontal'.",
      ArrowRight: "Move focus to the next tab when orientation='horizontal'.",
      ArrowUp: "Move focus to the previous tab when orientation='vertical'.",
      ArrowDown: "Move focus to the next tab when orientation='vertical'.",
      Home: "Move focus to the first tab.",
      End: "Move focus to the last tab.",
      Enter: "Activate the focused tab.",
      Space: "Activate the focused tab.",
    },
  },
  packageTypes: [
    "TabsChangeDetail",
    "TabsLayout",
    "TabsSurface",
    "TabsShape",
    "TabsSize",
    "TabsOrientation",
  ],
  constraints: [
    "appearance=brand paints enabled selected tabs with --brand-color-primary and --foreground-inverse, including the moving selection marker. surface=transparent retains a transparent background. Disabled tabs, other tabs, and focus retain System treatments.",
    "Standalone tabs use the shared Selection Glide CSS capability: independent hover and selected markers move with --move-300. shape='round' rounds each tab and both marker fills; shape='rectangle' keeps the default corners. The selected Surface State fill stays above hover paint without a border; enabled tabs remain transparent so clicking never hides the travelling marker. Scoped CSS anchors are feature-detected; unsupported browsers retain static selected paint. Grouped tabs keep the joined rail instead of a travelling marker. Selection, ARIA and keyboard behavior remain component responsibilities.",
    "Geometry inputs a composition sets with a token, each defaulting to today's value: on a tab, --tabs-tab-block-size, --tabs-tab-padding-inline, --tabs-tab-padding-block, --tabs-tab-border-radius, --tabs-tab-font-weight and --tabs-tab-line-height; on a line tab bar's row, --tabs-inline-size, --tabs-padding-inline, --tabs-padding-block-start, --tabs-padding-block-end and --tabs-gap; and the selected line's place, --tabs-line-inset-inline (from the tab's edges) and --tabs-line-inset-block-end (below the tab). The Image Block's add popover sets Notion's measured tab row with them: 40 tall, 8 at each end, 28 tall tabs with a 6 corner, 8 before their words and a 14 / 16.8 label at 400 in both themes, the line under the words on the row's hairline. The keyboard ring and the 24 x 24 floor stay.",
    "Use tabs for adjacent views with comparable hierarchy.",
    "A strip never scrolls and never squeezes its tabs. n-tabs renders a hidden Select stand-in (.tabs__stand-in: the same labels and ids, the tablist label as its aria-label, the Tabs size) after a horizontal tablist and keeps every horizontal tab at its own width. While the strip is wider than its line, the element stamps data-overflow on .tabs, the tablist hides and the stand-in shows; choosing in it fires tabs-change like a tab, and its own select-change stays inside. The strip is measured where it would stand, after each render and on the next frame after the host, its parent or the strip resizes, so it holds in a block line, a flex row that hugs its content and a Carousel alike. Vertical tabs render no stand-in. Put n-tabs in a line that may be narrower than the strip (min-inline-size: 0 on a grid or flex item), or the line grows to the strip instead. Class markup has no runtime: its tabs shrink and end their labels with an ellipsis.",
    "Tabs and Toggle Group share control frame, rail, and standalone selection presentation through components/axes/selection-control and selection-group. Tabs retains tablist/tab/tabpanel semantics, active state, panel association, and keyboard behavior.",
    "The selected tab keeps its borderless Surface State selected fill while another tab is hovered or focused. The standalone marker moves only on selection changes; grouped and non-anchor layouts retain a per-tab selected fill. aria-selected='true' marks the selected tab; pointer :active is transient pressing.",
    "A tab group is .tab-group with direct .tab children, a .tab-group--filled | .tab-group--transparent surface modifier (matching .tabs--filled | .tabs--transparent on the .tabs root), data-layout='standalone' | 'grouped', data-shape='rectangle' | 'round', data-size='14' | '16' | '18', and data-orientation='horizontal' | 'vertical'.",
    "surface='filled' keeps the selected Surface State fill and Selection Glide. surface='transparent' keeps tab surfaces transparent and emphasizes the selected label while preserving tab semantics, focus treatment, and keyboard behavior.",
    "indicator='line' (data-indicator on .tabs and .tab-group) is the tab-bar form: the group ends in a 1px --border-a20 rail, the selected tab shows a --border-width-2 line in its label color sitting on that rail, and no selection fill or Selection Glide paints. It belongs where tabs switch pages at the edge of a panel (a Sidebar's tabs region), so page tabs and a Toggle Group never share a shape. Use it with surface='transparent' and horizontal orientation.",
    "Tabs keeps tab and panel IDs unique across instances while preserving value-based IDs when they do not collide.",
    "controls names the element outside the Tabs that their tabs switch, when the content cannot sit in the panel slot: the view under a Page Header's Tabs, a template's scenes. The product still shows the content on tabs-change. Every tab gets aria-controls with the ID, and the element gets role='tabpanel' and aria-labelledby with the selected tab's ID, rewritten on every selection, as the slotted panel is. While the Select stands in for a strip wider than its line, the element stays the tabpanel named by the selected tab, as the slotted panel does.",
    "controls looks the ID up in the Tabs' document or shadow root and follows it: no tab has aria-controls while no element has that ID, the Tabs point at the element once it appears, and they let go when it leaves or its ID changes. An element that holds the Tabs is never taken, since a panel cannot hold its own tabs; the console says so.",
    "The element keeps what its author set. An element that already has a role keeps it: the tabs still point at it with aria-controls, and giving it a fitting role is the author's. An aria-labelledby or aria-label the author set stays, and the Tabs do not name the element then. A tabindex the author set stays too. When the Tabs leave the document, controls changes or empties, or a panel is slotted, the Tabs remove what they wrote, so the element has what it had before.",
    "A panel slot and controls cannot both apply: the slotted panel takes precedence, controls is ignored, and the console says so, as an authored slot takes precedence over a prop elsewhere (Button's start slot over startIcon).",
    "Several Tabs may name one element, such as one Page Header per state of a template, each with its own Tabs. The element follows the Tabs used last among those whose strip is rendered, and while none is rendered (each one under display: none) it has only what it had before. A Tabs re-checks this when its own box appears or goes.",
    "A tab panel is a Tab stop, so Tab from the selected tab reaches the panel before its first control, as WAI-ARIA APG Tabs asks, the same for every panel whatever it holds. The slotted .tabs__panel takes tabindex='0' while it shows something: a panel whose box has no block size (no slotted content, only empty or hidden nodes, or Tabs under display: none) takes none, and its ResizeObserver says when that changes. A controls element takes tabindex='0' with the role and name exactly while it is the Tabs' panel and loses it with them, so a state where no Tabs show leaves no stop without a role or name. While the Select stands in for the tab row, the panel keeps its stop. A tabindex the author set, whatever its value, stays; tabindex='-1' opts out. A tabpanel that takes the keyboard focus draws the system ring inside its edge, as List rows and Table headers do, so its scrolling pane does not clip it; pointer focus draws none.",
    "Class markup has no runtime, so a server that writes the tabs and their panel writes the selection and the association: aria-selected='true' on the selected .tab and 'false' on the others, an id on every .tab, aria-controls with the panel's ID on every .tab, and role='tabpanel', aria-labelledby set to the selected tab's id and tabindex='0' on the panel, rewritten with the selection; the slotted form is <div class='tabs__panel' role='tabpanel' id='…-panel' aria-labelledby='…-tab' tabindex='0'>. A panel that does not belong to the selected tab carries the hidden attribute.",
    "Use layout='grouped' when the tab triggers should read as one connected segmented rail; keep layout='standalone' for independent tab buttons.",
    "Use shape='round' with layout='standalone' to give each tab and its moving selection and hover fills a pill shape, or with layout='grouped' to round the rail ends. Selection colors, dividers, and tab behavior stay the same.",
    "A grouped rail joins its tabs with no gap at every size and draws its outer edge and dividers once, on the tabs themselves: the rail keeps the standalone tab height, labels center between their own lines, the selected fill stops at those lines with a concentric end-cell corner, and a disabled selected tab adds an inner keyline.",
    "Size 14/16/18 coordinates label typography, padding, icons, and internal gaps. Size 16 is the default.",
    "Use orientation='vertical' for vertical tabs; vertical tablists use ArrowUp / ArrowDown for roving focus.",
    "Decorative tab icons render through .icon using registry-backed Material Symbols glyphs. Do not use inline SVG or lucide icons in authored nanaOS markup.",
    "slots controls visible tab content only. label is required and restored when omitted from an explicit selection; start-icon uses icon, start-number shows each tab's one-based position, and end-number uses counts.",
    "start-number marks tabs that are ordered steps of one flow, such as the states of a walkthrough. The number sits in a currentColor ring at the start of the tab, so it follows selected, hover, brand, and disabled label colors. start-icon and start-number share the start edge; the last one listed wins.",
    "The panel insertion slot, tab names, tab ids, selection, orientation, and keyboard behavior are independent of content slots.",
  ],
  events: [
    { name: "tabs-change", detail: "{ active: string }", description: "Fires when the active tab changes." },
  ],
  // The External panel example: the Tabs, then the element they control.
  previewCss:
    ".tabs-external { display: grid; row-gap: var(--spacing-12); max-inline-size: var(--container-600); } .tabs-external__panel { padding: var(--spacing-16); border: var(--border-width-1) solid var(--border-a20); border-radius: var(--border-radius-12); } .tabs-external__panel > p { margin: 0; color: var(--foreground-dim1); }",
  examples: [
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", items: "Overview,Details,History", active: "overview" },
      html: '<div class="tab-group" data-appearance="brand" role="tablist" aria-label="Tabs"><button class="tab" type="button" role="tab" aria-selected="true">Overview</button><button class="tab" type="button" role="tab" aria-selected="false">Details</button></div>',
      webComponentHtml: '<n-tabs appearance="brand" items="Overview,Details,History" active="overview"></n-tabs>',
    },
    {
      "id": "size-14",
      "title": "Size 14",
      "previewLabel": "size=14",
      "group": "Sizes",
      "props": {
        "size": "14"
      },
      "html": "<n-tabs size=\"14\" items=\"Overview,Details,History\"></n-tabs>",
      "webComponentHtml": "<n-tabs size=\"14\" items=\"Overview,Details,History\"></n-tabs>"
    },
    {
      "id": "size-16",
      "title": "Size 16",
      "previewLabel": "size=16",
      "group": "Sizes",
      "props": {
        "size": "16"
      },
      "html": "<n-tabs size=\"16\" items=\"Overview,Details,History\"></n-tabs>",
      "webComponentHtml": "<n-tabs size=\"16\" items=\"Overview,Details,History\"></n-tabs>"
    },
    {
      "id": "size-18",
      "title": "Size 18",
      "previewLabel": "size=18",
      "group": "Sizes",
      "props": {
        "size": "18"
      },
      "html": "<n-tabs size=\"18\" items=\"Overview,Details,History\"></n-tabs>",
      "webComponentHtml": "<n-tabs size=\"18\" items=\"Overview,Details,History\"></n-tabs>"
    },
    {
      id: "slots-icon-count",
      title: "Icons and counts",
      group: "Slots",
      props: { slots: "label start-icon end-number", items: "Preview,Code", active: "preview", icon: "preview,code", counts: "3,8" },
      html: '<div class="tab-group" role="tablist" aria-label="Tabs" aria-orientation="horizontal" data-layout="standalone" data-orientation="horizontal" data-slots="label start-icon end-number"><button class="tab" type="button" role="tab" aria-selected="true"><span class="tab__icon icon" aria-hidden="true">preview</span><span class="tab__label">Preview</span><span class="tab__count" aria-hidden="true">3</span></button><button class="tab" type="button" role="tab" aria-selected="false"><span class="tab__icon icon" aria-hidden="true">code</span><span class="tab__label">Code</span><span class="tab__count" aria-hidden="true">8</span></button></div>',
      webComponentHtml: '<n-tabs slots="label start-icon end-number" items="Preview,Code" active="preview" icon="preview,code" counts="3,8"></n-tabs>',
    },
    {
      id: "slots-start-number",
      title: "Numbered steps",
      previewLabel: "slots=label start-number",
      group: "Slots",
      props: { slots: "label start-number", items: "Monitor,Review,Hand off", active: "monitor", shape: "round", label: "Steps" },
      html: '<div class="tabs" data-layout="standalone" data-shape="round" data-orientation="horizontal" data-slots="label start-number"><div class="tab-group" role="tablist" aria-label="Steps" aria-orientation="horizontal" data-layout="standalone" data-shape="round" data-orientation="horizontal" data-slots="label start-number"><button class="tab" type="button" role="tab" aria-selected="true"><span class="tab__number" aria-hidden="true">1</span><span class="tab__label">Monitor</span></button><button class="tab" type="button" role="tab" aria-selected="false"><span class="tab__number" aria-hidden="true">2</span><span class="tab__label">Review</span></button><button class="tab" type="button" role="tab" aria-selected="false"><span class="tab__number" aria-hidden="true">3</span><span class="tab__label">Hand off</span></button></div></div>',
      webComponentHtml: '<n-tabs slots="label start-number" items="Monitor,Review,Hand off" active="monitor" shape="round" label="Steps"></n-tabs>',
    },
    {
      id: "default",
      title: "Default",
      group: "Tabs",
      props: {
        items: "Overview,Details,History",
        active: "overview",
        size: "16",
      },
      html: '<div class="tabs tabs--filled" data-layout="standalone" data-orientation="horizontal"><div class="tab-group" role="tablist" aria-label="Tabs" aria-orientation="horizontal" data-layout="standalone" data-orientation="horizontal"><button class="tab" type="button" role="tab" id="overview-tab" aria-selected="true" aria-controls="overview-panel">Overview</button><button class="tab" type="button" role="tab" id="details-tab" aria-selected="false">Details</button><button class="tab" type="button" role="tab" id="history-tab" aria-selected="false">History</button></div><div class="tabs__panel" role="tabpanel" id="overview-panel" aria-labelledby="overview-tab" tabindex="0"><span>Overview panel</span></div></div>',
      webComponentHtml:
        '<n-tabs items="Overview,Details,History" active="overview"><span slot="panel">Overview panel</span></n-tabs>',
    },
    {
      id: "surface-transparent",
      title: "Transparent surface",
      previewLabel: "surface=transparent",
      group: "Surface",
      props: {
        items: "GitHub,Clio,Lovable",
        active: "github",
        surface: "transparent",
      },
      html: '<div class="tabs tabs--transparent" data-layout="standalone" data-orientation="horizontal"><div class="tab-group tab-group--transparent" role="tablist" aria-label="Company" aria-orientation="horizontal" data-layout="standalone" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true">GitHub</button><button class="tab" type="button" role="tab" aria-selected="false">Clio</button><button class="tab" type="button" role="tab" aria-selected="false">Lovable</button></div></div>',
      webComponentHtml:
        '<n-tabs surface="transparent" items="GitHub,Clio,Lovable" active="github" label="Company"></n-tabs>',
    },
    {
      id: "indicator-line",
      title: "Line indicator",
      previewLabel: "indicator=line",
      group: "Indicator",
      props: {
        items: "Tune,Notes",
        active: "tune",
        surface: "transparent",
        indicator: "line",
      },
      html: '<div class="tabs tabs--transparent" data-layout="standalone" data-indicator="line" data-orientation="horizontal"><div class="tab-group tab-group--transparent" role="tablist" aria-label="Lab panel" aria-orientation="horizontal" data-layout="standalone" data-indicator="line" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true">Tune</button><button class="tab" type="button" role="tab" aria-selected="false">Notes</button></div></div>',
      webComponentHtml:
        '<n-tabs surface="transparent" indicator="line" items="Tune,Notes" active="tune" label="Lab panel"></n-tabs>',
    },
    {
      id: "indicator-line-tab-bar",
      title: "A tab bar's row at measured sizes",
      previewLabel: "--tabs-* geometry inputs",
      group: "Indicator",
      props: {
        items: "Upload,Link,Library",
        active: "upload",
        indicator: "line",
        size: "14",
      },
      html: '<div style="--tabs-inline-size: var(--container-full); --tabs-padding-block-start: var(--spacing-6); --tabs-padding-block-end: var(--spacing-5); --tabs-padding-inline: var(--spacing-8); --tabs-gap: var(--spacing-0); --tabs-tab-block-size: var(--dimension-28); --tabs-tab-padding-inline: var(--spacing-7); --tabs-tab-padding-block: var(--spacing-0); --tabs-tab-border-radius: var(--border-radius-6); --tabs-tab-font-weight: var(--font-weight-400); --tabs-tab-line-height: var(--line-height-12); --tabs-line-inset-inline: var(--spacing-7); --tabs-line-inset-block-end: var(--spacing-negative-6)"><div class="tabs" data-size="14" data-layout="standalone" data-indicator="line" data-orientation="horizontal"><div class="tab-group" role="tablist" aria-label="Add an image" aria-orientation="horizontal" data-size="14" data-layout="standalone" data-indicator="line" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true">Upload</button><button class="tab" type="button" role="tab" aria-selected="false">Link</button><button class="tab" type="button" role="tab" aria-selected="false">Library</button></div></div></div>',
      webComponentHtml:
        '<n-tabs style="--tabs-inline-size: var(--container-full); --tabs-padding-block-start: var(--spacing-6); --tabs-padding-block-end: var(--spacing-5); --tabs-padding-inline: var(--spacing-8); --tabs-gap: var(--spacing-0); --tabs-tab-block-size: var(--dimension-28); --tabs-tab-padding-inline: var(--spacing-7); --tabs-tab-padding-block: var(--spacing-0); --tabs-tab-border-radius: var(--border-radius-6); --tabs-tab-font-weight: var(--font-weight-400); --tabs-tab-line-height: var(--line-height-12); --tabs-line-inset-inline: var(--spacing-7); --tabs-line-inset-block-end: var(--spacing-negative-6)" size="14" indicator="line" items="Upload,Link,Library" active="upload" label="Add an image"></n-tabs>',
    },
    {
      id: "icons",
      title: "Icons",
      group: "Tabs",
      props: {
        slots: "label start-icon",
        items: "Preview,Code",
        active: "preview",
        icon: "preview,code",
      },
      html: '<div class="tab-group" role="tablist" aria-label="Tabs" aria-orientation="horizontal" data-layout="standalone" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true"><span class="tab__icon icon" aria-hidden="true">preview</span><span class="tab__label">Preview</span></button><button class="tab" type="button" role="tab" aria-selected="false"><span class="tab__icon icon" aria-hidden="true">code</span><span class="tab__label">Code</span></button></div>',
      webComponentHtml:
        '<n-tabs slots="label start-icon" items="Preview,Code" active="preview" icon="preview,code"></n-tabs>',
    },
    {
      id: "grouped",
      title: "Grouped round",
      previewLabel: "layout=grouped, shape=round",
      group: "Layout",
      props: {
        items: "Newest,Oldest,Popularity",
        active: "newest",
        layout: "grouped",
        shape: "round",
        size: "16",
        label: "Content views",
      },
      html: '<div class="tabs" data-layout="grouped" data-shape="round" data-orientation="horizontal"><div class="tab-group" role="tablist" aria-label="Content views" aria-orientation="horizontal" data-layout="grouped" data-shape="round" data-size="16" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true">Newest</button><button class="tab" type="button" role="tab" aria-selected="false">Oldest</button><button class="tab" type="button" role="tab" aria-selected="false">Popularity</button></div></div>',
      webComponentHtml:
        '<n-tabs items="Newest,Oldest,Popularity" active="newest" layout="grouped" shape="round" size="16" label="Content views"></n-tabs>',
    },
    {
      id: "vertical",
      title: "Vertical",
      previewLabel: "orientation=vertical",
      group: "Orientation",
      props: {
        items: "Account,Password,Notifications",
        active: "account",
        orientation: "vertical",
        size: "14",
      },
      html: '<div class="tab-group" role="tablist" aria-label="Account settings" aria-orientation="vertical" data-layout="standalone" data-orientation="vertical"><button class="tab" type="button" role="tab" aria-selected="true">Account</button><button class="tab" type="button" role="tab" aria-selected="false">Password</button><button class="tab" type="button" role="tab" aria-selected="false">Notifications</button></div>',
      webComponentHtml:
        '<n-tabs items="Account,Password,Notifications" active="account" orientation="vertical" label="Account settings"></n-tabs>',
    },
    {
      id: "standalone-round",
      title: "Standalone round",
      previewLabel: "layout=standalone, shape=round",
      group: "Layout",
      props: {
        items: "Newest,Oldest,Popularity",
        active: "newest",
        layout: "standalone",
        shape: "round",
        size: "16",
        label: "Content views",
      },
      html: '<div class="tabs" data-layout="standalone" data-shape="round" data-orientation="horizontal"><div class="tab-group" role="tablist" aria-label="Content views" aria-orientation="horizontal" data-layout="standalone" data-shape="round" data-size="16" data-orientation="horizontal"><button class="tab" type="button" role="tab" aria-selected="true">Newest</button><button class="tab" type="button" role="tab" aria-selected="false">Oldest</button><button class="tab" type="button" role="tab" aria-selected="false">Popularity</button></div></div>',
      webComponentHtml:
        '<n-tabs items="Newest,Oldest,Popularity" active="newest" layout="standalone" shape="round" size="16" label="Content views"></n-tabs>',
    },
    {
      id: "external-panel",
      title: "External panel",
      previewLabel: 'controls="report-panel"',
      group: "Panel",
      props: { items: "Overview,Details,History", active: "overview", label: "Report", controls: "report-panel" },
      html: '<div class="tabs tabs--filled" data-layout="standalone" data-orientation="horizontal"><div class="tab-group tab-group--filled" role="tablist" aria-label="Report" aria-orientation="horizontal" data-layout="standalone" data-orientation="horizontal"><button class="tab" type="button" role="tab" id="report-tabs-overview-tab" aria-selected="true" aria-controls="report-panel">Overview</button><button class="tab" type="button" role="tab" id="report-tabs-details-tab" aria-selected="false" aria-controls="report-panel">Details</button><button class="tab" type="button" role="tab" id="report-tabs-history-tab" aria-selected="false" aria-controls="report-panel">History</button></div></div><div id="report-panel" role="tabpanel" aria-labelledby="report-tabs-overview-tab" tabindex="0"><p>The product shows the selected section here on tabs-change.</p></div>',
      webComponentHtml:
        '<div class="tabs-external"><n-tabs id="report-tabs" items="Overview,Details,History" active="overview" label="Report" controls="report-panel"></n-tabs><div class="tabs-external__panel" id="report-panel"><p class="typography-body-14">The product shows the selected section here on tabs-change. This element sits outside the Tabs; controls makes it their panel, named by the selected tab.</p></div></div>',
    },
  ],
});

export type TabsChangeDetail = {
  active: string;
};

export class NTabs extends NanaosElement {
  static readonly tag = "n-tabs";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  private instancePrefix = "";

  @property() items = "Overview,Details,History";
  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) active = "overview";
  @property() value = "";
  @property() label = "Tabs";
  /** ID of the element outside the Tabs that their tabs switch: their tabpanel and a Tab stop. A slotted panel takes precedence. */
  @property() controls = "";
  @property({ reflect: true }) layout: TabsLayout = "standalone";
  @property({ reflect: true }) surface: TabsSurface = "filled";
  @property({ reflect: true }) indicator: TabsIndicator = "fill";
  @property({ reflect: true }) shape: TabsShape = "rectangle";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: TabsSize;
  @property({ reflect: true }) orientation: TabsOrientation = "horizontal";
  @property() icon = "";
  @property() counts = "";

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.reserveDomIds();
  }

  private reserveDomIds(): void {
    const document = this.host.ownerDocument;
    let reserved = reservedTabDomIds.get(document);
    if (!reserved) {
      reserved = new Set<string>();
      reservedTabDomIds.set(document, reserved);
    }
    const itemIds = this.parsedItems().map(item => item.id);
    const idsForPrefix = (prefix: string) => itemIds.flatMap(id => {
      const base = prefix ? `${prefix}-${id}` : id;
      return [`${base}-tab`, `${base}-panel`];
    });
    const collides = (prefix: string) => idsForPrefix(prefix).some(id => (
      document.getElementById(id) || reserved.has(id)
    ));
    const authoredId = this.host.id.trim();
    if (authoredId && !collides(authoredId)) {
      this.instancePrefix = authoredId;
    } else if (!authoredId && !collides("")) {
      this.instancePrefix = "";
    } else {
      do {
        tabsInstanceSequence += 1;
        this.instancePrefix = `nanaos-tabs-${tabsInstanceSequence}`;
      } while (collides(this.instancePrefix));
    }
    idsForPrefix(this.instancePrefix).forEach(id => reserved.add(id));
  }

  private normalizeOption<T extends string>(
    value: string,
    options: readonly string[],
    fallback: T
  ): T {
    return (options.includes(value) ? value : fallback) as T;
  }

  private normalizedOrientation(): TabsOrientation {
    return this.normalizeOption(this.orientation, TABS_ORIENTATIONS, "horizontal");
  }

  private normalizedLayout(): TabsLayout {
    return this.normalizeOption(this.layout, TABS_LAYOUTS, "standalone");
  }

  private normalizedSurface(): TabsSurface {
    return this.normalizeOption(this.surface, TABS_SURFACES, "filled");
  }
  private normalizedIndicator(): TabsIndicator {
    return this.normalizeOption(this.indicator, TABS_INDICATORS, "fill");
  }

  private normalizedShape(): TabsShape {
    return this.normalizeOption(this.shape, TABS_SHAPES, "rectangle");
  }

  private normalizedSize(): TabsSize | undefined {
    return this.size == null ? undefined : this.normalizeOption(this.size, TABS_SIZES, "16");
  }

  private labels(): string[] {
    return this.items
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private valueNames(): string[] {
    return this.value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private iconNames(): string[] {
    return this.icon
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private countValues(): string[] {
    return this.counts.split(",").map((item) => item.trim());
  }

  private normalizeId(label: string): string {
    return (
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "tab"
    );
  }

  private parsedItems(): TabsItem[] {
    const icons = this.iconNames();
    const values = this.valueNames();
    const counts = this.countValues();
    return this.labels().map((label, index) => ({
      label,
      id: values[index]
        ? this.normalizeId(values[index])
        : this.normalizeId(label),
      icon: icons[index],
      count: counts[index],
    }));
  }

  private activeId(items = this.parsedItems()): string {
    const ids = items.map((item) => item.id);
    return ids.includes(this.active) ? this.active : ids[0] ?? "tab";
  }

  private setActive(next: string): void {
    if (this.active === next) return;
    if (this.controlledPanel) NTabs.promotePanel(this.controlledPanel, this);
    this.active = next;
    this.emit<TabsChangeDetail>("tabs-change", { active: next });
  }

  // The stand-in speaks through tabs-change only, like a tab does.
  private handleStandInChange = (event: CustomEvent<{ value?: string }>): void => {
    event.stopPropagation();
    const next = event.detail?.value;
    if (next && this.parsedItems().some((item) => item.id === next)) this.setActive(next);
  };

  private overflowObserver: ResizeObserver | null = null;
  private observedTargets: Element[] = [];
  private fitFrame = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.observeFit();
      this.scheduleFit();
      // Back in a document: the render looks the controls ID up again.
      if (this.controls) this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.overflowObserver?.disconnect();
    this.overflowObserver = null;
    this.observedTargets = [];
    if (this.fitFrame) this.host.ownerDocument.defaultView?.cancelAnimationFrame(this.fitFrame);
    this.fitFrame = 0;
    this.releaseControlledPanel();
    this.observeControls(null);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.fitTabs();
    this.observeFit();
    this.syncControls();
    this.syncSlottedPanelStop();
  }

  private scheduleFit = (): void => {
    const view = this.host.ownerDocument.defaultView;
    if (this.fitFrame || !view) return;
    // A size change answers on the next frame, so the swap never resizes an
    // observed box inside the observer's own delivery. The host's box coming
    // or going (display: none on an ancestor) also decides which of several
    // Tabs names a shared controls element, and a slotted panel's size
    // whether it shows anything.
    this.fitFrame = view.requestAnimationFrame(() => {
      this.fitFrame = 0;
      this.fitTabs();
      if (this.controlledPanel) NTabs.writePanel(this.controlledPanel);
      this.syncSlottedPanelStop();
    });
  };

  // The slotted panel is a Tab stop while it is the panel and shows something.
  // A panel whose box has no block size renders nothing (no
  // slotted content, only empty or hidden nodes, or Tabs put away under
  // display: none), so it takes no stop; its ResizeObserver says when that
  // changes. A tabindex the author set on .tabs__panel, whatever its value,
  // stays, and only the tabindex the Tabs wrote is removed.
  private slottedPanel: HTMLElement | null = null;
  private slottedPanelTabindex: string | null = null;

  private syncSlottedPanelStop(): void {
    const panel = this.host.querySelector<HTMLElement>(":scope > .tabs > .tabs__panel");
    if (panel !== this.slottedPanel) {
      this.slottedPanel = panel;
      this.slottedPanelTabindex = null;
    }
    if (!panel) return;
    const tabindex = panel.getAttribute("tabindex");
    if (this.slottedPanelTabindex !== null && tabindex !== this.slottedPanelTabindex) this.slottedPanelTabindex = null;
    const shows = panel.getBoundingClientRect().height > 0;
    if (shows && tabindex === null) {
      panel.setAttribute("tabindex", "0");
      this.slottedPanelTabindex = "0";
    } else if (!shows && this.slottedPanelTabindex !== null) {
      panel.removeAttribute("tabindex");
      this.slottedPanelTabindex = null;
    }
  }

  private controlledPanel: Element | null = null;
  private controlsObserver: MutationObserver | null = null;
  private controlsRoot: Node | null = null;
  private warnedControls = new Set<string>();

  private warnControls(key: string, message: string): void {
    if (this.warnedControls.has(key)) return;
    this.warnedControls.add(key);
    console.warn(`[n-tabs] ${message}`);
  }

  private controlsId(): string {
    return (this.controls ?? "").trim();
  }

  // The element controls names in the Tabs' document or shadow root, while no
  // panel is slotted (the slotted panel takes precedence) and the element does
  // not hold the Tabs (a panel cannot hold its own tabs). Read by the render.
  private externalPanel(): Element | null {
    const id = this.controlsId();
    if (!id || !this.host.isConnected || this.hasSlot("panel")) return null;
    const root = this.host.getRootNode() as Document | ShadowRoot;
    const target = typeof root.getElementById === "function" ? root.getElementById(id) : null;
    return target && !target.contains(this.host) ? target : null;
  }

  // After each render: take or let go of the element controls names, and
  // write its role and name.
  private syncControls(): void {
    const id = this.controlsId();
    const slotted = this.hasSlot("panel");
    if (id && slotted) {
      this.warnControls("slot", 'Both a panel slot and "controls" are set; the slotted panel takes precedence and "controls" is ignored.');
    }
    const root = id && !slotted && this.host.isConnected ? this.host.getRootNode() as Document | ShadowRoot : null;
    if (root && typeof root.getElementById === "function" && root.getElementById(id)?.contains(this.host)) {
      this.warnControls(`holder:${id}`, `"controls" names #${id}, which holds the Tabs; a panel cannot hold its own tabs, so "controls" is ignored.`);
    }
    const panel = this.externalPanel();
    if (panel !== this.controlledPanel) {
      this.releaseControlledPanel();
      if (panel) NTabs.claimPanel(panel, this);
      this.controlledPanel = panel;
    }
    if (panel) NTabs.writePanel(panel);
    this.observeControls(root);
  }

  private releaseControlledPanel(): void {
    const panel = this.controlledPanel;
    this.controlledPanel = null;
    if (panel) NTabs.releasePanel(panel, this);
  }

  // The element may appear, leave or change its ID after the Tabs render, so
  // the root is watched while controls is set; a change re-renders, and the
  // render looks the ID up again.
  private observeControls(root: Node | null): void {
    if (root === this.controlsRoot) return;
    this.controlsObserver?.disconnect();
    this.controlsObserver = null;
    this.controlsRoot = root;
    const view = this.host.ownerDocument.defaultView;
    if (!root || !view || typeof view.MutationObserver !== "function") return;
    this.controlsObserver = new view.MutationObserver(() => {
      if (this.externalPanel() !== this.controlledPanel) this.requestUpdate();
    });
    this.controlsObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["id"] });
  }

  // Whether the strip is rendered, as tabs or as the Select standing in for
  // them; display: none on an ancestor puts it away.
  private rendersStrip(): boolean {
    const root = this.host.querySelector<HTMLElement>(":scope > .tabs");
    return Boolean(root && root.getClientRects().length > 0);
  }

  private static claimPanel(panel: Element, tabs: NTabs): void {
    let record = controlledPanels.get(panel);
    if (!record) {
      record = { claimants: [], role: null, labelledby: null, tabindex: null };
      controlledPanels.set(panel, record);
    }
    if (!record.claimants.includes(tabs)) record.claimants.push(tabs);
  }

  private static promotePanel(panel: Element, tabs: NTabs): void {
    const record = controlledPanels.get(panel);
    if (!record?.claimants.includes(tabs)) return;
    record.claimants = [...record.claimants.filter((claimant) => claimant !== tabs), tabs];
  }

  private static releasePanel(panel: Element, tabs: NTabs): void {
    const record = controlledPanels.get(panel);
    if (!record) return;
    record.claimants = record.claimants.filter((claimant) => claimant !== tabs);
    NTabs.writePanel(panel);
    if (!record.claimants.length) controlledPanels.delete(panel);
  }

  // The Tabs used last among those whose strip is rendered make the element
  // their tabpanel, named by their selected tab, and a Tab stop. With none
  // rendered, or none left, the element has only what it had before. A role,
  // aria-labelledby, aria-label or tabindex the author set is never written
  // over, and a value the author changed after the Tabs wrote it becomes the
  // author's.
  private static writePanel(panel: Element): void {
    const record = controlledPanels.get(panel);
    if (!record) return;
    const owner = [...record.claimants].reverse().find((tabs) => tabs.rendersStrip()) ?? null;

    const role = panel.getAttribute("role");
    if (record.role !== null && role !== record.role) record.role = null;
    if (owner && role === null) {
      panel.setAttribute("role", "tabpanel");
      record.role = "tabpanel";
    } else if (!owner && record.role !== null) {
      panel.removeAttribute("role");
      record.role = null;
    }

    const labelledby = panel.getAttribute("aria-labelledby");
    if (record.labelledby !== null && labelledby !== record.labelledby) record.labelledby = null;
    const authoredName = panel.hasAttribute("aria-label") || (labelledby !== null && record.labelledby === null);
    const name = owner && !authoredName ? owner.tabDomId(owner.activeId()) : null;
    if (name) {
      if (labelledby !== name) panel.setAttribute("aria-labelledby", name);
      record.labelledby = name;
    } else if (record.labelledby !== null) {
      panel.removeAttribute("aria-labelledby");
      record.labelledby = null;
    }

    // The panel is a Tab stop while it is the panel (WAI-ARIA APG Tabs: its
    // first content may not be focusable), never in a state where no Tabs
    // show. A tabindex the author set, whatever its value, stays: -1 opts out.
    const tabindex = panel.getAttribute("tabindex");
    if (record.tabindex !== null && tabindex !== record.tabindex) record.tabindex = null;
    if (owner && tabindex === null) {
      panel.setAttribute("tabindex", "0");
      record.tabindex = "0";
    } else if (!owner && record.tabindex !== null) {
      panel.removeAttribute("tabindex");
      record.tabindex = null;
    }
  }

  // The host, its parent line and the strip: the line widens a Select back
  // into tabs, the strip grows when a web font lands.
  private observeFit(): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view || typeof view.ResizeObserver !== "function") return;
    const group = this.host.querySelector(":scope > .tabs > .tab-group");
    const panel = this.host.querySelector(":scope > .tabs > .tabs__panel");
    const targets = [this.host, this.host.parentElement, group, panel].filter((target): target is Element => Boolean(target));
    if (this.overflowObserver && targets.length === this.observedTargets.length
      && targets.every((target, index) => target === this.observedTargets[index])) return;
    this.overflowObserver?.disconnect();
    this.overflowObserver = new view.ResizeObserver(this.scheduleFit);
    targets.forEach((target) => this.overflowObserver?.observe(target));
    this.observedTargets = targets;
  }

  // A horizontal strip wider than its line shows its Select stand-in instead:
  // never a scroll, never squeezed tabs. The strip is measured
  // where it would stand, with the stand-in put away, so the answer holds in a
  // block line, a flex row that hugs its content and a carousel alike.
  private fitTabs(): void {
    const root = this.host.querySelector<HTMLElement>(":scope > .tabs");
    const group = root?.querySelector<HTMLElement>(":scope > .tab-group");
    if (!root || !group) return;
    const standIn = root.querySelector<HTMLElement>(":scope > .tabs__stand-in");
    const was = root.hasAttribute("data-overflow");
    const focused = this.host.ownerDocument.activeElement;
    const hadFocus = Boolean(focused && (was ? standIn : group)?.contains(focused));
    if (was) root.removeAttribute("data-overflow");
    let overflow = false;
    if (standIn) {
      const tabs = [...group.children].filter((child) => child.classList.contains("tab"));
      const boxes = tabs.map((tab) => tab.getBoundingClientRect());
      const span = boxes.length ? Math.max(...boxes.map((box) => box.right)) - Math.min(...boxes.map((box) => box.left)) : 0;
      const style = this.host.ownerDocument.defaultView?.getComputedStyle(group);
      const padding = (parseFloat(style?.paddingInlineStart ?? "") || 0) + (parseFloat(style?.paddingInlineEnd ?? "") || 0);
      overflow = span > 0 && span > group.clientWidth - padding + 0.5;
    }
    if (overflow) root.setAttribute("data-overflow", "");
    if (overflow === was || !hadFocus) return;
    if (overflow) standIn?.querySelector<HTMLElement>(".select__trigger")?.focus();
    else this.focusTab(this.activeId());
  }

  private hasSlot(name: string): boolean {
    return Boolean(this.host.querySelector(`[slot="${name}"]`));
  }

  private tabDomId(id: string): string {
    const base = this.instancePrefix ? `${this.instancePrefix}-${id}` : id;
    return `${base}-tab`;
  }

  private panelDomId(id: string): string {
    const base = this.instancePrefix ? `${this.instancePrefix}-${id}` : id;
    return `${base}-panel`;
  }

  private focusTab(id: string): void {
    this.host.ownerDocument.getElementById(this.tabDomId(id))?.focus();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    const items = this.parsedItems();
    const ids = items.map((item) => item.id);
    if (ids.length === 0) return;

    // Arrow keys move from the focused tab (WAI-ARIA Tabs), which can differ
    // from the selected tab after programmatic focus.
    const focusedTab = (event.target as Element | null)?.closest?.("[role='tab']");
    const focusedId = focusedTab ? ids.find((id) => this.tabDomId(id) === focusedTab.id) : undefined;
    const current = focusedId ?? this.activeId(items);
    const index = Math.max(0, ids.indexOf(current));
    const orientation = this.normalizedOrientation();
    let nextIndex = index;

    if (
      (orientation === "horizontal" && event.key === "ArrowRight") ||
      (orientation === "vertical" && event.key === "ArrowDown")
    ) {
      nextIndex = (index + 1) % ids.length;
    } else if (
      (orientation === "horizontal" && event.key === "ArrowLeft") ||
      (orientation === "vertical" && event.key === "ArrowUp")
    ) {
      nextIndex = (index - 1 + ids.length) % ids.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = ids.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const next = ids[nextIndex];
    this.setActive(next);
    this.focusTab(next);
  };

  render() {
    const items = this.parsedItems();
    const activeId = this.activeId(items);
    const hasPanel = this.hasSlot("panel");
    // Every tab points at an element controls names, only while it exists.
    const controlsId = hasPanel ? undefined : this.externalPanel()?.id;
    const layout = this.normalizedLayout();
    const surface = this.normalizedSurface();
    const indicator = this.normalizedIndicator();
    const shape = this.normalizedShape();
    const size = this.normalizedSize();
    const orientation = this.normalizedOrientation();
    const slots = resolveContentSlots(this.slots, TABS_CONTENT_SLOTS);
    const showIcons = Boolean(slots?.includes("start-icon"));
    const showNumbers = Boolean(slots?.includes("start-number"));
    const showCounts = Boolean(slots?.includes("end-number"));
    const appearance = this.appearance === "brand" ? "brand" : "neutral";
    const dataSlots = ifDefined(slots?.join(" "));
    const tabs = items.map((item, index) => {
      const selected = item.id === activeId;
      return html`<button class="tab" type="button" role="tab" id=${this.tabDomId(item.id)} aria-selected=${String(selected)} aria-controls=${ifDefined(hasPanel ? (selected ? this.panelDomId(item.id) : undefined) : controlsId)} tabindex=${selected ? 0 : -1} @click=${() => this.setActive(item.id)}>${showIcons && item.icon ? html`<span class="tab__icon icon" aria-hidden="true">${item.icon}</span>` : nothing}${showNumbers ? html`<span class="tab__number" aria-hidden="true">${index + 1}</span>` : nothing}<span class="tab__label">${item.label}</span>${showCounts && item.count ? html`<span class="tab__count" aria-hidden="true">${item.count}</span>` : nothing}</button>`;
    });
    const panel = hasPanel
      ? html`<div class="tabs__panel" role="tabpanel" id=${this.panelDomId(activeId)} aria-labelledby=${this.tabDomId(activeId)}>${this.slotted("panel")}</div>`
      : nothing;
    // Hidden until the strip is wider than its line. Same choices,
    // the tablist's name, and the tabs' size; an omitted size passes nothing.
    const standIn = orientation === "horizontal"
      ? html`<n-select class="tabs__stand-in" label="" aria-label=${this.label} size=${ifDefined(size)} options=${JSON.stringify(items.map((item) => ({ label: item.label, value: item.id })))} value=${activeId} @select-change=${this.handleStandInChange}></n-select>`
      : nothing;

    return html`<div class="tabs tabs--${surface}" data-appearance=${appearance} data-layout=${layout} data-indicator=${indicator} data-shape=${shape} data-size=${ifDefined(size)} data-orientation=${orientation} data-slots=${dataSlots}><div class="tab-group tab-group--${surface}" data-appearance=${appearance} role="tablist" aria-label=${this.label} aria-orientation=${orientation} data-layout=${layout} data-indicator=${indicator} data-shape=${shape} data-size=${ifDefined(size)} data-orientation=${orientation} data-slots=${dataSlots} @keydown=${this.handleKeyDown}>${tabs}</div>${standIn}${panel}</div>`;
  }
}
