import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, patternMarkupElement, syncPatternAttributes, renderPatternMarkup, patternOptions } from "../pattern-element";
import type { PatternElementDefinition } from "../pattern-element";
import { renderPlaygroundPattern, connectPlaygroundPanels } from "./playground.mjs";

// The panel header parts a collapsible panel slots into its Sidebar, and the
// Sidebar regions it may list, in header order.
const PANEL_PARTS = [".playground__panel-title", ".playground__panel-description", ".playground__panel-actions"];
const PANEL_REGIONS = ["heading", "heading-actions", "description", "trigger"];

const playgroundRecipe = defineRecipe({
  name: "Playground", slug: "playground", owner: "pattern",
  guideSource: "src/patterns/playground/playground.guide.json",
  omitProps: ["panel"],
  tag: "n-playground", description: "The official Web Component interface for the Playground pattern.",
  version: "1.0.0", source: "src/patterns/playground/playground.recipe.ts",
  summary: "Compose existing public components through the Playground pattern.",
  reconciliation: { signals: ["playground"], supported: ["playground"] },
  props: [{"name": "options", "type": "object", "description": "Structured pattern content and runtime options. Scalar host properties take precedence when supplied."}], variants: {}, defaults: {},
  slots: [
    { className: "playground__preview", name: "default", description: "Live subject content inside the Viewport.", element: "slot" },
    { className: "configuration", name: "configuration", description: "Public Field and Field Set controls inside the Configuration Pattern region.", element: "slot" },
    { className: "playground__outputs", name: "outputs", description: "Prompt, code, or other consumer-owned output regions.", element: "slot" },
    { className: "playground__stage", name: "stage-before", description: "Mode controls inside the border before the subject.", element: "slot" },
    { className: "playground__panel-actions", name: "panel-actions", description: "Public actions beside the optional panel title and before its collapse trigger.", element: "slot" },
  ],
  tokens: {}, states: ["default"], capabilities: {},
  accessibility: { ariaRequirements: ["Preserve the accessible names and semantics of composed content."] },
  semantics: { root: { element: "n-playground", class: "playground" } },
  constraints: ["The pattern owns composition; child components retain their public APIs and interaction ownership."],
  examples: [{ id: "composition", title: "Playground", group: "Playground", html: "<n-playground><n-button>Preview</n-button><n-field slot=\"configuration\" label=\"Value\" size=\"14\"><n-input size=\"14\"></n-input></n-field></n-playground>", webComponentHtml: "<n-playground><n-button>Preview</n-button><n-field slot=\"configuration\" label=\"Value\" size=\"14\"><n-input size=\"14\"></n-input></n-field></n-playground>" }],
});

export class NPlayground extends PatternHost<Record<string, any>, () => void> {
  static readonly tag = "n-playground";
  @property({ reflect: true }) side?: "left" | "right" | "bottom";
  @property({ reflect: true }) borderRadius?: "0" | "8" | "16" | "24";
  @property({ reflect: true }) configurationKind?: "controls" | "radio-group" | "input-button" | "select" | "checkbox" | "control-list" | "composition-builder";
  @property({ reflect: true }) label?: string;
  @property({ reflect: true }) panelTitle?: string;
  @property({ reflect: true }) panelDescription?: string;
  @property({ type: Boolean, reflect: true }) panelCollapsible?: boolean;
  @property() options?: Record<string, any> | string;
  private renderedStructure = "";
  private readonly instanceId = `playground-${globalThis.crypto.randomUUID()}`;
  private panelSignature = "";
  private authoredPanel?: Record<string, any>;
  private authoredActions: Node[] = [];
  // Focus inside regions that move into a new Sidebar, restored once the
  // Sidebar has distributed its slots.
  private pendingFocus?: HTMLElement;

  protected configuration() {
    return patternOptions<Record<string, any>>(this.options, { side: this.side, borderRadius: this.borderRadius, configurationKind: this.configurationKind, label: this.label, panelTitle: this.panelTitle, panelDescription: this.panelDescription, panelCollapsible: this.panelCollapsible });
  }
  private owned(root: HTMLElement, selector: string) {
    return Array.from(root.querySelectorAll<HTMLElement>(selector)).find(node => node.closest(".playground") === root);
  }
  private child(parent: HTMLElement, selector: string) {
    return Array.from(parent.children).find(node => node.matches(selector)) as HTMLElement | undefined;
  }
  // A panel region of this root. The Viewport's subject may render its own
  // Configuration or Outputs, so nothing inside the Viewport counts.
  private region(root: HTMLElement, selector: string) {
    const viewport = this.owned(root, ".playground__viewport");
    return Array.from(root.querySelectorAll<HTMLElement>(selector))
      .find(node => node.closest(".playground") === root && !viewport?.contains(node));
  }
  // A header part a Sidebar panel holds, wherever the Sidebar placed it: the
  // title, actions, and description fill its heading, heading-actions, and
  // description regions.
  private sidebarPart(sidebar: HTMLElement, selector: string) {
    return Array.from(sidebar.querySelectorAll<HTMLElement>(selector)).find(node => node.closest(".playground") === sidebar.parentElement);
  }
  private signature(root: HTMLElement) {
    const sidebar = this.child(root, ".playground__sidebar");
    if (!sidebar) return this.owned(root, ".playground__panel-header")?.outerHTML ?? "";
    return ["sidebar", ...PANEL_PARTS.map(selector => this.child(sidebar, selector)?.outerHTML ?? "")].join("\n");
  }
  // The heading-actions region shows only while the panel holds actions,
  // including slotted panel-actions nodes the renderer never sees.
  private syncActionsRegion(root: HTMLElement) {
    const sidebar = this.child(root, ".playground__sidebar");
    const actions = sidebar && this.sidebarPart(sidebar, ".playground__panel-actions");
    if (!sidebar || !actions) return;
    const hasActions = actions.children.length > 0 || Boolean(actions.textContent?.trim());
    const regions = (sidebar.getAttribute("slots") ?? "").split(/\s+/).filter(Boolean);
    const slots = PANEL_REGIONS.filter(region => region === "heading-actions" ? hasActions : regions.includes(region)).join(" ");
    if (sidebar.getAttribute("slots") !== slots) sidebar.setAttribute("slots", slots);
  }
  /**
   * Reconcile the panel without replacing live regions. A collapsible side
   * panel is n-sidebar around a configuration Pane, which
   * owns open state and renders the Pane's head row and one toggle; other panels
   * keep a header above Configuration. Switching between the two moves the
   * live Viewport, Configuration, and Outputs.
   */
  private syncPanel(root: HTMLElement, canonical: HTMLElement, actions: readonly Node[]) {
    const ownerDocument = this.host.ownerDocument;
    const focused = ownerDocument.activeElement as HTMLElement | null;
    const restoreFocus = Boolean(focused && focused !== ownerDocument.body && root.contains(focused));
    const signature = this.signature(canonical);
    const sidebar = this.child(root, ".playground__sidebar");
    const nextSidebar = this.child(canonical, ".playground__sidebar");
    const regions: Array<[string, HTMLElement | undefined]> = [
      [".playground__viewport", this.owned(root, ".playground__viewport")],
      [".configuration", this.region(root, ".configuration")],
      [".playground__outputs", this.region(root, ".playground__outputs")],
    ];
    if (nextSidebar && !sidebar) {
      // The live regions take the renderer's places in the new Sidebar before
      // it first renders and distributes its slots.
      const places = regions.map(([selector, live]) => [this.child(nextSidebar, selector), live] as const);
      this.owned(root, ".playground__panel-header")?.remove();
      root.prepend(nextSidebar);
      for (const [placeholder, live] of places) {
        if (!placeholder || !live) continue;
        syncPatternAttributes(live, placeholder, ["slot", "data-surface"]);
        placeholder.replaceWith(live);
      }
    } else if (nextSidebar && sidebar) {
      syncPatternAttributes(sidebar, nextSidebar, ["side", "collapsible", "kind", "slots", "label", "trigger-label", "resize-label"]);
      if (signature !== this.panelSignature) this.syncSidebarHeader(sidebar, nextSidebar, actions);
    } else {
      if (sidebar) {
        // Back to ordinary regions, Viewport first in reading order.
        for (const [selector, live] of regions) {
          if (!live) continue;
          const canonicalRegion = this.child(canonical, selector);
          if (canonicalRegion) syncPatternAttributes(live, canonicalRegion, ["slot", "data-surface"]);
          root.insertBefore(live, sidebar);
        }
        sidebar.remove();
      }
      const header = this.owned(root, ".playground__panel-header");
      const nextHeader = this.owned(canonical, ".playground__panel-header");
      const configuration = this.region(root, ".configuration");
      if (!nextHeader) header?.remove();
      else if (!header) configuration?.parentNode?.insertBefore(nextHeader, configuration);
      else if (signature !== this.panelSignature) header.replaceWith(nextHeader);
    }
    this.panelSignature = signature;
    const target = this.owned(root, ".playground__panel-actions");
    for (const node of actions) if (target && node.parentNode !== target) target.append(node);
    this.syncActionsRegion(root);
    if (restoreFocus && focused?.isConnected && ownerDocument.activeElement !== focused) focused.focus({ preventScroll: true });
    this.pendingFocus = restoreFocus && nextSidebar && !sidebar ? focused ?? undefined : undefined;
  }
  // The Sidebar renders the header row and its toggle, so focus stays on the
  // toggle. A header part keeps its node while it fills the same region, and
  // its content follows the canonical renderer; a new part (or a heading at a
  // new level) is appended for the Sidebar to distribute into its region.
  private syncSidebarHeader(sidebar: HTMLElement, nextSidebar: HTMLElement, actions: readonly Node[]) {
    for (const selector of PANEL_PARTS) {
      const part = this.sidebarPart(sidebar, selector);
      const next = this.child(nextSidebar, selector);
      if (part && next && part.localName === next.localName && part.getAttribute("slot") === next.getAttribute("slot")) {
        if (selector !== ".playground__panel-actions") part.textContent = next.textContent;
        else {
          // Live action nodes stay; actions rendered from options follow the renderer.
          for (const node of Array.from(part.childNodes)) if (!actions.includes(node)) node.remove();
          part.prepend(...Array.from(next.childNodes));
        }
        continue;
      }
      part?.remove();
      if (next) sidebar.append(next);
    }
  }
  protected definition(): PatternElementDefinition<Record<string, any>, () => void> {
    return {
      render: (options, nodes) => {
        const scalar = new Set(["side", "borderRadius", "configurationKind", "label", "panel", "panelTitle", "panelDescription", "panelCollapsible"]);
        const structure = JSON.stringify(Object.fromEntries(Object.entries(options).filter(([name]) => !scalar.has(name))));
        const current = this.runtime?.root;
        const authored = nodes.flatMap(node => node.nodeType === 1
          ? [(node as HTMLElement), ...Array.from((node as HTMLElement).querySelectorAll<HTMLElement>(".playground"))]
          : []).find(node => node.matches(".playground") && node.closest<HTMLElement>("n-playground") === this.host);
        if (!current && authored?.hasAttribute("data-panel")) {
          const title = this.owned(authored, ".playground__panel-title");
          const sidebar = this.child(authored, ".playground__sidebar");
          this.authoredPanel = {
            title: title?.textContent ?? "",
            description: this.owned(authored, ".playground__panel-description")?.textContent ?? "",
            headingLevel: title ? Number(title.localName.slice(1)) : undefined,
            collapsible: !["left", "right"].includes(authored.dataset.side ?? "") || Boolean(sidebar),
            triggerLabel: sidebar?.getAttribute("trigger-label") ?? undefined,
          };
          this.authoredActions = Array.from(this.owned(authored, ".playground__panel-actions")?.childNodes ?? [])
            .filter(node => node.nodeType === 1);
        }
        const actions = [...this.authoredActions, ...nodes.filter(node => node.nodeType === 1 && (node as HTMLElement).getAttribute("slot") === "panel-actions")];
        const renderOptions = { ...options, playgroundId: options.playgroundId ?? authored?.dataset.playgroundId ?? this.instanceId,
          panel: options.panel ?? this.authoredPanel ?? (actions.length ? {} : undefined) };
        const contentNames = ["stageContent", "stageBefore", "handoff", "configuration", "outputs", "templates"];
        const hasContent = contentNames.some(name => options[name] !== undefined);
        const existing = current && structure === this.renderedStructure ? current : !hasContent ? authored : undefined;
        this.renderedStructure = structure;
        if (existing) {
          if (existing !== this.host && !this.host.contains(existing)) this.host.replaceChildren(...nodes);
          const canonical = patternMarkupElement(this.host, renderPlaygroundPattern({
            side: existing.dataset.side as NPlayground["side"], borderRadius: existing.dataset.borderRadius as NPlayground["borderRadius"],
            configurationKind: existing.dataset.configurationKind as NPlayground["configurationKind"],
            label: existing.getAttribute("aria-label") ?? undefined, ...renderOptions,
          }), ".playground");
          syncPatternAttributes(existing, canonical, ["data-side", "data-border-radius", "data-configuration-kind", "aria-label", "data-panel"]);
          const configuration = this.region(existing, ".configuration");
          if (configuration) configuration.dataset.kind = canonical.dataset.configurationKind;
          for (const selector of [".configuration", ".playground__outputs"]) {
            const target = this.region(existing, selector);
            const source = this.region(canonical, selector);
            if (target && source) syncPatternAttributes(target, source, ["id"]);
          }
          this.syncPanel(existing, canonical, actions);
          return existing;
        }
        // Catalog fragments already own their region anatomy; adopting them
        // must not introduce another Playground surface around that region.
        if (this.host.hasAttribute("data-pattern-adopt") && !hasContent && nodes.some(node => node.nodeType === 1)) {
          if (nodes.some(node => node.parentNode !== this.host)) this.host.replaceChildren(...nodes);
          return this.host;
        }
        const root = renderPatternMarkup(this.host, renderPlaygroundPattern(renderOptions));
        this.panelSignature = this.signature(root);
        for (const node of authored ? [] : nodes) {
          const slot = node.nodeType === 1 ? (node as HTMLElement).getAttribute("slot") : null;
          const target = (slot === "configuration" ? this.region(root, ".configuration")
            : slot === "outputs" ? this.region(root, ".playground__outputs")
              : this.owned(root, slot === "stage-before" ? ".playground__stage" : slot === "panel-actions" ? ".playground__panel-actions" : ".playground__preview")) ?? root;
          if (slot === "stage-before") target.prepend(node);
          else target.append(node);
        }
        this.syncActionsRegion(root);
        return root;
      },
      mount: (root, options) => {
        const focused = this.pendingFocus;
        this.pendingFocus = undefined;
        if (focused?.isConnected && root.contains(focused) && focused.ownerDocument.activeElement !== focused) focused.focus({ preventScroll: true });
        return connectPlaygroundPanels(root);
      },
    };
  }
}
