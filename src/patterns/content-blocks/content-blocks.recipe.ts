import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, patternMarkupElement, syncPatternAttributes, authoredPatternRoot, renderPatternMarkup, patternOptions } from "../pattern-element";
import type { PatternElementDefinition } from "../pattern-element";
import { renderContentBlock, CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS, CONTENT_BLOCK_DIM_SIBLINGS } from "./content-blocks.mjs";
import type { ContentBlock } from "./content-blocks.mjs";

const contentblocksRecipe = defineRecipe({
  name: "Content Blocks", slug: "content-blocks", owner: "pattern",
  guideSource: "src/patterns/content-blocks/content-blocks.guide.json",
  omitProps: ["options.attributes"],
  tag: "n-content-blocks", description: "The official Web Component interface for the Content Blocks pattern.",
  version: "1.0.0", source: "src/patterns/content-blocks/content-blocks.recipe.ts",
  summary: "Compose existing public components through the Content Blocks pattern.",
  reconciliation: { signals: ["content-blocks"], supported: ["content-blocks"] },
  props: [{"name": "size", "attribute": "size", "type": ["14", "16", "18"], "default": "16", "description": "Shared body and heading reading scale."}, {"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [{ className: "content-blocks__content", name: "default", description: "Existing public components and authored pattern regions.", element: "slot" }],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-content-blocks", class: "content-blocks" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Content Blocks", group: "Content Blocks", html: "<n-content-blocks kind=\"body\" text=\"Document content.\"></n-content-blocks>", webComponentHtml: "<n-content-blocks kind=\"body\" text=\"Document content.\"></n-content-blocks>" }],
});

export class NContentBlocks extends PatternHost<Record<string, any>, () => void> {
  static readonly tag = "n-content-blocks";
  @property({ reflect: true }) kind?: string;
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property() text?: string;
  @property() markup?: string;
  @property({ reflect: true }) headingSize?: string;
  @property({ reflect: true }) split?: "1-2" | "1-1";
  @property({ attribute: "dim-siblings", reflect: true }) dimSiblings?: "50" | "30";
  @property() options?: Record<string, any> | string;
  private renderedStructure = "";
  private dimOverride?: { root: HTMLElement; authored: string | undefined };

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { kind: this.kind, size: this.size, text: this.text, markup: this.markup, headingSize: this.headingSize, split: this.split, dimSiblings: this.dimSiblings });
  }

  // Illustrated List reads its columns from data-split on its own root.
  private applySplit(root: HTMLElement, split: unknown) {
    if (split === undefined || !root.matches(".illustrated-list")) return root;
    root.dataset.split = (CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS as readonly string[]).includes(String(split)) ? String(split) : CONTENT_BLOCK_ILLUSTRATED_LIST_SPLITS[0];
    return root;
  }

  private applyDimSiblings(root: HTMLElement, level: unknown) {
    if (!root.matches('.content-block:is([data-kind="bulleted-list"], [data-kind="numbered-list"])')) return root;
    if (level == null) {
      if (this.dimOverride?.root === root) {
        if (this.dimOverride.authored === undefined) delete root.dataset.dimSiblings;
        else root.dataset.dimSiblings = this.dimOverride.authored;
        this.dimOverride = undefined;
      }
      return root;
    }
    if (this.dimOverride?.root !== root) this.dimOverride = { root, authored: root.dataset.dimSiblings };
    const value = String(level);
    // An empty or unknown value is the default: no dimming.
    if ((CONTENT_BLOCK_DIM_SIBLINGS as readonly string[]).includes(value)) root.dataset.dimSiblings = value;
    else delete root.dataset.dimSiblings;
    return root;
  }

  private applyListOptions(root: HTMLElement, options: Record<string, any>) {
    return this.applyDimSiblings(this.applySplit(root, options.split), options.dimSiblings);
  }
  protected definition(): PatternElementDefinition<Record<string, any>, () => void> {
    return {
      render: (options, nodes) => {
        const structure = JSON.stringify([options.kind, options.text, options.markup, options.attributes]);
        const current = this.runtime?.root;
        const authored = authoredPatternRoot(nodes, ".content-block, .content-blocks, [data-content-block]");
        const hasContent = options.text !== undefined || options.markup !== undefined;
        const existing = current && structure === this.renderedStructure ? current : !hasContent ? authored : undefined;
        this.renderedStructure = structure;
        if (existing) {
          if (!this.host.contains(existing)) this.host.replaceChildren(...nodes);
          if (existing.matches(".content-block, [data-content-block]")) {
            if (hasContent) {
              const canonical = patternMarkupElement(this.host, renderContentBlock({ ...options, kind: options.kind ?? "body" } as ContentBlock, { size: options.size, attributes: options.attributes }), ".content-block");
              syncPatternAttributes(existing, canonical, ["data-content-size", "data-heading-size"]);
            } else {
              if (options.size !== undefined) existing.dataset.contentSize = ["14", "16", "18"].includes(options.size) ? options.size : "16";
              if (options.headingSize !== undefined) existing.dataset.headingSize = options.headingSize;
            }
          }
          return this.applyListOptions(existing, options);
        }
        if (hasContent) return this.applyListOptions(renderPatternMarkup(this.host, renderContentBlock({ ...options, kind: options.kind ?? "body" } as ContentBlock, { size: options.size, attributes: options.attributes })), options);
        const root = this.host.ownerDocument.createElement("div");
        root.className = "content-blocks";
        root.append(...nodes);
        this.host.replaceChildren(root);
        return root;
      },
      mount: (root, options) => {
        return () => {};
      },
    };
  }
}
