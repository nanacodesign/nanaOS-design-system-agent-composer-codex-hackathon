import type { PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, patternOptions } from "../pattern-element";
import type { PatternElementDefinition } from "../pattern-element";
import { mountHeaderBehavior } from "./header.mjs";

const headerRecipe = defineRecipe({
  name: "Header", slug: "header", owner: "pattern",
  guideSource: "src/patterns/header/header.guide.json",
  omitProps: [],
  tag: "n-header", description: "The official Web Component interface for the Header pattern.",
  version: "1.0.0", source: "src/patterns/header/header.recipe.ts",
  summary: "Compose existing public components through the Header pattern.",
  reconciliation: { signals: ["header"], supported: ["header"] },
  props: [{"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [{ className: "header__content", name: "default", description: "Existing public components and authored pattern regions.", element: "slot" }],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-header", class: "header" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Header", group: "Header", html: "<n-header><a class=\"header__brand\" href=\"/\">Brand</a><div class=\"header__actions\"><n-button>Contact</n-button></div></n-header>", webComponentHtml: "<n-header><a class=\"header__brand\" href=\"/\">Brand</a><div class=\"header__actions\"><n-button>Contact</n-button></div></n-header>" },
    // Omitted children read the header's size; destinations read it capped at 16.
    { id: "scaled", title: "Scaled Header", group: "Header", html: "<n-header size=\"16\"><a class=\"header__brand\" href=\"/\"><span class=\"header__brand-name\">Brand</span></a><nav class=\"header__nav\" aria-label=\"Primary navigation\"><a class=\"button button--transparent button--round\" href=\"#overview\" aria-current=\"page\"><span class=\"button__label\">Overview</span></a><a class=\"button button--transparent button--round\" href=\"#docs\"><span class=\"button__label\">Docs</span></a></nav><div class=\"header__actions\"><n-button surface=\"outlined\" shape=\"round\">Contact</n-button></div></n-header>", webComponentHtml: "<n-header size=\"16\"><a class=\"header__brand\" href=\"/\"><span class=\"header__brand-name\">Brand</span></a><nav class=\"header__nav\" aria-label=\"Primary navigation\"><a class=\"button button--transparent button--round\" href=\"#overview\" aria-current=\"page\"><span class=\"button__label\">Overview</span></a><a class=\"button button--transparent button--round\" href=\"#docs\"><span class=\"button__label\">Docs</span></a></nav><div class=\"header__actions\"><n-button surface=\"outlined\" shape=\"round\">Contact</n-button></div></n-header>" }],
});

export class NHeader extends PatternHost<Record<string, any>, () => void> {
  static readonly tag = "n-header";
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ type: Boolean, reflect: true }) adaptiveContrast?: boolean;
  @property() options?: Record<string, any> | string;
  private mountedBehavior: Record<string, any> = {};

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { appearance: this.appearance, size: this.size, adaptiveContrast: this.adaptiveContrast });
  }
  private behaviorOptions(options: Record<string, any>) {
    return Object.fromEntries(Object.entries(options).filter(([name]) => !["appearance", "size", "adaptiveContrast"].includes(name)));
  }
  // The data-size an authored root carried before the host wrote its own.
  private authoredSize?: string | null;
  private updatePresentation(root: HTMLElement, options: Record<string, any>) {
    root.dataset.appearance = options.appearance ?? root.dataset.appearance ?? "neutral";
    // An omitted size writes no marker: the root reads --size-context, else 14.
    if (this.authoredSize === undefined) this.authoredSize = root.getAttribute("data-size");
    const size = options.size ?? this.authoredSize ?? undefined;
    if (size === undefined) delete root.dataset.size;
    else root.dataset.size = size;
    if (options.adaptiveContrast !== undefined) root.toggleAttribute("data-adaptive-contrast", options.adaptiveContrast);
  }
  protected definition(): PatternElementDefinition<Record<string, any>, () => void> {
    return {
      render: (options, nodes) => {
        const existing = this.runtime?.root ?? authoredPatternRoot(nodes, ".header");
        const root = existing ?? this.host.ownerDocument.createElement("header");
        if (existing) { if (!this.host.contains(existing)) this.host.replaceChildren(...nodes); }
        else { root.className = "header"; root.append(...nodes); this.host.replaceChildren(root); }
        this.updatePresentation(root, options);
        return root;
      },
      mount: (root, options) => {
        this.mountedBehavior = this.behaviorOptions(options);
        return mountHeaderBehavior(root, options);
      },
    };
  }
  protected override updated(changed: PropertyValues): void {
    if (this.rendered) {
      const options = this.configuration();
      const behavior = this.behaviorOptions(options);
      const keys = new Set([...Object.keys(behavior), ...Object.keys(this.mountedBehavior)]);
      if (this.runtime?.controller && this.runtime.root && [...keys].every(key => Object.is(behavior[key], this.mountedBehavior[key]))) {
        // The existing appearance and resize observers apply these axes without
        // disposing the disclosure behavior and closing an open Drawer. Past the
        // first render, skipping PatternHost's update only skips its reconnect.
        this.updatePresentation(this.runtime.root, options);
        return;
      }
    }
    super.updated(changed);
  }
}
