import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, preservePatternValues, patternMarkupElement, syncPatternAttributes, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { renderSearch, mountSearch } from "./search.mjs";
import type { SearchRenderOptions } from "./search.mjs";

const searchRecipe = defineRecipe({
  "name": "Search",
  "slug": "search",
  "owner": "pattern",
  "guideSource": "src/patterns/search/search.guide.json",
  "omitProps": [],
  "tag": "n-search",
  "description": "The official Web Component interface for the Search pattern.",
  "version": "1.0.0",
  "source": "src/patterns/search/search.recipe.ts",
  "summary": "Compose public components through the shared Search runtime.",
  "reconciliation": {
    "signals": [
      "search"
    ],
    "supported": [
      "search"
    ]
  },
  "props": [
    {
      "name": "options",
      "type": "Record<string, unknown> | string",
      "default": "",
      "description": "Runtime options as an object property or a JSON object attribute. Explicit scalar properties take precedence."
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Product-owned content or existing pattern anatomy. Authored nodes retain their identity.",
      "className": "search",
      "element": "div"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {},
  "accessibility": {
    "ariaRequirements": [
      "Composed public controls retain their accessible names and keyboard behavior."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-search",
      "class": "search"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Search",
      "group": "Search",
      "html": "<div class=\"search\"></div>",
      "webComponentHtml": "<n-search></n-search>"
    },
    {
      "id": "expandable",
      "title": "Expandable Search",
      "group": "Search",
      "html": "<div class=\"search\"></div>",
      "webComponentHtml": "<n-search expandable label=\"Search articles\"></n-search>"
    }
  ]
});

export class NSearch extends PatternHost<SearchRenderOptions, ReturnType<typeof mountSearch>> {
  static readonly tag = "n-search";
  @property() options?: SearchRenderOptions | string;
  @property({ type: Boolean, reflect: true }) expandable?: boolean;
  @property({ type: Boolean, reflect: true }) border?: boolean;
  @property({ reflect: true }) shape?: SearchRenderOptions["shape"];
  @property({ reflect: true }) size?: SearchRenderOptions["size"];
  @property({ reflect: true }) slots?: string;
  @property({ reflect: true }) label?: string;
  @property({ reflect: true }) placeholder?: string;
  @property({ reflect: true }) value?: string;
  @property({ reflect: true }) description?: string;
  @property({ reflect: true }) supporting?: string;
  @property({ type: Boolean, reflect: true }) disabled?: boolean;
  @property({ type: Boolean, reflect: true }) invalid?: boolean;
  @property({ type: Boolean, reflect: true }) success?: boolean;

  private wasExpanded = false;
  protected configuration(): SearchRenderOptions {
    return patternOptions(this.options, { expandable: this.expandable, border: this.border, shape: this.shape, size: this.size, slots: this.slots, label: this.label, placeholder: this.placeholder, value: this.value, description: this.description, supporting: this.supporting, disabled: this.disabled, invalid: this.invalid, success: this.success });
  }
  protected definition(): PatternElementDefinition<SearchRenderOptions, ReturnType<typeof mountSearch>> {
    return {
      preserveState: (options, previous, root) => {
        this.wasExpanded = root.hasAttribute("data-open");
        return preservePatternValues(options, previous, { value: root.querySelector<HTMLInputElement>("input")?.value ?? "" });
      },
      render: (options, authoredNodes) => {
        const authored = authoredPatternRoot(authoredNodes, "[data-search-pattern]") ?? this.runtime?.root;
        if (authored) {
          {
            const input = authored.querySelector("n-input");
            const booleans = ["border", "disabled", "invalid", "success"];
            const attributes = Object.fromEntries(["size", "shape", "slots", "label", "placeholder", "description", "supporting", ...booleans].flatMap(name => {
              const value = input?.getAttribute(name);
              return value === null || value === undefined ? [] : [[name, booleans.includes(name) ? value !== "false" : value]];
            }));
            const inherited = { ...attributes, expandable: authored.hasAttribute("data-expandable"), value: authored.querySelector<HTMLInputElement>("input")?.value ?? input?.getAttribute("value") ?? "" } as SearchRenderOptions;
            options = patternOptions(inherited, options);
          }
          const reference = patternMarkupElement(this.host, renderSearch(options), "[data-search-pattern]");
          syncPatternAttributes(authored, reference, ["data-size", "role", "aria-label"]);
          for (const selector of ["n-input", "[data-search-trigger]"]) {
            const target = authored.querySelector(selector), source = reference.querySelector(selector);
            if (target && source) syncPatternAttributes(target, source, ["size", "shape", "label", "aria-label", "placeholder", "value", "description", "supporting", "slots", "border", "disabled", "invalid", "success"]);
          }
          if (this.wasExpanded) authored.setAttribute("data-open", "");
          return authored;
        }
        const rendered = renderPatternMarkup(this.host, renderSearch(options), authoredNodes);
        return rendered.matches("[data-search-pattern]") ? rendered : rendered.querySelector<HTMLElement>("[data-search-pattern]")!;
      },
      mount: (root, options) => mountSearch(root, options),
    };
  }
}
