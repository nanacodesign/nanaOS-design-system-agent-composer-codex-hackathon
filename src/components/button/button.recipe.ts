import { html, nothing, render as renderInto, type PropertyValues, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { ASYNC_STATE_VALUES, normalizeAsyncState, type AsyncState } from "../../capabilities/async-state.mjs";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";
import { defineSurfaceValues } from "../axes/surface";

// A native form's actions. Save and Reset each hold an authored native button
// and wait to hydrate (defer-hydration), so they show what the page gives
// before the script runs: the native button is the control, in the Button's
// paint. The catalog page's Run the script button releases them
// (page-scripts.mjs) and each host takes its button over in place. The build
// reads this top-level const string literal statically.
const BUTTON_NATIVE_FORM = `<form class="button-demo-form" method="get" action="#saved" data-button-demo="native-form"><n-input label="Name"><input type="text" name="name" value="Ada Lovelace" aria-label="Name"></n-input><n-button-group gap="8" label="Form actions"><n-button type="submit" size="14" defer-hydration><button type="submit" name="intent" value="save">Save</button></n-button><n-button type="reset" size="14" surface="outlined" defer-hydration><button type="reset">Reset</button></n-button><n-button type="button" size="14" surface="outlined" data-demo-upgrade><span class="button__label">Run the script</span></n-button></n-button-group></form>`;

const BUTTON_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "end-shortcut", "icon-only"],
  defaults: ["label"],
  exclusive: [["end-icon", "end-shortcut"]],
  standalone: ["icon-only"],
} as const;

const buttonRecipe = defineRecipe({
  name: "Button",
  slug: "button",
  reconciliation: {
    signals: ["button", "btn", "cta"],
  },
  tag: "n-button",
  description:
    "Action and navigation control with native button or anchor semantics, four visual surfaces, and labeled or icon compositions.",
  version: "6.1.0",
  source: "src/components/button/button.recipe.ts",
  summary:
    "Action or navigation control. Web Component renders an internal <button> by default and an <a> when as=\"a\". Static .button class markup remains supported on both elements.",
  props: [
    { name: "kind", type: ["base", "list"], default: "base", description: "base retains ordinary Button styling. list uses the canonical Radio List row surface: full width, body reading size, 10 block and 12 inline inset, target floor 32, size-owned radius 6/8/8, and centered icons. list always uses the transparent surface and rectangle shape while preserving native button or anchor semantics." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System actions; brand uses Brand action colors for filled, outlined, transparent, and link surfaces. Destructive and disabled paint remain System-owned." },
    {
      name: "as",
      type: ["button", "a"],
      default: "button",
      description:
        "Render target. \"button\" emits a native button (action semantics). \"a\" emits an anchor (link semantics) and requires href.",
    },
    {
      name: "size",
      type: ["14", "16", "18"],
      default: "16",
      description: "Typography-anchored size axis. Sizes 14/16/18 use minimum frames 32/40/44 and icon-only glyphs 20/20/24. Labeled icons follow the text size; link retains its unpadded 32px target. An omitted size follows the nearest size context, else 16.",
    },
    {
      name: "compact",
      type: "boolean",
      default: false,
      description:
        "Presence attribute for a dense screen. The type size, icons, gap and corner stay; the frame goes one rung down. Sizes 14/16/18 use minimum frames 28/32/40 in place of 32/40/44, no block padding, and 8/12/16 inside their ends in place of 12/16/20, with or without an icon. An icon-only Button is a 28/32/40 square around the same glyph. A kind=list row is 28 at its least at every size, with no block padding and 8 inside its ends. The press target stays 32: around a 28 frame it reaches 2 past the frame, so stand compact Buttons at least 4 apart. Link has no frame and ignores it.",
    },
    {
      name: "surface",
      type: ["filled", "outlined", "transparent", "link"],
      default: "filled",
      description: "Visual treatment axis. filled, outlined, and transparent support actions or navigation and share one frame and padding: filled paints a fill, outlined an edge, transparent neither at rest, and each paints its state box on hover and press. link is a navigation-only treatment with no frame, the only one that underlines, and requires as=\"a\" with href.",
    },
    {
      name: "destructive",
      type: "boolean",
      default: false,
      description:
        "Presence attribute marking a destructive action (e.g. a delete button). filled maps to the action-danger surface; outlined and transparent tint foreground/border with status-error and show hover and press on the action-danger container planes, a tint of the same red, and a list row draws as a destructive transparent Button. link is navigation-only and cannot be destructive. Same vocabulary as dropdown-menu destructive items; never a status=danger prop or a new status token.",
    },
    {
      name: "shape",
      type: ["rectangle", "round"],
      default: "round",
      description: "Button frame and focus shape: rectangle or round. Round icon-only buttons keep equal width and height and render circular. An omitted shape draws round and writes no shape attribute, the way an omitted size writes none, so a host around the Button can give it the shape of its place (Bulk Actions makes its action Buttons rectangle); a Button given its own shape keeps it.",
    },
    { name: "icon", type: "string", default: "", description: "Material Symbols glyph for the icon-only slot. It does not supply the accessible name." },
    { name: "slots", type: "string", default: "", description: "Visible content: label with optional start-icon and end-icon or end-shortcut, or icon-only by itself. end-icon and end-shortcut share the trailing position, so the later one wins. icon-only uses icon as its glyph and retains the accessible label. A selection with neither label nor icon-only shows the label only." },
    { name: "label", type: "string", default: "", description: "Optional label payload. Authored default content takes precedence; the label remains available to assistive technology when visually hidden by slots." },
    { name: "startIcon", type: "string", default: "", description: "Leading Material Symbols glyph payload for slots=start-icon. Authored slot=start content takes precedence." },
    { name: "endIcon", type: "string", default: "", description: "Trailing Material Symbols glyph payload for slots=end-icon. Authored slot=end content takes precedence." },
    { name: "shortcut", type: "string", default: "", description: "Passive keyboard hint payload for slots=end-shortcut, such as ⌘S. Rendered by the same shortcut Tag as Input, outlined in the label's color on a filled Button, and hidden from assistive technology. The consumer owns the key binding; an empty value shows no hint." },
    {
      name: "type",
      type: ["button", "submit", "reset"],
      default: "button",
      description: "Native button type. Ignored when as=\"a\".",
    },
    {
      name: "href",
      type: "string",
      default: "",
      description: "Required when as=\"a\". Forwarded to the rendered <a>.",
    },
    {
      name: "target",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Where the link opens, forwarded to the rendered <a> (as=\"a\" only): _blank opens it in a new tab. A link that opens a new tab says so in its accessible name or description: pass the product's words in ariaDescription (Opens in a new tab), WCAG 3.2.5, technique G201. Ignored when as=\"button\".",
    },
    {
      name: "rel",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "The linked page's relationship to this one, forwarded to the rendered <a> (as=\"a\" only). With target=\"_blank\" the anchor always carries noopener: Button adds it when rel does not name it, so the page it opens cannot reach this one through window.opener. Ignored when as=\"button\".",
    },
    { name: "state", type: [...ASYNC_STATE_VALUES], default: "default", description: "Shared async state: default permits activation, loading retains normal paint with Spinner, and success uses a green check confirmation. Loading and success preserve focus and block activation. Declare state=default and both labels before starting so all three content widths share one fixed box. Explicit disabled keeps disabled paint." },
    { name: "loadingLabel", type: "string", default: "", description: "Loading text, falling back to the ordinary label. Declare it before changing state so the larger of default, loading, and success content determines one stable box. Icon-only Buttons retain their square geometry and expose this text as their accessible name." },
    { name: "successLabel", type: "string", default: "Done", description: "Visible success confirmation after the public check Icon. Icon-only Buttons expose it as their accessible name. Owners announce a completed operation separately when needed; Button does not create a live region." },
    {
      name: "disabled",
      type: "boolean",
      default: false,
      description:
        "Disables interaction. On as=\"button\" sets the disabled attribute. On as=\"a\" sets aria-disabled=\"true\" and tabindex=\"-1\" (anchors do not support disabled).",
    },
    {
      name: "ariaDescription",
      attribute: "aria-description",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional complete command help forwarded to the native button or anchor as its accessible description.",
    },
    {
      name: "ariaPressed",
      attribute: "aria-pressed",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional app-confirmed true, false, or mixed pressed state forwarded to the rendered native control for composite toggle actions.",
    },
    {
      name: "ariaExpanded",
      attribute: "aria-expanded",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional expanded state forwarded to the rendered native control for composite disclosure actions.",
    },
    {
      name: "ariaHasPopup",
      attribute: "aria-haspopup",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional popup kind (menu, listbox, tree, grid, dialog or true) forwarded to the rendered native control when the Button opens a popup, such as the icon-only trigger of a Dropdown Menu.",
    },
    {
      name: "ariaControls",
      attribute: "aria-controls",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional id reference forwarded to the rendered native control for the region or popup it controls.",
    },
    {
      name: "ariaLabelledby",
      attribute: "aria-labelledby",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional id reference forwarded to the rendered native control for its visible accessible label.",
    },
    {
      name: "ariaDisabled",
      attribute: "aria-disabled",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Optional disabled state forwarded to the rendered native control when a composite control requires aria-disabled alongside native disabled.",
    },
  ],
  variants: {
    kind: ["base", "list"],
    appearance: ["neutral", "brand"],
    size: ["14", "16", "18"],
    surface: ["filled", "outlined", "transparent", "link"],
    shape: ["rectangle", "round"],
    state: [...ASYNC_STATE_VALUES],
  },
  contentSlots: BUTTON_CONTENT_SLOTS,
  sizeRelations: {
  "axis": "size",
  "anchor": "labelTypography",
  "relations": {
    "labelTypography": {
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
      "progression": "nondecreasing",
      "values": {
        "14": "--spacing-4",
        "16": "--spacing-8",
        "18": "--spacing-8"
      },
      "note": "Spacing between the visible label and its leading or trailing icons. Sizes 16 and 18 share spacing-8."
    },
    "frameDimension": {
      "kind": "semantic-token",
      "family": "dimension",
      "progression": "strict",
      "values": {
        "14": "--dimension-32",
        "16": "--dimension-40",
        "18": "--dimension-44"
      },
      "note": "Minimum frame for filled, outlined and transparent surfaces, labeled or icon-only; text zoom can grow it. Link retains an unpadded 32px activation target."
    },
    "iconOnlyDimension": {
      "kind": "semantic-token",
      "family": "dimension",
      "progression": "nondecreasing",
      "values": {
        "14": "--dimension-20",
        "16": "--dimension-20",
        "18": "--dimension-24"
      },
      "note": "Icon-only glyphs share dimension-20 at sizes 14 and 16; size 18 uses dimension-24. Icons beside a visible label retain the label typography scale."
    },
    "blockPadding": {
      "kind": "semantic-token",
      "family": "spacing",
      "progression": "nondecreasing",
      "values": {
        "14": "--spacing-4",
        "16": "--spacing-8",
        "18": "--spacing-8"
      },
      "note": "Sizes 16 and 18 share spacing-8; the minimum frame supplies the remaining vertical space. Icon-only and link surfaces omit this padding."
    },
    "cornerRadius": {
      "kind": "semantic-token",
      "family": "border-radius",
      "progression": "nondecreasing",
      "values": {
        "14": "--border-radius-6",
        "16": "--border-radius-8",
        "18": "--border-radius-8"
      },
      "note": "Button intentionally shares border-radius-8 at sizes 16 and 18."
    },
    compactFrameDimension: {
      kind: "semantic-token",
      family: "dimension",
      progression: "strict",
      values: { "14": "--dimension-28", "16": "--dimension-32", "18": "--dimension-40" },
      note: "The minimum frame of a compact Button, one rung under frameDimension, for filled, outlined and icon-only surfaces. A compact kind=list row is dimension-28 at every size. Around a 28 frame the 32 activation target reaches 2 past the frame.",
    },
    compactInlinePadding: {
      kind: "semantic-token",
      family: "spacing",
      progression: "strict",
      values: { "14": "--spacing-8", "16": "--spacing-12", "18": "--spacing-16" },
      note: "The inline padding of a compact labeled Button at both ends, with or without an icon: one rung under inlinePadding, and the edge an icon takes at that size. compact has no block padding.",
    },
    loadingMarkDimension: {
      kind: "semantic-token",
      family: "dimension",
      progression: "strict",
      values: { "14": "--dimension-14", "16": "--dimension-16", "18": "--dimension-18" },
      note: "The loading Spinner glyph. The Button's size branches paint it in CSS, so the Spinner gets no size from the Button.",
    },
    successMarkDimension: {
      kind: "semantic-token",
      family: "dimension",
      progression: "nondecreasing",
      values: { "14": "--dimension-16", "16": "--dimension-16", "18": "--dimension-20" },
      note: "The success check shares dimension-16 at 14 and 16 and takes dimension-20 at 18. The Button's size branches paint it in CSS, so the Icon gets no size from the Button.",
    }
  },
  "invariants": {
    "activationTarget": "--target-size-32",
    "shortcutTag": "The end-shortcut hint is Tag size 12 at every Button size, so it fits the label line box and never grows the frame. On a filled Button the Tag is outlined: no fill, and its keyline and text take the label's color in every appearance and state. On outlined, transparent and link it keeps the Tag's own contextual fill."
  },
  context: {
    participates: true,
    fallback: "16",
    governs: "the button: label, frame, padding, radius, icons, and the loading and success marks",
    markers: [".button--{size}"],
  },
},
  defaults: {
    kind: "base",
    appearance: "neutral",
    as: "button",
    size: "16",
    surface: "filled",
    shape: "round",
    icon: "",
    type: "button",
    state: "default",
    loadingLabel: "",
    successLabel: "Done",
  },
  playgroundModes: [
    { value: "single", label: "Single" },
    { value: "group", label: "Group" },
  ],
  slots: [
    {
      name: "default",
      description: "Button label and optional icon markup. Plain text labels are supported; use .button__label and .button__icon for structured content. Or one authored native button element holding that content (give a submit or reset button its type): before the script runs, and without it, that button is the control, so it takes the keyboard and submits or resets its form; once the host renders it stays the control, in place.",
      className: "button__label",
      element: "span",
    },
    { name: "start", description: "Leading icon content for the slots composition. Existing direct .button__icon children are routed automatically by their position.", className: "button__icon", element: "span" },
    { name: "end", description: "Trailing icon content for the slots composition. Use the endIcon prop for a glyph payload or this slot for authored markup.", className: "button__icon", element: "span" },
    { name: "icon-only", description: "Optional authored glyph content for slots=icon-only; the icon prop is used when this slot is empty.", className: "button__icon", element: "span" },
  ],
  tokens: {
    foreground: "initial",
    "hover-foreground": "initial",
    "active-foreground": "initial",
    "disabled-foreground": "initial",
    background: "initial",
    "hover-background": "initial",
    "active-background": "initial",
    "disabled-background": "initial",
    "border-color": "initial",
    "hover-border-color": "initial",
    "active-border-color": "initial",
    "disabled-border-color": "initial",
  },
  states: ["default", "hover", "focus-visible", "active", "loading", "success", "disabled"],
  capabilities: {
    motion: { reducedMotion: "instant" },
    interaction: {
      nativeControl: "button",
      focus: ["default", "pulse", "motion-reduce"],
      demos: {
        focus: ["default", "pulse", "motion-reduce"],
      },
    },
  },
  accessibility: {
    ariaRequirements: [
      "as=\"button\" supplies native action semantics. as=\"a\" supplies link semantics; href is required.",
      "surface=\"link\" is navigation-only and therefore requires as=\"a\" with href.",
      "aria-label is required when slots=icon-only and no label content exists.",
      "Loading sets aria-busy. Loading and success retain focus, set aria-disabled, and block pointer, keyboard, submit and navigation activation. Explicit disabled keeps disabled paint; success has no nested live region.",
      "Disabled link surface: set aria-disabled=\"true\" and tabindex=\"-1\" (anchors do not support disabled).",
      "A link that opens a new tab (as=\"a\" with target=\"_blank\") says so before it is followed: put the product's words in ariaDescription (Opens in a new tab) or in its name (WCAG 3.2.5, technique G201). Button adds noopener to its rel.",
      "Icon slots may contain the Icon component with local Google Material Symbols font glyphs.",
      "Prose links remain plain anchors and do not use .button.",
      "Every Button keeps the 32px system target floor. Contexts that require the enhanced 44px activation area must provide that larger target space.",
      "A compact Button whose frame is 28 keeps the 32px target: an empty ::after reaches 2 past the frame, above and below, and past each side of an icon-only square. Stand compact Buttons at least 4 apart so their targets do not overlap.",
    ],
    requiresFocusVisible: true,
    minTargetSize: "{target-size.semantic.32}",
    keyboard: {
      "button.Enter": "activate",
      "button.Space": "activate",
      "link.Enter": "navigate",
    },
  },
  semantics: {
    action: {
      element: "button",
      requiredAttributes: ["type"],
      activation: ["Enter", "Space"],
    },
    link: {
      element: "a",
      requiredAttributes: ["href"],
      activation: ["Enter"],
      disabledPattern: "Use aria-disabled=\"true\" with tabindex=\"-1\"; anchors do not support disabled.",
    },
  },
  constraints: [
    "Typography input a composition sets on the host with a semantic token: --button-font-weight, a labelled Button's weight where it stands in a line of body text (the Bulk Actions bar sets --font-weight-400 so its actions read as the count beside them). Unset, the label style's own 500 stands. A labelled Button's glyphs draw at its label's weight wherever it comes from (the label style, a list row's body style or this input); an icon-only Button's glyph keeps the icon default, weight 300.",
    "Geometry inputs a composition sets on the host or an ancestor with a semantic token: --button-block-size (an icon-only Button's frame height, a labelled Button's height, and a list row's least height), --button-inline-size (an icon-only Button's frame width and a labelled Button's width: the Image Block's Upload file at the panel's full width and Embed image at 300), --button-icon-only-size (an icon-only Button's glyph: the Image Block's toolbar, 16 in a 24 frame), --button-border-radius (a rectangle's corner and a list row's: the Image Block's bar, 10), and for a list row --button-padding-block, --button-padding-inline-start, --button-padding-inline-end, --button-start-icon-size, --button-end-icon-size, --button-gap (between its icon and its label), --button-line-height (its label's line) and --button-list-foreground (the resting ink of a row alone, which a hover and a press still lift; disabled keeps the row surface's). Unset, each keeps its default (the square frame of the size; for a list row --target-size-32, --spacing-10, --spacing-12, the label's size, --spacing-8, the size's line and --foreground-default). The Rich Text Editor sets them for Notion's measured 32 x 28 controls, its 176 x 28 block type row and its page controls, 28 tall with a 14 icon 6 before a 14 / 16.8 label in the dim1 ink; a target stays at least 24 x 24 (WCAG 2.5.8). A list row that opens a menu (aria-haspopup with aria-expanded true) keeps the hover plane while its menu is open.",
    "compact is the dense frame, for a screen where information stands close: the type size stays and the frame goes one rung down (28/32/40, no block padding, 8/12/16 inside its ends; a list row 28 with 8 inside its ends). A composition that needs its Buttons 28 tall sets compact on them, never --button-block-size with a padding input: Top Bar, the Rich Text Editor's page controls and selection menu, and the Image Block's Embed Button do. The geometry inputs stay for what compact does not say: a measured width, a 24 toolbar square, an icon size, a gap.",
    "kind=list shares Radio List row geometry and state paint through row-surface. It renders a full-width transparent rectangular row with body typography, size-owned radius 6/8/8, and native button or anchor semantics. surface and shape remain independent for kind=base. A row written without slots draws its words in the label, so it is the same 32 row. A row in progress draws as every Button does: each state's words stand centred in the room the widest state keeps, the cursor is progress while it loads and the default once it is done, and a done row takes the success fill with the inverse ink. A row takes the Button's colour inputs as a transparent Button does: --button-foreground, --button-hover-foreground and --button-active-foreground for its ink, on its label and its icons, and --button-hover-background and --button-active-background for its planes, the open-menu plane included; unset, the row surface's own stand (the hover ink, a brand row's Brand ink, the state planes). So destructive draws a row as a destructive transparent Button, over a composition's --button-list-foreground. At rest a row stays transparent, and disabled and done keep their System paint.",
    "appearance defaults to neutral. neutral uses System actions; brand uses Brand action colors for filled, outlined, transparent, and link surfaces. Brand outlined/transparent labels and outlines keep their resting primary color through hover and press while the shared state background provides feedback. Brand link feedback uses its text role independently of filled action colors. Destructive and disabled paint remain System-owned.",
    "Shared AsyncState controls default/loading/success. Declare state=default, loadingLabel and successLabel before the first transition to reserve all three content widths. Loading composes n-spinner and keeps normal neutral, Brand or destructive paint; success composes n-icon check with status-success and foreground-inverse. Explicit disabled retains disabled paint. Icon-only Buttons replace their glyph without changing geometry. Keep label stable; the owner announces operation completion.",
    "Must use semantic tokens only — never primitives.",
    "Icon-only actions are represented by Button, not a separate icon-button component.",
    "Use shape=round for rounded labeled buttons and circular icon-only buttons.",
    "surface=link is reserved for navigation rendered as a native anchor. It has no painted container or in-flow padding, while preserving Button's target floor and focus-visible treatment.",
    "Low-emphasis actions use surface=transparent, never surface=link. surface=link with as=button is invalid and throws at runtime.",
    "A transparent Button, labeled or icon-only, has the frame and padding of filled and outlined (frames 32/40/44, 12/16/20 inside its ends) with no fill or edge at rest; hover paints --state-hover-background and press --state-active-background on that frame. It never underlines: the underline is the link surface's. Its box stands on the edge of its place and its label stands in by the padding, as an outlined Button's does; no composition removes the padding or pulls the Button out to put the label on a text edge.",
    "Destructive actions use the destructive presence attribute — never a status=danger prop/axis and never a new status token. filled reuses the action-danger surface tokens; outlined/transparent tint foreground and border with status-error, and show hover and press on --action-danger-container-hover and --action-danger-container-active, a tint of the same red. link cannot be destructive.",
    "Consumer color emphasis uses the documented --button-* override inputs fed by semantic/product semantic tokens. Do not add a tone prop, and include the hover/active siblings when product-specific state colors are required.",
    "Button keeps the 32px system target floor without adding oversized in-flow padding. Contexts that need the enhanced 44px target own that expansion.",
    "An authored native button element as the host's child (n-button holding one button) is the control from the first paint: before the script runs, and without it, it takes the keyboard and submits or resets its form by itself, in the Button's paint and size, which the host carries. On upgrade it is kept in place as the rendered button, so the focus stays on it: the nodes it held become the Button's content (label, and icons by position), its type, disabled state and aria-label become the Button's where the host says nothing, and its name, value and form attributes stay on it. A Button with no native button inside is not a control until its script runs; as=\"a\" adopts nothing.",
    "as=\"a\" requires href; the n-button web component throws in dev when href is missing.",
    "n-button covers both actions (as=\"button\") and navigation (as=\"a\"). Prose anchors remain plain <a> without .button.",
    "Plain text labels must remain visible without requiring consumers to author .button__label markup.",
    "slots is the single content-presence API. Use startIcon/endIcon or named start/end slots for independent leading and trailing glyphs; icon supplies the standalone icon-only glyph.",
    "end-shortcut shows the shortcut payload as a passive key hint after the label, in the same rectangle Tag as the Input shortcut, at Tag size 12 for every Button size. On outlined, transparent and link the Tag keeps its own contextual fill; on filled it is the outlined Tag, with no fill and its keyline and text in the label's color. It is aria-hidden and binds no key: the consumer owns the binding and, when the shortcut should be announced, sets aria-keyshortcuts on its own handler target. It is exclusive with end-icon and never combines with icon-only.",
    "slots=icon-only is the one composition without a visible label, and it uses the square icon-only geometry. A selection with neither label nor icon-only shows the label only. The hidden default label or label prop supplies the accessible name; provide aria-label when no label content exists.",
    "slots=icon-only is a standalone composition: combining it with any other slot throws. Supply icon and a non-empty label, authored default label, or aria-label. No start/end icon is inferred and no glyph name becomes an accessible label.",
  ],
  examples: [
    {
      id: "default",
      title: "Default surface",
      group: "Filled",
      props: { size: "16", surface: "filled", shape: "round", slots: "label" },
      html: "<button class=\"button button--filled button--16 button--round\" type=\"button\"><span class=\"button__label\">Label</span></button>",
      webComponentHtml: "<n-button size=\"16\" surface=\"filled\" shape=\"round\" slots=\"label\"><span class=\"button__label\">Label</span></n-button>",
    },
    {
      id: "filled-icon-start",
      title: "Icon start",
      group: "Filled",
      props: { size: "16", surface: "filled", shape: "rectangle", slots: "label start-icon" },
      html: "<button class=\"button button--filled button--16 button--rectangle button--icon-start\" type=\"button\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_upward</span></span><span class=\"button__label\">Label</span></button>",
      webComponentHtml: "<n-button size=\"16\" surface=\"filled\" shape=\"rectangle\" slots=\"label start-icon\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_upward</span></span><span class=\"button__label\">Label</span></n-button>",
    },
    {
      id: "outlined",
      title: "Outlined",
      group: "Outlined",
      props: { size: "16", surface: "outlined", shape: "rectangle", slots: "label" },
      html: "<button class=\"button button--outlined button--16 button--rectangle\" type=\"button\"><span class=\"button__label\">Label</span></button>",
      webComponentHtml: "<n-button size=\"16\" surface=\"outlined\" shape=\"rectangle\"><span class=\"button__label\">Label</span></n-button>",
    },
    {
      id: "transparent",
      title: "Transparent",
      group: "Transparent",
      props: { size: "16", surface: "transparent", shape: "rectangle", slots: "label end-icon" },
      html: "<button class=\"button button--transparent button--16 button--rectangle button--icon-end\" type=\"button\"><span class=\"button__label\">Transparent action</span><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_forward</span></span></button>",
      webComponentHtml: "<n-button surface=\"transparent\" shape=\"rectangle\" slots=\"label end-icon\"><span class=\"button__label\">Transparent action</span><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_forward</span></span></n-button>",
    },
    {
      id: "compact",
      title: "Compact, beside the default frame",
      group: "Compact",
      props: { size: "14", surface: "outlined", shape: "rectangle", slots: "label", compact: "true" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Compact actions\" data-orientation=\"horizontal\" data-connection=\"standard\" data-gap=\"8\"><button class=\"button button--outlined button--14 button--compact button--rectangle\" type=\"button\"><span class=\"button__label\">Import</span></button><button class=\"button button--outlined button--14 button--compact button--rectangle button--icon-start\" data-slots=\"label start-icon\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">download</span><span class=\"button__label\">Export</span></button><button class=\"button button--transparent button--14 button--compact button--rectangle button--icon-only\" data-slots=\"icon-only\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">more_horiz</span><span class=\"button__label button__label--visually-hidden\">More</span></button><button class=\"button button--filled button--14 button--compact button--rectangle\" type=\"button\"><span class=\"button__label\">Publish</span></button><button class=\"button button--filled button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">Default</span></button></div>",
      webComponentHtml: "<n-button-group gap=\"8\" label=\"Compact actions\"><n-button size=\"14\" compact surface=\"outlined\" shape=\"rectangle\" label=\"Import\"></n-button><n-button size=\"14\" compact surface=\"outlined\" shape=\"rectangle\" slots=\"label start-icon\" start-icon=\"download\" label=\"Export\"></n-button><n-button size=\"14\" compact surface=\"transparent\" shape=\"rectangle\" slots=\"icon-only\" icon=\"more_horiz\" label=\"More\"></n-button><n-button size=\"14\" compact shape=\"rectangle\" label=\"Publish\"></n-button><n-button size=\"14\" shape=\"rectangle\" label=\"Default\"></n-button></n-button-group>",
    },
    {
      id: "compact-sizes",
      title: "Compact at 14, 16 and 18",
      group: "Compact",
      props: { size: "16", surface: "filled", shape: "round", slots: "label", compact: "true" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Compact sizes\" data-orientation=\"horizontal\" data-connection=\"standard\" data-gap=\"8\"><button class=\"button button--filled button--14 button--compact button--round\" type=\"button\"><span class=\"button__label\">Size 14</span></button><button class=\"button button--filled button--16 button--compact button--round\" type=\"button\"><span class=\"button__label\">Size 16</span></button><button class=\"button button--filled button--18 button--compact button--round\" type=\"button\"><span class=\"button__label\">Size 18</span></button></div>",
      webComponentHtml: "<n-button-group gap=\"8\" label=\"Compact sizes\"><n-button size=\"14\" compact label=\"Size 14\"></n-button><n-button size=\"16\" compact label=\"Size 16\"></n-button><n-button size=\"18\" compact label=\"Size 18\"></n-button></n-button-group>",
    },
    {
      id: "icon-only",
      title: "Icon only",
      group: "Icon only",
      props: { size: "16", surface: "transparent", shape: "round", slots: "icon-only" },
      html: "<button class=\"button button--transparent button--16 button--round button--icon-only\" type=\"button\" aria-label=\"Move up\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_upward</span></span></button>",
      webComponentHtml: "<n-button size=\"16\" surface=\"transparent\" shape=\"round\" slots=\"icon-only\" aria-label=\"Move up\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon icon--symbol\">arrow_upward</span></span></n-button>",
    },
    {
      id: "disabled",
      title: "Disabled",
      group: "States",
      props: { size: "16", surface: "filled", shape: "rectangle", slots: "label", disabled: "true" },
      html: "<button class=\"button button--filled button--16 button--rectangle\" type=\"button\" disabled><span class=\"button__label\">Disabled</span></button>",
      webComponentHtml: "<n-button disabled><span class=\"button__label\">Disabled</span></n-button>",
    },
    {
      id: "loading",
      title: "Loading",
      group: "States",
      props: { size: "16", surface: "filled", shape: "rectangle", slots: "label", label: "Save changes", loadingLabel: "Saving changes…", state: "loading" },
      html: '<n-button size="16" surface="filled" shape="rectangle" slots="label" label="Save changes" loading-label="Saving changes…" state="loading"></n-button>',
      webComponentHtml: '<n-button size="16" surface="filled" shape="rectangle" slots="label" label="Save changes" loading-label="Saving changes…" state="loading"></n-button>',
    },
    {
      id: "success",
      title: "Success",
      group: "States",
      props: { size: "16", surface: "filled", shape: "rectangle", slots: "label", label: "Save changes", loadingLabel: "Saving changes…", successLabel: "Done", state: "success" },
      html: '<n-button size="16" surface="filled" shape="rectangle" slots="label" label="Save changes" loading-label="Saving changes…" success-label="Done" state="success"></n-button>',
      webComponentHtml: '<n-button size="16" surface="filled" shape="rectangle" slots="label" label="Save changes" loading-label="Saving changes…" success-label="Done" state="success"></n-button>',
    },
    {
      id: "destructive",
      title: "Destructive",
      group: "Destructive",
      props: { size: "16", surface: "filled", shape: "round", slots: "label", destructive: "true" },
      html: "<button class=\"button button--filled button--16 button--round button--destructive\" type=\"button\"><span class=\"button__label\">Delete button</span></button>",
      webComponentHtml: "<n-button destructive><span class=\"button__label\">Delete button</span></n-button>",
    },
    {
      id: "destructive-outlined",
      title: "Destructive outlined",
      group: "Destructive",
      props: { size: "16", surface: "outlined", shape: "round", slots: "label", destructive: "true" },
      html: "<button class=\"button button--outlined button--16 button--round button--destructive\" type=\"button\"><span class=\"button__label\">Delete button</span></button>",
      webComponentHtml: "<n-button surface=\"outlined\" destructive><span class=\"button__label\">Delete button</span></n-button>",
    },
    {
      id: "semantic-override",
      title: "Brand outlined",
      group: "Appearance",
      props: { appearance: "brand", size: "14", surface: "outlined", shape: "round", slots: "label" },
      html: '<button class="button button--outlined button--14 button--round" data-appearance="brand" type="button"><span class="button__label">Plan your next goal</span></button>',
      webComponentHtml: '<n-button appearance="brand" size="14" surface="outlined" shape="round"><span class="button__label">Plan your next goal</span></n-button>',
    },
    {
      id: "link-default",
      title: "Link surface",
      group: "Link",
      props: { as: "a", size: "16", surface: "link", shape: "rectangle", slots: "label", href: "https://github.com/nanacodesign/nanaOS-agentic-design-system" },
      html: "<a class=\"button button--link button--16 button--rectangle\" href=\"https://github.com/nanacodesign/nanaOS-agentic-design-system\"><span class=\"button__label\">Read the docs</span></a>",
      webComponentHtml: "<n-button as=\"a\" size=\"16\" surface=\"link\" shape=\"rectangle\" href=\"https://github.com/nanacodesign/nanaOS-agentic-design-system\"><span class=\"button__label\">Read the docs</span></n-button>",
    },
    {
      id: "link-new-tab",
      title: "A link that opens a new tab",
      group: "Link",
      props: { as: "a", size: "16", surface: "link", shape: "rectangle", slots: "label", href: "https://github.com/nanacodesign/nanaOS-agentic-design-system", target: "_blank", ariaDescription: "Opens in a new tab" },
      html: "<a class=\"button button--link button--16 button--rectangle\" href=\"https://github.com/nanacodesign/nanaOS-agentic-design-system\" target=\"_blank\" rel=\"noopener\" aria-description=\"Opens in a new tab\"><span class=\"button__label\">Read the docs</span></a>",
      webComponentHtml: "<n-button as=\"a\" size=\"16\" surface=\"link\" shape=\"rectangle\" href=\"https://github.com/nanacodesign/nanaOS-agentic-design-system\" target=\"_blank\" aria-description=\"Opens in a new tab\"><span class=\"button__label\">Read the docs</span></n-button>",
    },
    {
      id: "slots-both-icons",
      title: "Label with both icons",
      group: "Slots",
      props: { slots: "label start-icon end-icon", label: "Continue", startIcon: "add", endIcon: "arrow_forward", size: "16", surface: "filled", shape: "round" },
      html: '<button class="button button--filled button--16 button--round button--icon-both" data-slots="label start-icon end-icon" type="button"><span class="button__icon icon" aria-hidden="true">add</span><span class="button__label">Continue</span><span class="button__icon icon" aria-hidden="true">arrow_forward</span></button>',
      webComponentHtml: '<n-button slots="label start-icon end-icon" label="Continue" start-icon="add" end-icon="arrow_forward"></n-button>',
    },
    {
      id: "slots-end-shortcut",
      title: "Label with a shortcut hint",
      group: "Slots",
      props: { slots: "label end-shortcut", label: "Save", shortcut: "⌘S", size: "16", surface: "filled", shape: "round" },
      html: '<n-button slots="label end-shortcut" label="Save" shortcut="⌘S"></n-button>\n<n-button slots="label end-shortcut" label="Save" shortcut="⌘S" surface="outlined"></n-button>',
      webComponentHtml: '<n-button slots="label end-shortcut" label="Save" shortcut="⌘S"></n-button>\n<n-button slots="label end-shortcut" label="Save" shortcut="⌘S" surface="outlined"></n-button>',
    },
    {
      id: "slots-icon-only",
      title: "Icon with an accessible label",
      group: "Slots",
      props: { slots: "icon-only", label: "Add item", icon: "add", size: "16", surface: "outlined", shape: "round" },
      html: '<button class="button button--outlined button--16 button--round button--icon-only" data-slots="icon-only" type="button"><span class="button__icon icon" aria-hidden="true">add</span><span class="button__label button__label--visually-hidden">Add item</span></button>',
      webComponentHtml: '<n-button slots="icon-only" label="Add item" icon="add" surface="outlined"></n-button>',
    },
    {
      id: "slots-icon-only-aria-label",
      title: "Icon with an explicit accessible name",
      group: "Slots",
      props: { slots: "icon-only", icon: "search", size: "16", surface: "transparent", shape: "round" },
      html: '<button class="button button--transparent button--16 button--round button--icon-only" data-slots="icon-only" type="button" aria-label="Search"><span class="button__icon icon" aria-hidden="true">search</span></button>',
      webComponentHtml: '<n-button slots="icon-only" icon="search" aria-label="Search" surface="transparent"></n-button>',
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand" },
      html: "<n-button appearance=\"brand\">Create project</n-button>",
      webComponentHtml: "<n-button appearance=\"brand\">Create project</n-button>",
    },
    {
      id: "native-form",
      title: "In a native form: an authored native button submits and resets",
      previewLabel: "form method=get",
      group: "Form",
      previewCustomElement: true,
      props: { type: "submit" },
      html: BUTTON_NATIVE_FORM,
      webComponentHtml: BUTTON_NATIVE_FORM,
    },
  ],
});
const BUTTON_SIZES = ["14", "16", "18"];
const BUTTON_SURFACES = defineSurfaceValues(["filled", "outlined", "transparent", "link"]);
const BUTTON_SHAPES = ["rectangle", "round"];
const BUTTON_TYPES = ["button", "submit", "reset"];

const BUTTON_AS = ["button", "a"];

export class NButton extends NanaosElement {
  static readonly tag = "n-button";

  @property({ reflect: true }) kind: "base" | "list" = "base";
  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property({ reflect: true }) as: "button" | "a" = "button";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) surface: (typeof BUTTON_SURFACES)[number] = "filled";
  @property({ type: Boolean, reflect: true }) destructive = false;
  @property({ type: Boolean, reflect: true }) compact = false;
  /** Omitted writes no attribute and draws round, so a host around the Button can set it (Bulk Actions). */
  @property({ reflect: true }) shape?: "rectangle" | "round";
  @property({ reflect: true }) slots?: string;
  @property() label = "";
  @property({ attribute: "start-icon" }) startIcon = "";
  @property({ attribute: "end-icon" }) endIcon = "";
  @property() shortcut = "";
  @property() icon = "";
  @property({ reflect: true }) type: "button" | "submit" | "reset" = "button";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) state?: AsyncState;
  @property({ attribute: "loading-label" }) loadingLabel = "";
  @property({ attribute: "success-label" }) successLabel = "Done";
  @property({ reflect: true }) href?: string;
  /** Where the link opens (as="a"): _blank, a new tab. */
  @property() target?: string;
  /** The linked page's relationship (as="a"); with target _blank it always carries noopener. */
  @property() rel?: string;
  @property({ attribute: "aria-label" }) ariaLabel: string | null = null;
  @property({ attribute: "aria-description" }) ariaDescription: string | null = null;
  @property({ attribute: "aria-pressed" }) ariaPressed: string | null = null;
  @property({ attribute: "aria-expanded" }) ariaExpanded: string | null = null;
  @property({ attribute: "aria-haspopup" }) ariaHasPopup: string | null = null;
  @property({ attribute: "aria-controls" }) ariaControls?: string;
  @property({ attribute: "aria-labelledby" }) ariaLabelledby?: string;
  @property({ attribute: "aria-disabled" }) ariaDisabled: string | null = null;

  private authoredContent: Node[] = [];
  // An authored native button as the host's child: the control before the
  // script runs, kept in place as the rendered button afterwards.
  private authoredButton: HTMLButtonElement | null = null;
  private authoredButtonObserver: MutationObserver | null = null;
  private routedIcons = new Map<HTMLElement, string>();
  private readonly blockAsyncActivation = (event: Event): void => {
    if (this.normalizedState() === "default") return;
    if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    for (const type of ["click", "auxclick", "keydown"]) this.addEventListener(type, this.blockAsyncActivation, true);
    this.observeAuthoredButton();
  }

  override disconnectedCallback(): void {
    for (const type of ["click", "auxclick", "keydown"]) this.removeEventListener(type, this.blockAsyncActivation, true);
    this.authoredButtonObserver?.disconnect();
    this.authoredButtonObserver = null;
    super.disconnectedCallback();
  }

  // The authored native button is found once. What the author wrote on it
  // becomes the Button's where the host says nothing: its type (a native
  // button with no type submits), its disabled state and its aria-label. Its
  // name, value and form attributes stay on it, so it submits as it did.
  private findAuthoredButton(): void {
    if (this.normalizeValue(this.as, BUTTON_AS, "button") !== "button") return;
    const authored = this.authoredSlot().find((node): node is HTMLButtonElement => node instanceof HTMLButtonElement) ?? null;
    if (!authored) return;
    this.authoredButton = authored;
    if (!this.host.hasAttribute("type") && (BUTTON_TYPES as readonly string[]).includes(authored.type)) this.type = authored.type as "button" | "submit" | "reset";
    if (!this.host.hasAttribute("disabled") && authored.disabled) this.disabled = true;
    if (!this.host.hasAttribute("aria-label") && authored.hasAttribute("aria-label")) this.ariaLabel = authored.getAttribute("aria-label");
  }

  // The nodes the authored button holds are the Button's content: the label,
  // and icons by their position. They move to the host and join its authored
  // nodes, so the slots place them as they place a host's own children. This
  // runs before the first render, and again when another renderer rewrote the
  // button's content (React sets textContent for a new label), which removes
  // the markers Lit renders between: the render then starts over around the
  // new nodes.
  private takeAuthoredButtonContent(): void {
    const button = this.authoredButton;
    if (!button) return;
    const root = button as unknown as { _$litPart$?: { startNode: Node | null } };
    if (this.hasUpdated && (!root._$litPart$ || root._$litPart$.startNode?.parentNode === button)) return;
    delete root._$litPart$;
    const nodes = Array.from(button.childNodes).filter((node) => node.nodeType !== Node.COMMENT_NODE);
    button.replaceChildren();
    this.host.prepend(...nodes);
    this.adoptAuthoredNodes(button, nodes);
    this.observeAuthoredButton();
  }

  // Watches the authored button while the host is connected: a rewrite of its
  // content that removed Lit's markers asks for a render, which starts over.
  private observeAuthoredButton(): void {
    const button = this.authoredButton;
    if (!button || this.authoredButtonObserver || typeof MutationObserver !== "function") return;
    const root = button as unknown as { _$litPart$?: { startNode: Node | null } };
    this.authoredButtonObserver = new MutationObserver(() => {
      if (root._$litPart$ && root._$litPart$.startNode?.parentNode !== button) this.requestUpdate();
    });
    this.authoredButtonObserver.observe(button, { childList: true });
  }

  // Writes onto the authored native button what the template writes onto the
  // button it creates. Keep the two in step.
  private syncAuthoredButton(button: HTMLButtonElement, attributes: Record<string, string | undefined>): void {
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined) {
        if (button.hasAttribute(name)) button.removeAttribute(name);
      } else if (button.getAttribute(name) !== value) {
        button.setAttribute(name, value);
      }
    }
    if (button.disabled !== this.disabled) button.disabled = this.disabled;
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) this.findAuthoredButton();
    this.takeAuthoredButtonContent();
    if (!this.hasUpdated) {
      this.authoredContent = snapshotAuthoredChildNodes(this.host).filter((node) => node !== this.authoredButton);
      const labelIndex = this.authoredContent.findIndex((node) =>
        node.nodeType === 3 ? Boolean(node.textContent?.trim()) : node instanceof HTMLElement && !node.matches(".button__icon, .icon, n-icon") && !node.hasAttribute("slot"),
      );
      this.authoredContent.forEach((node, index) => {
        if (!(node instanceof HTMLElement) || node.hasAttribute("slot") || !node.matches(".button__icon, .icon, n-icon")) return;
        const selectedSlots = resolveContentSlots(this.slots, BUTTON_CONTENT_SLOTS);
        const position = selectedSlots?.includes("icon-only")
          ? "icon-only"
          : labelIndex >= 0
            ? (index < labelIndex ? "start" : "end")
            : selectedSlots?.includes("end-icon") ? "end" : "start";
        this.routedIcons.set(node, position);
      });
    }
    // Routed icons carry their slot only while content slots are composed;
    // otherwise they return to the default content in authored order.
    const composed = resolveContentSlots(this.slots, BUTTON_CONTENT_SLOTS) !== null;
    this.routedIcons.forEach((position, node) => {
      if (composed) node.setAttribute("slot", position);
      else node.removeAttribute("slot");
    });
  }

  // A text prop whose attribute was removed is null, and a framework may pass
  // undefined: either is no text (no icon, no shortcut), never an error.
  private text(value: unknown): string {
    return typeof value === "string" ? value : "";
  }

  private hasIcon(position: "start" | "end"): boolean {
    const payload = this.text(position === "start" ? this.startIcon : this.endIcon);
    // Any authored element counts: a product's own mark is often an inline svg,
    // which is an Element but not an HTMLElement.
    return Boolean(payload.trim()) || this.authoredContent.some((node) => node instanceof Element && node.getAttribute("slot") === position);
  }

  private resolvedSlots(): string[] | null {
    const slots = resolveContentSlots(this.slots, BUTTON_CONTENT_SLOTS);
    if (!slots) return null;
    if (slots.includes("icon-only")) return slots;
    // icon-only is the one spelling of an icon without a visible label.
    if (!slots.includes("label")) return [...BUTTON_CONTENT_SLOTS.defaults];
    const available = slots.filter((slot) => slot === "label"
      || (slot === "end-shortcut" ? Boolean(this.text(this.shortcut).trim()) : this.hasIcon(slot === "start-icon" ? "start" : "end")));
    return available.length ? available : ["label"];
  }

  /** Default-slot content (an element or non-blank text) replaces the label fallback. */
  private hasDefaultSlotContent(): boolean {
    return this.slotted().some((node) => node.nodeType === 1 || (node.nodeType === 3 && Boolean(node.textContent?.trim())));
  }

  // Without slots the words still stand in a .button__label, as a composed
  // Button's do, so a list row trims them to its 32 track as it does with
  // slots="label" (nana, 2026-11-24, the row surface review). Only
  // bare text is wrapped, one label per run of text: icons stay beside it in
  // authored order, and content that holds any other element (an authored
  // .button__label, a <strong>, a picture) is drawn as written, so every
  // other Button keeps the boxes it had.
  private renderUnslottedContent(labelContent: string | Node[]): TemplateResult {
    if (!Array.isArray(labelContent)) {
      return this.text(labelContent).trim() ? html`<span class="button__label">${labelContent}</span>` : html`${labelContent}`;
    }
    const isIcon = (node: Node) => node instanceof Element && node.matches(".button__icon, .icon, n-icon");
    if (labelContent.some((node) => node.nodeType === Node.ELEMENT_NODE && !isIcon(node))) return html`${labelContent}`;
    const parts: Array<Node | TemplateResult> = [];
    let run: Node[] = [];
    const closeRun = () => {
      if (run.some((node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()))) parts.push(html`<span class="button__label">${run}</span>`);
      else parts.push(...run);
      run = [];
    };
    for (const node of labelContent) {
      if (!isIcon(node)) {
        run.push(node);
        continue;
      }
      closeRun();
      parts.push(node);
    }
    closeRun();
    return html`${parts}`;
  }

  private renderContent(slots: string[] | null): TemplateResult {
    const labelContent = this.hasDefaultSlotContent() ? this.slotted() : this.label;
    if (!slots) return this.renderUnslottedContent(labelContent);
    const slotOrFallback = (name: string, fallback: string) => {
      const nodes = this.slotted(name);
      return nodes.length ? nodes : html`<span class="icon">${fallback}</span>`;
    };
    const icon = (position: "start" | "end") => html`<span class="button__icon" ?hidden=${!slots.includes(`${position}-icon`)} aria-hidden="true">${slotOrFallback(position, this.text(position === "start" ? this.startIcon : this.endIcon))}</span>`;
    return html`${icon("start")}<span class=${`button__label${slots.includes("label") ? "" : " button__label--visually-hidden"}`}>${labelContent}</span><span class="button__icon" ?hidden=${!slots.includes("icon-only")} aria-hidden="true">${slotOrFallback("icon-only", this.text(this.icon))}</span>${icon("end")}${slots.includes("end-shortcut") ? html`<span class="button__shortcut" aria-hidden="true">${keyed(this.text(this.shortcut), html`<n-tag class="button-shortcut-tag" surface=${this.surface === "filled" && this.kind !== "list" ? "outlined" : "filled"} shape="rectangle" size="12">${this.text(this.shortcut)}</n-tag>`)}</span>` : nothing}`;
  }

  private normalizedState(): AsyncState {
    return normalizeAsyncState(this.state);
  }

  private renderStateContent(content: TemplateResult, slots: string[] | null, state: AsyncState): TemplateResult {
    if (this.state === undefined && !this.loadingLabel && this.successLabel === "Done") return content;
    const iconOnly = Boolean(slots?.includes("icon-only"));
    const ordinaryLabel = this.label || this.authoredSlot().filter((node) => !(node instanceof Element && node.matches(".button__icon, .icon, n-icon"))).map((node) => node.textContent ?? "").join(" ").trim();
    const labelClass = iconOnly ? "button__label--visually-hidden" : "button__label";
    // The spinner and check take their per size dimensions from the Button's
    // size branches in CSS, so an omitted size follows the context too.
    return html`<span class="button__content"><span class="button__rest" aria-hidden=${ifDefined(state !== "default" ? "true" : undefined)}>${content}</span><span class="button__loading" aria-hidden=${ifDefined(state !== "loading" ? "true" : undefined)}><n-spinner aria-hidden="true" data-motion-preference=${ifDefined(state === "loading" ? undefined : "none")}></n-spinner><span class=${labelClass}>${this.loadingLabel || ordinaryLabel}</span></span><span class="button__success" aria-hidden=${ifDefined(state !== "success" ? "true" : undefined)}><n-icon icon="check" decorative></n-icon><span class=${labelClass}>${this.successLabel}</span></span></span>`;
  }

  // A link's rel: the author's words, with noopener added when the link opens
  // a new tab, so the page it opens cannot reach this one (window.opener).
  private linkRel(target: string | undefined): string | undefined {
    const words = this.text(this.rel).split(/\s+/).filter(Boolean);
    if (target === "_blank" && !words.includes("noopener")) words.push("noopener");
    return words.length ? words.join(" ") : undefined;
  }

  private normalizeValue(value: string, options: readonly string[], fallback: string): string {
    return options.includes(value) ? value : fallback;
  }

  private normalizeSurface(value: string): string {
    return this.normalizeValue(value, BUTTON_SURFACES, "filled");
  }

  private classes(surface = this.normalizeSurface(this.surface), slots: string[] | null = null, kind = "base"): string {
    const size = this.size == null ? undefined : this.normalizeValue(this.size, BUTTON_SIZES, "16");
    const shape = kind === "list" ? "rectangle" : this.normalizeValue(this.shape ?? "round", BUTTON_SHAPES, "round");
    let iconPlacement = "none";
    if (slots?.includes("icon-only")) iconPlacement = "only";
    else if (slots) {
      // The shortcut hint is a trailing mark: it takes the end-icon edge padding.
      const end = slots.includes("end-icon") || slots.includes("end-shortcut");
      if (slots.includes("start-icon") && end) iconPlacement = "both";
      else if (slots.includes("start-icon")) iconPlacement = "start";
      else if (end) iconPlacement = "end";
    }
    // An omitted size writes no size class: the control reads --size-context, else 16.
    const classes = ["button", `button--${surface}`];
    if (size !== undefined) classes.push(`button--${size}`);

    if (this.destructive) classes.push("button--destructive");
    if (this.compact) classes.push("button--compact");

    classes.push(`button--${shape}`);
    if (iconPlacement === "start" || iconPlacement === "end" || iconPlacement === "both") classes.push(`button--icon-${iconPlacement}`);
    if (iconPlacement === "only") classes.push("button--icon-only");
    for (const state of ["is-hover", "is-focus", "is-active"]) {
      if (this.host?.classList.contains(state)) classes.push(state);
    }

    return classes.join(" ");
  }

  render() {
    const kind = this.normalizeValue(this.kind, ["base", "list"], "base");
    const as = this.normalizeValue(this.as, BUTTON_AS, "button") as "button" | "a";
    const surface = kind === "list" ? "transparent" : this.normalizeSurface(this.surface);
    const slots = this.resolvedSlots();
    const state = this.normalizedState();
    const busy = state === "loading";
    const complete = state === "success";
    const blocked = state !== "default";
    const content = this.renderStateContent(this.renderContent(slots), slots, state);
    const unavailable = this.disabled || this.ariaDisabled === "true";
    const ariaLabel = this.ariaLabel || (blocked && slots?.includes("icon-only") ? complete ? this.successLabel : this.loadingLabel || this.label || undefined : undefined);
    if (surface === "link" && as !== "a") {
      throw new Error('n-button surface="link" requires as="a" and href. Use surface="transparent" for low-emphasis actions.');
    }
    if (surface === "link" && this.destructive) {
      throw new Error('n-button surface="link" cannot be destructive. Destructive controls are actions, not navigation.');
    }
    if (as === "a") {
      if (!this.href) {
        throw new Error("n-button[as=\"a\"] requires href.");
      }
      const target = this.text(this.target).trim() || undefined;
      return html`<a class=${this.classes(surface, slots, kind)} data-kind=${kind} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-slots=${ifDefined(slots?.join(" "))} href=${ifDefined(blocked ? undefined : this.href)} target=${ifDefined(target)} rel=${ifDefined(this.linkRel(target))} role=${ifDefined(blocked ? "link" : undefined)} data-state=${state} data-loading=${ifDefined(busy ? "" : undefined)} data-success=${ifDefined(complete ? "" : undefined)} data-disabled=${ifDefined(unavailable ? "" : undefined)} aria-busy=${ifDefined(busy ? "true" : undefined)} aria-label=${ifDefined(ariaLabel)} aria-description=${ifDefined(this.ariaDescription || undefined)} aria-disabled=${ifDefined(blocked || this.disabled ? "true" : this.ariaDisabled || undefined)} aria-pressed=${ifDefined(this.ariaPressed || undefined)} aria-haspopup=${ifDefined(this.ariaHasPopup || undefined)} aria-expanded=${ifDefined(this.ariaExpanded || undefined)} aria-controls=${ifDefined(this.ariaControls || undefined)} aria-labelledby=${ifDefined(this.ariaLabelledby || undefined)} tabindex=${ifDefined(this.disabled ? "-1" : blocked ? "0" : undefined)}>${content}</a>`;
    }
    const type = this.normalizeValue(this.type, BUTTON_TYPES, "button") as "button" | "submit" | "reset";
    if (this.authoredButton) {
      // The authored native button stays the control, in its place: the same
      // attributes the template below writes, and the content rendered inside it.
      this.syncAuthoredButton(this.authoredButton, {
        class: this.classes(surface, slots, kind),
        "data-kind": kind,
        "data-appearance": this.appearance === "brand" ? "brand" : "neutral",
        "data-slots": slots?.join(" "),
        type: blocked ? "button" : type,
        "data-state": state,
        "data-loading": busy ? "" : undefined,
        "data-success": complete ? "" : undefined,
        "data-disabled": unavailable ? "" : undefined,
        "aria-busy": busy ? "true" : undefined,
        "aria-label": ariaLabel || undefined,
        "aria-description": this.ariaDescription || undefined,
        "aria-disabled": blocked ? "true" : this.ariaDisabled || undefined,
        "aria-pressed": this.ariaPressed || undefined,
        "aria-haspopup": this.ariaHasPopup || undefined,
        "aria-expanded": this.ariaExpanded || undefined,
        "aria-controls": this.ariaControls || undefined,
        "aria-labelledby": this.ariaLabelledby || undefined,
      });
      renderInto(content, this.authoredButton, { host: this });
      // The button stays where the author put it, a child of the host: the
      // template places nothing, because moving a focused element blurs it.
      return nothing;
    }
    return html`<button class=${this.classes(surface, slots, kind)} data-kind=${kind} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-slots=${ifDefined(slots?.join(" "))} type=${blocked ? "button" : type} data-state=${state} data-loading=${ifDefined(busy ? "" : undefined)} data-success=${ifDefined(complete ? "" : undefined)} data-disabled=${ifDefined(unavailable ? "" : undefined)} aria-busy=${ifDefined(busy ? "true" : undefined)} ?disabled=${this.disabled} aria-label=${ifDefined(ariaLabel)} aria-description=${ifDefined(this.ariaDescription || undefined)} aria-disabled=${ifDefined(blocked ? "true" : this.ariaDisabled || undefined)} aria-pressed=${ifDefined(this.ariaPressed || undefined)} aria-haspopup=${ifDefined(this.ariaHasPopup || undefined)} aria-expanded=${ifDefined(this.ariaExpanded || undefined)} aria-controls=${ifDefined(this.ariaControls || undefined)} aria-labelledby=${ifDefined(this.ariaLabelledby || undefined)}>${content}</button>`;
  }
}
