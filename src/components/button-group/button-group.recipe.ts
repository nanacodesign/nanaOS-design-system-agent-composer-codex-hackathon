import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

export type ButtonGroupOrientation = "horizontal" | "vertical";
export type ButtonGroupConnection = "standard" | "connected";
export type ButtonGroupGap = "0" | "4" | "8" | "16" | "32";
export type ButtonGroupLabel = string;

const buttonGroupRecipe = defineRecipe({
  name: "Button Group",
  slug: "button-group",
  reconciliation: {
    signals: ["button-group", "button-bar", "action-group"],
  },
  tag: "n-button-group",
  description:
    "Invisible structural container for standard or connected button sets. Controls orientation, edge geometry, and spacing only.",
  version: "4.0.0",
  source: "src/components/button-group/button-group.recipe.ts",
  summary:
    "Invisible structural grouping for Button children. Standard preserves each child's shape; connected uses matching small-radius rectangular inner corners and rounded exposed ends. Both connections honor the declared gap. Each child owns its size, surface, and content. Selection coordination belongs to Chip Group.",
  props: [
    {
      name: "orientation",
      type: ["horizontal", "vertical"],
      default: "horizontal",
      description: "Layout direction for the grouped controls.",
    },
    {
      name: "connection",
      type: ["standard", "connected"],
      default: "standard",
      description: "Visual grouping model. standard preserves each child Button's shape; connected uses rectangular inner corners and rounded exposed ends. Both modes honor gap.",
    },
    {
      name: "gap",
      type: ["0", "4", "8", "16", "32"],
      default: "8",
      description: "Spacing between children, mapped 1:1 to --spacing-{gap}. Both standard and connected support 0, 4, 8, 16, and 32 without automatic overrides.",
    },
    {
      name: "wrap",
      type: "boolean",
      default: false,
      description: "Lets a standard horizontal group continue on the next line when its Buttons do not fit, with the same gap between lines. Without it the group keeps one line. A connected or vertical group ignores it.",
    },
    {
      name: "label",
      type: "string",
      default: "Button group",
      description: "Accessible name forwarded to the internal role='group' container.",
    },
  ],
  variants: {
    orientation: ["horizontal", "vertical"],
    connection: ["standard", "connected"],
    gap: ["0", "4", "8", "16", "32"],
  },
  defaults: {
    orientation: "horizontal",
    connection: "standard",
    gap: "8",
    wrap: "false",
    label: "Button group",
  },
  catalog: {
    page: "companion",
    targetSlug: "button",
    mode: "group",
    anchor: "playground",
  },
  slots: [
    {
      name: "default",
      description:
        "Grouped controls. Use Button children for standard / connected groups; Input, .button-group__separator, and .button-group__text remain supported for non-selecting action compositions.",
      className: "button-group",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "horizontal", "vertical"],
  externalSource: {
    materialCompose:
      "https://developer.android.com/reference/kotlin/androidx/compose/material3/ButtonGroupDefaults",
    materialAndroid:
      "https://github.com/material-components/material-components-android/blob/master/docs/components/Button.md#button-groups",
  },
  markup: {
    compositionTrees: [
      {
        name: "Standard Button Group",
        description: "Invisible group wrapper with separated Button children.",
        lines: [
          "ButtonGroup[data-connection='standard'][data-gap]",
          "└─ Button[]",
        ],
      },
      {
        name: "Connected Button Group",
        description: "Invisible group wrapper with matching rectangular inner corners and rounded exposed ends. The declared gap is honored for every Button surface.",
        lines: [
          "ButtonGroup[data-connection='connected'][data-gap]",
          "└─ Button[]",
        ],
      },
    ],
  },
  capabilities: {
    interaction: {
      nativeControl: "button",
      roles: ["group"],
      keyboard: ["Tab"],
      stateSync: [
        "data-orientation",
        "data-connection",
        "data-gap",
        "data-wrap",
        "role",
        "aria-label",
      ],
      events: [],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Root uses role='group' to announce related actions as one set.",
      "Root must have an accessible name via the label prop in the Web Component or aria-label / aria-labelledby in static markup.",
      "Individual grouped buttons keep their own native button semantics and disabled state.",
      "The group does not coordinate selection. For single/multi-select among button-like choices, use Chip Group.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "group.Tab": "Move focus between each grouped control in document order.",
      "button.Enter": "Activate the focused action button.",
      "button.Space": "Activate the focused action button.",
    },
  },
  semantics: {
    root: {
      element: "div",
      requiredAttributes: ["role='group'", "aria-label"],
    },
    button: {
      element: "button",
      requiredAttributes: ["type"],
      activation: ["Enter", "Space"],
      disabledPattern: "Use disabled for native buttons and aria-disabled='true' only for non-native compatibility.",
    },
  },
  packageTypes: [
    "ButtonGroupOrientation",
    "ButtonGroupConnection",
    "ButtonGroupGap",
    "ButtonGroupLabel",
  ],
  constraints: [
    "Button Group is purely structural. It does not coordinate selection; use Chip Group for single/multi-select among compact selectable items.",
    "In connection='standard', each child Button owns its size, shape, surface, and icon props. In connection='connected', the group owns the shared corner geometry while child size, surface, and content remain authoritative.",
    "connection, orientation, and gap are non-boolean axes expressed through data-* attributes on the internal .button-group root.",
    "wrap is a presence attribute rendered as data-wrap on the root. A standard horizontal group with it continues on the next line when its Buttons do not fit its container; lines keep the group's gap and start at the same edge. Use it where the available width is not known, such as a row of actions in a Content Layout flow. Connected and vertical groups ignore it.",
    "Both connection modes honor gap=0|4|8|16|32 for every child Button surface. Connection changes corner geometry, never spacing.",
    "Connected inner corners use --border-radius-6. Only the first and last exposed ends are rounded; the end radius follows half the Button height so CSS overlap reduction does not shrink inner corners. Vertical groups round the top and bottom exposed ends. Standard leaves child Button radius untouched.",
    "A connected group at gap=0 is flush: its Buttons share the edge between them. Every Button keeps its whole frame and each later one stands one edge width over the child before it, so a flush group is one edge width narrower for each seam. One edge of a seam is drawn at a time: at rest the earlier Button's, and a Button under the pointer, pressed or disabled draws the seam as its own, so its edge is one colour on all four sides. A pressed Button in a flush group keeps its size and stays joined; in every other group a pressed Button is drawn at 98%.",
    "Gap values map 1:1 to existing --spacing-0/4/8/16/32 tokens; no new spacing tokens are introduced.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  examples: [
    {
      id: "standard",
      title: "Standard",
      group: "Actions",
      props: { connection: "standard", gap: "8", label: "Route actions" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Route actions\" data-orientation=\"horizontal\" data-connection=\"standard\" data-gap=\"8\"><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">home</span><span class=\"button__label\">Start</span></button><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">menu</span><span class=\"button__label\">Directions</span></button><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">link</span><span class=\"button__label\">Share</span></button></div>",
      webComponentHtml: "<n-button-group connection=\"standard\" gap=\"8\" label=\"Route actions\"><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">home</span><span class=\"button__label\">Start</span></n-button><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">menu</span><span class=\"button__label\">Directions</span></n-button><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">link</span><span class=\"button__label\">Share</span></n-button></n-button-group>",
    },
    {
      id: "connected-round",
      title: "Connected round",
      group: "Actions",
      props: { connection: "connected", gap: "8", label: "View density" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"View density\" data-orientation=\"horizontal\" data-connection=\"connected\" data-gap=\"8\"><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">menu</span><span class=\"button__label\">Comfort</span></button><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">tune</span><span class=\"button__label\">Compact</span></button><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">visibility</span><span class=\"button__label\">Dense</span></button></div>",
      webComponentHtml: "<n-button-group connection=\"connected\" gap=\"8\" label=\"View density\"><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">menu</span><span class=\"button__label\">Comfort</span></n-button><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">tune</span><span class=\"button__label\">Compact</span></n-button><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">visibility</span><span class=\"button__label\">Dense</span></n-button></n-button-group>",
    },
    {
      id: "connected-icons",
      title: "Connected icon buttons",
      group: "Actions",
      props: { connection: "connected", gap: "8", label: "Quick settings" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Quick settings\" data-orientation=\"horizontal\" data-connection=\"connected\" data-gap=\"8\"><button class=\"button button--outlined button--14 button--round button--icon-only\" type=\"button\" aria-label=\"Tune\"><span class=\"button__icon icon\" aria-hidden=\"true\">tune</span></button><button class=\"button button--outlined button--14 button--round button--icon-only\" type=\"button\" aria-label=\"Visibility\"><span class=\"button__icon icon\" aria-hidden=\"true\">visibility</span></button><button class=\"button button--outlined button--14 button--round button--icon-only\" type=\"button\" aria-label=\"Link\"><span class=\"button__icon icon\" aria-hidden=\"true\">link</span></button></div>",
      webComponentHtml: "<n-button-group connection=\"connected\" gap=\"8\" label=\"Quick settings\"><n-button surface=\"outlined\" shape=\"round\" aria-label=\"Tune\" slots=\"icon-only\"><span class=\"button__icon icon\" aria-hidden=\"true\">tune</span></n-button><n-button surface=\"outlined\" shape=\"round\" aria-label=\"Visibility\" slots=\"icon-only\"><span class=\"button__icon icon\" aria-hidden=\"true\">visibility</span></n-button><n-button surface=\"outlined\" shape=\"round\" aria-label=\"Link\" slots=\"icon-only\"><span class=\"button__icon icon\" aria-hidden=\"true\">link</span></n-button></n-button-group>",
    },
    {
      id: "states",
      title: "States",
      group: "States",
      props: { connection: "standard", gap: "8", label: "Button states" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Button states\" data-orientation=\"horizontal\" data-connection=\"standard\" data-gap=\"8\"><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Enabled</span></button><button class=\"button button--outlined button--16 button--round button--icon-start is-focus\" type=\"button\"><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Focused</span></button><button class=\"button button--outlined button--16 button--round button--icon-start\" type=\"button\" disabled><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Disabled</span></button></div>",
      webComponentHtml: "<n-button-group connection=\"standard\" gap=\"8\" label=\"Button states\"><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Enabled</span></n-button><n-button surface=\"outlined\" shape=\"round\" slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Focused</span></n-button><n-button surface=\"outlined\" shape=\"round\" disabled slots=\"label start-icon\"><span class=\"button__icon icon\" aria-hidden=\"true\">verified</span><span class=\"button__label\">Disabled</span></n-button></n-button-group>",
    },
    {
      id: "wrap",
      title: "Wrap",
      group: "Actions",
      props: { connection: "standard", gap: "8", wrap: "true", label: "Next steps" },
      html: "<div class=\"button-group\" role=\"group\" aria-label=\"Next steps\" data-orientation=\"horizontal\" data-connection=\"standard\" data-gap=\"8\" data-wrap><a class=\"button button--filled button--16 button--round\" href=\"#\"><span class=\"button__label\">Start a project</span></a><a class=\"button button--outlined button--16 button--round\" href=\"#\"><span class=\"button__label\">See the work</span></a><a class=\"button button--outlined button--16 button--round\" href=\"#\"><span class=\"button__label\">Read the guide</span></a></div>",
      webComponentHtml: "<n-button-group wrap connection=\"standard\" gap=\"8\" label=\"Next steps\"><n-button as=\"a\" href=\"#\" shape=\"round\" label=\"Start a project\"></n-button><n-button as=\"a\" href=\"#\" surface=\"outlined\" shape=\"round\" label=\"See the work\"></n-button><n-button as=\"a\" href=\"#\" surface=\"outlined\" shape=\"round\" label=\"Read the guide\"></n-button></n-button-group>",
    },
  ],
});

const BUTTON_GROUP_ORIENTATIONS = ["horizontal", "vertical"];
const BUTTON_GROUP_CONNECTIONS = ["standard", "connected"];
const BUTTON_GROUP_GAPS = ["0", "4", "8", "16", "32"];

export class NButtonGroup extends NanaosElement {
  static readonly tag = "n-button-group";

  @property({ reflect: true }) orientation: ButtonGroupOrientation = "horizontal";
  @property({ reflect: true }) connection: ButtonGroupConnection = "standard";
  @property({ reflect: true }) gap: ButtonGroupGap = "8";
  @property({ type: Boolean, reflect: true }) wrap = false;
  @property() label = "Button group";

  private normalizeOption<T extends string>(value: string, options: string[], fallback: T): T {
    return (options.includes(value) ? value : fallback) as T;
  }

  private normalizedOrientation(): ButtonGroupOrientation {
    return this.normalizeOption(this.orientation, BUTTON_GROUP_ORIENTATIONS, "horizontal");
  }

  private normalizedConnection(): ButtonGroupConnection {
    return this.normalizeOption(this.connection, BUTTON_GROUP_CONNECTIONS, "standard");
  }

  private normalizedGap(): ButtonGroupGap {
    return this.normalizeOption(this.gap, BUTTON_GROUP_GAPS, "8");
  }

  render() {
    const orientation = this.normalizedOrientation();
    const connection = this.normalizedConnection();
    // Connection owns corners; gap remains independent in both modes.
    const gap = this.normalizedGap();

    return html`<div class="button-group" role="group" aria-label=${this.label || "Button group"} data-orientation=${orientation} data-connection=${connection} data-gap=${gap} data-wrap=${ifDefined(this.wrap ? "" : undefined)}>${this.slotted()}</div>`;
  }
}

