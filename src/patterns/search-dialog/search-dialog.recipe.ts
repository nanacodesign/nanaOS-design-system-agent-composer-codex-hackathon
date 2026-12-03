import type { PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, patternOptions, registerPatternChildren, type PatternElementDefinition } from "../pattern-element";
const searchDialogRecipe = defineRecipe({
  "name": "Search Dialog",
  "slug": "search-dialog",
  "owner": "pattern",
  "guideSource": "src/patterns/search-dialog/search-dialog.guide.json",
  "omitProps": [],
  "tag": "n-search-dialog",
  "description": "The official Web Component interface for the Search Dialog pattern.",
  "version": "1.0.0",
  "source": "src/patterns/search-dialog/search-dialog.recipe.ts",
  "summary": "Compose public components through the shared Search Dialog runtime.",
  "reconciliation": {
    "signals": [
      "search-dialog"
    ],
    "supported": [
      "search-dialog"
    ]
  },
  "props": [
    {
      "name": "options",
      "type": "Record<string, unknown> | string",
      "default": "",
      "description": "Runtime options as an object property or a JSON object attribute. Explicit scalar properties take precedence."
    },
    {
      "name": "label",
      "type": "string",
      "default": "Search",
      "description": "Accessible name for the search trigger and query."
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Product-owned content or existing pattern anatomy. Authored nodes retain their identity.",
      "className": "search-dialog",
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
      "element": "n-search-dialog",
      "class": "search-dialog"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Search Dialog",
      "group": "Search Dialog",
      "html": "<div class=\"search-dialog\"></div>",
      "webComponentHtml": "<n-search-dialog></n-search-dialog>"
    }
  ]
});

import { mountSearchDialog } from "./search-dialog.mjs";
import type { SearchDialogMountOptions } from "./search-dialog.mjs";
import type { SearchMatchMode } from "./search-dialog-match.mjs";

type SearchDialogOptions = SearchDialogMountOptions & {
  kind?: "popup" | "full-page"; submit?: "open-result" | "show-results"; resultSlots?: string;
  grouped?: boolean; preview?: boolean; filters?: boolean; match?: SearchMatchMode; suggest?: boolean;
  size?: "fluid-80"; height?: "fluid-80"; placement?: "center"; label?: string;
};
let searchDialogSequence = 0;

export class NSearchDialog extends PatternHost<SearchDialogOptions, ReturnType<typeof mountSearchDialog>> {
  static readonly tag = "n-search-dialog";
  @property() options?: SearchDialogOptions | string;
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ reflect: true }) kind?: "popup" | "full-page";
  @property({ reflect: true }) submit?: "open-result" | "show-results";
  @property({ reflect: true, attribute: "result-slots" }) resultSlots?: string;
  @property({ type: Boolean, reflect: true }) grouped?: boolean;
  @property({ type: Boolean, reflect: true }) preview?: boolean;
  @property({ type: Boolean, reflect: true }) filters?: boolean;
  @property({ reflect: true }) match?: SearchMatchMode;
  @property({ type: Boolean, reflect: true }) suggest?: boolean;
  @property({ reflect: true }) size?: "fluid-80";
  @property({ reflect: true }) height?: "fluid-80";
  @property({ reflect: true }) placement?: "center";
  @property({ reflect: true }) label?: string;
  private dialog?: HTMLElement;
  private drawer?: HTMLElement;
  private managesDialog = false;
  private managesDrawer = false;
  protected configuration(): SearchDialogOptions {
    return patternOptions(this.options, { appearance: this.appearance, kind: this.kind, submit: this.submit, resultSlots: this.resultSlots, grouped: this.grouped, preview: this.preview, filters: this.filters, match: this.match, suggest: this.suggest, size: this.size, height: this.height, placement: this.placement, label: this.label });
  }
  // The host is the runtime root, so the portaled Dialog content would miss an
  // adopted root's data-appearance. Use it unless the prop or options set one.
  private adoptedAppearance() {
    return this.host.querySelector<HTMLElement>("[data-search-dialog-root]")?.dataset.appearance as SearchDialogOptions["appearance"];
  }
  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (this.hasUpdated) return;
    const authored = this.host.querySelector<HTMLElement>("n-dialog.search-dialog");
    const linked = this.host.querySelector<HTMLElement>("[data-search-dialog-id]")?.dataset.searchDialogId;
    this.dialog = authored ?? (linked ? this.host.ownerDocument.getElementById(linked) : undefined) ?? undefined;
    this.managesDialog = !!authored;
    // kind=full-page opens the Drawer surface. An authored one keeps
    // the host's side, floating and gestures.
    const authoredDrawer = this.host.querySelector<HTMLElement>("n-drawer.search-dialog");
    this.drawer = authoredDrawer ?? undefined;
    this.managesDrawer = !!authoredDrawer;
  }
  protected definition(): PatternElementDefinition<SearchDialogOptions, ReturnType<typeof mountSearchDialog>> {
    return {
      render: (options, authoredNodes) => {
        const document = this.host.ownerDocument;
        this.dialog = (options.dialog as HTMLElement) ?? this.dialog ?? this.host.querySelector<HTMLElement>("n-dialog.search-dialog") ?? undefined;
        if (!this.dialog) {
          const dialog = document.createElement("n-dialog");
          dialog.className = "search-dialog";
          dialog.id = `nanaos-search-dialog-${++searchDialogSequence}`;
          dialog.setAttribute("heading", options.label ?? "Search");
          dialog.setAttribute("size", "fluid-80");
          dialog.setAttribute("height", "fluid-80");
          const content = document.createElement("div");
          content.className = "search-dialog-dialog";
          content.setAttribute("data-search-dialog-controlled", "");
          const toolbar = document.createElement("div");
          toolbar.className = "search-dialog-dialog__toolbar";
          const query = document.createElement("n-input");
          query.className = "search-dialog-dialog__query";
          query.setAttribute("slots", "start-icon");
          query.setAttribute("type", "search");
          query.setAttribute("label", options.label ?? "Search");
          query.setAttribute("placeholder", options.label ?? "Search");
          query.setAttribute("icon", "search");
          // The full-page kind's close; the runtime shows it by data-kind and
          // points it at the Drawer's side. The managed Drawer opens
          // from the bottom, its default side.
          const close = document.createElement("n-button");
          close.className = "search-dialog-dialog__close";
          close.setAttribute("slots", "icon-only");
          close.setAttribute("icon", "arrow_downward");
          close.setAttribute("surface", "transparent");
          close.setAttribute("shape", "round");
          close.setAttribute("label", dialog.getAttribute("close-label") ?? "Close");
          close.setAttribute("data-search-dialog-close", "");
          close.hidden = true;
          toolbar.append(query, close);
          // The results Scroll Area fades the edge the list scrolls past.
          const scroller = document.createElement("n-scroll-area");
          scroller.className = "search-dialog-dialog__results";
          scroller.setAttribute("surface", "transparent");
          scroller.setAttribute("max-block", "none");
          scroller.setAttribute("edge-fade", "");
          scroller.setAttribute("label", "Search results");
          const results = document.createElement("n-list");
          results.setAttribute("label", "Search results");
          results.setAttribute("surface", "transparent");
          results.setAttribute("data-search-dialog-playground-results", "");
          for (const node of authoredNodes) {
            if (node.nodeType === 1 && ((node as HTMLElement).slot === "trigger" || (node as HTMLElement).hasAttribute("data-search-dialog-trigger") || (node as HTMLElement).matches("n-drawer.search-dialog"))) continue;
            results.append(node);
          }
          scroller.append(results);
          content.append(toolbar, scroller);
          dialog.append(content);
          this.host.append(dialog);
          this.dialog = dialog;
          this.managesDialog = true;
        }
        // The full-page surface. The bridge sets its anatomy (the heading
        // hidden, the Drawer close off) and moves the content into it; the
        // managed Drawer is the whole page.
        if (!this.drawer) {
          const drawer = document.createElement("n-drawer");
          drawer.className = "search-dialog";
          drawer.setAttribute("size", "fullscreen");
          drawer.id = `${this.dialog.id || `nanaos-search-dialog-${++searchDialogSequence}`}-drawer`;
          drawer.setAttribute("heading", options.label ?? "Search");
          this.host.append(drawer);
          this.drawer = drawer;
          this.managesDrawer = true;
        }
        let trigger = this.host.querySelector<HTMLElement>("[data-search-dialog-trigger], [slot=trigger]");
        if (!trigger) {
          trigger = document.createElement("n-button");
          trigger.setAttribute("label", options.label ?? "Search");
          trigger.setAttribute("slots", "label start-icon");
          trigger.setAttribute("start-icon", "search");
          this.host.prepend(trigger);
        }
        trigger.setAttribute("data-search-dialog-trigger", "");
        for (const key of ["size", "height", "placement"] as const) if (options[key] !== undefined) this.dialog.setAttribute(key, options[key]!);
        const content = this.dialog.querySelector<HTMLElement>("[data-search-dialog-controlled]");
        // resultSlots names the row's parts; the runtime reads data-result-slots.
        if (content) for (const key of ["kind", "submit", "resultSlots", "grouped", "preview", "filters", "match", "suggest"] as const) if (options[key] !== undefined) content.dataset[key] = String(options[key]);
        return this.host;
      },
      register: async root => {
        await registerPatternChildren(root);
        if (this.dialog) await registerPatternChildren(this.dialog);
      },
      mount: (root, options) => mountSearchDialog(root, { ...options, appearance: options.appearance ?? this.adoptedAppearance(), dialog: this.dialog }),
    };
  }
  override connectedCallback() {
    // PatternHost reconnects the runtime once the managed surfaces are back.
    if (this.runtime && this.managesDialog && this.dialog && !this.dialog.isConnected) this.host.append(this.dialog);
    if (this.runtime && this.managesDrawer && this.drawer && !this.drawer.isConnected) this.host.append(this.drawer);
    super.connectedCallback();
  }
  override disconnectedCallback() {
    if (this.host.isConnected) return;
    super.disconnectedCallback();
    if (this.managesDialog) this.dialog?.remove();
    if (this.managesDrawer) this.drawer?.remove();
  }
  // The surface of the current kind: popup the Dialog, full-page the Drawer.
  private surface() {
    const fullPage = this.configuration().kind === "full-page";
    return (fullPage ? this.drawer : this.dialog) ?? this.dialog ?? this.drawer;
  }
  async open() { await this.getController(); this.surface()?.setAttribute("open", ""); }
  async close() { await this.getController(); for (const surface of [this.dialog, this.drawer]) surface?.removeAttribute("open"); }
}
