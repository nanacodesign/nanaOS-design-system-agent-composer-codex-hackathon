import { html, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { installTextEdges, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";

const BREADCRUMB_TRUNCATES = ["none", "ellipsis", "fade"] as const;
export type BreadcrumbTruncate = (typeof BREADCRUMB_TRUNCATES)[number];
// The item labels truncate caps: every item but the separators and the overflow.
const BREADCRUMB_TRUNCATE_TEXT = ".breadcrumb > :where(a, span:not(.breadcrumb__separator, .breadcrumb__overflow))";

const breadcrumbRecipe = defineRecipe({
  name: "Breadcrumb",
  slug: "breadcrumb",
  reconciliation: {
    signals: ["breadcrumb", "crumbs"],
  },
  tag: "n-breadcrumb",
  description: "Hierarchical trail for page ancestry and navigational context.",
  version: "2.0.0",
  source: "src/components/breadcrumb/breadcrumb.recipe.ts",
  summary:
    "Hierarchical navigation trail. Web Component renders a prop-driven trail when items is provided, or slots anchor/separator/current item markup for authored HTML.",
  previewCss: `
[data-preview="truncate"] n-breadcrumb .breadcrumb:is([data-truncate="ellipsis"], [data-truncate="fade"]),
[data-playground-id="breadcrumb-playground"] n-breadcrumb .breadcrumb:is([data-truncate="ellipsis"], [data-truncate="fade"]) {
  --breadcrumb-truncate-item-max-inline-size: 4.75ch;
}
  `,
  props: [
    {
      name: "label",
      type: "string",
      default: "Breadcrumb",
      description: "Accessible label for the internal nav element.",
    },
    {
      name: "truncate",
      typeName: "BreadcrumbTruncate",
      type: [...BREADCRUMB_TRUNCATES],
      default: "none",
      description: "Label overflow behavior. none lets item labels wrap. ellipsis keeps the trail on one line and cuts each capped item label with an ellipsis. fade keeps the trail on one line and fades out the end of each capped item label that runs past its cap, over --dimension-24. The full label stays the link's accessible name.",
    },
    {
      name: "collapse",
      type: "boolean",
      default: false,
      description: "Trail overflow behavior. Shows only the first item, a hidden-count trigger, and the previous and current items until the trail is expanded.",
    },
    {
      name: "underline",
      type: "boolean",
      default: false,
      description: "Hover affordance. Underlines interactive breadcrumb text so state does not rely on color alone.",
    },
    {
      name: "items",
      type: "string",
      default: "",
      description: "Comma-separated breadcrumb labels. When empty, the default slot is rendered instead.",
    },
    {
      name: "href",
      type: "string",
      default: "",
      description: "Comma-separated href matching items. Empty entries render non-link text. The last item is the current page while its href is empty; with an href it is a link, and the trail ends at a parent and names no current page.",
    },
  ],
  variants: {
    truncate: [...BREADCRUMB_TRUNCATES],
  },
  packageTypes: ["BreadcrumbTruncate"],
  defaults: {
    label: "Breadcrumb",
    truncate: "none",
    collapse: "false",
    underline: "false",
    items: "",
    href: "",
  },
  slots: [
    {
      name: "default",
      description: "Fallback breadcrumb links, separator spans, and current-page item when items is empty.",
      className: "breadcrumb",
      element: "nav",
    },
  ],
  markup: {
    compositionTrees: [
      {
        name: "Authored HTML",
        description: "Use the native nav composition when writing breadcrumb markup directly.",
        lines: [
          "nav.breadcrumb[aria-label]",
          "├─ a[href]",
          "├─ .breadcrumb__separator[aria-hidden]",
          "├─ a[href]",
          "├─ .breadcrumb__separator[aria-hidden]",
          "└─ [aria-current='page']",
        ],
      },
      {
        name: "Web Component",
        description: "Use n-breadcrumb with items and matching href when the trail is data-driven.",
        lines: [
          "n-breadcrumb[items][href]",
          "└─ nav.breadcrumb",
          "   ├─ a[href][]",
          "   ├─ .breadcrumb__separator[]",
          "   └─ [aria-current='page']",
        ],
      },
      {
        name: "Collapsed Breadcrumb",
        description: "Collapsed mode inserts a native overflow trigger between the first and trailing items.",
        lines: [
          "n-breadcrumb[collapse]",
          "└─ nav.breadcrumb.breadcrumb--collapse",
          "   ├─ a[href]",
          "   ├─ button.breadcrumb__overflow-trigger[aria-expanded]",
          "   ├─ a[href]",
          "   └─ [aria-current='page']",
        ],
      },
    ],
  },
  tokens: {},
  states: ["default", "hover", "focus-visible", "collapsed", "expanded"],
  capabilities: {
    interaction: {
      nativeControl: "a/button",
      currentMarker: "aria-current='page'",
      keyboard: ["Tab", "Enter", "Space"],
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "truncate=fade: installTextEdges marks each capped item label that runs past its cap" },
    },
  },
  accessibility: {
    ariaRequirements: [
      "Internal nav uses aria-label='Breadcrumb' by default.",
      "Mark the current item with text only or aria-current='page'.",
      "A trail that ends at a parent, its last item a link, marks no item current: the heading under it names the page.",
      "Collapsed overflow trigger is a native button with aria-expanded.",
      "underline provides a non-color hover affordance for users who cannot distinguish color changes reliably.",
      "motion=false removes the moving indicator and keeps a static hover background for motion-sensitive users.",
    ],
    requiresFocusVisible: true,
    keyboard: {
      Tab: "Moves through each link or overflow trigger in document order.",
      Enter: "Follows the focused link or expands the collapsed trail.",
      Space: "Expands the collapsed trail when the overflow trigger is focused.",
    },
  },
  constraints: [
    "truncate is none by default: labels wrap. ellipsis and fade keep the trail on one line and cap each item label by rendered text width; ellipsis cuts a capped label with an ellipsis, and fade fades out the end of a capped label that runs past its cap, over --dimension-24, through the Scroll Edge text edge (installTextEdges). Any other value, the empty string of a bare truncate attribute included, reads as none.",
    "truncate = label text width-based ellipsis or fade; collapse = segment overflow button.",
    "Truncated ancestor labels use a font-relative inline-size cap below Notion's 160px ancestor label because nanaOS does not reserve a leading page icon.",
    "CSS ellipsis and fade cut by rendered text width, not exact character count; proportional fonts can show different visible letter counts at the same cap.",
    "Only the first breadcrumb item stays uncapped; the current page item still participates in truncate so narrow containers resolve with an ellipsis or a fade instead of container clipping.",
    "A faded item drops its fade while it holds keyboard focus, so the whole focus ring shows; the full label stays the item's accessible name, and forced colors removes the fade.",
    "Collapse mode keeps the first item, overflow trigger, previous item, and current item visible.",
    "The last item is the current page while its href is empty. Give the last item an href and the trail ends at a parent: every item is a link and none carries aria-current, for a trail that stands over the page's own heading, as in a Page Header.",
    "Hover indicator timing inherits app motion policy.",
    "underline adds hover/focus-visible text underline to interactive breadcrumb text so hover state never relies on color alone.",
    "Hover state uses an animated background surface limited to links and the overflow trigger; the current page and non-link items receive no hover affordance.",
  ],
  examples: [
    {
      id: "default",
      title: "*none",
      group: "truncate",
      props: { label: "Breadcrumb", truncate: "none", collapse: "false", underline: "false", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Workspace</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
    {
      id: "truncate-ellipsis",
      title: "ellipsis",
      group: "truncate",
      props: { label: "Breadcrumb", truncate: "ellipsis", collapse: "false", underline: "false", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb\" data-truncate=\"ellipsis\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Workspace</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" truncate=\"ellipsis\" items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
    {
      id: "truncate-fade",
      title: "fade",
      group: "truncate",
      props: { label: "Breadcrumb", truncate: "fade", collapse: "false", underline: "false", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb\" data-truncate=\"fade\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Workspace</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" truncate=\"fade\" items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
    {
      id: "collapse-off",
      title: "*off",
      group: "collapse",
      props: { label: "Breadcrumb", truncate: "none", collapse: "false", underline: "false", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Workspace</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
    {
      id: "collapsed",
      title: "on",
      group: "collapse",
      props: { label: "Breadcrumb", truncate: "none", collapse: "true", underline: "false", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb breadcrumb--collapse\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span class=\"breadcrumb__overflow\">\n    <button class=\"breadcrumb__overflow-trigger\" type=\"button\" aria-expanded=\"false\" aria-describedby=\"breadcrumb-overflow-static\" aria-label=\"Show 2 hidden breadcrumb items\">...</button>\n    <span class=\"breadcrumb__overflow-count\" id=\"breadcrumb-overflow-static\" role=\"tooltip\">2 more</span>\n  </span>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" collapse items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
    {
      id: "underline-on",
      title: "on",
      group: "underline",
      props: { label: "Breadcrumb", truncate: "none", collapse: "false", underline: "true", items: "Home,Documentation,Components,Navigation patterns,Breadcrumb", href: "#,#,#,#," },
      html: "<nav class=\"breadcrumb breadcrumb--underline\" aria-label=\"Breadcrumb\">\n  <a href=\"/\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Workspace</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">nanaOS</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <a href=\"#\">Component Recipes</a>\n  <span class=\"breadcrumb__separator\">/</span>\n  <span aria-current=\"page\">Breadcrumb</span>\n</nav>",
      webComponentHtml: "<n-breadcrumb label=\"Breadcrumb\" underline items=\"Home,Documentation,Components,Navigation patterns,Breadcrumb\" href=\"#,#,#,#,\"></n-breadcrumb>",
    },
  ],
});

type BreadcrumbItem = {
  label: string;
  href: string;
  current: boolean;
};
type BreadcrumbEntry =
  | { kind: "item"; item: BreadcrumbItem }
  | { kind: "overflow"; count: number };

let breadcrumbInstanceCount = 0;

export class NBreadcrumb extends NanaosElement {
  static readonly tag = "n-breadcrumb";

  @property() label = "Breadcrumb";
  @property({ reflect: true }) truncate: BreadcrumbTruncate = "none";
  @property({ type: Boolean, reflect: true }) collapse = false;
  @property({ type: Boolean, reflect: true }) underline = false;
  @property() items = "";
  @property() href = "";

  @state() expanded = false;

  private overflowId = `breadcrumb-overflow-${breadcrumbInstanceCount++}`;
  private nav?: HTMLElement;
  private textEdges: ScrollEdgeHandle | null = null;

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) return;
    if (changed.has("collapse") || changed.has("items") || changed.has("href")) this.resetExpanded();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.syncTextEdges();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncTextEdges();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.releaseTextEdges();
  }

  private normalizedTruncate(): BreadcrumbTruncate {
    return (BREADCRUMB_TRUNCATES as readonly string[]).includes(this.truncate) ? this.truncate : "none";
  }

  // truncate=fade marks each capped item label that runs past its cap, so its end fades.
  private syncTextEdges(): void {
    if (this.normalizedTruncate() === "fade") this.textEdges ??= installTextEdges(this.host, BREADCRUMB_TRUNCATE_TEXT);
    else this.releaseTextEdges();
  }

  private releaseTextEdges(): void {
    this.textEdges?.release();
    this.textEdges = null;
  }

  resetExpanded(): void {
    this.expanded = false;
  }

  private parsedItems(): BreadcrumbItem[] {
    const labels = this.items.split(",").map((item) => item.trim()).filter(Boolean);
    const href = this.href.split(",").map((item) => item.trim());
    const lastIndex = labels.length - 1;

    return labels.map((label, index) => ({
      label,
      href: href[index] ?? "",
      // The last item is the current page unless it is a link: a trail whose
      // last item has an href ends at a parent and names no current page.
      current: index === lastIndex && !href[index],
    }));
  }

  private shouldCollapse(items: BreadcrumbItem[]): boolean {
    return this.collapse && !this.expanded && items.length > 3;
  }

  private visibleEntries(items: BreadcrumbItem[]): BreadcrumbEntry[] {
    if (!this.shouldCollapse(items)) {
      return items.map((item) => ({ kind: "item", item }));
    }

    return [
      { kind: "item", item: items[0] },
      { kind: "overflow", count: items.length - 3 },
      { kind: "item", item: items[items.length - 2] },
      { kind: "item", item: items[items.length - 1] },
    ];
  }

  private expand = (): void => {
    this.expanded = true;
  };

  private setNav = (element?: Element): void => {
    this.nav = element as HTMLElement | undefined;
  };

  private setIndicatorFrame(frame: { left: number; top: number; width: number; height: number }): void {
    if (!this.nav) return;

    const navRect = this.nav.getBoundingClientRect();

    this.nav.style.setProperty("--breadcrumb-indicator-x", `${frame.left - navRect.left}px`);
    this.nav.style.setProperty("--breadcrumb-indicator-y", `${frame.top - navRect.top}px`);
    this.nav.style.setProperty("--breadcrumb-indicator-width", `${frame.width}px`);
    this.nav.style.setProperty("--breadcrumb-indicator-height", `${frame.height}px`);
    this.nav.dataset.indicatorActive = "";
  }

  private updateIndicator(target: HTMLElement): void {
    if (!this.nav || !this.nav.contains(target)) return;

    const targetRect = target.getBoundingClientRect();

    this.setIndicatorFrame({
      left: targetRect.left,
      top: targetRect.top,
      width: targetRect.width,
      height: targetRect.height,
    });
  }

  private clearIndicator = (): void => {
    this.nav?.removeAttribute("data-indicator-active");
  };

  private indicatorTargets(): HTMLElement[] {
    return Array.from(this.nav?.querySelectorAll<HTMLElement>(
      ":scope > a, :scope .breadcrumb__overflow-trigger",
    ) ?? []);
  }

  private updateIndicatorFromPointer = (event: PointerEvent): void => {
    if (!this.nav) return;

    const targets = this.indicatorTargets();
    if (targets.length === 0) return;

    const pointerX = event.clientX;
    const pointerY = event.clientY;
    const rects = targets.map((target) => ({
      target,
      rect: target.getBoundingClientRect(),
    }));
    const containing = rects.find(({ rect }) => (
      pointerX >= rect.left &&
      pointerX <= rect.right &&
      pointerY >= rect.top &&
      pointerY <= rect.bottom
    ));

    if (containing) {
      this.updateIndicator(containing.target);
      return;
    }

    const rowRects = rects.filter(({ rect }) => (
      pointerY >= rect.top - 8 &&
      pointerY <= rect.bottom + 8
    ));
    const candidates = (rowRects.length > 0 ? rowRects : rects)
      .sort((first, second) => first.rect.left - second.rect.left);

    for (let index = 0; index < candidates.length - 1; index += 1) {
      const previous = candidates[index].rect;
      const next = candidates[index + 1].rect;
      if (pointerX < previous.right || pointerX > next.left) continue;

      const distance = next.left - previous.right;
      const progress = distance > 0 ? (pointerX - previous.right) / distance : 1;

      this.setIndicatorFrame({
        left: previous.left + ((next.left - previous.left) * progress),
        top: previous.top + ((next.top - previous.top) * progress),
        width: previous.width + ((next.width - previous.width) * progress),
        height: previous.height + ((next.height - previous.height) * progress),
      });
      return;
    }

    const nearest = candidates.reduce((closest, candidate) => {
      const closestCenter = closest.rect.left + (closest.rect.width / 2);
      const candidateCenter = candidate.rect.left + (candidate.rect.width / 2);
      return Math.abs(candidateCenter - pointerX) < Math.abs(closestCenter - pointerX)
        ? candidate
        : closest;
    });
    this.updateIndicator(nearest.target);
  };

  private handleIndicatorTarget = (event: MouseEvent | PointerEvent | FocusEvent): void => {
    if (!(event.target instanceof Element)) return;

    const target = event.target.closest<HTMLElement>("a, .breadcrumb__overflow-trigger");
    if (!target) return;

    this.updateIndicator(target);
  };

  private handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.nav?.contains(next)) return;

    this.clearIndicator();
  };

  private renderItem(item: BreadcrumbItem) {
    if (item.href && !item.current) {
      return html`<a href=${item.href}>${item.label}</a>`;
    }

    return html`<span class="breadcrumb__item" aria-current=${ifDefined(item.current ? "page" : undefined)}>${item.label}</span>`;
  }

  private renderOverflow(count: number) {
    const countText = `${count} more`;

    return html`<span class="breadcrumb__overflow"><button class="breadcrumb__overflow-trigger" type="button" aria-expanded=${String(this.expanded)} aria-describedby=${this.overflowId} aria-label=${`Show ${count} hidden breadcrumb items`} @click=${this.expand}>...</button><span class="breadcrumb__overflow-count" id=${this.overflowId} role="tooltip">${countText}</span></span>`;
  }

  private renderEntries(entries: BreadcrumbEntry[]) {
    return entries.flatMap((entry, index) => {
      const node = entry.kind === "item"
        ? this.renderItem(entry.item)
        : this.renderOverflow(entry.count);

      if (index === 0) return [node];
      return [
        html`<span class="breadcrumb__separator" aria-hidden="true">/</span>`,
        node,
      ];
    });
  }

  render() {
    const items = this.parsedItems();
    const children = items.length > 0
      ? this.renderEntries(this.visibleEntries(items))
      : this.slotted();
    const className = [
      "breadcrumb",
      this.collapse ? "breadcrumb--collapse" : "",
      this.underline ? "breadcrumb--underline" : "",
      this.expanded ? "breadcrumb--expanded" : "",
    ].filter(Boolean).join(" ");

    return html`<nav class=${className} data-truncate=${this.normalizedTruncate()} aria-label=${this.label} ${ref(this.setNav)} @pointermove=${this.updateIndicatorFromPointer} @pointerleave=${this.clearIndicator} @mouseover=${this.handleIndicatorTarget} @mouseleave=${this.clearIndicator} @focusin=${this.handleIndicatorTarget} @focusout=${this.handleFocusOut}>${children}</nav>`;
  }
}
