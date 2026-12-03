import { html } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const iconRecipe = defineRecipe({
  name: "Icon",
  slug: "icon",
  reconciliation: {
    signals: ["icon", "svg-icon", "glyph"],
    requires: ["svg"],
  },
  tag: "n-icon",
  description: "Passive local Material Symbols font glyph for UI affordances and labels.",
  version: "3.0.0",
  source: "src/components/icon/icon.recipe.ts",
  summary:
    "Recipe-backed icon glyph. Web Component renders an internal .icon span backed by local Material Symbols fonts; static .icon class markup remains supported.",
  props: [
    {
      name: "icon",
      type: "string",
      default: "",
      description: "Material Symbols glyph name.",
    },
    {
      name: "size",
      type: ["16", "20", "24", "32", "48"],
      default: "24",
      description: "Icon size axis. Names mirror the anchored --dimension-{N} primitive.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description: "Accessible label for non-decorative icons.",
    },
    {
      name: "decorative",
      type: "boolean",
      default: true,
      description: "Marks the icon as decorative and hidden from assistive technology.",
    },
    {
      name: "fill",
      type: "boolean",
      default: false,
      description: "Uses the filled Material Symbols axis.",
    },
  ],
  variants: {
    size: ["16", "20", "24", "32", "48"],
    weight: ["100", "200", "300", "400", "500", "600", "700"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "iconDimension",
    relations: {
      iconDimension: {
        kind: "semantic-token",
        family: "dimension",
        progression: "strict",
        values: {
          "16": "--dimension-16",
          "20": "--dimension-20",
          "24": "--dimension-24",
          "32": "--dimension-32",
          "48": "--dimension-48",
        },
      },
      badgeDot: {
        kind: "semantic-token",
        family: "dimension",
        progression: "nondecreasing",
        values: {
          "16": "--dimension-6",
          "20": "--dimension-6",
          "24": "--dimension-8",
          "32": "--dimension-8",
          "48": "--dimension-10",
        },
        note: "The icon badge dot intentionally caps at dimension-6 for 16/20 and dimension-8 for 24/32.",
      },
    },
    invariants: {
      badgePill: "--dimension-16",
    },
  },
  defaults: {
    icon: "",
    size: "24",
    weight: "300",
    label: "",
    fill: "false",
  },
  slots: [
    {
      name: "default",
      description: "Optional icon text fallback. The icon prop is preferred for generated usage.",
      className: "icon",
      element: "span",
    },
  ],
  tokens: {
    "font-family-outlined": "\"Material Symbols Outlined\"",
    "fill-false": "0",
    "fill-true": "1",
    "weight-100": "100",
    "weight-200": "200",
    "weight-300": "300",
    "weight-400": "400",
    "weight-500": "500",
    "weight-600": "600",
    "weight-700": "700",
  },
  states: ["default"],
  capabilities: {
    media: {
      localFonts: ["MaterialSymbolsOutlined"],
      passiveOnly: true,
    },
  },
  accessibility: {
    ariaRequirements: [
      "Decorative icons should be aria-hidden.",
      "Non-decorative icons require a label.",
      "Interactive icons belong inside Button.",
    ],
  },
  externalSource: {
    provider: "Google",
    library: "Material Symbols",
    url: "https://fonts.google.com/icons",
    guide: "https://developers.google.com/fonts/docs/material_symbols",
    repository: "https://github.com/google/material-design-icons",
    pin: "src/components/icon/icons.registry.json source: one upstream commit, each full font's size and SHA-256",
    fontSource: "src/components/icon/fonts/",
    styles: ["outlined"],
    pinnedAxes: "GRAD 0 and opsz 24 are pinned in every subset; FILL and wght stay variable.",
    license: "Apache-2.0",
  },
  distribution: {
    sourcePolicy:
      "The full variable fonts are the pinned upstream woff2 bytes, checked by SHA-256 before every use. The checkout keeps them for nanaOS's subset and the catalog browser; the package never ships them. No page fetches a font from Google at runtime.",
    publishedAssets: [
      "icons/material-symbols/fonts/material-symbols-outlined.subset.woff2",
      "icons/material-symbols/fonts/material-symbols.codepoints",
      "icons/material-symbols/icons.registry.json",
    ],
    excludedAssets: ["src/components/icon/fonts/material-symbols-outlined.full.woff2"],
    productGlyphs: {
      intent:
        "nanaOS's subset draws the glyphs nanaOS's own components and catalog use. A product that draws more lists them in its own `icons.json` and cuts its own subset; no nanaOS release is needed.",
      list: "icons.json",
      schema: "schemas/icons.schema.json",
      example: {
        $schema: "./node_modules/nanaos/schemas/icons.schema.json",
        icons: ["article", "chat_bubble", "sports_esports"],
        out: "app/fonts/material-symbols",
      },
      commands: ["npx nanaos-icons build", "npx nanaos-icons check", "npx nanaos-icons build --source <dir>"],
      fontFace: [
        'import "nanaos/css";',
        'import "./app/fonts/material-symbols/material-symbols.css";',
      ],
      rules: [
        "`nanaos-icons build` checks every name against the pinned Material Symbols codepoints, unions the list with nanaOS's registry, and cuts the Outlined face from the pinned upstream font with fill and weight variable and grade and optical size pinned.",
        "It writes `material-symbols-outlined.subset.woff2`, `material-symbols.css` and `material-symbols.subset.json` into `out`. Commit them, and build again after editing `icons.json` or updating nanaOS.",
        "Load `material-symbols.css` after nanaOS's stylesheet. Its `@font-face` rule sits in `nanaos.product`, so it replaces nanaOS's face. Preload the product subset, not the package one.",
        "`nanaos-icons check` fails on a glyph the product names in source that its subset lacks, because a missing glyph renders as its literal word, such as `sports_esports`. Run it in CI. A line holding `nanaos-allow-icon` is skipped.",
        "`nanaos-icons build` fetches each pinned full font once into `node_modules/.cache/nanaos-icons/` and checks its SHA-256; `--source <dir>` builds offline from a directory holding the same files.",
      ],
    },
  },
  markup: {
    decorative: '<span class="icon" aria-hidden="true">search</span>',
    semantic: '<span class="icon" role="img" aria-label="Search">search</span>',
    buttonSlot: '<span class="button__icon" aria-hidden="true"><span class="icon">search</span></span>',
    variableFontPreview: '<span class="icon" aria-hidden="true">search</span>',
  },
  categories: {
    navigation: ["arrow_forward", "arrow_outward", "arrow_upward", "chevron_right", "home", "menu"],
    actions: ["add", "bookmark", "close", "content_copy", "download", "link", "search", "settings", "tune", "undo"],
    status: ["check", "error", "info", "verified", "visibility", "warning"],
    identity: ["person", "mail", "palette", "auto_awesome"],
  },
  constraints: [
    "UI icons render through .icon and a local Material Symbols subset: nanaOS's registry, or a product's icons.json unioned with it by nanaos-icons build.",
    "A glyph missing from the subset renders as its literal word; nanaos-icons check finds it before release.",
    "Brand marks are excluded from Icon.",
    "Do not use Icon as a standalone interactive target.",
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Glyphs",
      props: { icon: "check", size: "24" },
      html: "<span class=\"icon icon--24\" aria-hidden=\"true\">check</span>",
      webComponentHtml: "<n-icon icon=\"check\" size=\"24\"></n-icon>",
    },
    {
      id: "filled",
      title: "Filled",
      group: "Glyphs",
      props: { icon: "bookmark", size: "32", fill: "true" },
      html: "<span class=\"icon icon--32 icon--fill\" aria-hidden=\"true\">bookmark</span>",
      webComponentHtml: "<n-icon icon=\"bookmark\" size=\"32\" fill></n-icon>",
    },
    {
      id: "labeled",
      title: "Labeled",
      group: "Accessibility",
      props: { icon: "warning", label: "Warning", decorative: "false" },
      html: "<span class=\"icon icon--24\" role=\"img\" aria-label=\"Warning\">warning</span>",
      webComponentHtml: "<n-icon icon=\"warning\" label=\"Warning\" decorative=\"false\"></n-icon>",
    },
  ],
});

const ICON_SIZES = ["16", "20", "24", "32", "48"];

export class NIcon extends NanaosElement {
  static readonly tag = "n-icon";

  @property() icon = "";
  @property({ reflect: true }) size: "16" | "20" | "24" | "32" | "48" = "24";
  @property() label = "";
  @property({ type: Boolean, reflect: true }) decorative = true;
  @property({ type: Boolean, reflect: true }) fill = false;

  private normalizeOption(value: string, options: string[], fallback: string): string {
    return options.includes(value) ? value : fallback;
  }

  private classes(): string {
    const size = this.normalizeOption(this.size, ICON_SIZES, "24");
    return `icon icon--${size}${this.fill ? " icon--fill" : ""}`;
  }

  render() {
    const isDecorative = this.decorative !== false && !this.label;
    return html`<span class=${this.classes()} aria-hidden=${ifDefined(isDecorative ? "true" : undefined)} role=${ifDefined(isDecorative ? undefined : "img")} aria-label=${ifDefined(isDecorative ? undefined : this.label || this.icon)}>${this.icon}</span>`;
  }
}

