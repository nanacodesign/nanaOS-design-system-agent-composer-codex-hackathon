import type { PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, patternOptions, registerPatternChildren, type PatternElementDefinition } from "../pattern-element";
const lightboxRecipe = defineRecipe({
  "name": "Lightbox",
  "slug": "lightbox",
  "owner": "pattern",
  "guideSource": "src/patterns/lightbox/lightbox.guide.json",
  "omitProps": [
    "root",
    "items",
    "dialog",
    "triggers",
    "items[].src",
    "items[].alt",
    "items[].caption",
    "items[].type",
    "items[].poster",
    "items[].tracks",
    "items[].tracks[].src",
    "items[].tracks[].kind",
    "items[].tracks[].srclang",
    "items[].tracks[].label",
    "items[].tracks[].default",
    "items[].render",
    "items[].width",
    "items[].height",
    "triggers[].element",
    "triggers[].itemIndex"
  ],
  "tag": "n-lightbox",
  "description": "The official Web Component interface for the Lightbox pattern.",
  "version": "1.0.0",
  "source": "src/patterns/lightbox/lightbox.recipe.ts",
  "summary": "Compose public components through the shared Lightbox runtime.",
  "reconciliation": {
    "signals": [
      "lightbox"
    ],
    "supported": [
      "lightbox"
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
      "className": "lightbox",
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
      "element": "n-lightbox",
      "class": "lightbox"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Lightbox",
      "group": "Lightbox",
      "html": "<div class=\"lightbox\"></div>",
      "webComponentHtml": "<n-lightbox></n-lightbox>"
    }
  ]
});

import { mountLightbox } from "./lightbox.mjs";
import type { LightboxController, LightboxMountOptions, LightboxDialogElement } from "./lightbox.mjs";
import { querySelectorThroughPortals } from "../../capabilities/overlay/portal";

type LightboxOptions = Partial<LightboxMountOptions>;

export class NLightbox extends PatternHost<LightboxOptions, LightboxController> {
  static readonly tag = "n-lightbox";
  @property() options?: LightboxOptions | string;
  @property({ reflect: true }) paginationKind?: "numbered" | "counter";
  private ownedDialog?: LightboxDialogElement;
  private viewer?: HTMLElement;
  private managesDialog = false;

  protected configuration(): LightboxOptions {
    return patternOptions(this.options, {
      paginationKind: this.paginationKind,
    });
  }
  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (this.hasUpdated) return;
    // In static markup n-dialog can be defined first and portal its authored
    // Dialog to body before this host loads; adopt it through its anchor.
    const authored = querySelectorThroughPortals<LightboxDialogElement>(this.host, "n-dialog");
    if (authored) {
      this.ownedDialog = authored;
      this.viewer = authored.querySelector<HTMLElement>("[data-lightbox-root]") ?? undefined;
      this.managesDialog = true;
    }
  }
  protected definition(): PatternElementDefinition<LightboxOptions, LightboxController> {
    return {
      render: options => {
        const document = this.host.ownerDocument;
        const dialog = options.dialog ?? this.ownedDialog ?? querySelectorThroughPortals<LightboxDialogElement>(this.host, "n-dialog") ?? document.createElement("n-dialog") as LightboxDialogElement;
        if (!dialog.parentNode) {
          dialog.setAttribute("heading", "Media viewer");
          dialog.setAttribute("show-heading", "false");
          dialog.setAttribute("close-label", "Close media");
          dialog.setAttribute("initial-focus", "close");
          dialog.setAttribute("size", "fullscreen");
          dialog.setAttribute("surface", "transparent");
          this.host.append(dialog);
        }
        if (!options.dialog) this.managesDialog = true;
        this.ownedDialog = dialog;
        this.viewer = this.viewer ?? dialog.querySelector<HTMLElement>("[data-lightbox-root]") ?? document.createElement("div");
        this.viewer.classList.add("lightbox");
        this.viewer.setAttribute("data-lightbox-root", "");
        if (!this.viewer.parentNode) dialog.append(this.viewer);
        if (options.items?.length && !this.host.querySelector("[data-lightbox-trigger]") && !options.triggers?.length) {
          const trigger = document.createElement("n-button");
          trigger.setAttribute("label", "View media");
          trigger.setAttribute("data-lightbox-trigger", "");
          trigger.setAttribute("data-lightbox-index", "0");
          this.host.prepend(trigger);
        }
        return this.host;
      },
      register: async root => {
        await registerPatternChildren(root);
        if (this.ownedDialog) await registerPatternChildren(this.ownedDialog);
      },
      mount: (root, options) => {
        const triggers = Array.from(root.querySelectorAll<HTMLElement>("[data-lightbox-trigger]"));
        const items = options.items ?? triggers.map(element => ({
          type: element.dataset.lightboxType === "video" ? "video" as const : "image" as const,
          src: element.dataset.lightboxSrc ?? element.querySelector("img")?.src ?? "",
          alt: element.dataset.lightboxAlt ?? element.querySelector("img")?.alt ?? "",
          caption: element.dataset.lightboxCaption,
          poster: element.dataset.lightboxPoster,
          // A video's intrinsic size shapes the stage before its metadata loads.
          ...(element.dataset.lightboxWidth && element.dataset.lightboxHeight
            ? { width: Number(element.dataset.lightboxWidth), height: Number(element.dataset.lightboxHeight) } : {}),
        }));
        return mountLightbox(this.viewer!, {
          dialog: this.ownedDialog!,
          items,
          triggers: options.triggers ?? triggers.map((element, index) => ({ element, itemIndex: Number(element.dataset.lightboxIndex ?? index) })),
          paginationKind: options.paginationKind ?? root.querySelector<HTMLElement>("[data-lightbox-gallery]")?.dataset.lightboxPaginationKind as "numbered" | "counter" | undefined,
        });
      },
    };
  }
  override connectedCallback() {
    // PatternHost reconnects the runtime once the managed Dialog is back.
    if (this.runtime && this.managesDialog && this.ownedDialog && !this.ownedDialog.isConnected) this.host.append(this.ownedDialog);
    super.connectedCallback();
  }
  override disconnectedCallback() {
    if (this.host.isConnected) return;
    super.disconnectedCallback();
    if (this.managesDialog) this.ownedDialog?.remove();
  }
  async open(index = 0) { (await this.getController())?.open(index); }
  async close() { (await this.getController())?.close(); }
  async next() { (await this.getController())?.next(); }
  async previous() { (await this.getController())?.previous(); }
}
