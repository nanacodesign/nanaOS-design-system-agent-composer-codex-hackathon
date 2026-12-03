import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const paneTriggerRecipe = defineRecipe({
  name: "Pane Trigger",
  slug: "pane-trigger",
  reconciliation: {
    signals: ["pane-toggle", "pane-trigger", "sidebar-toggle", "panel-toggle"],
  },
  tag: "n-pane-trigger",
  description: "A disclosure button whose pane column stays filled while its panel is open.",
  version: "1.0.0",
  source: "src/components/pane-trigger/pane-trigger.recipe.ts",
  summary: "Shared Sidebar and Search Dialog pane control with an animated open-state indicator.",
  props: [
    { name: "label", type: "string", default: "Toggle pane", description: "Accessible name describing the controlled pane." },
    { name: "open", type: "boolean", default: false, description: "Actual pane visibility. Fills the column and sets aria-expanded when true." },
    { name: "controls", type: "string", default: "", description: "ID of the controlled pane, forwarded to the native button as aria-controls." },
    { name: "side", type: ["start", "end"], default: "start", description: "The edge the pane stands at, in the reading direction: start is the left in a left-to-right page and the right in a right-to-left one. The drawn column follows it." },
    { name: "size", type: ["32", "48"], default: "32", description: "Control target size in CSS pixels." },
    { name: "shape", type: ["rectangle", "round"], default: "rectangle", description: "Hover and active background shape. rectangle keeps the rounded square; round makes it circular." },
  ],
  variants: { side: ["start", "end"], size: ["32", "48"], shape: ["rectangle", "round"] },
  sizeRelations: {
    axis: "size",
    anchor: "frameDimension",
    relations: {
      frameDimension: { kind: "semantic-token", family: "dimension", progression: "strict", values: { "32": "--dimension-32", "48": "--dimension-48" } },
    },
  },
  defaults: { label: "Toggle pane", controls: "", side: "start", size: "32", shape: "rectangle" },
  slots: [],
  tokens: {},
  states: ["open", "hover", "active", "focus-visible"],
  capabilities: {
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-300" },
      exit: { hook: "presence-attr", semantic: "exit-300" },
      reducedMotion: "instant",
    },
    interaction: { nativeControl: "button", focus: ["focus-visible"], runtime: "Native click toggles open and emits pane-trigger-change; the consumer synchronizes pane visibility." },
  },
  accessibility: {
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: { "button.Enter": "Toggle pane visibility.", "button.Space": "Toggle pane visibility." },
    ariaRequirements: [
      "Native button carries an accessible label, aria-expanded, and aria-controls when controls is supplied.",
      "Enter and Space activate the button.",
      "The decorative pane drawing is aria-hidden. Reduced motion changes the fill instantly.",
    ],
  },
  semantics: { root: { element: "button", class: "pane-trigger", requiredAttributes: ["type='button'", "aria-label", "aria-expanded"] } },
  events: [{ name: "pane-trigger-change", detail: "{ open: boolean, previousOpen: boolean }", description: "Emitted on activation. Synchronize the controlled pane with detail.open." }],
  constraints: [
    "The pane owner synchronizes open for every visibility change, including dismissal and responsive changes.",
    "Hover and press fill the pane column as a transient micro-interaction; aria-expanded keeps it filled while the pane is open.",
    "The CSS-drawn indicator reuses animated-toggle-icon; all semantic icons continue to use the Material Symbols registry.",
    "Sidebar consumes the pane-trigger class API on its native buttons and retains ownership of desktop, mobile, and peek state.",
  ],
  playgroundStage: {
    web: `<n-pane-trigger label="{{label}}"{{#controls}} controls="{{controls}}"{{/controls}} side="{{side}}" size="{{size}}" shape="{{shape}}"{{#open}} open{{/open}}></n-pane-trigger>`,
  },
  examples: [
    { id: "default", title: "Closed", group: "State", props: {}, html: '<button class="pane-trigger" type="button" aria-label="Toggle pane" aria-expanded="false"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger></n-pane-trigger>' },
    { id: "open", title: "Open", group: "State", props: { open: "true" }, html: '<button class="pane-trigger" type="button" aria-label="Toggle pane" aria-expanded="true"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger open></n-pane-trigger>' },
    { id: "start", title: "start", group: "Side", props: { side: "start", open: "true" }, html: '<button class="pane-trigger" type="button" data-side="start" aria-label="Toggle navigation" aria-expanded="true"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger label="Toggle navigation" open></n-pane-trigger>' },
    { id: "end", title: "end", group: "Side", props: { side: "end", open: "true" }, html: '<button class="pane-trigger" type="button" data-side="end" aria-label="Toggle properties" aria-expanded="true"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger label="Toggle properties" side="end" open></n-pane-trigger>' },
    { id: "size-32", title: "32", group: "Size", props: { size: "32" }, html: '<button class="pane-trigger" type="button" data-size="32" aria-label="Toggle pane" aria-expanded="false"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger></n-pane-trigger>' },
    { id: "size-48", title: "48", group: "Size", props: { size: "48" }, html: '<button class="pane-trigger" type="button" data-size="48" aria-label="Toggle pane" aria-expanded="false"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger size="48"></n-pane-trigger>' },
    { id: "shape-rectangle", title: "rectangle", group: "Shape", props: { shape: "rectangle" }, html: '<button class="pane-trigger" type="button" data-shape="rectangle" aria-label="Toggle pane" aria-expanded="false"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger shape="rectangle"></n-pane-trigger>' },
    { id: "shape-round", title: "round", group: "Shape", props: { shape: "round" }, html: '<button class="pane-trigger" type="button" data-shape="round" aria-label="Toggle pane" aria-expanded="false"><span class="animated-toggle-icon" aria-hidden="true"></span></button>', webComponentHtml: '<n-pane-trigger shape="round"></n-pane-trigger>' },
  ],
});

export class NPaneTrigger extends NanaosElement {
  static readonly tag = "n-pane-trigger";

  @property() label = "Toggle pane";
  @property({ type: Boolean, reflect: true }) open = false;
  @property() controls = "";
  @property({ reflect: true }) side: "start" | "end" = "start";
  @property({ reflect: true }) size: "32" | "48" = "32";
  @property({ reflect: true }) shape: "rectangle" | "round" = "rectangle";

  private toggle = (): void => {
    const previousOpen = this.open;
    this.open = !previousOpen;
    this.emit("pane-trigger-change", { open: this.open, previousOpen });
  };

  render() {
    return html`<button class="pane-trigger" type="button" aria-label=${this.label} aria-expanded=${String(this.open)} aria-controls=${ifDefined(this.controls || undefined)} data-side=${this.side === "end" ? "end" : "start"} data-size=${this.size === "48" ? "48" : "32"} data-shape=${this.shape === "round" ? "round" : "rectangle"} @click=${this.toggle}><span class="animated-toggle-icon" aria-hidden="true"></span></button>`;
  }
}

