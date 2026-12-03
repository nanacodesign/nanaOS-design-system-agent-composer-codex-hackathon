import type { PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { installTextEdges, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";
import { PatternHost, patternMarkupElement, syncPatternAttributes, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { renderSelectionList, mountSelectionList } from "./selection-list.mjs";
import type { SelectionListRenderOptions } from "./selection-list.mjs";

// Every row's one copy line; only a panel with truncate=fade marks them.
const SELECTION_LIST_TRUNCATE_TEXT = "[data-selection-list-row] .selection-list__copy > .selection-list__copy-line";

const selectionListRecipe = defineRecipe({
  "name": "Selection List",
  "slug": "selection-list",
  "owner": "pattern",
  "guideSource": "src/patterns/selection-list/selection-list.guide.json",
  "omitProps": [
    "slots"
  ],
  "tag": "n-selection-list",
  "description": "The official Web Component interface for the Selection List pattern.",
  "version": "1.0.0",
  "source": "src/patterns/selection-list/selection-list.recipe.ts",
  "summary": "Compose public components through the shared Selection List runtime.",
  "reconciliation": {
    "signals": [
      "selection-list"
    ],
    "supported": [
      "selection-list"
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
      "name": "surface",
      "type": [
        "outlined",
        "elevated",
        "transparent"
      ],
      "default": "outlined",
      "description": "Outer panel decoration through the shared Container Style capability: outlined, elevated, or transparent. Row presentation remains Radio List in every surface. The n-selection-list host exposes this as the surface attribute; the rendered panel carries it as data-selection-list-surface, because data-surface is the automatic surface-depth marker.",
      "attribute": "surface"
    },
    {
      "name": "width",
      "type": [
        "full",
        "content",
        "240",
        "320",
        "400",
        "480"
      ],
      "default": "full",
      "description": "Frame width only; rows always fill the frame. full fills the parent, content fits the widest row between container-240 and container-480, and numeric values are fixed layout widths that never exceed the parent. Inside a Popover, the Popover sets the width. The hook is namespaced because rows reserve data-width. The n-selection-list host exposes this as the width attribute; the rendered panel carries it as data-selection-list-width.",
      "attribute": "width"
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Product-owned content or existing pattern anatomy. Authored nodes retain their identity.",
      "className": "selection-list",
      "element": "div"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {
    "interaction": {
      "scrollEdge": { "runtime": "interaction/scroll-edge", "enabledBy": "truncate=fade on the rendered panel: installTextEdges marks each row copy line that runs past the row" }
    }
  },
  "accessibility": {
    "ariaRequirements": [
      "Composed public controls retain their accessible names and keyboard behavior."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-selection-list",
      "class": "selection-list"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Selection List",
      "group": "Selection List",
      "html": "<div class=\"selection-list\"></div>",
      "webComponentHtml": "<n-selection-list></n-selection-list>"
    },
    {
      "id": "projects",
      "title": "Project picker",
      "group": "Selection List",
      "html": "<div class=\"selection-list\"></div>",
      "webComponentHtml": "<n-selection-list options=\"{&quot;slots&quot;:[{&quot;type&quot;:&quot;search&quot;,&quot;label&quot;:&quot;Search projects&quot;},{&quot;type&quot;:&quot;group-selection&quot;,&quot;title&quot;:&quot;Projects&quot;,&quot;name&quot;:&quot;project&quot;,&quot;value&quot;:&quot;nanaos&quot;,&quot;items&quot;:[{&quot;label&quot;:&quot;nanaOS&quot;,&quot;value&quot;:&quot;nanaos&quot;,&quot;icon&quot;:&quot;folder&quot;,&quot;description&quot;:&quot;Design system&quot;},{&quot;label&quot;:&quot;Site&quot;,&quot;value&quot;:&quot;site&quot;,&quot;icon&quot;:&quot;folder&quot;}]},{&quot;type&quot;:&quot;single-selection&quot;,&quot;items&quot;:[{&quot;label&quot;:&quot;New project&quot;,&quot;icon&quot;:&quot;add&quot;}]}]}\"></n-selection-list>"
    }
  ]
});

export class NSelectionList extends PatternHost<SelectionListRenderOptions, ReturnType<typeof mountSelectionList>> {
  static readonly tag = "n-selection-list";
  @property() options?: SelectionListRenderOptions | string;
  @property({ reflect: true }) appearance?: SelectionListRenderOptions["appearance"];
  @property({ reflect: true }) surface?: SelectionListRenderOptions["surface"];
  @property({ reflect: true }) borderRadius?: SelectionListRenderOptions["borderRadius"];
  @property({ reflect: true }) truncate?: SelectionListRenderOptions["truncate"];
  @property({ type: Boolean, reflect: true }) divider?: boolean;
  @property({ type: Boolean, reflect: true }) edgeFade?: boolean;
  @property({ type: Boolean, reflect: true }) stickyTitles?: boolean;
  @property({ reflect: true }) size?: SelectionListRenderOptions["size"];
  @property({ reflect: true }) maxBlock?: SelectionListRenderOptions["maxBlock"];
  @property({ reflect: true }) width?: SelectionListRenderOptions["width"];
  @property({ reflect: true }) titleKind?: SelectionListRenderOptions["titleKind"];
  @property({ type: Boolean, reflect: true }) startIcon?: boolean;
  @property({ type: Boolean, reflect: true }) endIcon?: boolean;

  private renderedSlots: unknown;
  private sizedRoot = false;
  private textEdges: ScrollEdgeHandle | null = null;

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncTextEdges();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.syncTextEdges();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.releaseTextEdges();
  }

  // The rendered or adopted panel carries the truncate it shows, from the host
  // or from authored markup. With fade, each copy line that runs past its row
  // is marked so its end fades; rows the mount fills in later are read again.
  private syncTextEdges(): void {
    const runtime = this.runtime;
    if (runtime?.root?.getAttribute("data-truncate") !== "fade") {
      this.releaseTextEdges();
      return;
    }
    this.textEdges ??= installTextEdges(this.host, SELECTION_LIST_TRUNCATE_TEXT);
    void runtime.ready.then(() => this.textEdges?.refresh(), () => undefined);
  }

  private releaseTextEdges(): void {
    this.textEdges?.release();
    this.textEdges = null;
  }

  protected configuration(): SelectionListRenderOptions {
    return patternOptions(this.options, { appearance: this.appearance, surface: this.surface, borderRadius: this.borderRadius, truncate: this.truncate, divider: this.divider, edgeFade: this.edgeFade, stickyTitles: this.stickyTitles, size: this.size, maxBlock: this.maxBlock, width: this.width, titleKind: this.titleKind, startIcon: this.startIcon, endIcon: this.endIcon });
  }
  protected definition(): PatternElementDefinition<SelectionListRenderOptions, ReturnType<typeof mountSelectionList>> {
    return {
      render: (options, authoredNodes) => {
        const authored = authoredPatternRoot(authoredNodes, "[data-selection-list]") ?? this.runtime?.root;
        if (authored && (options.slots === undefined || options.slots === this.renderedSlots)) {
          const reference = patternMarkupElement(this.host, renderSelectionList(options), "[data-selection-list]");
          const configured = Object.keys(options).filter(key => key !== "slots");
          for (const key of configured) {
            const attribute = key === "surface" ? "data-selection-list-surface" : key === "width" ? "data-selection-list-width" : `data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
            syncPatternAttributes(authored, reference, [attribute]);
          }
          // Removing the host's size restores the size context.
          if (options.size !== undefined) this.sizedRoot = true;
          else if (this.sizedRoot) { authored.removeAttribute("data-size"); this.sizedRoot = false; }
          for (const scroll of authored.querySelectorAll("n-scroll-area")) {
            if (options.maxBlock !== undefined) scroll.setAttribute("max-block", options.maxBlock);
            if (options.edgeFade !== undefined) scroll.setAttribute("edge-fade", String(options.edgeFade));
          }
          this.renderedSlots = options.slots;
          return authored;
        }
        this.renderedSlots = options.slots;
        this.sizedRoot = options.size !== undefined;
        const rendered = renderPatternMarkup(this.host, renderSelectionList(options), authored ? authoredNodes.filter(node => node !== authored && !(node as Element).contains?.(authored)) : authoredNodes);
        return rendered.matches("[data-selection-list]") ? rendered : rendered.querySelector<HTMLElement>("[data-selection-list]")!;
      },
      mount: root => mountSelectionList(root),
    };
  }
}
