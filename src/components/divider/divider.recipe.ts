import { html } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const DIVIDER_ORIENTATIONS = ["horizontal", "vertical"] as const;
type DividerOrientation = (typeof DIVIDER_ORIENTATIONS)[number];
const DIVIDER_STYLES = ["solid", "dashed", "none"] as const;
type DividerStyle = (typeof DIVIDER_STYLES)[number];

const dividerRecipe = defineRecipe({
  name: "Divider",
  slug: "divider",
  reconciliation: {
    signals: ["divider", "separator", "hr-line"],
  },
  tag: "n-divider",
  description: "Horizontal or vertical separator between adjacent content regions.",
  version: "1.0.0",
  source: "src/components/divider/divider.recipe.ts",
  summary:
    "Recipe-backed semantic separator. Horizontal is the default for document flow; vertical stretches to the block size supplied by its parent layout.",
  previewCss: `
[data-playground-id="divider-playground"] [data-playground-stage] {
  inline-size: min(var(--container-full), var(--container-480));
}

[data-playground-id="divider-playground"] [data-playground-stage]:has(.divider-playground-composition[data-orientation="vertical"]) {
  block-size: var(--container-160);
}

.divider-playground-composition {
  display: flex;
  inline-size: var(--container-full);
  block-size: var(--container-full);
  gap: var(--spacing-16);
}

.divider-playground-composition[data-orientation="horizontal"] {
  flex-direction: column;
  block-size: auto;
}

.divider-playground-composition[data-orientation="vertical"] {
  align-items: center;
}

.divider-playground-composition[data-orientation="vertical"] > .typography-composition {
  flex: 1 1 var(--dimension-0);
  min-inline-size: var(--dimension-0);
}
  `,
  props: [
    {
      name: "orientation",
      type: ["horizontal", "vertical"],
      default: "horizontal",
      description: "Direction in which the separator line is drawn.",
    },
    {
      name: "dividerStyle",
      type: ["solid", "dashed", "none"],
      default: "solid",
      description: "Line treatment. None removes the separator while preserving the surrounding layout slot.",
    },
  ],
  variants: {
    orientation: ["horizontal", "vertical"],
    dividerStyle: ["solid", "dashed", "none"],
  },
  defaults: {
    orientation: "horizontal",
    dividerStyle: "solid",
  },
  playgroundStage: {
    web: `<div class="divider-playground-composition" data-orientation="{{orientation}}">
  <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16:dim3">
    <strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Project overview</strong>
    <span class="typography-body-16" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Track current work, decisions, and release readiness.</span>
  </div>
  <n-divider orientation="{{orientation}}" divider-style="{{dividerStyle}}"></n-divider>
  <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16:dim3">
    <strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Recent activity</strong>
    <span class="typography-body-16" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Review updates from the current workspace.</span>
  </div>
</div>`,
  },
  slots: [],
  tokens: {},
  states: ["default"],
  capabilities: {},
  accessibility: {
    ariaRequirements: [
      "The internal separator exposes role='separator' and aria-orientation.",
      "Use horizontal between vertically stacked regions and vertical between side-by-side regions.",
      "Add aria-hidden='true' to n-divider only when the visual line is purely decorative and conveys no structural boundary.",
      "A hidden divider with divider-style='none' remains non-interactive and does not announce a separator.",
    ],
  },
  semantics: {
    root: {
      element: "div",
      class: "divider",
      requiredAttributes: ["role='separator'", "aria-orientation", "data-orientation"],
    },
  },
  constraints: [
    "Divider is non-interactive and must not receive focus.",
    "Divider uses semantic border color and thickness tokens directly; consumers do not customize color or thickness.",
    "divider-style accepts solid, dashed, or none; the style changes only the line treatment.",
    "Vertical Divider requires a parent layout with a definite or stretched block size.",
    "Spacing around a Divider belongs to the composing layout or pattern.",
  ],
  examples: [
    {
      id: "horizontal",
      title: "Horizontal",
      previewLabel: "*orientation=horizontal",
      group: "Orientation",
      props: { orientation: "horizontal" },
      html: '<div class="divider" data-orientation="horizontal" role="separator" aria-orientation="horizontal"></div>',
      webComponentHtml: "<n-divider></n-divider>",
    },
    {
      id: "vertical",
      title: "Vertical",
      previewLabel: "orientation=vertical",
      group: "Orientation",
      props: { orientation: "vertical" },
      html: '<div style="display: flex; align-items: stretch; gap: var(--spacing-16)"><span class="typography-body-16">Before</span><div class="divider" data-orientation="vertical" role="separator" aria-orientation="vertical"></div><span class="typography-body-16">After</span></div>',
      webComponentHtml: '<div style="display: flex; align-items: stretch; gap: var(--spacing-16)"><span class="typography-body-16">Before</span><n-divider orientation="vertical"></n-divider><span class="typography-body-16">After</span></div>',
    },
    {
      id: "dashed",
      title: "Dashed",
      previewLabel: "divider-style=dashed",
      group: "Style",
      props: { orientation: "horizontal", dividerStyle: "dashed" },
      html: '<div class="divider" data-orientation="horizontal" data-divider-style="dashed" role="separator" aria-orientation="horizontal"></div>',
      webComponentHtml: '<n-divider divider-style="dashed"></n-divider>',
    },
    {
      id: "none",
      title: "Hidden",
      previewLabel: "divider-style=none",
      group: "Style",
      props: { orientation: "horizontal", dividerStyle: "none" },
      html: '<div class="divider" data-orientation="horizontal" data-divider-style="none" role="separator" aria-orientation="horizontal"></div>',
      webComponentHtml: '<n-divider divider-style="none"></n-divider>',
    },
  ],
});

export class NDivider extends NanaosElement {
  static readonly tag = "n-divider";

  @property({ reflect: true }) orientation: DividerOrientation = "horizontal";
  @property({ reflect: true }) dividerStyle: DividerStyle = "solid";

  private normalizedOrientation(): DividerOrientation {
    if (DIVIDER_ORIENTATIONS.includes(this.orientation as DividerOrientation)) {
      return this.orientation as DividerOrientation;
    }

    return dividerRecipe.defaults.orientation as DividerOrientation;
  }

  private normalizedStyle(): DividerStyle {
    return DIVIDER_STYLES.includes(this.dividerStyle as DividerStyle)
      ? this.dividerStyle as DividerStyle
      : "solid";
  }

  render() {
    const orientation = this.normalizedOrientation();
    const dividerStyle = this.normalizedStyle();

    return html`<div class="divider" data-orientation=${orientation} data-divider-style=${dividerStyle} role="separator" aria-orientation=${orientation}></div>`;
  }
}
