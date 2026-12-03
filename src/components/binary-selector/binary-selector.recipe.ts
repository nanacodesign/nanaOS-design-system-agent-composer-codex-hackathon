import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";

const BINARY_SELECTOR_CONTENT_SLOTS = {
  values: ["label", "start-icon"],
  defaults: ["label", "start-icon"],
  singleWhenLabelHidden: true,
} as const;

const BINARY_SELECTOR_SURFACES = ["outlined", "filled", "transparent"] as const;
const BINARY_SELECTOR_DISPLAY_VALUES = ["current", "next"] as const;
const BINARY_SELECTOR_SIZES = ["14", "16", "18"] as const;
const BINARY_SELECTOR_SHAPES = ["rectangle", "round"] as const;
const BINARY_SELECTOR_DEFAULT_OPTIONS = '[{"value":"en","label":"EN","lang":"en","icon":"language"},{"value":"ko","label":"한글","lang":"ko","icon":"language"}]';
const BINARY_SELECTOR_PLAYGROUND_OPTIONS = '[{"value":"light","label":"Light","icon":"light_mode"},{"value":"dark","label":"Dark","icon":"dark_mode"}]';
const BINARY_SELECTOR_PLAYGROUND_CSS = `
[data-playground-id="binary-selector-playground"] .playground__viewport {
  background: var(--background-default);
  color: var(--foreground-default);
}
`;
const BINARY_SELECTOR_PLAYGROUND_STAGE = `<n-binary-selector label="{{label}}" value="{{value}}" options='${BINARY_SELECTOR_PLAYGROUND_OPTIONS}' surface="{{surface}}" slots="{{slots}}" display-value="{{displayValue}}" size="{{size}}" shape="{{shape}}"></n-binary-selector>`;

export type BinarySelectorSurface = (typeof BINARY_SELECTOR_SURFACES)[number];
export type BinarySelectorDisplayValue = (typeof BINARY_SELECTOR_DISPLAY_VALUES)[number];
export type BinarySelectorSize = (typeof BINARY_SELECTOR_SIZES)[number];
export type BinarySelectorShape = (typeof BINARY_SELECTOR_SHAPES)[number];

export type BinarySelectorOption = {
  value: string;
  label: string;
  icon?: string;
  iconFill?: boolean;
  lang?: string;
};

export type BinarySelectorChangeDetail = {
  value: string;
  previousValue: string;
};

const binarySelectorRecipe = defineRecipe({
  name: "Binary Selector",
  slug: "binary-selector",
  reconciliation: {
    signals: ["binary-selector", "theme-toggle", "mode-switcher", "language-switcher"],
  },
  tag: "n-binary-selector",
  description: "A single action that switches between two named values.",
  version: "3.0.0",
  source: "src/components/binary-selector/binary-selector.recipe.ts",
  summary:
    "Named two-value selector with a current-value source of truth, optional next-value display, and a structured value API.",
  catalogTags: [""],
  props: [
    { name: "label", type: "string", default: "Language", description: "Accessible concept label for the selector." },
    { name: "value", type: "string", default: "en", description: "Current option value. Activation selects the other option." },
    { name: "options", type: "Array<{ value: string; label: string; icon?: string; iconFill?: boolean; lang?: string }>", default: BINARY_SELECTOR_DEFAULT_OPTIONS, description: "Exactly two named options. React passes an array; HTML can pass a JSON string. The current option's icon and label are visible by default." },
    { name: "surface", type: ["outlined", "filled", "transparent"], default: "outlined", description: "Surface treatment." },
    { name: "slots", type: "string", default: "", description: "Space-separated visible content: label and start-icon. When omitted, both are shown. Icon content comes from the two options." },
    { name: "displayValue", type: ["current", "next"], default: "current", description: "Visible option value. current shows the value that is currently selected; next shows the value that will be selected when the Binary Selector is activated. value remains the source of truth." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Typography-anchored size axis with minimum frames 32/40/44 and icon-only glyphs 20/20/24. Labeled icons follow the text size; the frame can grow under text zoom. An omitted size follows the nearest size context, else 16." },
    { name: "shape", type: ["rectangle", "round"], default: "round", description: "Shape of the selector frame." },
  ],
  variants: {
    surface: ["outlined", "filled", "transparent"],
    displayValue: ["current", "next"],
    size: ["14", "16", "18"],
    shape: ["rectangle", "round"],
  },
  contentSlots: BINARY_SELECTOR_CONTENT_SLOTS,
  sizeRelations: {
    axis: "size",
    anchor: "labelTypography",
    relations: {
      labelTypography: {
        kind: "typography-style",
        family: "label",
        progression: "strict",
        values: {
          "14": "label-14-style",
          "16": "label-16-style",
          "18": "label-18-style",
        },
      },
      frameDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "14": "--dimension-32",
          "16": "--dimension-40",
          "18": "--dimension-44",
        },
        note: "Minimum visible frame; text zoom can grow it without clipping the label or icon.",
      },
      iconOnlyDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "nondecreasing",
        values: {
          "14": "--dimension-20",
          "16": "--dimension-20",
          "18": "--dimension-24",
        },
        note: "Icon-only glyphs share dimension-20 at sizes 14 and 16; size 18 uses dimension-24. Icons beside a visible label retain the label typography scale.",
      },
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: {
          "14": "--border-radius-6",
          "16": "--border-radius-8",
          "18": "--border-radius-8",
        },
        note: "Rectangle frames share border-radius-8 at sizes 16 and 18; round keeps its pill or circular shape.",
      },
      inlinePadding: {
        kind: "semantic-token",
        family: "spacing",
        progression: "strict",
        values: {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20",
        },
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the binary selector: label type, frame, radius, padding and icon-only glyph",
      markers: ['.binary-selector[data-size="{size}"]'],
    },
  },
  defaults: {
    label: "Language",
    value: "en",
    options: BINARY_SELECTOR_DEFAULT_OPTIONS,
    surface: "outlined",
    displayValue: "current",
    size: "16",
    shape: "round",
  },
  playgroundDefaults: {
    label: "Theme",
    value: "light",
    options: BINARY_SELECTOR_PLAYGROUND_OPTIONS,
    surface: "outlined",
    displayValue: "current",
    size: "16",
    shape: "round",
  },
  playgroundStage: {
    web: BINARY_SELECTOR_PLAYGROUND_STAGE,
  },
  markup: {
    compositionTitle: "Choose the right control",
    compositionTrees: [
      {
        name: "Binary Selector, Toggle, or Switch?",
        description: "Choose by the meaning of the state, not by the visual shape.",
        includeInAnatomy: false,
        lines: [
          "Binary Selector → value + exactly two named options",
          "Toggle → pressed + aria-pressed",
          "Switch → checked + aria-checked",
        ],
        items: [
          {
            selector: "Binary Selector",
            href: "binary-selector.html",
            status: "named value",
            description:
              "Use when one action switches between exactly two named values, such as EN / 한글 or Light / Dark. The current value lives in value and the two labels live in options.",
          },
          {
            selector: "Toggle",
            href: "toggle.html",
            status: "pressed state",
            description:
              "Use for a button action that can be pressed or released, such as Bold or Bookmark. The boolean state is pressed and aria-pressed.",
          },
          {
            selector: "Switch",
            href: "switch.html",
            status: "setting state",
            description:
              "Use for a setting that is enabled or disabled, such as Notifications. The boolean state is checked and aria-checked.",
          },
        ],
      },
      {
        name: "Prompted Audience Switcher",
        description: "Pattern example pairing a state-dependent prompt with a next-displaying Binary Selector.",
        includeInAnatomy: false,
        lines: [
          "AudienceSwitcher",
          "├─ prompt (derived from current audience)",
          "└─ Binary Selector[display-value='next']",
        ],
        items: [
          {
            selector: "Header",
            href: "../patterns/header.html",
            status: "pattern example",
            description:
              "See the Header pattern's optional prompted AudienceSwitcher, which asks Are you human? or Are you an agent? and shows the next named audience value.",
          },
        ],
      },
    ],
  },
  previewGroupNotes: {
    Values:
      "Binary Selector owns exactly two named values. current shows the value that is currently selected; next shows the value that will be selected when the Binary Selector is activated. Use visible labels such as EN, 한글, or 中文; the option payload, not a separate icon state prop, is the source of truth.",
    Surface:
      "Surface owns the visual treatment. Combine surface=outlined with slots=start-icon for a bordered icon-only selector, or surface=transparent with slots=start-icon when no border should be painted.",
    Icon:
      "slots selects the visible label and option icon. slots=start-icon hides the label and requires an icon on both options.",
    "Pattern example":
      "Prompted Audience Switcher composes a state-dependent prompt with display-value=next. The current value remains in value, and activation still selects the other named option.",
  },
  previewGroupPrompts: {
    Values: [
      {
        title: "English ↔ Korean language",
        prompt:
          'Build a nanaOS Binary Selector for English ↔ Korean. Use <n-binary-selector label="Language" value="en" options=\'[{"value":"en","label":"EN","lang":"en","icon":"language"},{"value":"ko","label":"한글","lang":"ko","icon":"language"}]\'></n-binary-selector>. Keep the two named values in one options model and emit binary-selector-change when the value changes.',
      },
      {
        title: "English ↔ Chinese language",
        prompt:
          'Build a nanaOS Binary Selector for English ↔ Chinese. Use native visible labels EN and 中文, a registered language icon, and exactly two options. Keep the current value in value and emit binary-selector-change when the button switches to the other language.',
      },
    ],
  },
  slots: [],
  tokens: {},
  previewCss: `${BINARY_SELECTOR_PLAYGROUND_CSS}
.binary-selector-pattern-example {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-12);
}

.binary-selector-pattern-example__prompt {
  color: var(--foreground-dim1);
}
  `,
  states: ["default", "hover", "focus-visible", "active", "value"],
  capabilities: {
    surface: { surfaceState: { source: "src/capabilities/surface/state/_index.scss", states: ["hover", "pressing"], selection: "named value changes content; no selected shell" } },
    interaction: {
      nativeControl: "button",
      keyboard: ["Enter", "Space"],
      event: "binary-selector-change",
      stateSync: ["aria-label", "data-value", "data-next-value", "data-display-value", "data-size"],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Binary Selector renders a native button with a stable concept label and current/next value in aria-label.",
      "The current option remains the source of truth and is exposed through data-value; the next option is exposed through data-next-value. display-value=next may show the next option without changing value semantics.",
      "slots=label shows the label only, slots=label start-icon shows the icon before the label, and slots=start-icon shows only the icon when both options provide icons; the current and next labels remain in aria-label.",
      "Binary Selector uses named-value button semantics rather than aria-pressed, which is reserved for boolean pressed state.",
      "Exactly two options with distinct values are required; malformed input falls back to the documented default pair.",
      "Option language is forwarded to the visible label through lang when provided.",
      "Option icons are decorative and hidden from assistive technology; the visible option label supplies the meaning.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "button.Enter": "Switch to the other named value.",
      "button.Space": "Switch to the other named value.",
    },
  },
  semantics: {
    root: {
      element: "button",
      class: "binary-selector",
      requiredAttributes: ["type='button'", "aria-label", "data-value", "data-next-value", "data-display-value", "data-size"],
    },
    option: {
      element: "span",
      class: "binary-selector__option",
    },
    icon: {
      element: "span",
      class: "binary-selector__icon icon",
      requiredAttributes: ["aria-hidden='true'"],
    },
    label: {
      element: "span",
      class: "binary-selector__label",
    },
  },
  runtime: {
    attributes: {
      "data-value": "Current named option value.",
      "data-next-value": "The named option selected by activation.",
      "data-display-value": "Whether the current or next option is visible.",
      "data-size": "Visual size. Use 14, 16, or 18.",
    },
    events: {
      "binary-selector-change": "Bubbles after a user or API value change with detail { value, previousValue }.",
    },
  },
  packageTypes: ["BinarySelectorSurface", "BinarySelectorDisplayValue", "BinarySelectorSize", "BinarySelectorShape", "BinarySelectorOption", "BinarySelectorChangeDetail"],
  constraints: [
    "Use Binary Selector for one button that switches between exactly two named values. Use Toggle for boolean pressed state, Switch for settings, and Toggle Group or Radio Group when both choices should be visible at once.",
    "The options payload is the single source of truth for values, visible labels, optional icons, and language metadata; do not add icon-off/icon-on state props.",
    "Use display-value=next only when the control is presented as a next-value action; value remains the current named value and data-next-value remains the value selected by activation.",
    "Hiding the label requires icons on both options. If either option lacks an icon, the component keeps both named values visible.",
    "Options must have exactly two distinct non-empty values and labels. Invalid input falls back to the default English/Korean pair.",
    "Use native language names or product-approved short labels and pass lang for translated visible text. Do not use country flags as language identifiers.",
    "The canonical Audience example maps Agent to smart_toy and Human to face. Keep face for the Human choice so the face portion of the audience visual stays aligned; never replace it with person.",
    "UI icons render through the registered Material Symbols .icon class; no inline SVG or lucide markup.",
    "Components reference semantic tokens only - never primitives.",
  ],
  events: [
    { name: "binary-selector-change", detail: "{ value: string; previousValue: string }", description: "Fires when the selected named value changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Language",
      previewLabel: "value=en",
      group: "Values",
      props: { label: "Language", value: "en", surface: "outlined", size: "16", shape: "round" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "icon-none",
      title: "Label only",
      previewLabel: "slots=label",
      group: "Icon",
      props: { label: "Language", value: "en", slots: "label" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" slots=\"label\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "icon-start",
      title: "Icon and label",
      previewLabel: "slots=label start-icon",
      group: "Icon",
      props: { label: "Language", value: "en", slots: "label start-icon" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" slots=\"label start-icon\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "icon-only",
      title: "Icon only",
      previewLabel: "slots=start-icon",
      group: "Icon",
      props: { label: "Language", value: "en", slots: "start-icon" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round binary-selector--icon-only\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" slots=\"start-icon\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "language-korean",
      title: "Korean selected",
      previewLabel: "value=ko",
      group: "Values",
      props: { label: "Language", value: "ko" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: 한글. Switch to EN.\" data-value=\"ko\" data-next-value=\"en\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"ko\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">한글</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"ko\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "language-chinese",
      title: "English / Chinese",
      previewLabel: "value=en",
      group: "Values",
      props: { label: "Language", value: "en" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: EN. Switch to 中文.\" data-value=\"en\" data-next-value=\"zh\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"zh\",\"label\":\"中文\",\"lang\":\"zh\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "theme",
      title: "Dark / Light",
      previewLabel: "value=light",
      group: "Values",
      props: { label: "Theme", value: "light" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Theme: Light. Switch to Dark.\" data-value=\"light\" data-next-value=\"dark\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">light_mode</span><span class=\"binary-selector__label\">Light</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Theme\" value=\"light\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"light\",\"label\":\"Light\",\"icon\":\"light_mode\"},{\"value\":\"dark\",\"label\":\"Dark\",\"icon\":\"dark_mode\"}]'></n-binary-selector>",
    },
    {
      id: "volume",
      title: "Volume Off / Volume Up",
      previewLabel: "value=off",
      group: "Values",
      props: { label: "Volume", value: "off", slots: "start-icon" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round binary-selector--icon-only\" type=\"button\" aria-label=\"Volume: Volume Off. Switch to Volume Up.\" data-value=\"off\" data-next-value=\"up\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">volume_off</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Volume\" value=\"off\" surface=\"outlined\" slots=\"start-icon\" shape=\"round\" options='[{\"value\":\"off\",\"label\":\"Volume Off\",\"icon\":\"volume_off\"},{\"value\":\"up\",\"label\":\"Volume Up\",\"icon\":\"volume_up\"}]'></n-binary-selector>",
    },
    {
      id: "audience",
      title: "Agent / Human",
      previewLabel: "value=agent",
      group: "Values",
      props: { label: "Audience", value: "agent" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Audience: Agent. Switch to Human.\" data-value=\"agent\" data-next-value=\"human\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">smart_toy</span><span class=\"binary-selector__label\">Agent</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Audience\" value=\"agent\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"agent\",\"label\":\"Agent\",\"icon\":\"smart_toy\"},{\"value\":\"human\",\"label\":\"Human\",\"icon\":\"face\"}]'></n-binary-selector>",
    },
    {
      id: "audience-switcher-pattern",
      title: "Prompted Audience Switcher",
      previewLabel: "display-value=next",
      group: "Pattern example",
      previewCustomElement: true,
      props: { label: "Audience", value: "agent", displayValue: "next", surface: "transparent", size: "16", shape: "round" },
      html: "<div class=\"binary-selector-pattern-example\"><span class=\"binary-selector-pattern-example__prompt typography-label-16\">Are you human?</span><button class=\"binary-selector binary-selector--transparent binary-selector--round\" type=\"button\" aria-label=\"Audience: Agent. Switch to Human.\" data-value=\"agent\" data-next-value=\"human\" data-display-value=\"next\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">face</span><span class=\"binary-selector__label\">Human</span></span></button><a class=\"button button--link button--14 binary-selector-pattern-example__link\" href=\"../patterns/header.html\" aria-label=\"Open Header pattern\"><span class=\"button__label\">Header pattern</span></a></div>",
      webComponentHtml: "<div class=\"binary-selector-pattern-example\"><span class=\"binary-selector-pattern-example__prompt typography-label-16\">Are you human?</span><n-binary-selector label=\"Audience\" value=\"agent\" display-value=\"next\" surface=\"transparent\" shape=\"round\" options='[{\"value\":\"agent\",\"label\":\"Agent\",\"icon\":\"smart_toy\"},{\"value\":\"human\",\"label\":\"Human\",\"icon\":\"face\"}]'></n-binary-selector><n-button as=\"a\" surface=\"link\" size=\"14\" href=\"../patterns/header.html\" aria-label=\"Open Header pattern\"><span class=\"button__label\">Header pattern</span></n-button></div>",
    },
    {
      id: "surface-filled",
      title: "Filled",
      previewLabel: "surface=filled",
      group: "Surface",
      props: { label: "Theme", value: "dark", surface: "filled", shape: "rectangle" },
      html: "<button class=\"binary-selector binary-selector--filled\" type=\"button\" aria-label=\"Theme: Dark. Switch to Light.\" data-value=\"dark\" data-next-value=\"light\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">dark_mode</span><span class=\"binary-selector__label\">Dark</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Theme\" value=\"dark\" surface=\"filled\" shape=\"rectangle\" options='[{\"value\":\"light\",\"label\":\"Light\",\"icon\":\"light_mode\"},{\"value\":\"dark\",\"label\":\"Dark\",\"icon\":\"dark_mode\"}]'></n-binary-selector>",
    },
    {
      id: "surface-transparent",
      title: "Transparent",
      previewLabel: "surface=transparent",
      group: "Surface",
      props: { label: "Audience", value: "human", surface: "transparent" },
      html: "<button class=\"binary-selector binary-selector--transparent binary-selector--round\" type=\"button\" aria-label=\"Audience: Human. Switch to Agent.\" data-value=\"human\" data-next-value=\"agent\" data-size=\"16\"><span class=\"binary-selector__option\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">face</span><span class=\"binary-selector__label\">Human</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Audience\" value=\"human\" surface=\"transparent\" shape=\"round\" options='[{\"value\":\"agent\",\"label\":\"Agent\",\"icon\":\"smart_toy\"},{\"value\":\"human\",\"label\":\"Human\",\"icon\":\"face\"}]'></n-binary-selector>",
    },
    {
      id: "surface-outlined-icon-only",
      title: "Outlined / icon only",
      previewLabel: "surface=outlined slots=start-icon",
      group: "Surface",
      props: { label: "Language", value: "en", surface: "outlined", slots: "start-icon", shape: "round" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round binary-selector--icon-only\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" surface=\"outlined\" slots=\"start-icon\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "surface-transparent-icon-only",
      title: "Transparent / icon only",
      previewLabel: "surface=transparent slots=start-icon",
      group: "Surface",
      props: { label: "Language", value: "en", surface: "transparent", slots: "start-icon", shape: "round" },
      html: "<button class=\"binary-selector binary-selector--transparent binary-selector--round binary-selector--icon-only\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" surface=\"transparent\" slots=\"start-icon\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "size-14",
      title: "Small",
      previewLabel: "size=14",
      group: "Size",
      props: { label: "Language", value: "en", size: "14" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"14\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" size=\"14\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "size-18",
      title: "Large",
      previewLabel: "size=18",
      group: "Size",
      props: { label: "Language", value: "ko", size: "18" },
      html: "<button class=\"binary-selector binary-selector--outlined binary-selector--round\" type=\"button\" aria-label=\"Language: 한글. Switch to EN.\" data-value=\"ko\" data-next-value=\"en\" data-size=\"18\"><span class=\"binary-selector__option\" lang=\"ko\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">한글</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"ko\" size=\"18\" surface=\"outlined\" shape=\"round\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "shape-rectangle",
      title: "Rectangle",
      previewLabel: "shape=rectangle",
      group: "Shape",
      props: { label: "Language", value: "en", shape: "rectangle" },
      html: "<button class=\"binary-selector binary-selector--outlined\" type=\"button\" aria-label=\"Language: EN. Switch to 한글.\" data-value=\"en\" data-next-value=\"ko\" data-size=\"16\"><span class=\"binary-selector__option\" lang=\"en\"><span class=\"binary-selector__icon icon icon--symbol\" aria-hidden=\"true\">language</span><span class=\"binary-selector__label\">EN</span></span></button>",
      webComponentHtml: "<n-binary-selector label=\"Language\" value=\"en\" shape=\"rectangle\" surface=\"outlined\" options='[{\"value\":\"en\",\"label\":\"EN\",\"lang\":\"en\",\"icon\":\"language\"},{\"value\":\"ko\",\"label\":\"한글\",\"lang\":\"ko\",\"icon\":\"language\"}]'></n-binary-selector>",
    },
    {
      id: "slots-label-icon",
      title: "Label and start icon",
      group: "Slots",
      props: { slots: "label start-icon", label: "Language", value: "en", surface: "outlined", size: "16", shape: "round" },
      html: '<button class="binary-selector binary-selector--outlined binary-selector--round" data-slots="label start-icon" type="button" aria-label="Language: EN. Switch to 한글." data-value="en" data-next-value="ko" data-size="16"><span class="binary-selector__option"><span class="binary-selector__icon icon" aria-hidden="true">language</span><span class="binary-selector__label">EN</span></span></button>',
      webComponentHtml: '<n-binary-selector slots="label start-icon" label="Language" value="en"></n-binary-selector>',
    },
    {
      id: "slots-icon-only",
      title: "Start icon only",
      group: "Slots",
      props: { slots: "start-icon", label: "Language", value: "en", surface: "outlined", size: "16", shape: "round" },
      html: '<button class="binary-selector binary-selector--outlined binary-selector--round binary-selector--icon-only" data-slots="start-icon" type="button" aria-label="Language: EN. Switch to 한글." data-value="en" data-next-value="ko" data-size="16"><span class="binary-selector__option"><span class="binary-selector__icon icon" aria-hidden="true">language</span></span></button>',
      webComponentHtml: '<n-binary-selector slots="start-icon" label="Language" value="en"></n-binary-selector>',
    },
  ],
});

export class NBinarySelector extends NanaosElement {
  static readonly tag = "n-binary-selector";

  @property() label = "Language";
  @property({ reflect: true }) value = "en";
  @property() options: BinarySelectorOption[] | string = BINARY_SELECTOR_DEFAULT_OPTIONS;
  @property({ reflect: true }) surface: BinarySelectorSurface = "outlined";
  @property({ reflect: true }) slots?: string;
  @property({ attribute: "display-value", reflect: true }) displayValue: BinarySelectorDisplayValue = "current";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: BinarySelectorSize;
  @property({ reflect: true }) shape: BinarySelectorShape = "round";

  private text(value: unknown): string {
    return String(value ?? "").trim();
  }

  private optionList(): BinarySelectorOption[] {
    const source = this.options;
    if (Array.isArray(source)) return source;
    if (typeof source === "string" && source.trim()) {
      try {
        const parsed = JSON.parse(source);
        return Array.isArray(parsed) ? (parsed as BinarySelectorOption[]) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private normalizedOptions(): BinarySelectorOption[] {
    const options = this.optionList()
      .map((option) => ({
        value: this.text(option?.value),
        label: this.text(option?.label),
        icon: this.text(option?.icon) || undefined,
        iconFill: Boolean(option?.iconFill),
        lang: this.text(option?.lang) || undefined,
      }))
      .filter((option) => option.value && option.label);
    const values = new Set(options.map((option) => option.value));
    return options.length === 2 && values.size === 2 ? options : this.defaultOptions();
  }

  private defaultOptions(): BinarySelectorOption[] {
    return [
      { value: "en", label: "EN", lang: "en", icon: "language" },
      { value: "ko", label: "한글", lang: "ko", icon: "language" },
    ];
  }

  private currentOption(options: BinarySelectorOption[]): BinarySelectorOption {
    return options.find((option) => option.value === this.value) ?? options[0];
  }

  private nextOption(options: BinarySelectorOption[], current: BinarySelectorOption): BinarySelectorOption {
    return options.find((option) => option.value !== current.value) ?? options[0];
  }

  private normalizedSurface(): BinarySelectorSurface {
    return BINARY_SELECTOR_SURFACES.includes(this.surface as BinarySelectorSurface)
      ? (this.surface as BinarySelectorSurface)
      : "outlined";
  }

  private visibleSlots(options: BinarySelectorOption[]): string[] {
    const requested = resolveContentSlots(this.slots, BINARY_SELECTOR_CONTENT_SLOTS);
    const slots = requested ?? [...BINARY_SELECTOR_CONTENT_SLOTS.defaults];
    if (!slots.includes("label") && !options.every((option) => option.icon)) return ["label"];
    return slots;
  }

  private normalizedDisplayValue(): BinarySelectorDisplayValue {
    return BINARY_SELECTOR_DISPLAY_VALUES.includes(this.displayValue as BinarySelectorDisplayValue)
      ? (this.displayValue as BinarySelectorDisplayValue)
      : "current";
  }

  /** An omitted size stays omitted, so no copy is written and CSS reads the context. */
  private normalizedSize(): BinarySelectorSize | undefined {
    if (this.size == null) return undefined;
    return BINARY_SELECTOR_SIZES.includes(this.size as BinarySelectorSize)
      ? (this.size as BinarySelectorSize)
      : "16";
  }

  private normalizedShape(): BinarySelectorShape {
    return BINARY_SELECTOR_SHAPES.includes(this.shape as BinarySelectorShape)
      ? (this.shape as BinarySelectorShape)
      : "round";
  }

  private accessibleLabel(current: BinarySelectorOption, next: BinarySelectorOption): string {
    const concept = this.text(this.label) || "Binary selector";
    return `${concept}: ${current.label}. Switch to ${next.label}.`;
  }

  private handleClick = (): void => {
    const options = this.normalizedOptions();
    const current = this.currentOption(options);
    const next = this.nextOption(options, current);
    if (!next || next.value === current.value) return;
    const previousValue = current.value;
    this.value = next.value;
    this.emit<BinarySelectorChangeDetail>("binary-selector-change", { value: next.value, previousValue });
  };

  render() {
    const options = this.normalizedOptions();
    const current = this.currentOption(options);
    const next = this.nextOption(options, current);
    const displayValue = this.normalizedDisplayValue();
    const visible = displayValue === "next" ? next : current;
    const slots = this.visibleSlots(options);
    const visibleIcon = slots.includes("start-icon") ? visible.icon : undefined;
    const showLabel = slots.includes("label") || !visibleIcon;
    const classes = [
      "binary-selector",
      `binary-selector--${this.normalizedSurface()}`,
      this.normalizedShape() === "rectangle" ? "" : `binary-selector--${this.normalizedShape()}`,
      !showLabel ? "binary-selector--icon-only" : "",
    ].filter(Boolean).join(" ");
    const labelElement = html`<span class="binary-selector__label">${visible.label}</span>`;
    const optionChildren = visibleIcon
      ? html`<span class=${`binary-selector__icon icon icon--symbol${visible.iconFill ? " icon--fill" : ""}`} aria-hidden="true">${visibleIcon}</span>${showLabel ? labelElement : nothing}`
      : labelElement;
    const dataSlots = [...(showLabel ? ["label"] : []), ...(visibleIcon ? ["start-icon"] : [])].join(" ");

    return html`<button class=${classes} data-slots=${dataSlots} type="button" aria-label=${this.accessibleLabel(current, next)} data-value=${current.value} data-next-value=${next.value} data-display-value=${displayValue} data-size=${ifDefined(this.normalizedSize())} @click=${this.handleClick}><span class="binary-selector__option" lang=${ifDefined(visible.lang)}>${optionChildren}</span></button>`;
  }
}
