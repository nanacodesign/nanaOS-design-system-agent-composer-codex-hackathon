import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, patternMarkupElement, syncPatternAttributes, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { renderConfiguration, configurationTitleId } from "./configuration.mjs";

const configurationRecipe = defineRecipe({
  name: "Configuration", slug: "configuration", owner: "pattern",
  guideSource: "src/patterns/configuration/configuration.guide.json",
  omitProps: [],
  tag: "n-configuration", description: "The official Web Component interface for the Configuration pattern.",
  version: "1.0.0", source: "src/patterns/configuration/configuration.recipe.ts",
  summary: "Compose existing public components through the Configuration pattern.",
  reconciliation: { signals: ["configuration"], supported: ["configuration"] },
  props: [{"name": "label", "attribute": "label", "type": "string", "default": "Configuration", "description": "Name of the configuration region: its accessible name, and its title when showLabel is on."}, {"name": "showLabel", "attribute": "show-label", "type": "boolean", "default": false, "description": "Shows the label as the region's title, in a section legend's type, and names the group by it. Off by default: the label stays the accessible name only."}, {"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [{ className: "configuration__content", name: "default", description: "Existing public components and authored pattern regions.", element: "slot" }],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-configuration", class: "configuration" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Configuration", group: "Configuration", html: "<n-configuration><n-field label=\"Name\"><n-input aria-label=\"Name\"></n-input></n-field><n-field class=\"configuration__field\" label=\"Show labels\" orientation=\"horizontal\"><n-switch label=\"\" checked></n-switch></n-field></n-configuration>", webComponentHtml: "<n-configuration><n-field label=\"Name\"><n-input aria-label=\"Name\"></n-input></n-field><n-field class=\"configuration__field\" label=\"Show labels\" orientation=\"horizontal\"><n-switch label=\"\" checked></n-switch></n-field></n-configuration>"  }, { id: "shown-label", title: "Shown label", group: "Configuration", html: "<n-configuration show-label><n-field class=\"configuration__field\" label=\"size\"><n-toggle-group label=\"size\" layout=\"grouped\" surface=\"filled\" selection-mode=\"single\" value=\"16\" items=\"14:14|16:16|18:18\"></n-toggle-group></n-field><n-field class=\"configuration__field\" label=\"Show labels\" orientation=\"horizontal\"><n-switch label=\"\" checked></n-switch></n-field></n-configuration>", webComponentHtml: "<n-configuration show-label><n-field class=\"configuration__field\" label=\"size\"><n-toggle-group label=\"size\" layout=\"grouped\" surface=\"filled\" selection-mode=\"single\" value=\"16\" items=\"14:14|16:16|18:18\"></n-toggle-group></n-field><n-field class=\"configuration__field\" label=\"Show labels\" orientation=\"horizontal\"><n-switch label=\"\" checked></n-switch></n-field></n-configuration>" }],
});

/** showLabel as a property, an attribute or an options value. */
const shownLabel = (value: unknown) => value === true || value === "" || value === "true";

export class NConfiguration extends PatternHost<Record<string, any>, undefined> {
  static readonly tag = "n-configuration";
  /** Omitted follows the nearest size context, else 14. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) label?: string;
  /** Shows the label as the region's title. */
  @property({ type: Boolean, attribute: "show-label", reflect: true }) showLabel = false;
  @property() options?: Record<string, any> | string;
  private renderedStructure = "";
  private sizedRoot = false;
  private shownRoot = false;
  /** One title id for the host's life, so a re-render keeps aria-labelledby. */
  private readonly titleId = configurationTitleId();

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { size: this.size, label: this.label, showLabel: this.showLabel || undefined, titleId: this.titleId });
  }
  protected definition(): PatternElementDefinition<Record<string, any>, undefined> {
    return {
      render: (options, nodes) => {
        const structure = JSON.stringify([options.content, options.attributes]);
        const current = this.runtime?.root;
        const authored = this.host.matches(".configuration[data-pattern-adopt]")
          ? this.host
          : authoredPatternRoot(nodes.filter(node => node.nodeType !== 1 || !(node as HTMLElement).matches("n-configuration")), ".configuration");
        const existing = current && structure === this.renderedStructure ? current : options.content === undefined ? authored : undefined;
        this.renderedStructure = structure;
        if (existing) {
          if (!this.host.contains(existing)) this.host.replaceChildren(...nodes);
          // An authored root keeps its own size; a size this host set is removed
          // with the host's, restoring the size context.
          const keptSize = this.sizedRoot && options.size === undefined ? undefined : existing.dataset.size as NConfiguration["size"];
          // Likewise an authored title stays, and a title this host showed
          // leaves with its showLabel; the rows keep their nodes.
          const title = existing.querySelector<HTMLElement>(":scope > .configuration__title");
          const requested = shownLabel(options.showLabel);
          const canonical = patternMarkupElement(this.host, renderConfiguration({
            size: keptSize,
            label: existing.getAttribute("aria-label") ?? title?.textContent ?? undefined, ...options,
            showLabel: requested || (!this.shownRoot && Boolean(title)),
            titleId: title?.id || this.titleId,
          }), ".configuration");
          syncPatternAttributes(existing, canonical, ["data-size", "aria-label", "aria-labelledby"]);
          const nextTitle = canonical.querySelector<HTMLElement>(":scope > .configuration__title");
          if (!nextTitle) title?.remove();
          else if (!title) existing.prepend(nextTitle);
          else {
            if (title.textContent !== nextTitle.textContent) title.textContent = nextTitle.textContent;
            if (title.id !== nextTitle.id) title.id = nextTitle.id;
          }
          this.sizedRoot = options.size !== undefined;
          this.shownRoot = requested;
          return existing;
        }
        this.sizedRoot = options.size !== undefined;
        this.shownRoot = shownLabel(options.showLabel);
        return renderPatternMarkup(this.host, renderConfiguration(options), authored ? [] : nodes);
      },
      // Configuration has no runtime of its own: a narrow choice stays a
      // Toggle Group and wraps its cells.
      mount: () => undefined,
    };
  }
}
