import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const progressRecipe = defineRecipe({
  name: "Progress",
  slug: "progress",
  reconciliation: {
    signals: ["progress", "progress-bar", "progressbar", "loading-bar"],
  },
  tag: "n-progress",
  description: "Progress bar or ring for determinate and indeterminate task status.",
  version: "1.1.0",
  source: "src/components/progress/progress.recipe.ts",
  summary:
    "The consumer controls the value; Progress exposes determinate and indeterminate status as a bar or, with circular, as a compact ring.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps the System indicator and track; brand uses Brand primary on the recessed surface." },
    { name: "value", type: "string", default: "0", description: "Current numeric value. Empty string renders the indeterminate state." },
    { name: "min", type: "string", default: "0", description: "Minimum value." },
    { name: "max", type: "string", default: "100", description: "Maximum value." },
    { name: "label", type: "string", default: "Progress", description: "Progress label. Visible above the bar; with circular it stays the accessible name but is visually hidden." },
    { name: "showValue", type: "boolean", default: true, description: "Show the formatted percentage value: above the bar, or beside the ring with circular." },
    { name: "circular", type: "boolean", default: false, description: "Draws a compact ring at the Spinner 16 geometry instead of the bar, for toolbars and other tight rows." },
    { name: "ringSize", attribute: "ring-size", type: ["16", "40"], default: "16", systemIndex: true, description: "Diameter of the circular ring in pixels. 16 sits in a toolbar row with the value beside it; 40 stands over a picture being uploaded, with the value inside the ring. Applies with circular." },
    { name: "width", type: ["bounded", "full"], default: "bounded", description: "bounded keeps the bar within its 320 toolbar width; full stretches it across the available space, for a result list or a reading lane." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    width: ["bounded", "full"],
    ringSize: ["16", "40"],
    state: ["progressing", "complete", "indeterminate"],
  },
  defaults: {
    appearance: "neutral",
    value: "0",
    min: "0",
    max: "100",
    label: "Progress",
    showValue: "true",
    circular: "false",
    ringSize: "16",
    width: "bounded",
  },
  playgroundDefaults: { value: "56", label: "Upload progress", circular: false },
  previewCustomElement: true,
  previewGroupOrder: ["Examples"],
  previewGroupNotes: {
    Examples: "Label displays the task and percentage.",
  },
  previewCss: `
[data-playground-id="progress-playground"] .playground__preview.recipe-playground-preview {
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
}

/* width=full fills the stage, so the bar shows how far it stretches. */
[data-playground-id="progress-playground"] .playground__preview.recipe-playground-preview:has(n-progress[width="full"]:not([circular])) {
  inline-size: var(--container-full);
}
  `,
  playgroundStage: {
    web: `<n-progress appearance="{{appearance}}" label="{{label}}" value="{{value}}" min="0" max="100" show-value="{{showValue}}"{{#circular}} circular ring-size="{{ringSize}}"{{/circular}}{{#width}} width="{{width}}"{{/width}}></n-progress>`,
  },
  slots: [],
  tokens: {},
  states: ["progressing", "complete", "indeterminate", "reduced-motion"],
  capabilities: {
    interaction: {
      nativeControl: "progressbar",
      stateSync: ["data-progressing", "data-complete", "data-indeterminate", "aria-valuenow", "aria-valuemin", "aria-valuemax"],
    },
    motion: {
      loop: { hook: "keyframe-loop", semantic: "loop-pulse-1500" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Root uses role='progressbar'.",
      "Determinate progress exposes aria-valuenow, aria-valuemin, and aria-valuemax.",
      "Indeterminate progress omits aria-valuenow and uses [data-indeterminate].",
      "Visible label text identifies the task represented by the bar; circular keeps the label only as the progressbar's accessible name.",
    ],
  },
  semantics: {
    root: {
      element: "div",
      class: "progress",
      requiredAttributes: ["role='progressbar'", "aria-valuemin", "aria-valuemax", "aria-valuenow when determinate"],
    },
    label: {
      element: "span",
      class: "progress__label",
    },
    value: {
      element: "span",
      class: "progress__value",
    },
    track: {
      element: "div",
      class: "progress__track",
    },
    indicator: {
      element: "div",
      class: "progress__indicator",
    },
    ring: {
      element: "svg",
      class: "progress__ring",
      requiredAttributes: ["aria-hidden='true'"],
    },
  },
  constraints: [
    "appearance=brand changes only the indicator to --brand-color-primary and the bar track to --background-dim2; the circular ring track keeps the Spinner's --border-a20. Labels and values retain System foregrounds. The omitted or neutral appearance preserves existing paint.",
    "width=bounded keeps the bar at most --container-320 wide, the toolbar measure; width=full lets it fill its container, so a list of results or a bar in a reading lane reads across the whole line. The ring ignores width.",
    "Use Progress when task progress is known or can be represented as indeterminate; use Spinner for compact unknown loading, and Slider when the user sets the value.",
    "Expose boolean status through presence attributes.",
    "Determinate fill transitions inline-size with the --enter-200 intent; the indeterminate sweep uses the --loop-pulse-1500 repeating intent and inherits the app loop pace independently.",
    "Reduced motion removes transition timing and indeterminate travel.",
    "circular replaces the track with a 16px ring and a 2px stroke, the Spinner 16 geometry, filling clockwise from the top. The label stays the progressbar's accessible name but is visually hidden; showValue sets the percentage beside the ring. Indeterminate rings pulse with the shared Loading pulse (--loop-pulse-1500), the pulse Skeleton uses, instead of travelling.",
    "Inside another control, such as an icon-only Button, set aria-hidden on a circular Progress and give the control an accessible name that carries the value.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", value: "56", label: "Upload progress" },
      html: '<n-progress appearance="brand" label="Upload progress" value="56"></n-progress>',
      webComponentHtml: '<n-progress appearance="brand" label="Upload progress" value="56"></n-progress>',
    },
    {
      id: "width-bounded", title: "width=bounded", previewLabel: "width=bounded", group: "Width",
      props: { width: "bounded", value: "68", label: "Use the colour the machine recommends" },
      html: '<n-progress width="bounded" label="Use the colour the machine recommends" value="68"></n-progress>',
      webComponentHtml: '<n-progress width="bounded" label="Use the colour the machine recommends" value="68"></n-progress>',
    },
    {
      id: "width-full", title: "width=full", previewLabel: "width=full", group: "Width",
      props: { width: "full", value: "68", label: "Use the colour the machine recommends" },
      html: '<n-progress width="full" label="Use the colour the machine recommends" value="68"></n-progress>',
      webComponentHtml: '<n-progress width="full" label="Use the colour the machine recommends" value="68"></n-progress>',
    },
    {
      id: "circular", title: "circular", previewLabel: "circular", group: "Circular",
      props: { circular: "true", value: "24", label: "Context usage" },
      html: '<n-progress circular label="Context usage" value="24"></n-progress>',
      webComponentHtml: '<n-progress circular label="Context usage" value="24"></n-progress>',
    },
    {
      id: "circular-40", title: "ring-size 40", previewLabel: "ring-size 40", group: "Circular",
      props: { circular: "true", ringSize: "40", value: "56", label: "Uploading" },
      html: '<n-progress circular ring-size="40" label="Uploading" value="56"></n-progress>',
      webComponentHtml: '<n-progress circular ring-size="40" label="Uploading" value="56"></n-progress>',
    },
    {
      id: "default",
      title: "Label",
      previewLabel: "Label",
      group: "Examples",
      props: { value: "56", label: "Upload progress" },
      html: '<n-progress label="Upload progress" value="56"></n-progress>',
      webComponentHtml: '<n-progress label="Upload progress" value="56"></n-progress>',
    },
  ],
});

export class NProgress extends NanaosElement {
  static readonly tag = "n-progress";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() value = "0";
  @property() min = "0";
  @property() max = "100";
  @property() label = "Progress";
  @property({ type: Boolean, attribute: "show-value" }) showValue = true;
  @property({ type: Boolean, reflect: true }) circular = false;
  @property({ reflect: true }) width: "bounded" | "full" = "bounded";
  @property({ attribute: "ring-size", reflect: true }) ringSize: "16" | "40" = "16";

  private numericValue(): number | null {
    if (this.value === "") return null;
    const value = Number(this.value);
    return Number.isFinite(value) ? value : null;
  }

  private numericMin(): number {
    const value = Number(this.min);
    return Number.isFinite(value) ? value : 0;
  }

  private numericMax(): number {
    const value = Number(this.max);
    return Number.isFinite(value) ? value : 100;
  }

  private percent(): number {
    const value = this.numericValue();
    if (value === null) return 0;
    const min = this.numericMin();
    const max = this.numericMax();
    if (max <= min) return 0;
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  }

  render() {
    const value = this.numericValue();
    const min = this.numericMin();
    const max = this.numericMax();
    const percent = Math.round(this.percent());
    const indeterminate = value === null;
    const complete = !indeterminate && percent >= 100;
    const valueLabel = this.showValue ? html`<span class="progress__value">${indeterminate ? "Loading" : `${percent}%`}</span>` : nothing;
    // The ring's geometry lives in SVG attributes: pathLength 100 makes the
    // dash offset the unfilled percentage, and the rotation starts it at the top.
    // The 40 ring holds its value inside; while indeterminate it only pulses.
    const large = this.circular && this.ringSize === "40";
    const [box, centre, radius] = large ? [40, 20, 18] : [16, 8, 7];
    const ringValue = large && indeterminate ? nothing : valueLabel;
    const children = this.circular
      ? html`<svg class="progress__ring" viewBox=${`0 0 ${box} ${box}`} aria-hidden="true"><circle class="progress__ring-track" cx=${centre} cy=${centre} r=${radius}></circle><circle class="progress__ring-indicator" cx=${centre} cy=${centre} r=${radius} pathLength="100" stroke-dasharray="100" transform=${`rotate(-90 ${centre} ${centre})`} style=${styleMap({ strokeDashoffset: String(indeterminate ? 0 : 100 - percent) })}></circle></svg>${ringValue}`
      : html`<span class="progress__label">${this.label}</span>${valueLabel}<div class="progress__track"><div class="progress__indicator" style=${indeterminate ? nothing : styleMap({ inlineSize: `${percent}%` })}></div></div>`;

    return html`<div class="progress" data-circular=${ifDefined(this.circular ? "" : undefined)} data-ring-size=${ifDefined(large ? "40" : undefined)} data-width=${this.width === "full" ? "full" : "bounded"} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} role="progressbar" aria-label=${this.label} aria-valuemin=${String(min)} aria-valuemax=${String(max)} aria-valuenow=${ifDefined(indeterminate ? undefined : String(value))} data-indeterminate=${ifDefined(indeterminate ? "" : undefined)} data-complete=${ifDefined(complete ? "" : undefined)} data-progressing=${ifDefined(!indeterminate && !complete ? "" : undefined)}>${children}</div>`;
  }
}

