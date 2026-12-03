import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { animateTransition, type TransitionHandle } from "../../capabilities/motion/transitions/index.mjs";
import { syncPanelDimension, clearPanelDimension } from "../../capabilities/motion/panel-dimension";

const SLIDER_HANDLES = ["inset", "bar", "dot"] as const;
const SLIDER_SIZES = ["14", "16", "18"] as const;
// Material 3 Expressive track heights, XS to XL; auto follows size (16, 24, 40).
const SLIDER_TRACK_SIZES = ["auto", "16", "24", "40", "56", "96"] as const;
const SLIDER_MARKS = ["none", "steps"] as const;
const SLIDER_VALUE_POSITIONS = ["center", "end", "thumb"] as const;
const SLIDER_VALUE_INDICATOR_SURFACES = ["transparent", "filled", "outlined"] as const;
const SLIDER_VALUE_INDICATOR_VISIBILITIES = ["always", "active", "never"] as const;
const ICON_TRACK_SIZES = new Set<string>(["40", "56", "96"]);

export type SliderHandle = (typeof SLIDER_HANDLES)[number];
export type SliderSize = (typeof SLIDER_SIZES)[number];
export type SliderTrackSize = (typeof SLIDER_TRACK_SIZES)[number];
export type SliderMarks = (typeof SLIDER_MARKS)[number];
export type SliderValuePosition = (typeof SLIDER_VALUE_POSITIONS)[number];
export type SliderValueIndicatorSurface = (typeof SLIDER_VALUE_INDICATOR_SURFACES)[number];
export type SliderValueIndicatorVisibility = (typeof SLIDER_VALUE_INDICATOR_VISIBILITIES)[number];

export type SliderThumb = "start" | "end";

/** With range, the moved thumb and both values after the change are also set. */
export type SliderChangeDetail = {
  value: number;
  previousValue: number;
  thumb?: SliderThumb;
  valueStart?: number;
  valueEnd?: number;
};

export type SliderCommitDetail = {
  value: number;
  /** Value when the press or key interaction started. */
  previousValue: number;
  thumb?: SliderThumb;
  valueStart?: number;
  valueEnd?: number;
};

type SliderValueDisplay = {
  text: string | null;
  sizingKey: string;
  content: HTMLElement | null;
  motion: TransitionHandle | null;
};

// Travel before a press becomes a drag. A shorter press is a tap, so it keeps
// the settle glide instead of following the pointer (MUI and Ionic precedent).
const DRAG_THRESHOLD = 3;
// Step marks stay readable dots; denser ranges render no marks. The same bound
// decides which ranges are stepped: they snap magnetically while dragging and
// reveal the whole changed value, while continuous ranges follow 1:1 and tick in place.
const MAX_MARKS = 25;
const EFFORT_EXAMPLE_LABELS = "['Low','Medium','High','Extra high','Max','Ultra']";
// Literal JSON keeps the detached fixture declarative; copied HTML keeps its input handler.
const EFFORT_PREVIEW_LABELS = '["Low","Medium","High","Extra high","Max","Ultra"]';

const sliderRecipe = defineRecipe({
  name: "Slider",
  slug: "slider",
  reconciliation: {
    signals: ["slider", "range", "range-slider", "input-range"],
  },
  tag: "n-slider",
  description: "Pick one value, or a start and an end value, from a continuous or stepped range by dragging a thumb along a track.",
  version: "1.0.0",
  source: "src/components/slider/slider.recipe.ts",
  summary:
    "Slider with three handles, with one thumb or, with range, a start and an end thumb: inset rides a white knob inside one filled pill track; bar stands a slim handle, taller than the track, in a gap between the active and inactive track pieces, after the Material 3 Expressive slider; dot rides a round thumb over a thin track inside a state layer, after the Material 3 slider before Expressive. trackSize sets the inset and bar track height to a Material 3 Expressive size, 16 to 96. All offer optional step marks, a magnetic snap on stepped ranges, a settle glide, and one value indicator: plain text, a filled Material pill or bubble, or an outlined pill. It is always shown by default in the header (at the end of the label row, centered above the track, or above the thumb, revealing the changed value as one phrase on stepped ranges), and can instead appear only while the thumb is used, riding above it. The bar handle from track size 40 can inset an icon in the track, and slotted start and end content names the ends of the range. With range the active track runs between the two thumbs with every handle: the bar handle keeps an inactive piece at both ends, and the dot handle rings the thumb on top when the two meet.",
  props: [
    { name: "handle", type: ["inset", "bar", "dot"], default: "bar", description: "The shape of what you drag. inset rides a round white knob inside one filled pill track; the knob fills the track height and stretches while pressed. bar stands a slim handle, taller than the track, in a gap between the active and inactive track pieces, after the Material 3 Expressive slider; the bar narrows while pressed, and with marks=steps a dot marks the inactive end. dot rides a round thumb over a thin track inside a state layer that shows on hover, focus, and press, after the Material 3 slider before Expressive (material-web md-slider)." },
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "The filled track and, with the Material handles, the handle or thumb, its state layer, and the thumb value bubble read the --action-primary family. neutral sets that family to the System primary, brand to the Brand primary. The knob, marks, focus, and disabled paint remain System-owned." },
    { name: "label", type: "string", default: "Volume", description: "Visible label at the start of the header, in foreground-dim1 beside the value. Leave it blank inside Field, which then names the control." },
    { name: "showLabel", type: "boolean", default: false, description: "Shows the label visibly at the start of the header. Off by default: the label stays visually hidden and still names the slider." },
    { name: "showValueIndicator", type: ["always", "active", "never"], default: "always", description: "When the value indicator shows the current value; with range it reads start–end. always, the default, keeps it in the header, where valuePosition places it; on a stepped range the whole changed value rises together. active shows it only while the thumb is pressed, dragged, or keyboard-focused (handle=dot also on hover), riding above the thumb and hidden on release, as the Material 3 value indicator does. never hides it. valueIndicatorSurface paints it. It repeats the accessible value, so screen readers skip it." },
    { name: "valueIndicatorSurface", type: ["transparent", "filled", "outlined"], default: "transparent", description: "How the value indicator is painted, the same whether it is always shown or shown while the thumb is used. transparent is text in foreground-dim1, matching the start and end slots; filled is the Material value indicator, an inverse-surface pill for handle=inset and handle=bar and a bubble in the thumb color with a pointer for handle=dot; outlined is the same pill with a hairline border and default ink." },
    { name: "valuePosition", type: ["center", "end", "thumb"], default: "thumb", description: "Where the always-shown value indicator sits. center emphasizes it centered above the track in body text with medium emphasis; end puts it at the end of the label row in body text; thumb rides it above the thumb in its own row, kept inside the slider's edges." },
    { name: "valueText", type: "string", default: "", description: "Readable text for the current value, such as Medium for a stepped effort level. It is shown as the value and announced as aria-valuetext. Blank shows and announces the number. It applies to the single value; a range shows and announces its numbers." },
    { name: "value", type: "string", default: "50", description: "Current value. It is clamped to min and max and snapped to the nearest step. Ignored with range." },
    { name: "range", type: "boolean", default: false, description: "Shows a start and an end thumb that pick a range instead of one value, with every handle. The active track runs between the thumbs, each thumb wraps its own native range input, the start never passes the end, and slider-change and slider-commit also carry thumb, valueStart, and valueEnd." },
    { name: "valueStart", type: "string", default: "25", description: "range only: the start thumb's value. It is clamped to min and max, snapped to the nearest step, and held at or below valueEnd." },
    { name: "valueEnd", type: "string", default: "75", description: "range only: the end thumb's value. It is clamped to min and max and snapped to the nearest step." },
    { name: "labelStart", type: "string", default: "Start", description: "range only: names the start thumb after the label for assistive technology (Price Start), such as Minimum. It is never shown." },
    { name: "labelEnd", type: "string", default: "End", description: "range only: names the end thumb after the label for assistive technology (Price End), such as Maximum. It is never shown." },
    { name: "min", type: "string", default: "0", description: "Lowest value." },
    { name: "max", type: "string", default: "100", description: "Highest value." },
    { name: "step", type: "string", default: "1", description: "Distance between selectable values." },
    { name: "marks", type: ["none", "steps"], default: "steps", description: "none shows the track alone; steps shows a dot at every selectable value, up to 25 dots." },
    { name: "icon", type: "string", default: "", description: "handle=bar from track size 40 with a single value only: a Material Symbols glyph inset at the start of the track that never moves; the handle passes over it (M3 inset icon: 24 at 40 and 56, 32 at 96). It is decorative and never names the slider. Track size 16 and 24, handle=inset, handle=dot, and range render no icon." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Text size of the label, the value indicator, and the start and end content; trackSize auto follows it. An omitted size follows the nearest size context, else 16." },
    { name: "trackSize", type: ["auto", "16", "24", "40", "56", "96"], default: "16", description: "Track height of the inset and bar handles, after the Material 3 Expressive sizes XS to XL; the handle height, the outer corner, and the inset icon follow it. auto follows the resolved size (an omitted size reads the nearest size context): 16 at size 14, 24 at 16, 40 at 18. handle=dot keeps its one Material geometry." },
    { name: "disabled", type: "boolean", default: false, playgroundControl: false, description: "Disable user interaction." },
    { name: "readOnly", type: "boolean", default: false, playgroundControl: false, description: "Prevent user changes while keeping the value focusable and readable." },
    { name: "name", type: "string", default: "", description: "Native form field name for the range input; with range, the fallback for nameStart and nameEnd." },
    { name: "nameStart", type: "string", default: "", description: "range only: form field name of the start thumb's range input. Blank falls back to name." },
    { name: "nameEnd", type: "string", default: "", description: "range only: form field name of the end thumb's range input. Blank falls back to nameStart, then name." },
    { name: "form", type: "string", default: "", description: "Optional owner form id for the range input." },
  ],
  sizeRelations: {
    axis: "size",
    anchor: "labelTypography",
    relations: {
      labelTypography: { kind: "typography-style", family: "body", progression: "strict", values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" } },
      autoTrackSize: { kind: "semantic-token", family: "dimension", progression: "strict", values: { "14": "--dimension-16", "16": "--dimension-24", "18": "--dimension-40" }, note: "trackSize=auto: the knob and handle track height follows size with the Material 3 Expressive XS, S, and M tracks. An explicit trackSize (16, 24, 40, 56, 96) replaces it at any size: handle=inset then rests its thumb at the track height and stretches it to --dimension-20/28/48/64/108 while pressed; handle=bar stands its handle --dimension-44/44/52/68/108 tall with outer corners --border-radius-8/8/12/16/28 and an inset icon of --dimension-24/24/32 from 40. handle=dot ignores it." },
      thumbTrackSize: { kind: "semantic-token", family: "dimension", progression: "nondecreasing", values: { "14": "--dimension-4", "16": "--dimension-4", "18": "--dimension-4" }, note: "handle=dot: track height, one geometry at every size and track size as the Material 3 slider before Expressive has one (material-web md-slider): a --dimension-20 thumb inside a --dimension-40 state layer that sets the control's block size, --dimension-2 ticks, and the --dimension-28 value indicator bubble." },
      valueIndicatorSize: { kind: "semantic-token", family: "dimension", progression: "nondecreasing", values: { "14": "--dimension-44", "16": "--dimension-44", "18": "--dimension-44" }, note: "handle=inset and handle=bar with valueIndicatorSurface filled or outlined: the value indicator pill (M3 Expressive label container 44 dp tall, at least --dimension-48 wide, --spacing-16 inline padding) in the size's body text; handle=dot uses the --dimension-28 bubble with --spacing-4 padding and a --dimension-14 pointer in label-12 instead. transparent is bare text." },
      edgeTypography: { kind: "typography-style", family: "body", progression: "strict", values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" }, note: "Slotted start and end content beside the track reads in the size's body text in --foreground-dim1 with tabular numerals, --spacing-12 from the track at every size." },
      headerGap: { kind: "semantic-token", family: "spacing", progression: "nondecreasing", values: { "14": "--spacing-14", "16": "--spacing-14", "18": "--spacing-14" }, note: "The component-owned header-to-control boundary stays spacing-14 at every size and value position. With valuePosition thumb it also separates the label row from the value row." },
      centerValueTypography: { kind: "typography-style", family: "body", progression: "strict", values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" }, note: "The value with valuePosition center matches the body-text label size and leading, with medium-weight emphasis (500), --foreground-dim1, and tabular numerals." },
      centerValueGap: { kind: "semantic-token", family: "spacing", progression: "nondecreasing", values: { "14": "--spacing-14", "16": "--spacing-14", "18": "--spacing-14" }, note: "A shown centered value keeps the same spacing-14 boundary as the label. Like headerGap it is measured to the control's minimum 32px activation target; the size-14 track sits inside that target." },
    },
    invariants: { activationTarget: "--target-size-32", markSize: "--dimension-6", handleMarkSize: "--dimension-4", thumbMarkSize: "--dimension-2" },
    context: { participates: true, fallback: "16", governs: "the slider: label, value indicator and edge text, and the auto track size", markers: ['.slider[data-size="{size}"]'] },
  },
  previewCss: `
[data-playground-id="slider-playground"] .playground__viewport,
[data-playground-id="slider-playground"] .playground__stage {
  grid-template-columns: minmax(var(--dimension-0), 1fr);
}
[data-playground-id="slider-playground"] .playground__stage {
  min-inline-size: var(--dimension-0);
}
[data-playground-id="slider-playground"] .playground__preview.recipe-playground-preview {
  inline-size: var(--container-400);
  max-inline-size: 100%;
  margin-block: var(--spacing-32);
}
.preview-table {
  overflow: visible;
}
  `,
  variants: {
    handle: ["inset", "bar", "dot"],
    appearance: ["neutral", "brand"],
    marks: ["none", "steps"],
    size: ["14", "16", "18"],
    trackSize: ["auto", "16", "24", "40", "56", "96"],
    valuePosition: ["center", "end", "thumb"],
    valueIndicatorSurface: ["transparent", "filled", "outlined"],
    showValueIndicator: ["always", "active", "never"],
  },
  defaults: {
    handle: "bar",
    appearance: "neutral",
    label: "Volume",
    showLabel: false,
    showValueIndicator: "always",
    valueIndicatorSurface: "transparent",
    valuePosition: "thumb",
    valueText: "",
    value: "50",
    range: false,
    valueStart: "25",
    valueEnd: "75",
    labelStart: "Start",
    labelEnd: "End",
    min: "0",
    max: "100",
    step: "1",
    marks: "steps",
    icon: "",
    size: "16",
    trackSize: "16",
    disabled: false,
    readOnly: false,
    name: "",
    nameStart: "",
    nameEnd: "",
    form: "",
  },
  // The start and end slots place the range's units beside the track: 0 and
  // 100 on the linear sample, Low and Ultra on the steps effort dial.
  playgroundSlots: {
    values: ["start", "end"],
    defaults: ["start", "end"],
    allowEmpty: true,
  },
  // The optional add-ons share one option Checkbox Field Set closing
  // Configuration, each checking one canonical literal (label is showLabel, range checks range). The inset icon renders
  // only with handle=bar from track size 40, so checking it moves both there.
  playgroundOptions: [
    { prop: "showLabel", value: "true", label: "label" },
    { prop: "range", value: "true", label: "range" },
    { prop: "marks", value: "steps", label: "marks", emptyValue: "none" },
    { prop: "slots", value: "start", label: "start slot" },
    { prop: "slots", value: "end", label: "end slot" },
    { prop: "icon", value: "volume_up", label: "icon", requires: "handle:bar;trackSize:40|56|96" },
  ],
  previewCustomElement: true,
  playgroundModes: [
    { value: "steps", label: "steps" },
    { value: "linear", label: "linear" },
  ],
  playgroundStage: {
    web: `{{#modeLinear}}<n-slider handle="{{handle}}" appearance="{{appearance}}" size="{{size}}" track-size="{{trackSize}}" marks="{{marks}}" label="Volume"{{^rangeTrue}} value="40"{{/rangeTrue}}{{#rangeTrue}} range value-start="20" value-end="60"{{/rangeTrue}}{{#showLabelTrue}} show-label{{/showLabelTrue}} show-value-indicator="{{showValueIndicator}}" value-indicator-surface="{{valueIndicatorSurface}}" value-position="{{valuePosition}}"{{#icon}} icon="{{icon}}"{{/icon}}{{#disabled}} disabled{{/disabled}}{{#readOnly}} read-only{{/readOnly}}>{{#slotsStart}}<span slot="start">0</span>{{/slotsStart}}{{#slotsEnd}}<span slot="end">100</span>{{/slotsEnd}}</n-slider>{{/modeLinear}}{{#modeSteps}}<n-slider handle="{{handle}}" appearance="{{appearance}}" size="{{size}}" track-size="{{trackSize}}" marks="{{marks}}" label="Effort" min="0" max="5" step="1"{{^rangeTrue}} value="1" value-text="Medium"{{/rangeTrue}}{{#rangeTrue}} range value-start="1" value-end="3"{{/rangeTrue}}{{#showLabelTrue}} show-label{{/showLabelTrue}} show-value-indicator="{{showValueIndicator}}" value-indicator-surface="{{valueIndicatorSurface}}" value-position="{{valuePosition}}"{{#icon}} icon="{{icon}}"{{/icon}}{{#disabled}} disabled{{/disabled}}{{#readOnly}} read-only{{/readOnly}}{{^rangeTrue}} data-live-preview-value-texts='${EFFORT_PREVIEW_LABELS}' oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"{{/rangeTrue}}>{{#slotsStart}}<span slot="start">Low</span>{{/slotsStart}}{{#slotsEnd}}<span slot="end">Ultra</span>{{/slotsEnd}}</n-slider>{{/modeSteps}}`,
  },
  slots: [
    { name: "start", element: "span", className: "slider__edge slider__edge--start", description: "Content before the track that names the start of the range, such as the unit 0 or a volume_mute icon through the Icon component. It reads in the size's body text in foreground-dim1 and is decorative; the label and the native range still carry the values." },
    { name: "end", element: "span", className: "slider__edge slider__edge--end", description: "Content after the track that names the end of the range, such as the unit 100 or a volume_up icon. It mirrors in RTL with the track." },
  ],
  tokens: {},
  states: ["rest", "pressed", "dragging", "focus-visible", "disabled", "readonly"],
  capabilities: {
    interaction: {
      nativeControl: "input[type=range]",
      roles: ["slider"],
      keyboard: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"],
      event: "slider-change",
      stateSync: [
        "aria-valuenow",
        "aria-valuetext",
        "aria-valuemin",
        "aria-valuemax",
        "data-pressed",
        "data-dragging",
        "data-disabled",
        "data-readonly",
        "data-handle",
        "data-size",
        "data-track-size",
        "data-marks",
        "data-value-position",
        "data-value-indicator",
        "data-value-indicator-surface",
        "data-icon",
        "data-range",
        "data-active",
        "data-on-top",
      ],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "A native input type=range inside the thumb is the focusable control, so it exposes role='slider', aria-valuenow, aria-valuemin, and aria-valuemax natively.",
      "The visible label names the range through aria-labelledby. A blank label lets an enclosing Field name the range through its native label.",
      "valueText is announced through aria-valuetext; the visible value repeats it and is aria-hidden.",
      "readOnly sets aria-readonly and ignores pointer and key changes; disabled uses the native disabled attribute.",
      "Pressed, dragging, disabled, and readonly statuses use matching data-* presence attributes.",
      "The value indicator and the inset icon are aria-hidden: the indicator repeats aria-valuetext, and the icon is decorative and never names the slider.",
      "range renders two native range inputs, one per thumb, in tab order start then end. Each is named through aria-labelledby by the label plus its visually hidden labelStart or labelEnd (Price Start, Price End); the start input exposes aria-valuemax at the end value and the end input aria-valuemin at the start value, and the moving thumb stops at the other. Keep the slider's own label on a range, since Field's label reaches only the first input.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "input.ArrowRight": "Increase by one step (ArrowUp also increases).",
      "input.ArrowLeft": "Decrease by one step (ArrowDown also decreases).",
      "input.Home": "Move to min.",
      "input.End": "Move to max.",
      "input.PageUp": "Increase by the browser's larger range step.",
      "input.PageDown": "Decrease by the browser's larger range step.",
    },
  },
  semantics: {
    root: {
      element: "div",
      class: "slider",
    },
    label: {
      element: "span",
      class: "slider__label",
    },
    value: {
      element: "span",
      class: "slider__value",
      requiredAttributes: ["aria-hidden='true'"],
    },
    control: {
      element: "div",
      class: "slider__control",
    },
    track: {
      element: "span",
      class: "slider__track",
      requiredAttributes: ["aria-hidden='true'"],
    },
    indicator: {
      element: "span",
      class: "slider__indicator",
    },
    thumb: {
      element: "span",
      class: "slider__thumb",
    },
    thumbLabel: {
      element: "span",
      class: "slider__thumb-label",
    },
    valueIndicator: {
      element: "span",
      class: "slider__value-indicator",
      requiredAttributes: ["aria-hidden='true'"],
    },
    icon: {
      element: "span",
      class: "slider__icon",
      requiredAttributes: ["aria-hidden='true'"],
    },
    edge: {
      element: "span",
      class: "slider__edge",
    },
    input: {
      element: "input",
      class: "slider__input",
      requiredAttributes: ["type='range'", "min", "max", "step", "value"],
    },
  },
  packageTypes: ["SliderHandle", "SliderValueIndicatorVisibility", "SliderSize", "SliderTrackSize", "SliderMarks", "SliderValuePosition", "SliderValueIndicatorSurface", "SliderThumb", "SliderChangeDetail", "SliderCommitDetail"],
  constraints: [
    "trackSize defaults to 16; auto follows size with the Material 3 Expressive XS, S, and M tracks (16 at size 14, 24 at 16, 40 at 18). An explicit 16, 24, 40, 56, or 96 (M3 XS to XL) sets the knob and handle track height at any text size; size keeps the label, the value indicator, and the edges on body-14/16/18. The bar handle's geometry follows the track size: handle --dimension-44/44/52/68/108 tall, outer track corners --border-radius-8/8/12/16/28, inset icon --dimension-24/24/32 in a cell the track's height from 40. The inset handle rests its thumb at the track height and stretches it to --dimension-20/28/48/64/108 while pressed. handle=dot keeps its one Material geometry at every track size.",
    "handle defaults to bar. handle=bar follows the Material 3 Expressive slider: the track splits into an active and an inactive piece around a slim handle that stands taller than the track, with a --spacing-6 gap on either side of it. The handle is --dimension-4 wide and paints the active track color; while pressed, dragged, or keyboard-focused it narrows to --dimension-2 and settles back with --enter-150. The corners facing the handle are --border-radius-2. Neither piece has a border. With marks=none the track draws no dot at all; with marks=steps a --dimension-4 --foreground-dim3 dot inside the inactive end (M3's stop indicator) closes the steps, the first mark is the matching --foreground-inverse dot inside the active start, inner --dimension-4 marks sit under the handle centers, and each mark layer is clipped with its track piece, so no mark shows in the gap or under the handle. The keyboard focus ring surrounds the handle, since a clipped track would clip its own ring.",
    "handle=dot follows the Material 3 slider before Expressive (material-web md-slider), with one geometry at every size as M3 has one: a --dimension-4 track, a --dimension-20 round thumb in the active track color with --shadow-raised (M3 elevation level 1), inside a --dimension-40 state layer that sets the control's block size. The thumb center travels from 20px to the width minus 20px and the track layers span exactly that travel, so the fill stops at the thumb center under the opaque thumb. The state layer (.slider__halo) paints the thumb color at --state-hover-layer-opacity on hover, --state-focus-layer-opacity on keyboard focus, and --state-active-layer-opacity while pressed or dragged; the inactive track is --background-dim5 with no border. Ticks are --dimension-2 dots, --foreground-dim4 on the inactive track (M3 on-surface-variant at 38%) and --foreground-inverse on the active track. The keyboard focus ring surrounds the thumb.",
    "Only handle=inset shifts the fill to the hover and pressed track colors. The Material handles keep their primary paint in every state, as M3 does: handle=bar narrows the handle, handle=dot shows the state layer.",
    "range: a start and an end thumb each wrap their own native range input, after material-web's range slider. value is ignored; valueStart and valueEnd hold the values (default 25 and 75), clamped and snapped like value, and the start is held at or below the end: a press on the track moves the nearer thumb, two coincident thumbs wait for the drag direction to decide which one moves, the moving thumb stops at the other (they may meet but never cross), and a key that would cross hands the native range its value back. The thumb that moved or took focus last paints above the other. The header shows start–end and reveals the changed value as one phrase on a stepped range; valueText applies to the single value only. slider-change and slider-commit carry value and previousValue for the moved thumb plus thumb, valueStart, and valueEnd. Form submission uses nameStart and nameEnd (nameStart falls back to name, nameEnd to nameStart), so a form receives two entries.",
    "range with every handle: the active track runs between the thumb centers and the active marks share its clip; the root carries --_slider-position-start and --_slider-position-end, each thumb reads its own as --_slider-position, and the root's --_slider-position is their midpoint, where valuePosition=thumb centers the start–end text. handle=inset clips the fill between the two knobs. handle=bar follows the M3 Expressive range slider: an inactive piece before the start handle and one after the end handle, each with the --spacing-6 gap beside its handle and, with marks=steps, a --dimension-4 --foreground-dim3 dot at its outer end (the start dot stays in the inactive start piece), and the active piece between the handles with --border-radius-2 corners at both ends; no inset icon. handle=dot clips the fill between the thumb centers over the full inactive track, and when the two thumbs meet the thumb on top draws a --border-width-1 ring in --background-default inside its edge (material-web's overlap outline), switched in CSS from the two positions. A value indicator rides each thumb and shows for the thumb being pressed, dragged, hovered (handle=dot), or keyboard-focused, so only one shows at a time; the keyboard focus ring surrounds the focused thumb with every handle (handle=inset rings the track only with a single value), and only the held thumb narrows (handle), stretches (knob), or shows its pressed state layer (thumb).",
    "One value indicator shows the value: showValueIndicator says when (always, active, or never), valuePosition where, and valueIndicatorSurface how. always (default), it is the header's value in --foreground-dim1 with tabular numerals, placed by valuePosition and revealing the complete value together on stepped ranges. active, it rides inside each thumb and shows while that thumb is pressed, dragged, or keyboard-focused (handle=dot also on hover, as material-web does), so a range shows one at a time; it enters with --enter-150 and exits with --exit-150, rising from --overlay-presence-offset, reduced motion makes both instant, it centers on the thumb center (--_slider-thumb-center, set by each handle's geometry), is clamped inside the slider's inline edges, mirrors in RTL, sits --spacing-12 above the thumb (directly above the dot handle's state layer), and shows valueText or the number live while dragging. The surface paints both placements alike: transparent is text in foreground-dim1, matching the start and end slots; filled is the M3 Expressive value indicator for handle=inset and handle=bar, a --background-inverse-dim2 pill with --foreground-inverse text, --dimension-44 tall and at least --dimension-48 wide with --spacing-16 inline padding, and for handle=dot the M3 label bubble, a pill in the active track color at least --dimension-28 wide and tall with --spacing-4 inline padding and a --dimension-14 square turned 45° behind its bottom as the pointer wherever it stands over the thumb, in label-12 on --foreground-inverse; outlined is the same box with a --border-width-1 --border-a20 hairline and default ink. Disabled paints a filled or outlined box --background-dim6. The value repeats aria-valuetext and is aria-hidden.",
    "handle=bar from track size 40, icon: a Material Symbols glyph (--dimension-24 at 40 and 56, --dimension-32 at 96) sits centered in a square cell the track's height at the start of the track and never moves (M3 inset icon, M to XL); the handle and its --spacing-6 gaps pass over it. Two copies share the cell, each clipped to its piece with the pieces' --_slider-position math: the part over the active piece paints --foreground-inverse, the part over the inactive piece --foreground-dim3, and the gaps and handle cut through the glyph, so no layout is read and no script runs per frame; the glyph is a payload prop rather than a slot because it paints twice. The start step mark yields to the icon. RTL mirrors it; disabled paints --state-disabled-foreground. The icon is decorative and aria-hidden, never the slider's name. Track size 16 and 24 (M3 XS and S), handle=inset, handle=dot, and range render no icon.",
    "Slotted start and end content stands beside the track on the body row, --spacing-12 from the control, in the size's body text, --foreground-dim1, and tabular numerals, so a unit (0, 100) or an Icon (volume_mute, volume_up) names each end of the range (M3: icons or text outside the slider instead of stop indicators). The body shares the root's three columns, start edge, control, and end edge, as a subgrid; each edge owns its --spacing-12, so an absent edge leaves no gap, and a value at valuePosition=thumb rides a rail in the control's column, centered on the thumb past both edges; RTL mirrors the edges with the track; disabled paints them --state-disabled-foreground. The edges are decorative: the label and the native range's min and max carry the meaning.",
    "appearance defaults to neutral. The filled track and, with the Material handles, the handle or thumb, its state layer, and the thumb value bubble read the --action-primary family. neutral sets that family to the System primary, brand to the Brand primary. The knob, marks, focus, and disabled paint remain System-owned.",
    "Use Slider to pick one value from a range where nearby values are similar, such as volume or reasoning effort. Use Radio Group when each choice needs its own description, and Progress to show task status that the user does not change.",
    "Value and position are separate. While dragging a stepped range (25 values or fewer), the thumb and fill follow the pointer with a magnetic pull toward the nearest step: they leave a step slowly and cross the midpoint quickly, where the value changes, so a slow drag reads as snapping from dot to dot. A continuous range follows the pointer 1:1. Neither transitions while dragging. On release, a track tap, a key, or a programmatic change, the thumb and fill settle on the value with the --enter-150 intent and retarget if another change arrives mid-glide. A press becomes a drag after 3 px of travel, so a tap still glides.",
    "The header puts the label at the start in --foreground-dim1, and the always-shown value indicator where valuePosition places it. end keeps the value at the inline end of the label row in body text. center is a three-column grid that centers the value above the track in body-14, body-16, or body-18 for size 14, 16, or 18, with medium-weight emphasis (500). Every size and value position keeps --spacing-14 from the owned header block to the control's activation area. thumb (default) gives the value its own row under the label with --spacing-14 between rows, in body text, centered on the thumb and clamped inside the slider's inline edges; it mirrors in RTL like the thumb.",
    "On a stepped range a changed value uses the shared Rise preset: animateTransition applies the existing --enter-300 intent to the complete phrase. Every word in Extra high enters together without a stagger. A new value cancels the previous entrance. The native range announces the new value immediately through aria-valuetext. Filled and outlined value surfaces measure their intrinsic text through panel-dimension and resize over --panel-expand-500 without scaling the words; transparent stays box-free. A continuous range updates in place, and reduced motion settles instantly.",
    "Dragging reads the track geometry once at the press and writes one custom property, --_slider-position on the root, per pointer move; the thumb, fill, active marks, and a thumb-positioned value all derive from it, without reading track layout per frame. Value surface dimensions are measured only when the displayed text or its intrinsic size changes. The thumb-positioned value follows the thumb 1:1 while dragging and otherwise settles with --move-300 for plain text or --panel-expand-500 for a boxed value; the track and handle keep --enter-150.",
    "handle=inset: the thumb is the theme-constant white knob and fills the track height. While pressed or dragged it stretches along the travel axis (16→20, 24→28, 40→48, 56→64, 96→108 by track size) and settles back with --enter-150, like the Switch press squish.",
    "handle=inset: the filled track paints inside the track border and stops at the thumb center, beneath the opaque knob. Active marks share its moving edge. Keep fill paint inside the track and knob so it cannot escape around either rim, in either direction or while the thumb stretches.",
    "Step marks are dots at every selectable value. Marks inside the fill use --foreground-inverse and are clipped by the same edge as the fill. marks=steps renders nothing above 25 values.",
    "slider-change fires once per value change, live during a drag; slider-commit fires once per finished interaction (pointer release with a new value, or each key). The inner range input also fires native input and change events at the same moments for form libraries.",
    "Reduced motion makes the settle glide, the thumb stretch, the value entrance, and the value surface resize instant; dragging still follows the pointer.",
    "Components reference semantic tokens only - never primitives.",
  ],
  events: [
    { name: "slider-change", detail: '{ value: number; previousValue: number; thumb?: "start" | "end"; valueStart?: number; valueEnd?: number }', description: "Fires whenever a value changes, including live while dragging. With range, value and previousValue are the moved thumb's, and thumb, valueStart, and valueEnd are also set." },
    { name: "slider-commit", detail: '{ value: number; previousValue: number; thumb?: "start" | "end"; valueStart?: number; valueEnd?: number }', description: "Fires when an interaction finishes with a new value: a pointer release or a key press. previousValue is the value when the interaction started. With range, the detail also carries thumb, valueStart, and valueEnd." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Slider",
      props: { handle: "bar", appearance: "neutral", size: "16", trackSize: "16", marks: "steps", label: "Effort", min: "0", max: "5", step: "1", value: "1", valueText: "Medium", showValueIndicator: "always", valueIndicatorSurface: "transparent", valuePosition: "thumb" },
      html: `<n-slider handle="bar" appearance="neutral" size="16" track-size="16" marks="steps" label="Effort" min="0" max="5" step="1" value="1" value-text="Medium" show-value-indicator="always" value-indicator-surface="transparent" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"><span slot="start">Low</span><span slot="end">Ultra</span></n-slider>`,
      webComponentHtml: `<n-slider handle="bar" appearance="neutral" size="16" track-size="16" marks="steps" label="Effort" min="0" max="5" step="1" value="1" value-text="Medium" show-value-indicator="always" value-indicator-surface="transparent" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"><span slot="start">Low</span><span slot="end">Ultra</span></n-slider>`,
    },
    {
      id: "handle-inset",
      title: "Inset",
      previewLabel: "handle=inset",
      group: "Handle",
      props: { handle: "inset", label: "Volume", value: "40" },
      html: '<n-slider handle="inset" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="inset" label="Volume" value="40"></n-slider>',
    },
    {
      id: "handle-bar",
      title: "Bar",
      previewLabel: "*handle=bar",
      group: "Handle",
      props: { handle: "bar", label: "Volume", value: "40" },
      html: '<n-slider handle="bar" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" label="Volume" value="40"></n-slider>',
    },
    {
      id: "handle-bar-steps",
      title: "Bar with marks",
      previewLabel: "handle=bar marks=steps",
      group: "Handle",
      props: { handle: "bar", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High" },
      html: `<n-slider handle="bar" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider handle="bar" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "handle-dot",
      title: "Dot",
      previewLabel: "handle=dot",
      group: "Handle",
      props: { handle: "dot", label: "Volume", value: "40" },
      html: '<n-slider handle="dot" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="dot" label="Volume" value="40"></n-slider>',
    },
    {
      id: "handle-dot-steps",
      title: "Dot with marks",
      previewLabel: "handle=dot marks=steps",
      group: "Handle",
      props: { handle: "dot", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High" },
      html: `<n-slider handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "range-inset",
      title: "Range",
      previewLabel: "range handle=inset",
      group: "Range",
      props: { range: "true", label: "Price", valueStart: "20", valueEnd: "60", labelStart: "Minimum", labelEnd: "Maximum", nameStart: "price-min", nameEnd: "price-max" },
      html: '<n-slider range label="Price" value-start="20" value-end="60" label-start="Minimum" label-end="Maximum" name-start="price-min" name-end="price-max"></n-slider>',
      webComponentHtml: '<n-slider range label="Price" value-start="20" value-end="60" label-start="Minimum" label-end="Maximum" name-start="price-min" name-end="price-max"></n-slider>',
    },
    {
      id: "range-bar",
      title: "Range on a bar slider",
      previewLabel: "range handle=bar marks=steps",
      group: "Range",
      props: { range: "true", handle: "bar", label: "Effort", min: "0", max: "5", step: "1", valueStart: "1", valueEnd: "3", marks: "steps" },
      html: '<n-slider range handle="bar" label="Effort" min="0" max="5" step="1" value-start="1" value-end="3" marks="steps"></n-slider>',
      webComponentHtml: '<n-slider range handle="bar" label="Effort" min="0" max="5" step="1" value-start="1" value-end="3" marks="steps"></n-slider>',
    },
    {
      id: "range-dot",
      title: "Range on a dot slider",
      previewLabel: "range handle=dot value-indicator",
      group: "Range",
      props: { range: "true", handle: "dot", label: "Price", valueStart: "20", valueEnd: "60", showValueIndicator: "active", valueIndicatorSurface: "filled" },
      html: '<n-slider range handle="dot" label="Price" value-start="20" value-end="60" show-value-indicator="active" value-indicator-surface="filled"></n-slider>',
      webComponentHtml: '<n-slider range handle="dot" label="Price" value-start="20" value-end="60" show-value-indicator="active" value-indicator-surface="filled"></n-slider>',
    },
    {
      id: "range-dot-overlap",
      title: "Range thumbs that meet",
      previewLabel: "range handle=dot value-start=50 value-end=50",
      group: "Range",
      props: { range: "true", handle: "dot", label: "Price", valueStart: "50", valueEnd: "50" },
      html: '<n-slider range handle="dot" label="Price" value-start="50" value-end="50"></n-slider>',
      webComponentHtml: '<n-slider range handle="dot" label="Price" value-start="50" value-end="50"></n-slider>',
    },
    {
      id: "track-size-16",
      title: "Extra small track",
      previewLabel: "*track-size=16 handle=bar",
      group: "Track size",
      props: { handle: "bar", trackSize: "16", label: "Volume", value: "40" },
      html: '<n-slider handle="bar" track-size="16" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="16" label="Volume" value="40"></n-slider>',
    },
    {
      id: "track-size-auto",
      title: "Track size that follows size",
      previewLabel: "track-size=auto handle=bar",
      group: "Track size",
      props: { handle: "bar", trackSize: "auto", label: "Volume", value: "40" },
      html: '<n-slider handle="bar" track-size="auto" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="auto" label="Volume" value="40"></n-slider>',
    },
    {
      id: "track-size-40",
      title: "Medium track with an inset icon",
      previewLabel: "track-size=40 icon=volume_up",
      group: "Track size",
      props: { handle: "bar", trackSize: "40", label: "Volume", value: "60", icon: "volume_up" },
      html: '<n-slider handle="bar" track-size="40" label="Volume" value="60" icon="volume_up"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="40" label="Volume" value="60" icon="volume_up"></n-slider>',
    },
    {
      id: "track-size-56",
      title: "Large track",
      previewLabel: "track-size=56 icon=volume_up",
      group: "Track size",
      props: { handle: "bar", trackSize: "56", label: "Volume", value: "60", icon: "volume_up" },
      html: '<n-slider handle="bar" track-size="56" label="Volume" value="60" icon="volume_up"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="56" label="Volume" value="60" icon="volume_up"></n-slider>',
    },
    {
      id: "track-size-96",
      title: "Extra large track for a hero moment",
      previewLabel: "track-size=96 icon=volume_up",
      group: "Track size",
      props: { handle: "bar", trackSize: "96", label: "Volume", value: "60", icon: "volume_up" },
      html: '<n-slider handle="bar" track-size="96" label="Volume" value="60" icon="volume_up"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="96" label="Volume" value="60" icon="volume_up"></n-slider>',
    },
    {
      id: "track-size-inset-56",
      title: "Large inset track",
      previewLabel: "track-size=56 handle=inset",
      group: "Track size",
      props: { handle: "inset", trackSize: "56", label: "Volume", value: "40" },
      html: '<n-slider handle="inset" track-size="56" label="Volume" value="40"></n-slider>',
      webComponentHtml: '<n-slider handle="inset" track-size="56" label="Volume" value="40"></n-slider>',
    },
    {
      id: "value-indicator-transparent",
      title: "Plain value indicator",
      previewLabel: "*value-indicator-surface=transparent",
      group: "Value indicator",
      props: { showLabel: "true", showValueIndicator: "always", label: "Volume", value: "40", valueIndicatorSurface: "transparent" },
      html: '<n-slider show-label show-value-indicator="always" label="Volume" value="40" value-indicator-surface="transparent"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Volume" value="40" value-indicator-surface="transparent"></n-slider>',
    },
    {
      id: "value-indicator-filled",
      title: "Filled value indicator",
      previewLabel: "value-indicator-surface=filled",
      group: "Value indicator",
      props: { showLabel: "true", showValueIndicator: "always", handle: "bar", label: "Volume", value: "40", valueIndicatorSurface: "filled" },
      html: '<n-slider show-label show-value-indicator="always" handle="bar" label="Volume" value="40" value-indicator-surface="filled"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" handle="bar" label="Volume" value="40" value-indicator-surface="filled"></n-slider>',
    },
    {
      id: "value-indicator-outlined",
      title: "Outlined value indicator above the thumb",
      previewLabel: "value-indicator-surface=outlined value-position=thumb",
      group: "Value indicator",
      props: { showLabel: "true", showValueIndicator: "always", label: "Volume", value: "40", valueIndicatorSurface: "outlined", valuePosition: "thumb" },
      html: '<n-slider show-label show-value-indicator="always" label="Volume" value="40" value-indicator-surface="outlined" value-position="thumb"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Volume" value="40" value-indicator-surface="outlined" value-position="thumb"></n-slider>',
    },
    {
      id: "value-indicator-dot-bubble",
      title: "Dot bubble above the thumb",
      previewLabel: "handle=dot value-indicator-surface=filled value-position=thumb",
      group: "Value indicator",
      props: { showLabel: "true", showValueIndicator: "always", handle: "dot", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High", valueIndicatorSurface: "filled", valuePosition: "thumb" },
      html: `<n-slider show-label show-value-indicator="always" handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-indicator-surface="filled" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider show-label show-value-indicator="always" handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-indicator-surface="filled" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "value-indicator-while-used",
      title: "Value indicator only while the thumb is used",
      previewLabel: "show-value-indicator=active value-indicator-surface=filled",
      group: "Value indicator",
      props: { handle: "bar", label: "Volume", value: "40", showValueIndicator: "active", valueIndicatorSurface: "filled" },
      html: '<n-slider handle="bar" label="Volume" value="40" show-value-indicator="active" value-indicator-surface="filled"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" label="Volume" value="40" show-value-indicator="active" value-indicator-surface="filled"></n-slider>',
    },
    {
      id: "value-indicator-dot-while-used",
      title: "Dot bubble only while the thumb is used",
      previewLabel: "handle=dot show-value-indicator=active",
      group: "Value indicator",
      props: { handle: "dot", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High", showValueIndicator: "active", valueIndicatorSurface: "filled" },
      html: `<n-slider handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" show-value-indicator="active" value-indicator-surface="filled" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider handle="dot" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" show-value-indicator="active" value-indicator-surface="filled" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "value-indicator-hidden",
      title: "No value indicator",
      previewLabel: "show-value-indicator=never",
      group: "Value indicator",
      props: { label: "Volume", value: "40", showValueIndicator: "never" },
      html: '<n-slider label="Volume" value="40" show-value-indicator="never"></n-slider>',
      webComponentHtml: '<n-slider label="Volume" value="40" show-value-indicator="never"></n-slider>',
    },
    {
      id: "icon",
      title: "Inset icon",
      previewLabel: "icon=volume_up track-size=40",
      group: "Inset icon",
      props: { handle: "bar", trackSize: "40", label: "Volume", value: "60", icon: "volume_up" },
      html: '<n-slider handle="bar" track-size="40" label="Volume" value="60" icon="volume_up"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="40" label="Volume" value="60" icon="volume_up"></n-slider>',
    },
    {
      id: "icon-inactive",
      title: "Inset icon on the inactive track",
      previewLabel: "icon=volume_up value=5",
      group: "Inset icon",
      props: { handle: "bar", trackSize: "40", label: "Volume", value: "5", icon: "volume_up" },
      html: '<n-slider handle="bar" track-size="40" label="Volume" value="5" icon="volume_up"></n-slider>',
      webComponentHtml: '<n-slider handle="bar" track-size="40" label="Volume" value="5" icon="volume_up"></n-slider>',
    },
    {
      id: "edges-units",
      title: "Units at both ends",
      previewLabel: "slot=start slot=end",
      group: "Edges",
      props: { showLabel: "true", showValueIndicator: "always", label: "Text lightness, OKLCH L", value: "100" },
      html: '<n-slider show-label show-value-indicator="always" label="Text lightness, OKLCH L" value="100" value-position="end"><span slot="start">0</span><span slot="end">100</span></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Text lightness, OKLCH L" value="100" value-position="end"><span slot="start">0</span><span slot="end">100</span></n-slider>',
    },
    {
      id: "edges-icons",
      title: "Icons at both ends",
      previewLabel: "slot=start slot=end handle=bar",
      group: "Edges",
      props: { handle: "bar", label: "Volume", value: "40" },
      html: '<n-slider handle="bar" label="Volume" value="40"><span slot="start" class="icon" aria-hidden="true">volume_mute</span><span slot="end" class="icon" aria-hidden="true">volume_up</span></n-slider>',
      webComponentHtml: '<n-slider handle="bar" label="Volume" value="40"><span slot="start" class="icon" aria-hidden="true">volume_mute</span><span slot="end" class="icon" aria-hidden="true">volume_up</span></n-slider>',
    },
    {
      id: "steps",
      title: "Stepped with marks",
      previewLabel: "*marks=steps",
      group: "Marks",
      props: { label: "Effort", min: "0", max: "5", step: "1", value: "1", marks: "steps", valueText: "Medium" },
      html: `<n-slider label="Effort" min="0" max="5" step="1" value="1" marks="steps" value-text="Medium" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider label="Effort" min="0" max="5" step="1" value="1" marks="steps" value-text="Medium" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "marks-none",
      title: "No marks",
      previewLabel: "marks=none",
      group: "Marks",
      props: { label: "Effort", min: "0", max: "5", step: "1", value: "3", marks: "none", valueText: "Extra high" },
      html: `<n-slider label="Effort" min="0" max="5" step="1" value="3" marks="none" value-text="Extra high" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider label="Effort" min="0" max="5" step="1" value="3" marks="none" value-text="Extra high" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "value-position-center",
      title: "Centered value",
      previewLabel: "value-position=center",
      group: "Value position",
      props: { showLabel: "true", showValueIndicator: "always", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High", valuePosition: "center" },
      html: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="center" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="center" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "value-position-end",
      title: "Value at the end",
      previewLabel: "value-position=end",
      group: "Value position",
      props: { showLabel: "true", showValueIndicator: "always", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High", valuePosition: "end" },
      html: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="end" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="end" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "value-position-thumb",
      title: "Value above the thumb",
      previewLabel: "*value-position=thumb",
      group: "Value position",
      props: { showLabel: "true", showValueIndicator: "always", label: "Effort", min: "0", max: "5", step: "1", value: "2", marks: "steps", valueText: "High", valuePosition: "thumb" },
      html: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
      webComponentHtml: `<n-slider show-label show-value-indicator="always" label="Effort" min="0" max="5" step="1" value="2" marks="steps" value-text="High" value-position="thumb" oninput="this.valueText=${EFFORT_EXAMPLE_LABELS}[this.value]"></n-slider>`,
    },
    {
      id: "size-14",
      title: "Small",
      previewLabel: "size=14",
      group: "Sizes",
      props: { showLabel: "true", showValueIndicator: "always", label: "Small", size: "14", value: "30" },
      html: '<n-slider show-label show-value-indicator="always" label="Small" size="14" value="30"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Small" size="14" value="30"></n-slider>',
    },
    {
      id: "size-16",
      title: "Medium",
      previewLabel: "*size=16",
      group: "Sizes",
      props: { showLabel: "true", showValueIndicator: "always", label: "Medium", size: "16", value: "50" },
      html: '<n-slider show-label show-value-indicator="always" label="Medium" size="16" value="50"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Medium" size="16" value="50"></n-slider>',
    },
    {
      id: "size-18",
      title: "Large",
      previewLabel: "size=18",
      group: "Sizes",
      props: { showLabel: "true", showValueIndicator: "always", label: "Large", size: "18", value: "70" },
      html: '<n-slider show-label show-value-indicator="always" label="Large" size="18" value="70"></n-slider>',
      webComponentHtml: '<n-slider show-label show-value-indicator="always" label="Large" size="18" value="70"></n-slider>',
    },
    {
      id: "brand-appearance",
      title: "brand",
      previewLabel: "appearance=brand",
      group: "Appearance",
      props: { appearance: "brand", label: "Volume", value: "60" },
      html: '<n-slider appearance="brand" label="Volume" value="60"></n-slider>',
      webComponentHtml: '<n-slider appearance="brand" label="Volume" value="60"></n-slider>',
    },
    {
      id: "field",
      title: "Field",
      group: "Composition",
      props: { label: "" },
      html: '<n-field label="Brightness" description="Applies to every display."><n-slider label="" value="70"></n-slider></n-field>',
      webComponentHtml: '<n-field label="Brightness" description="Applies to every display."><n-slider label="" value="70"></n-slider></n-field>',
    },
    {
      id: "disabled",
      title: "Disabled",
      previewLabel: "state=disabled",
      group: "State",
      props: { label: "Volume", value: "40", disabled: "true" },
      html: '<n-slider label="Volume" value="40" disabled></n-slider>',
      webComponentHtml: '<n-slider label="Volume" value="40" disabled></n-slider>',
    },
    {
      id: "readonly",
      title: "Read only",
      previewLabel: "state=readonly",
      group: "State",
      props: { label: "Volume", value: "40", readOnly: "true" },
      html: '<n-slider label="Volume" value="40" read-only></n-slider>',
      webComponentHtml: '<n-slider label="Volume" value="40" read-only></n-slider>',
    },
  ],
});

let sliderIdCounter = 0;

export class NSlider extends NanaosElement {
  static readonly tag = "n-slider";

  @property({ reflect: true }) handle: SliderHandle = "bar";
  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() label = "Volume";
  @property({ type: Boolean, attribute: "show-label" }) showLabel = false;
  @property({ attribute: "show-value-indicator" }) showValueIndicator: SliderValueIndicatorVisibility = "always";
  @property({ attribute: "value-indicator-surface", reflect: true }) valueIndicatorSurface: SliderValueIndicatorSurface = "transparent";
  @property({ attribute: "value-position", reflect: true }) valuePosition: SliderValuePosition = "thumb";
  @property({ attribute: "value-text" }) valueText = "";
  @property({ reflect: true }) value = "50";
  @property({ type: Boolean, reflect: true }) range = false;
  @property({ attribute: "value-start", reflect: true }) valueStart = "25";
  @property({ attribute: "value-end", reflect: true }) valueEnd = "75";
  @property({ attribute: "label-start" }) labelStart = "Start";
  @property({ attribute: "label-end" }) labelEnd = "End";
  @property() min = "0";
  @property() max = "100";
  @property() step = "1";
  @property({ reflect: true }) marks: SliderMarks = "steps";
  @property() icon = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: SliderSize;
  @property({ attribute: "track-size", reflect: true }) trackSize: SliderTrackSize = "16";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only", reflect: true }) readOnly = false;
  @property() name = "";
  @property({ attribute: "name-start" }) nameStart = "";
  @property({ attribute: "name-end" }) nameEnd = "";
  @property() form = "";

  @state() pressed = false;
  @state() dragging = false;
  // Suppresses the settle glide until the first frame, so a host that sets
  // the value right after mount never sees the thumb travel from min.
  @state() instant = true;
  // The thumb a press holds. A single-value slider has only the end thumb;
  // null while a press on two coincident thumbs waits for the drag direction.
  @state() activeThumb: SliderThumb | null = null;
  // In range mode the thumb that moved or took focus last paints above the other.
  @state() onTop: SliderThumb = "end";
  private sliderId = `n-slider-${++sliderIdCounter}`;
  private rootElement: HTMLElement | null = null;
  private controlElement: HTMLElement | null = null;
  private inputs: Partial<Record<SliderThumb, HTMLInputElement>> = {};
  private thumbs: Partial<Record<SliderThumb, HTMLElement>> = {};
  // Visual position (0–1) of the active thumb while dragging; null means
  // "follow the value".
  private dragPosition: number | null = null;
  private pointerId: number | null = null;
  private pressX = 0;
  private grabOffset = 0;
  private pressValue = 0;
  // Each value surface owns its phrase; Lit owns only the empty surface host.
  private valueDisplays = new Map<HTMLElement, SliderValueDisplay>();
  private valueResizeObserver: ResizeObserver | null = null;
  // Track geometry read once per press, so a drag never reads layout per frame.
  private dragGeometry: { start: number; travel: number; thumb: number; rtl: boolean } | null = null;

  // Stable ref callbacks keep each element across renders.
  private setRootElement = (element?: Element): void => { this.rootElement = (element as HTMLElement | undefined) ?? null; };
  private setControlElement = (element?: Element): void => { this.controlElement = (element as HTMLElement | undefined) ?? null; };
  private setStartThumb = (element?: Element): void => { this.thumbs.start = element as HTMLElement | undefined; };
  private setEndThumb = (element?: Element): void => { this.thumbs.end = element as HTMLElement | undefined; };
  private setStartInput = (element?: Element): void => { this.inputs.start = element as HTMLInputElement | undefined; };
  private setEndInput = (element?: Element): void => { this.inputs.end = element as HTMLInputElement | undefined; };

  override connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    requestAnimationFrame(() => { this.instant = false; });
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // Resolve inherited motion intents after the value surfaces are connected.
    this.syncValueDisplays();
    // Each native range keeps the canonical string even when a key moved it.
    for (const thumb of this.thumbList()) {
      const input = this.inputs[thumb];
      const value = String(this.thumbValue(thumb));
      if (input && input.value !== value) input.value = value;
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.valueResizeObserver?.disconnect();
    this.valueResizeObserver = null;
    for (const [element, display] of this.valueDisplays) {
      display.motion?.cancel();
      clearPanelDimension(element, "width");
    }
    this.valueDisplays.clear();
  }

  private syncValueDimension(element: HTMLElement): void {
    const content = this.valueDisplays.get(element)?.content;
    if (!content || this.indicatorSurface() === "transparent") {
      clearPanelDimension(element, "width");
      return;
    }
    syncPanelDimension(element, "width", content);
  }

  private syncValueDisplays(): void {
    const root = this.rootElement;
    if (!root?.isConnected) return;
    const elements = new Set([...root.querySelectorAll<HTMLElement>(".slider__value, .slider__value-indicator")]
      .filter((element) => element.closest(".slider") === root));
    this.valueResizeObserver ??= new ResizeObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target.parentElement;
        if (element && this.valueDisplays.has(element)) this.syncValueDimension(element);
      }
    });
    for (const [element, display] of this.valueDisplays) {
      if (elements.has(element)) continue;
      display.motion?.cancel();
      if (display.content) this.valueResizeObserver.unobserve(display.content);
      clearPanelDimension(element, "width");
      this.valueDisplays.delete(element);
    }
    for (const element of elements) {
      const thumb = element.closest<HTMLElement>(".slider__thumb")?.dataset.thumb as SliderThumb | undefined;
      const text = thumb && this.range ? String(this.thumbValue(thumb)) : this.displayText();
      let display = this.valueDisplays.get(element);
      if (!display) {
        display = { text: null, sizingKey: "", content: null, motion: null };
        this.valueDisplays.set(element, display);
      }
      if (display.text !== text) {
        const animate = display.text !== null && this.stepped() && !this.instant;
        display.motion?.cancel();
        if (display.content) this.valueResizeObserver.unobserve(display.content);
        const content = this.ownerDocument.createElement("span");
        content.className = "slider__value-text";
        content.textContent = text;
        element.replaceChildren(content);
        display.text = text;
        display.content = content;
        display.motion = null;
        this.valueResizeObserver.observe(content);
        if (animate) {
          const motion = animateTransition(content, { preset: "rise", intents: { enter: "enter-300" } });
          display.motion = motion;
          const settled = () => { if (display.motion === motion) display.motion = null; };
          void motion.finished.then(settled, settled);
        }
        this.syncValueDimension(element);
      }
      const sizingKey = `${this.indicatorSurface()}:${this.normalizedSize() ?? ""}:${this.normalizedHandle()}`;
      if (display.sizingKey !== sizingKey) {
        display.sizingKey = sizingKey;
        this.syncValueDimension(element);
      }
    }
  }

  /** The header text: valueText or the number; a range reads start–end. */
  private displayText(): string {
    if (this.range) {
      const { start, end } = this.rangeValues();
      return `${start}–${end}`;
    }
    return this.valueText?.trim() || String(this.currentValue());
  }

  /** Ranges of MAX_MARKS values or fewer snap and reveal the changed value. */
  private stepped(): boolean {
    const { min, max, step } = this.bounds();
    return Math.floor((max - min) / step + 1e-9) + 1 <= MAX_MARKS;
  }

  private normalizedHandle(): SliderHandle {
    return SLIDER_HANDLES.includes(this.handle as SliderHandle) ? this.handle as SliderHandle : sliderRecipe.defaults.handle as SliderHandle;
  }

  /** An omitted size stays omitted, so no copy is written and CSS reads the context. */
  private normalizedSize(): SliderSize | undefined {
    if (this.size == null) return undefined;
    return SLIDER_SIZES.includes(this.size as SliderSize) ? this.size as SliderSize : sliderRecipe.defaults.size as SliderSize;
  }

  /** The rendered track size. auto stays auto: CSS resolves it from the size (16, 24, 40), so an omitted size follows the context. */
  private resolvedTrackSize(): SliderTrackSize {
    return SLIDER_TRACK_SIZES.includes(this.trackSize as SliderTrackSize) ? this.trackSize as SliderTrackSize : sliderRecipe.defaults.trackSize as SliderTrackSize;
  }

  /** always, active, or never; any other value is the default. */
  private indicatorVisibility(): SliderValueIndicatorVisibility {
    return SLIDER_VALUE_INDICATOR_VISIBILITIES.includes(this.showValueIndicator as SliderValueIndicatorVisibility)
      ? this.showValueIndicator
      : sliderRecipe.defaults.showValueIndicator as SliderValueIndicatorVisibility;
  }

  /** Whether the value indicator renders at all. */
  private indicatorShown(): boolean {
    return this.indicatorVisibility() !== "never";
  }

  /** Whether the indicator stays in the header rather than riding the used thumb. */
  private indicatorAlways(): boolean {
    return this.indicatorVisibility() === "always";
  }

  private indicatorSurface(): SliderValueIndicatorSurface {
    return SLIDER_VALUE_INDICATOR_SURFACES.includes(this.valueIndicatorSurface as SliderValueIndicatorSurface)
      ? this.valueIndicatorSurface as SliderValueIndicatorSurface
      : sliderRecipe.defaults.valueIndicatorSurface as SliderValueIndicatorSurface;
  }

  private normalizedMarks(): SliderMarks {
    return SLIDER_MARKS.includes(this.marks as SliderMarks) ? this.marks as SliderMarks : sliderRecipe.defaults.marks as SliderMarks;
  }

  private normalizedValuePosition(): SliderValuePosition {
    return SLIDER_VALUE_POSITIONS.includes(this.valuePosition as SliderValuePosition)
      ? this.valuePosition as SliderValuePosition
      : sliderRecipe.defaults.valuePosition as SliderValuePosition;
  }

  private bounds(): { min: number; max: number; step: number; precision: number } {
    const min = Number.isFinite(Number(this.min)) ? Number(this.min) : 0;
    const rawMax = Number(this.max);
    const max = Number.isFinite(rawMax) && rawMax > min ? rawMax : min + 1;
    const rawStep = Number(this.step);
    const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;
    const decimals = (value: number) => (String(value).split(".")[1] ?? "").length;
    return { min, max, step, precision: Math.max(decimals(min), decimals(step)) };
  }

  /** Clamp to the range and snap to the nearest step from min. */
  private snap(raw: number): number {
    const { min, max, step, precision } = this.bounds();
    const top = min + Math.floor((max - min) / step + 1e-9) * step;
    const snapped = min + Math.round((Math.min(Math.max(raw, min), max) - min) / step) * step;
    return Number(Math.min(snapped, top).toFixed(precision));
  }

  private currentValue(): number {
    const value = Number(this.value);
    return this.snap(Number.isFinite(value) ? value : this.bounds().min);
  }

  /** Both range values, snapped, with the start held at or below the end. */
  private rangeValues(): { start: number; end: number } {
    const { min, max } = this.bounds();
    const read = (raw: string, fallback: number) => {
      const value = Number(raw);
      return this.snap(Number.isFinite(value) ? value : fallback);
    };
    const end = read(this.valueEnd, max);
    return { start: Math.min(read(this.valueStart, min), end), end };
  }

  /** The thumbs in tab order; a single-value slider has only the end thumb. */
  private thumbList(): SliderThumb[] {
    return this.range ? ["start", "end"] : ["end"];
  }

  private thumbValue(thumb: SliderThumb): number {
    return this.range ? this.rangeValues()[thumb] : this.currentValue();
  }

  private thumbOf(input: HTMLInputElement): SliderThumb {
    return input.dataset.thumb === "start" ? "start" : "end";
  }

  /** The other thumb stops this one: the start never passes the end. */
  private clampThumb(thumb: SliderThumb, next: number): number {
    if (!this.range) return next;
    const { start, end } = this.rangeValues();
    return thumb === "start" ? Math.min(next, end) : Math.max(next, start);
  }

  private clampPosition(thumb: SliderThumb, position: number): number {
    if (!this.range) return position;
    const { start, end } = this.rangeValues();
    return thumb === "start" ? Math.min(position, this.positionOf(end)) : Math.max(position, this.positionOf(start));
  }

  private positionOf(value: number): number {
    const { min, max } = this.bounds();
    return (value - min) / (max - min);
  }

  /**
   * The root's position properties. A single value writes --_slider-position;
   * a range writes --_slider-position-start and --_slider-position-end, from
   * which the stylesheet derives each thumb's position and the midpoint.
   */
  private positionStyles(): Record<string, string> {
    if (!this.range) return { "--_slider-position": String(this.dragPosition ?? this.positionOf(this.currentValue())) };
    const { start, end } = this.rangeValues();
    const shown = (thumb: SliderThumb, value: number) =>
      this.activeThumb === thumb && this.dragPosition !== null ? this.dragPosition : this.positionOf(value);
    return { "--_slider-position-start": String(shown("start", start)), "--_slider-position-end": String(shown("end", end)) };
  }

  private interactive(): boolean {
    return !this.disabled && !this.readOnly;
  }

  /** Read the track geometry once; a drag reuses it for every pointer move. */
  private measure(): { start: number; travel: number; thumb: number; rtl: boolean } | null {
    const control = this.controlElement;
    if (!control) return null;
    const rect = control.getBoundingClientRect();
    // The thumb wrapper keeps its resting width while the knob stretches or
    // the handle narrows, so one press reads one travel.
    const thumb = (this.thumbs.end ?? this.thumbs.start)?.getBoundingClientRect().width ?? 0;
    const rtl = getComputedStyle(control).direction === "rtl";
    return { start: rtl ? rect.right : rect.left, travel: Math.max(1, rect.width - thumb), thumb, rtl };
  }

  /** Pointer x to a 0–1 travel fraction of the thumb center, honouring direction. */
  private fractionAt(clientX: number, geometry = this.dragGeometry ?? this.measure()): number {
    if (!geometry) return 0;
    const offset = geometry.rtl ? geometry.start - clientX : clientX - geometry.start;
    return Math.min(1, Math.max(0, (offset - this.grabOffset - geometry.thumb / 2) / geometry.travel));
  }

  /**
   * Pull the shown position toward the nearest step of a stepped range: the
   * thumb leaves a step slowly and crosses the midpoint, where the value
   * changes, quickly. The pull is continuous at the midpoint, so nothing jumps.
   */
  private magnetize(fraction: number): number {
    if (!this.stepped()) return fraction;
    const { min, max, step } = this.bounds();
    const unit = step / (max - min);
    const top = this.positionOf(this.snap(max));
    const nearest = Math.min(top, Math.round(fraction / unit) * unit);
    const half = unit / 2;
    const pull = Math.min(1, Math.max(-1, (fraction - nearest) / half));
    return Math.min(1, Math.max(0, nearest + half * pull * pull * pull));
  }

  /** A track press moves the nearer thumb; two coincident thumbs split by direction. */
  private nearestThumb(fraction: number): SliderThumb {
    if (!this.range) return "end";
    const { start, end } = this.rangeValues();
    const startPosition = this.positionOf(start);
    const endPosition = this.positionOf(end);
    if (startPosition === endPosition) return fraction > startPosition ? "end" : "start";
    return Math.abs(fraction - startPosition) <= Math.abs(fraction - endPosition) ? "start" : "end";
  }

  private detail(thumb: SliderThumb, value: number, previousValue: number): SliderChangeDetail {
    if (!this.range) return { value, previousValue };
    const { start, end } = this.rangeValues();
    return { value, previousValue, thumb, valueStart: start, valueEnd: end };
  }

  private writeValue(thumb: SliderThumb, next: number): void {
    if (!this.range) this.value = String(next);
    else if (thumb === "start") this.valueStart = String(next);
    else this.valueEnd = String(next);
    const input = this.inputs[thumb];
    if (input && input.value !== String(next)) input.value = String(next);
  }

  private setThumbValue(thumb: SliderThumb, next: number): boolean {
    const previousValue = this.thumbValue(thumb);
    if (next === previousValue) return false;
    this.writeValue(thumb, next);
    this.emit<SliderChangeDetail>("slider-change", this.detail(thumb, next, previousValue));
    this.inputs[thumb]?.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
    return true;
  }

  private commit(): void {
    const thumb = this.activeThumb;
    if (!thumb) return;
    const value = this.thumbValue(thumb);
    if (value === this.pressValue) return;
    this.emit<SliderCommitDetail>("slider-commit", this.detail(thumb, value, this.pressValue));
    this.inputs[thumb]?.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
  }

  private applyPosition(position: number | null): void {
    this.dragPosition = position;
    const root = this.rootElement;
    if (!root) return;
    // One write per property on the root: the thumbs, fill, active marks, and
    // a thumb-positioned value all read the same positions.
    for (const [name, value] of Object.entries(this.positionStyles())) root.style.setProperty(name, value);
  }

  /** Hand the press to a thumb: it paints on top, takes focus, and anchors the commit. */
  private beginThumb(thumb: SliderThumb | null): void {
    this.activeThumb = thumb;
    const focused = thumb ?? this.onTop;
    if (thumb) this.onTop = thumb;
    this.pressValue = this.thumbValue(focused);
    this.inputs[focused]?.focus({ preventScroll: true });
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.interactive() || event.button !== 0 || this.pointerId !== null) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.controlElement?.setPointerCapture(event.pointerId);
    this.pressX = event.clientX;
    this.dragGeometry = this.measure();
    const rtl = this.dragGeometry?.rtl ?? false;
    const thumbElement = (event.target as Element | null)?.closest?.(".slider__thumb") as HTMLElement | null;
    const grabbed = thumbElement?.dataset.thumb === "start" ? "start" : thumbElement ? "end" : null;
    let thumb: SliderThumb | null;
    if (thumbElement && grabbed) {
      // Grabbing the thumb keeps the hand where it took hold instead of
      // re-centering the thumb under the pointer. Two thumbs on one spot wait
      // for the drag direction to decide which one moves.
      const rect = thumbElement.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      this.grabOffset = rtl ? -(event.clientX - center) : event.clientX - center;
      const { start, end } = this.rangeValues();
      thumb = this.range && start === end ? null : grabbed;
    } else {
      this.grabOffset = 0;
      thumb = this.nearestThumb(this.fractionAt(event.clientX));
    }
    this.pressed = true;
    this.beginThumb(thumb);
    // A tap on the track settles the nearer thumb on the nearest step with the glide.
    if (!thumbElement && thumb) {
      const { min, max } = this.bounds();
      this.setThumbValue(thumb, this.clampThumb(thumb, this.snap(min + this.fractionAt(event.clientX) * (max - min))));
    }
    this.applyPosition(null);
  };

  /** Pointer moves arrive once per frame; each is one calculation and one style write. */
  private onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    const travel = event.clientX - this.pressX;
    if (!this.dragging && Math.abs(travel) < DRAG_THRESHOLD) return;
    if (this.activeThumb === null) this.beginThumb((this.dragGeometry?.rtl ? -travel : travel) > 0 ? "end" : "start");
    const thumb = this.activeThumb ?? "end";
    this.dragging = true;
    const fraction = this.fractionAt(event.clientX);
    const { min, max } = this.bounds();
    this.setThumbValue(thumb, this.clampThumb(thumb, this.snap(min + fraction * (max - min))));
    this.applyPosition(this.clampPosition(thumb, this.magnetize(fraction)));
  };

  private endPress = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    if (this.controlElement?.hasPointerCapture(event.pointerId)) this.controlElement.releasePointerCapture(event.pointerId);
    this.pointerId = null;
    this.dragGeometry = null;
    this.pressed = false;
    // Dropping data-dragging and the drag position in one render lets the
    // settle transition start from wherever the pointer let go.
    this.dragging = false;
    this.applyPosition(null);
    this.commit();
    this.activeThumb = null;
  };

  private onInput = (event: Event): void => {
    if (!event.isTrusted) return;
    const input = event.currentTarget as HTMLInputElement;
    const thumb = this.thumbOf(input);
    const previousValue = this.thumbValue(thumb);
    const next = this.clampThumb(thumb, this.snap(Number(input.value)));
    if (next === previousValue) {
      // The other thumb stopped this key: hand the native range its value back.
      if (input.value !== String(previousValue)) input.value = String(previousValue);
      return;
    }
    // Keys move the native range; settle the visuals on the new value.
    this.writeValue(thumb, next);
    this.onTop = thumb;
    this.applyPosition(null);
    this.emit<SliderChangeDetail>("slider-change", this.detail(thumb, next, previousValue));
    this.pressValue = previousValue;
  };

  private onChange = (event: Event): void => {
    if (!event.isTrusted) return;
    const thumb = this.thumbOf(event.currentTarget as HTMLInputElement);
    const value = this.thumbValue(thumb);
    if (value !== this.pressValue) this.emit<SliderCommitDetail>("slider-commit", this.detail(thumb, value, this.pressValue));
    this.pressValue = value;
  };

  private onFocus = (event: FocusEvent): void => {
    if (this.range) this.onTop = this.thumbOf(event.currentTarget as HTMLInputElement);
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.readOnly) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.preventDefault();
  };

  /**
   * The inset and dot handles dot every step on an inactive and an active
   * layer. The bar handle draws dots only with step marks too: an end dot
   * inside each inactive end (M3's stop indicator), inner steps under the
   * handle centers, and on a single value the matching start dot on the
   * active layer. A range keeps the start dot in the inactive start piece and
   * adds an end layer for the inactive end piece. Each layer
   * is clipped with its track piece, so no mark shows in a gap or under a handle.
   */
  private renderMarks(layer: "inactive" | "active" | "end") {
    const { min, max, step } = this.bounds();
    const count = Math.floor((max - min) / step + 1e-9) + 1;
    const stepped = this.normalizedMarks() === "steps" && count >= 2 && count <= MAX_MARKS;
    const mark = (index: number) => html`<span class="slider__mark" style=${styleMap({ "--_slider-mark": String((index * step) / (max - min)) })}></span>`;
    const className = `slider__marks${layer === "active" ? " slider__marks--active" : layer === "end" ? " slider__marks--end" : ""}`;
    const render = (content: unknown) => html`<span class=${className} aria-hidden="true">${content}</span>`;
    if (this.normalizedHandle() !== "bar") {
      if (layer === "end") return nothing;
      return stepped ? render(Array.from({ length: count }, (_, index) => mark(index))) : nothing;
    }
    if (!stepped) return nothing;
    const inner = Array.from({ length: count - 2 }, (_, index) => mark(index + 1));
    const startDot = html`<span class="slider__mark slider__mark--start"></span>`;
    const endDot = html`<span class="slider__mark slider__mark--end"></span>`;
    if (layer === "active") return render(this.range ? inner : html`${startDot}${inner}`);
    if (layer === "end") return this.range ? render(html`${inner}${endDot}`) : nothing;
    return render(this.range ? html`${startDot}${inner}` : html`${inner}${endDot}`);
  }

  render() {
    const handle = this.normalizedHandle();
    const size = this.normalizedSize();
    const range = this.range;
    const { min, max, step } = this.bounds();
    const { start, end } = this.rangeValues();
    const valuePosition = this.normalizedValuePosition();
    const labelId = `${this.sliderId}-label`;
    const hasLabel = Boolean(this.label?.trim());
    const valueText = this.displayText();
    const trackSize = this.resolvedTrackSize();
    // One value indicator: in the header while always shown, riding each
    // thumb while shown only during use.
    const headerValue = this.indicatorShown() && this.indicatorAlways();
    const thumbValue = this.indicatorShown() && !this.indicatorAlways();
    // The inset icon belongs to the bar handle from track size 40 with a
    // single value. It is a glyph payload rather than a slot because it
    // paints in two places: one copy in the active cell and one in the
    // inactive cell cross-fade. An auto track renders it and CSS hides it
    // where the size resolves below track 40.
    const iconGlyph = handle === "bar" && (ICON_TRACK_SIZES.has(trackSize) || trackSize === "auto") && !range ? this.icon.trim() : "";
    const iconCopy = (track: "active" | "inactive") => html`<span class=${`slider__icon slider__icon--${track}`} aria-hidden="true"><span class="icon">${iconGlyph}</span></span>`;
    // The value display owns its complete phrase. The thumb rail travels over the
    // control alone, past both edge slots.
    const valueSpan = html`<span class="slider__value" aria-hidden="true"></span>`;
    const header = (hasLabel || headerValue)
      ? html`<span class="slider__header">${hasLabel
        ? html`<span class=${`slider__label${this.showLabel ? "" : " slider__label--visually-hidden"}`} id=${labelId}>${this.label}</span>`
        : nothing}${headerValue ? keyed(`value-${valuePosition}`, valuePosition === "thumb" ? html`<span class="slider__value-rail">${valueSpan}</span>` : valueSpan) : nothing}</span>`
      : nothing;
    // Slotted start and end content names the ends of the range beside the
    // track; each render projects what is placed now.
    const startNodes = this.slotted("start");
    const endNodes = this.slotted("end");
    const edge = (which: "start" | "end", nodes: Node[]) => nodes.length ? html`<span class=${`slider__edge slider__edge--${which}`}>${nodes}</span>` : nothing;
    // The state layer exists only in the dot handle; the value indicator rides
    // inside each thumb and shows the live text, so it updates while dragging.
    const halo = handle === "dot" ? html`<span class="slider__halo" aria-hidden="true"></span>` : nothing;
    // Each thumb wraps its own native range: in a range the start input is
    // named by the label plus labelStart, the end input by the label plus
    // labelEnd, and each announces the other thumb as its reach. The form
    // names follow material-web: nameStart falls back to name, nameEnd to
    // nameStart.
    const thumb = (which: SliderThumb) => {
      const value = range ? (which === "start" ? start : end) : this.currentValue();
      const text = range ? String(value) : valueText;
      const thumbLabelId = `${this.sliderId}-${which}`;
      const labelledBy = range ? `${hasLabel ? `${labelId} ` : ""}${thumbLabelId}` : hasLabel ? labelId : undefined;
      const name = !range ? this.name : which === "start" ? this.nameStart || this.name : this.nameEnd || this.nameStart || this.name;
      return html`<span class=${`slider__thumb slider__thumb--${which}`} data-thumb=${which} data-active=${ifDefined(this.pressed && this.activeThumb === which ? "" : undefined)} data-on-top=${ifDefined(range && this.onTop === which ? "" : undefined)} ${ref(which === "start" ? this.setStartThumb : this.setEndThumb)}>${halo}<span class="slider__knob" aria-hidden="true"></span>${thumbValue ? html`<span class="slider__value-indicator" aria-hidden="true"></span>` : nothing}${range ? html`<span class="slider__thumb-label" id=${thumbLabelId}>${which === "start" ? this.labelStart : this.labelEnd}</span>` : nothing}<input class="slider__input" type="range" min=${String(min)} max=${String(max)} step=${String(step)} .value=${String(value)} name=${ifDefined(name || undefined)} form=${ifDefined(this.form || undefined)} ?disabled=${this.disabled} aria-labelledby=${ifDefined(labelledBy)} aria-valuetext=${text} aria-valuemin=${ifDefined(range && which === "end" ? String(start) : undefined)} aria-valuemax=${ifDefined(range && which === "start" ? String(end) : undefined)} aria-readonly=${ifDefined(this.readOnly ? "true" : undefined)} data-thumb=${which} ${ref(which === "start" ? this.setStartInput : this.setEndInput)} @input=${this.onInput} @change=${this.onChange} @keydown=${this.onKeyDown} @focus=${this.onFocus}></span>`;
    };

    return html`<div class="slider" data-handle=${handle} data-size=${ifDefined(size)} data-track-size=${trackSize} data-marks=${this.normalizedMarks()} data-value-position=${valuePosition} data-value-indicator-surface=${this.indicatorSurface()} data-range=${ifDefined(range ? "" : undefined)} data-value-indicator=${ifDefined(thumbValue ? "" : undefined)} data-icon=${ifDefined(iconGlyph ? "" : undefined)} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-pressed=${ifDefined(this.pressed ? "" : undefined)} data-dragging=${ifDefined(this.dragging ? "" : undefined)} data-instant=${ifDefined(this.instant ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-readonly=${ifDefined(this.readOnly ? "" : undefined)} style=${styleMap(this.positionStyles())} ${ref(this.setRootElement)}>${header}<div class="slider__body">${edge("start", startNodes)}<div class="slider__control" ${ref(this.setControlElement)} @pointerdown=${this.onPointerDown} @pointermove=${this.onPointerMove} @pointerup=${this.endPress} @pointercancel=${this.endPress} @lostpointercapture=${this.endPress}><span class="slider__track" aria-hidden="true"></span>${range && handle === "bar" ? html`<span class="slider__track slider__track--end" aria-hidden="true"></span>` : nothing}${this.renderMarks("inactive")}${this.renderMarks("end")}<span class="slider__indicator" aria-hidden="true"></span>${this.renderMarks("active")}${iconGlyph ? html`${iconCopy("active")}${iconCopy("inactive")}` : nothing}${range ? thumb("start") : nothing}${thumb("end")}</div>${edge("end", endNodes)}</div></div>`;
  }
}
