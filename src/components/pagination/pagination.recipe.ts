import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

type PaginationPageItem = number | "ellipsis-before" | "ellipsis-after";

/**
 * What the person asked for. page is the page to show; pageSize is the number
 * of rows on a page, or null while the Pagination has no page-size. The
 * previous pair says where the request started.
 */
export type PaginationChangeDetail = {
  page: number;
  pageSize: number | null;
  previousPage: number;
  previousPageSize: number | null;
};

const PAGINATION_RANGE_LABEL = "{start}–{end} of {total}";
const PAGINATION_PAGE_SIZE_LABEL = "Rows per page";

// Static class-API markup of the range and page-size example. The Select part
// is the Select class API at size 14, closed. Recipe metadata is read as
// literals, so the markup is written out.
const rangeAndSizeStaticMarkup =
  '<nav class="pagination" role="navigation" aria-label="Articles pages" data-kind="numbered" data-appearance="neutral">' +
  '<p class="pagination__range" role="status" aria-atomic="true">1–10 of 100</p>' +
  '<ul class="pagination__content">' +
  '<li class="pagination__item"><a class="pagination__link pagination__link--previous" href="#page-1" aria-label="Go to previous page" aria-disabled="true" tabindex="-1"><span class="icon" aria-hidden="true">chevron_left</span></a></li>' +
  '<li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-1" aria-current="page">1</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-2">2</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-3">3</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-4">4</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-5">5</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-6">6</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-7">7</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-8">8</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-9">9</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-10">10</a></li>' +
  '<li class="pagination__item"><a class="pagination__link pagination__link--next" href="#page-2" aria-label="Go to next page"><span class="icon" aria-hidden="true">chevron_right</span></a></li>' +
  "</ul>" +
  '<div class="pagination__size"><span class="pagination__size-label" aria-hidden="true">Rows per page</span>' +
  '<div class="select pagination__size-select" data-size="14"><button class="select__trigger" type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="Rows per page"><span class="select__value">10</span><span class="icon select__indicator" aria-hidden="true">chevron_right</span></button></div>' +
  "</div></nav>";

const paginationRecipe = defineRecipe({
  name: "Pagination",
  slug: "pagination",
  reconciliation: {
    signals: ["pagination", "pager", "paginator", "page-nav", "slide-counter"],
  },
  tag: "n-pagination",
  description: "Pagination navigation for moving between ordered result pages.",
  version: "3.0.0",
  source: "src/components/pagination/pagination.recipe.ts",
  summary:
    "Page navigation with numbered and compact counter kinds, current-page, disabled-link, and ellipsis semantics, plus a CSS Selection Glide marker for in-place page changes. Optional range text and a page-size Select serve lists a server pages; pagination-change says which page and page size the person asked for.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral keeps the System current-page treatment; brand uses Brand ink and the Brand selected plane for the current page." },
    { name: "kind", type: ["numbered", "counter"], default: "numbered", description: "Pagination layout. numbered shows page links; counter shows 40px circular previous/next arrows with 20px icons around the current page count." },
    { name: "page", type: "string", default: "2", description: "Current page number." },
    { name: "pageCount", type: "string", default: "5", description: "Total page count." },
    { name: "href", type: "string", default: "", description: "Href template. {page} is replaced with the page number." },
    { name: "label", type: "string", default: "pagination", description: "Accessible name for the pagination navigation landmark." },
    { name: "previousLabel", type: "string", default: "Previous", description: "Accessible control name for the previous step when kind=counter." },
    { name: "nextLabel", type: "string", default: "Next", description: "Accessible control name for the next step when kind=counter." },
    {
      name: "pageSize",
      attribute: "page-size",
      type: "string",
      default: "",
      systemIndex: true,
      description:
        "Number of rows on one page. It is the value the page-size Select shows and, with total, what the range text is computed from. Empty means the Pagination knows no page size. The HTML attribute is page-size.",
    },
    {
      name: "pageSizes",
      attribute: "page-sizes",
      type: "string",
      default: "",
      systemIndex: true,
      description:
        "Page sizes the person may choose, separated by spaces or commas, for example 10 25 50 100. A non-empty list renders one Select (size 14) after the page links; the current pageSize joins the list when it is missing. Empty renders no Select. The HTML attribute is page-sizes.",
    },
    {
      name: "total",
      type: "string",
      default: "",
      systemIndex: true,
      description:
        "Total number of rows across every page. With pageSize it renders the range text before the page links, for example 1–10 of 100. Empty renders no range text.",
    },
    {
      name: "rangeLabel",
      attribute: "range-label",
      type: "string",
      default: PAGINATION_RANGE_LABEL,
      systemIndex: true,
      description:
        "Wording of the range text. {start}, {end} and {total} are replaced with the first row on the page, the last row on the page and the total, written in the number format of the nearest lang. Replace it for other wording or another language, for example Showing {start}–{end} of {total}. The HTML attribute is range-label.",
    },
    {
      name: "pageSizeLabel",
      attribute: "page-size-label",
      type: "string",
      default: PAGINATION_PAGE_SIZE_LABEL,
      systemIndex: true,
      description:
        "Text shown before the page-size Select and used as its accessible name. The HTML attribute is page-size-label.",
    },
  ],
  variants: { appearance: ["neutral", "brand"], kind: ["numbered", "counter"] },
  defaults: {
    appearance: "neutral",
    kind: "numbered",
    page: "2",
    pageCount: "5",
    href: "",
    label: "pagination",
    previousLabel: "Previous",
    nextLabel: "Next",
    pageSize: "",
    pageSizes: "",
    total: "",
    rangeLabel: PAGINATION_RANGE_LABEL,
    pageSizeLabel: PAGINATION_PAGE_SIZE_LABEL,
  },
  slots: [],
  tokens: {},
  events: [
    {
      name: "pagination-change",
      detail: "{ page: number; pageSize: number | null; previousPage: number; previousPageSize: number | null }",
      description:
        "Fires when the person asks for another page (an unmodified click, Enter, on a page link or an enabled step) or chooses another page size. page is the page asked for; after a page-size choice it is the page that holds the first row of the page they were on. pageSize is null while page-size is empty. The Pagination changes nothing itself: load the rows, then set page, page-count, page-size and total. The event is cancelable: preventDefault() stops the link's own navigation, so a router can take over, and puts the Select back to page-size. Without a listener the links navigate through href as before.",
    },
  ],
  previewGroupNotes: {
    Pagination: "Selection Glide moves the selected background when the current page changes in place. The catalog Playground syncs its same-page hash links into the preview state; package consumers keep link-first navigation and own page changes.",
  },
  states: ["default", "hover", "focus-visible", "active", "current", "disabled"],
  capabilities: {
    surface: {
      surfaceState: {
        source: "src/capabilities/surface/state/_index.scss",
        states: ["current-fill", "hover", "pressing", "disabled"],
        selection: "aria-current=page; borderless Surface State selected fill travels above the independent hover track",
      },
    },
    interaction: {
      nativeControl: "anchor",
      focus: ["focus-visible"],
      stateSync: ["aria-current", "aria-disabled"],
      pageSizeChoice: {
        host: "n-select",
        size: "14",
        optionsFrom: "page-sizes",
        valueFrom: "page-size",
        event: "pagination-change",
        changesState: false,
      },
    },
    media: {
      icons: ["chevron_left", "chevron_right", "more_horiz"],
      passiveOnly: true,
    },
    motion: {
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Root nav uses role='navigation' and aria-label='pagination'.",
      "Current page link uses aria-current='page'.",
      "Unavailable previous/next links use aria-disabled='true' and tabindex='-1'.",
      "Ellipsis is aria-hidden with a visually hidden More pages label.",
      "The range text is a polite status (role='status', aria-atomic='true'), so a page change made in place is announced.",
      "The page-size Select is named by pageSizeLabel through aria-label; the same visible text before it is aria-hidden so it is read once.",
    ],
    keyboard: {
      "pageLink.Enter": "Follow the link; pagination-change fires first and may cancel the navigation.",
      "pageSizeSelect.Enter": "Open the page-size list; Enter or Space on an option chooses it and fires pagination-change.",
    },
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
  },
  semantics: {
    root: { element: "nav", class: "pagination", requiredAttributes: ["role='navigation'", "aria-label='pagination'"] },
    content: { element: "ul", class: "pagination__content" },
    item: { element: "li", class: "pagination__item" },
    link: { element: "a", class: "pagination__link" },
    ellipsis: { element: "span", class: "pagination__ellipsis", requiredAttributes: ["aria-hidden='true'"] },
    range: { element: "p", class: "pagination__range", purpose: "Range text before the page links, such as 1–10 of 100.", requiredAttributes: ["role='status'", "aria-atomic='true'"] },
    size: { element: "div", class: "pagination__size", purpose: "Page-size choice after the page links: the visible label and one Select.", requiredChildren: [".pagination__size-label[aria-hidden='true']", "n-select.pagination__size-select"] },
  },
  constraints: [
    "appearance=brand paints the enabled current page with --brand-color-ink on the scope-swapped --state-selected-background, including the Selection Glide marker; hover and pressed use the Brand state planes. Other links, disabled steps, and keyboard focus retain System treatments. kind=counter keeps its neutral navigation controls.",
    "Use anchors for pagination destinations. Application routers can intercept clicks, but markup remains link-first.",
    "The current page is a state communicated with aria-current, not a disabled link.",
    "Current page links reuse the borderless neutral Surface State selected fill. With CSS anchors, the fill travels above the independent hover/press track; enabled links stay transparent. Static fallback retains the selected fill on the link. Disabled steps suppress navigation as well as pointer feedback; class-only consumers must prevent disabled link activation.",
    "Selection Glide uses CSS anchor positioning and the shared move intent when aria-current changes in place. Keep the pagination container mounted between page changes. Unsupported browsers retain a static current-page fill; full document navigation starts a new rendered state.",
    "The catalog Playground intercepts its same-page page links only to keep the preview page prop and aria-current state in sync; the package component remains link-first and does not intercept consumer navigation.",
    "Use Material Symbols chevron_left, chevron_right, arrow_back, arrow_forward, and more_horiz through .icon.",
    "The Pagination reflects state and asks through pagination-change; it never pages, counts or loads. The consumer sets page, page-count, page-size and total after the rows change.",
    "total with page-size renders the range text before the page links; page-sizes renders the page-size Select after them. With either one the row spreads: range at the start, page links between, page size at the end, and the parts wrap onto further lines in a narrow frame. With neither, the page links stay centered as before.",
    "The page-size choice is one n-select at size 14 (the 32px frame of the page links), named by page-size-label. It shows the person's choice at once; the range text and the page links keep describing the rows on screen until the consumer sets the new values.",
    "Link-first paging needs no script: every page link is an anchor whose href comes from the href template. pagination-change fires only for an unmodified primary click or Enter on a link that leads to another page, so opening a page in a new tab stays a plain link.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", page: "2", pageCount: "5" },
      html: '<nav class="pagination" data-appearance="brand" aria-label="Pagination"><ul class="pagination__content"><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-1">1</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-2" aria-current="page">2</a></li></ul></nav>',
      webComponentHtml: '<n-pagination appearance="brand" page="2" page-count="5"></n-pagination>',
    },
    {
      id: "default",
      title: "Default",
      group: "Pagination",
      props: { page: "2", pageCount: "5" },
      html: "<nav class=\"pagination\" role=\"navigation\" aria-label=\"pagination\"><ul class=\"pagination__content\"><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--previous\" href=\"#page-1\" aria-label=\"Go to previous page\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-1\">1</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-2\" aria-current=\"page\">2</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-3\">3</a></li><li class=\"pagination__item\"><span class=\"pagination__ellipsis\" aria-hidden=\"true\"><span class=\"icon\">more_horiz</span><span class=\"pagination__sr-only\">More pages</span></span></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-5\">5</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--next\" href=\"#page-3\" aria-label=\"Go to next page\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></a></li></ul></nav>",
      webComponentHtml: "<n-pagination page=\"2\" page-count=\"5\"></n-pagination>",
    },
    {
      id: "first-page",
      title: "First page",
      previewLabel: "state=previous-disabled",
      group: "State",
      props: { page: "1", pageCount: "4" },
      html: "<nav class=\"pagination\" role=\"navigation\" aria-label=\"pagination\"><ul class=\"pagination__content\"><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--previous\" href=\"#page-1\" aria-disabled=\"true\" tabindex=\"-1\" aria-label=\"Go to previous page\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-1\" aria-current=\"page\">1</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-2\">2</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-3\">3</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--next\" href=\"#page-2\" aria-label=\"Go to next page\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></a></li></ul></nav>",
      webComponentHtml: "<n-pagination page=\"1\" page-count=\"4\"></n-pagination>",
    },
    {
      id: "last-page",
      title: "Last page",
      previewLabel: "state=next-disabled",
      group: "State",
      props: { page: "12", pageCount: "12" },
      html: "<nav class=\"pagination\" role=\"navigation\" aria-label=\"pagination\"><ul class=\"pagination__content\"><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--previous\" href=\"#page-11\" aria-label=\"Go to previous page\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-1\">1</a></li><li class=\"pagination__item\"><span class=\"pagination__ellipsis\" aria-hidden=\"true\"><span class=\"icon\">more_horiz</span><span class=\"pagination__sr-only\">More pages</span></span></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-11\">11</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--page\" href=\"#page-12\" aria-current=\"page\">12</a></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--next\" href=\"#page-12\" aria-disabled=\"true\" tabindex=\"-1\" aria-label=\"Go to next page\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></a></li></ul></nav>",
      webComponentHtml: "<n-pagination page=\"12\" page-count=\"12\"></n-pagination>",
    },
    {
      id: "range-and-page-size",
      title: "Range and page size",
      group: "Server paging",
      props: { page: "1", pageCount: "10", pageSize: "10", pageSizes: "10 25 50 100", total: "100", label: "Articles pages" },
      html: rangeAndSizeStaticMarkup,
      webComponentHtml: '<n-pagination page="1" page-count="10" page-size="10" page-sizes="10 25 50 100" total="100" label="Articles pages" data-pagination-demo></n-pagination>',
    },
    {
      id: "range-label",
      title: "Range wording",
      group: "Server paging",
      props: { page: "1", pageCount: "10", pageSize: "10", total: "100", rangeLabel: "Showing {start}–{end} of {total}" },
      html: '<nav class="pagination" role="navigation" aria-label="pagination" data-kind="numbered" data-appearance="neutral"><p class="pagination__range" role="status" aria-atomic="true">Showing 1–10 of 100</p><ul class="pagination__content"><li class="pagination__item"><a class="pagination__link pagination__link--previous" href="#page-1" aria-label="Go to previous page" aria-disabled="true" tabindex="-1"><span class="icon" aria-hidden="true">chevron_left</span></a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-1" aria-current="page">1</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-2">2</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-3">3</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-4">4</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-5">5</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-6">6</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-7">7</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-8">8</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-9">9</a></li><li class="pagination__item"><a class="pagination__link pagination__link--page" href="#page-10">10</a></li><li class="pagination__item"><a class="pagination__link pagination__link--next" href="#page-2" aria-label="Go to next page"><span class="icon" aria-hidden="true">chevron_right</span></a></li></ul></nav>',
      webComponentHtml: '<n-pagination page="1" page-count="10" page-size="10" total="100" range-label="Showing {start}–{end} of {total}"></n-pagination>',
    },
    {
      id: "counter",
      title: "Counter",
      group: "Pagination",
      props: { kind: "counter", page: "2", pageCount: "3", label: "Pagination" },
      html: "<nav class=\"pagination\" role=\"navigation\" aria-label=\"Pagination\" data-kind=\"counter\"><ul class=\"pagination__content\"><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--previous\" href=\"#page-1\" aria-label=\"Previous\"><span class=\"icon\" aria-hidden=\"true\">arrow_back</span></a></li><li class=\"pagination__item pagination__item--counter\"><span class=\"pagination__counter\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\">2 / 3</span></li><li class=\"pagination__item\"><a class=\"pagination__link pagination__link--next\" href=\"#page-3\" aria-label=\"Next\"><span class=\"icon\" aria-hidden=\"true\">arrow_forward</span></a></li></ul></nav>",
      webComponentHtml: "<n-pagination kind=\"counter\" page=\"2\" page-count=\"3\" label=\"Pagination\"></n-pagination>",
    },
  ],
});

export class NPagination extends NanaosElement {
  static readonly tag = "n-pagination";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() kind: "numbered" | "counter" = "numbered";
  @property() page = "2";
  @property() pageCount = "5";
  @property() href = "";
  @property() label = "pagination";
  @property({ attribute: "previous-label" }) previousLabel = "Previous";
  @property({ attribute: "next-label" }) nextLabel = "Next";
  /** Rows on one page; empty while the Pagination knows no page size. */
  @property({ attribute: "page-size" }) pageSize = "";
  /** Page sizes the person may choose, separated by spaces or commas. */
  @property({ attribute: "page-sizes" }) pageSizes = "";
  /** Rows across every page; with pageSize it renders the range text. */
  @property() total = "";
  /** Range wording; {start}, {end} and {total} are replaced. */
  @property({ attribute: "range-label" }) rangeLabel = PAGINATION_RANGE_LABEL;
  /** Text before the page-size Select, and its accessible name. */
  @property({ attribute: "page-size-label" }) pageSizeLabel = PAGINATION_PAGE_SIZE_LABEL;

  private normalizedKind(): "numbered" | "counter" {
    return this.kind === "counter" ? "counter" : "numbered";
  }

  private numeric(value: string, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(1, Math.round(parsed)) : fallback;
  }

  private currentPage(): number {
    return Math.min(this.numeric(this.page, 1), this.totalPages());
  }

  private totalPages(): number {
    return this.numeric(this.pageCount, 1);
  }

  // A count the consumer wrote as text (or as a number, from a framework):
  // a whole number no smaller than the floor, else null.
  private count(value: unknown, floor: number): number | null {
    const text = String(value ?? "").trim();
    const parsed = Number(text);
    return text !== "" && Number.isFinite(parsed) && parsed >= floor ? Math.round(parsed) : null;
  }

  private rowsPerPage(): number | null {
    return this.count(this.pageSize, 1);
  }

  // The sizes on offer, smallest first. The current size joins them so the
  // Select can always show it.
  private sizeChoices(): number[] {
    const sizes = String(this.pageSizes ?? "")
      .split(/[\s,]+/)
      .map((size) => this.count(size, 1))
      .filter((size): size is number => size !== null);
    if (!sizes.length) return [];
    const current = this.rowsPerPage();
    if (current !== null) sizes.push(current);
    return Array.from(new Set(sizes)).sort((a, b) => a - b);
  }

  private rangeText(): string | null {
    const size = this.rowsPerPage();
    const total = this.count(this.total, 0);
    if (size === null || total === null) return null;
    const page = this.currentPage();
    const start = Math.min((page - 1) * size + 1, total);
    const end = Math.min(page * size, total);
    const lang = this.closest("[lang]")?.getAttribute("lang") || undefined;
    let format: Intl.NumberFormat;
    try {
      format = new Intl.NumberFormat(lang);
    } catch {
      format = new Intl.NumberFormat();
    }
    const words: Record<string, string> = { start: format.format(start), end: format.format(end), total: format.format(total) };
    return (this.rangeLabel || PAGINATION_RANGE_LABEL).replace(/\{(start|end|total)\}/g, (_, name: string) => words[name]);
  }

  private ask(page: number, pageSize: number | null): boolean {
    return this.emit<PaginationChangeDetail>("pagination-change", {
      page,
      pageSize,
      previousPage: this.currentPage(),
      previousPageSize: this.rowsPerPage(),
    });
  }

  // An unmodified primary click (or Enter) on a link to another page asks
  // through pagination-change before the link navigates. A modified click
  // opens the link elsewhere and a click something already cancelled did
  // nothing, so neither asks.
  private handleLinkClick(event: MouseEvent, page: number): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (page === this.currentPage()) return;
    if (!this.ask(page, this.rowsPerPage())) event.preventDefault();
  }

  // The Select speaks through pagination-change only. The page asked for is
  // the one that holds the first row of the page the person was on.
  private handleSizeChange = (event: CustomEvent<{ value?: string }>): void => {
    event.stopPropagation();
    const next = this.count(event.detail?.value, 1);
    const previous = this.rowsPerPage();
    if (next === null || next === previous) return;
    const page = previous === null ? 1 : Math.floor(((this.currentPage() - 1) * previous) / next) + 1;
    if (this.ask(page, next)) return;
    const select = event.currentTarget as (HTMLElement & { value: string }) | null;
    if (select) select.value = previous === null ? "" : String(previous);
  };

  private hrefForPage(page: number): string {
    return (this.href || "#page-{page}").replace("{page}", String(page));
  }

  private pageItems(): PaginationPageItem[] {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 10) return Array.from({ length: total }, (_, index) => index + 1);

    const items: PaginationPageItem[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    if (start > 2) items.push("ellipsis-before");
    for (let page = start; page <= end; page += 1) items.push(page);
    if (end < total - 1) items.push("ellipsis-after");
    items.push(total);
    return items;
  }

  private renderPage(item: PaginationPageItem) {
    if (typeof item !== "number") {
      return html`<li class="pagination__item"><span class="pagination__ellipsis" aria-hidden="true"><span class="icon">more_horiz</span><span class="pagination__sr-only">More pages</span></span></li>`;
    }

    const current = item === this.currentPage();
    return html`<li class="pagination__item"><a class="pagination__link pagination__link--page" href=${this.hrefForPage(item)} aria-current=${ifDefined(current ? "page" : undefined)} @click=${(event: MouseEvent) => this.handleLinkClick(event, item)}>${String(item)}</a></li>`;
  }

  private renderCounter() {
    return html`<li class="pagination__item pagination__item--counter"><span class="pagination__counter" role="status" aria-live="polite" aria-atomic="true">${`${this.currentPage()} / ${this.totalPages()}`}</span></li>`;
  }

  private renderStep(step: "previous" | "next") {
    const current = this.currentPage();
    const total = this.totalPages();
    const target = step === "previous" ? Math.max(1, current - 1) : Math.min(total, current + 1);
    const disabled = step === "previous" ? current <= 1 : current >= total;
    const label = step === "previous" ? this.previousLabel : this.nextLabel;
    const isCounter = this.normalizedKind() === "counter";
    const icon = isCounter
      ? step === "previous" ? "arrow_back" : "arrow_forward"
      : step === "previous" ? "chevron_left" : "chevron_right";
    const iconNode = html`<span class="icon" aria-hidden="true">${icon}</span>`;

    return html`<li class="pagination__item"><a class=${`pagination__link pagination__link--${step}`} href=${this.hrefForPage(target)} aria-label=${isCounter ? label : `Go to ${step} page`} aria-disabled=${ifDefined(disabled ? "true" : undefined)} tabindex=${ifDefined(disabled ? "-1" : undefined)} @click=${(event: MouseEvent) => {
      if (!disabled) return this.handleLinkClick(event, target);
      event.preventDefault();
      event.stopPropagation();
    }} @auxclick=${(event: MouseEvent) => {
      if (!disabled) return;
      event.preventDefault();
      event.stopPropagation();
    }}>${iconNode}</a></li>`;
  }

  render() {
    const kind = this.normalizedKind();
    const children = kind === "counter"
      ? [this.renderStep("previous"), this.renderCounter(), this.renderStep("next")]
      : [this.renderStep("previous"), ...this.pageItems().map((item) => this.renderPage(item)), this.renderStep("next")];
    const range = this.rangeText();
    const sizes = this.sizeChoices();
    const size = this.rowsPerPage();
    return html`<nav class="pagination" role="navigation" aria-label=${this.label} data-kind=${kind} data-appearance=${this.appearance === "brand" ? "brand" : "neutral"}>${range === null ? nothing : html`<p class="pagination__range" role="status" aria-atomic="true">${range}</p>`}<ul class="pagination__content">${children}</ul>${sizes.length
      ? html`<div class="pagination__size"><span class="pagination__size-label" aria-hidden="true">${this.pageSizeLabel}</span><n-select class="pagination__size-select" size="14" label="" aria-label=${this.pageSizeLabel} placeholder="" options=${JSON.stringify(sizes.map((choice) => ({ label: String(choice), value: String(choice) })))} value=${size === null ? "" : String(size)} @select-change=${this.handleSizeChange}></n-select></div>`
      : nothing}</nav>`;
  }
}
