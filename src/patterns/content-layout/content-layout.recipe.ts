import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, renderPatternMarkup, patternOptions } from "../pattern-element";
import type { PatternElementDefinition } from "../pattern-element";
import { renderContentLayout, normalizeContentLayoutConfig } from "./content-layout.mjs";
import { mountPatternAppearance, normalizePatternAppearance } from "../pattern-appearance.mjs";

const contentlayoutRecipe = defineRecipe({
  name: "Content Layout", slug: "content-layout", owner: "pattern",
  guideSource: "src/patterns/content-layout/content-layout.guide.json",
  omitProps: ["slot", "kind", "headingSize"],
  tag: "n-content-layout", description: "The official Web Component interface for the Content Layout pattern.",
  version: "1.0.0", source: "src/patterns/content-layout/content-layout.recipe.ts",
  summary: "Compose existing public components through the Content Layout pattern.",
  reconciliation: { signals: ["content-layout"], supported: ["content-layout"] },
  props: [{"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [{ className: "content-layout__content", name: "default", description: "Existing public components and authored pattern regions.", element: "slot" }],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-content-layout", class: "content-layout" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Content Layout", group: "Content Layout", html: "<n-content-layout><p class=\"content-block\" data-kind=\"body\" data-content-size=\"16\">Document content.</p></n-content-layout>", webComponentHtml: "<n-content-layout><p class=\"content-block\" data-kind=\"body\" data-content-size=\"16\">Document content.</p></n-content-layout>" }],
});

export class NContentLayout extends PatternHost<Record<string, any>, () => void> {
  static readonly tag = "n-content-layout";
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) lane?: "600" | "720" | "800" | "1000" | "1200" | "1600" | "2000" | "full";
  /** No default: omitted, the root carries no data-border-radius and every block keeps its own radius. */
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: "0" | "4" | "8" | "12" | "16" | "24" | "32";
  @property() options?: Record<string, any> | string;
  private renderedStructure = "";
  // The data-border-radius this host last wrote on its root. A value the host
  // no longer has leaves the root; one the author wrote on the root stays.
  private writtenBorderRadius?: string;

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { appearance: this.appearance, size: this.size, lane: this.lane, borderRadius: this.borderRadius });
  }
  protected definition(): PatternElementDefinition<Record<string, any>, () => void> {
    return {
      render: (options, nodes) => {
        const structure = JSON.stringify([options.blocks, options.attributes]);
        const current = this.runtime?.root;
        const authored = authoredPatternRoot(nodes, ".content-layout");
        const existing = current && structure === this.renderedStructure ? current : !options.blocks ? authored : undefined;
        const supplied = { ...options.config, ...Object.fromEntries(["appearance", "size", "lane", "borderRadius"].filter(name => options[name] !== undefined).map(name => [name, options[name]])) };
        this.renderedStructure = structure;
        if (existing) {
          if (!this.host.contains(existing)) this.host.replaceChildren(...nodes);
          const authoredRadius = existing.dataset.borderRadius !== this.writtenBorderRadius ? existing.dataset.borderRadius : undefined;
          const config = normalizeContentLayoutConfig({ appearance: existing.dataset.appearance, lane: existing.dataset.lane, ...supplied, borderRadius: supplied.borderRadius ?? authoredRadius });
          existing.dataset.appearance = config.appearance;
          // The host carries the requested size; the root resolves it.
          delete existing.dataset.size;
          existing.dataset.lane = config.lane;
          // border-radius has no default: no value, no attribute, so the
          // blocks inside keep their own radius.
          if (config.borderRadius === undefined) delete existing.dataset.borderRadius;
          else existing.dataset.borderRadius = config.borderRadius;
          this.writtenBorderRadius = supplied.borderRadius === undefined ? undefined : config.borderRadius;
          // Only renderer-owned text follows the root reading scale. Explicit
          // component props and nested Content Layout regions stay owned there.
          existing.querySelectorAll<HTMLElement>("[data-content-layout-text]").forEach(text => {
            if (text.closest(".content-layout") !== existing) return;
            if (supplied.size !== undefined) text.dataset.contentSize = config.size;
            else delete text.dataset.contentSize;
          });
          return existing;
        }
        this.writtenBorderRadius = normalizeContentLayoutConfig(supplied).borderRadius;
        return renderPatternMarkup(this.host, renderContentLayout({ ...options, config: supplied, host: false }), authored ? [] : nodes);
      },
      mount: (root, options) => {
        return mountPatternAppearance(root, { appearance: normalizePatternAppearance(root.dataset.appearance) });
      },
    };
  }
}
