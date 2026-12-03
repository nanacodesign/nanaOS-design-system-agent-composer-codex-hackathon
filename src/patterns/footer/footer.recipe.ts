import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { mountPatternAppearance, normalizePatternAppearance } from "../pattern-appearance.mjs";
import { createPointerLightMotion } from "../../capabilities/motion/transitions/pointer-light.mjs";

const footerRecipe = defineRecipe({
  name: "Footer", slug: "footer", owner: "pattern",
  guideSource: "src/patterns/footer/footer.guide.json",
  omitProps: ["baseline-layout", "data-column-size", "data-directory-list-height"],
  tag: "n-footer", description: "The official Web Component interface for the Footer pattern.",
  version: "1.0.0", source: "src/patterns/footer/footer.recipe.ts",
  summary: "Compose existing public components through the Footer pattern.",
  reconciliation: { signals: ["footer"], supported: ["footer"] },
  props: [{"name": "baselineLayout", "attribute": "baseline-layout", "type": ["start", "end", "center", "space-between"], "default": "center", "description": "Aligns the authored baseline region."}, {"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [{ className: "footer__content", name: "default", description: "Existing public components and authored pattern regions.", element: "slot" }],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-footer", class: "footer" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Footer", group: "Footer", html: "<n-footer regions=\"baseline\"><div class=\"footer__baseline\"><p>Copyright</p></div></n-footer>", webComponentHtml: "<n-footer regions=\"baseline\"><div class=\"footer__baseline\"><p>Copyright</p></div></n-footer>" }, { id: "wordmark", title: "Footer with a wordmark", group: "Footer", html: "<n-footer regions=\"wordmark baseline\"><div class=\"footer__wordmark\" aria-hidden=\"true\"><svg viewBox=\"0 0 120 24\"><path d=\"M0 0H120V24H0Z\"/></svg></div><div class=\"footer__baseline\"><p>Copyright</p></div></n-footer>", webComponentHtml: "<n-footer regions=\"wordmark baseline\"><div class=\"footer__wordmark\" aria-hidden=\"true\"><svg viewBox=\"0 0 120 24\"><path d=\"M0 0H120V24H0Z\"/></svg></div><div class=\"footer__baseline\"><p>Copyright</p></div></n-footer>" }],
});

export class NFooter extends PatternHost<Record<string, any>, () => void> {
  static readonly tag = "n-footer";
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ reflect: true }) regions?: string;
  @property({ reflect: true }) baselineLayout?: "start" | "end" | "center" | "space-between";
  @property() options?: Record<string, any> | string;

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { appearance: this.appearance, regions: this.regions, baselineLayout: this.baselineLayout });
  }
  protected definition(): PatternElementDefinition<Record<string, any>, () => void> {
    return {
      render: (options, nodes) => {
        const existing = this.runtime?.root ?? authoredPatternRoot(nodes, ".footer");
        const root = existing ?? this.host.ownerDocument.createElement("footer");
        if (existing) { if (!this.host.contains(existing)) this.host.replaceChildren(...nodes); }
        else { root.className = "footer"; root.append(...nodes); this.host.replaceChildren(root); }
        root.dataset.appearance = options.appearance ?? root.dataset.appearance ?? "neutral";
        root.dataset.regions = options.regions ?? root.dataset.regions ?? "directory baseline";
        root.dataset.baselineLayout = options.baselineLayout ?? root.dataset.baselineLayout ?? "center";
        return root;
      },
      mount: (root) => {
        const disposeAppearance = mountPatternAppearance(root, { appearance: normalizePatternAppearance(root.dataset.appearance) });
        // The wordmark is lit by the Pointer light motion pattern.
        const wordmark = root.querySelector<HTMLElement>(":scope > .footer__wordmark");
        const light = wordmark ? createPointerLightMotion(wordmark, { strokes: ":scope > svg" }) : null;
        return () => { disposeAppearance(); light?.destroy(); };
      },
    };
  }
}
