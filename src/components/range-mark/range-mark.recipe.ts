import { nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

export type RangeMarkKind = "suggestion" | "locked" | "conflict";
export type RangeMarkSurface = "filled-outlined" | "filled" | "outlined";

const RANGE_MARK_KINDS: readonly RangeMarkKind[] = ["suggestion", "locked", "conflict"];
// What a mark of each kind is, in words, when the consumer supplies none.
const RANGE_MARK_LABELS: Record<RangeMarkKind, string> = {
  suggestion: "Suggested change",
  locked: "Locked",
  conflict: "Conflict",
};

// One sentence with every kind, once per surface, for the Surface group.
const SURFACE_BOTH_WEB =
  '<p class="range-mark-demo-line typography-body-16"><n-range-mark kind="locked" surface="filled-outlined">We ship on Tuesday 18 November.</n-range-mark> It makes <n-range-mark kind="suggestion" surface="filled-outlined">writing a lot more faster</n-range-mark>, and <n-range-mark kind="locked" surface="filled-outlined">prices <n-range-mark kind="conflict" surface="filled-outlined">include tax</n-range-mark>.</n-range-mark></p>';
const SURFACE_FILLED_WEB =
  '<p class="range-mark-demo-line typography-body-16"><n-range-mark kind="locked" surface="filled">We ship on Tuesday 18 November.</n-range-mark> It makes <n-range-mark kind="suggestion" surface="filled">writing a lot more faster</n-range-mark>, and <n-range-mark kind="locked" surface="filled">prices <n-range-mark kind="conflict" surface="filled">include tax</n-range-mark>.</n-range-mark></p>';
const SURFACE_OUTLINED_WEB =
  '<p class="range-mark-demo-line typography-body-16"><n-range-mark kind="locked" surface="outlined">We ship on Tuesday 18 November.</n-range-mark> It makes <n-range-mark kind="suggestion" surface="outlined">writing a lot more faster</n-range-mark>, and <n-range-mark kind="locked" surface="outlined">prices <n-range-mark kind="conflict" surface="outlined">include tax</n-range-mark>.</n-range-mark></p>';
const SURFACE_BOTH_STATIC =
  '<p class="typography-body-16"><mark class="range-mark" data-kind="locked" data-label="Locked" data-label-end="end locked">We ship on Tuesday 18 November.</mark> It makes <mark class="range-mark" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change">writing a lot more faster</mark>, and <mark class="range-mark" data-kind="locked" data-label="Locked" data-label-end="end locked">prices <mark class="range-mark" data-kind="conflict" data-label="Conflict" data-label-end="end conflict">include tax</mark>.</mark></p>';
const SURFACE_FILLED_STATIC =
  '<p class="typography-body-16"><mark class="range-mark range-mark--filled" data-kind="locked" data-label="Locked" data-label-end="end locked">We ship on Tuesday 18 November.</mark> It makes <mark class="range-mark range-mark--filled" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change">writing a lot more faster</mark>, and <mark class="range-mark range-mark--filled" data-kind="locked" data-label="Locked" data-label-end="end locked">prices <mark class="range-mark range-mark--filled" data-kind="conflict" data-label="Conflict" data-label-end="end conflict">include tax</mark>.</mark></p>';
const SURFACE_OUTLINED_STATIC =
  '<p class="typography-body-16"><mark class="range-mark range-mark--outlined" data-kind="locked" data-label="Locked" data-label-end="end locked">We ship on Tuesday 18 November.</mark> It makes <mark class="range-mark range-mark--outlined" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change">writing a lot more faster</mark>, and <mark class="range-mark range-mark--outlined" data-kind="locked" data-label="Locked" data-label-end="end locked">prices <mark class="range-mark range-mark--outlined" data-kind="conflict" data-label="Conflict" data-label-end="end conflict">include tax</mark>.</mark></p>';

// ── Catalog content. Recipe metadata reads literal constants only. ───────────
// A short post in an editable region: one locked sentence and one range a
// suggestion wants to replace.
const POST_OPEN = '<p class="range-mark-demo typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Post">';
const POST_LOCKED = '<n-range-mark kind="locked">We ship the new editor on Tuesday 18 November.</n-range-mark>';
const POST_WEB =
  POST_OPEN + POST_LOCKED + ' It makes <n-range-mark kind="suggestion" details="range-mark-demo-suggestion">writing a lot more faster</n-range-mark> for everyone on the team, and it keeps your drafts when the connection drops.</p>' +
  '<p class="range-mark-demo-note typography-body-14" id="range-mark-demo-suggestion">Suggestion: replace with “writing much faster”.</p>';

const S_POST_OPEN = '<p class="typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Post">';
const S_LOCKED = '<mark class="range-mark" data-kind="locked" data-label="Locked" data-label-end="end locked">We ship the new editor on Tuesday 18 November.</mark>';
const POST_STATIC =
  S_POST_OPEN + S_LOCKED + ' It makes <mark class="range-mark" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change" aria-details="post-suggestion">writing a lot more faster</mark> for everyone on the team, and it keeps your drafts when the connection drops.</p>' +
  '<p class="typography-body-14" id="post-suggestion">Suggestion: replace with “writing much faster”.</p>';

const rangeMarkRecipe = defineRecipe({
  name: "Range Mark",
  slug: "range-mark",
  reconciliation: {
    signals: ["range-mark", "highlight", "annotation", "text-mark", "suggestion-range", "locked-text", "inline-annotation"],
  },
  tag: "n-range-mark",
  description: "A highlighted range inside text that may be editable: a suggestion, text its author locked, a suggestion that overlaps it.",
  version: "1.0.0",
  source: "src/components/range-mark/range-mark.recipe.ts",
  summary:
    "Range Mark wraps the words it marks and renders nothing into them, so it works inside an editable region an editor library manages. kind paints a highlight plane and a line that says the kind without colour: a dashed underline, a box, a wavy underline. surface shows the plane, the line or both; current marks the one the reader is on; label says what the mark is to assistive technology. The same paint is available through the CSS Custom Highlight API for a range that cannot be wrapped.",
  previewCustomElement: true,
  props: [
    { name: "kind", typeName: "RangeMarkKind", type: ["suggestion", "locked", "conflict"], default: "suggestion", systemIndex: true, description: "What the mark is. It chooses the highlight plane and the line: suggestion a dashed underline, locked a box round the words, conflict a wavy underline." },
    { name: "surface", typeName: "RangeMarkSurface", type: ["filled-outlined", "filled", "outlined"], default: "filled-outlined", systemIndex: true, description: "Which cues show: filled-outlined the plane and the line, filled the plane alone, outlined the line alone. filled tells the kinds apart by colour alone (WCAG 1.4.1), so use it where one kind shows or the product names the kind beside the text. Forced colours show both on every surface." },
    { name: "current", type: "boolean", default: false, systemIndex: true, description: "The mark the reader is on: the suggestion whose row is chosen. It takes the current plane and a heavier line or box, and keeps its kind's line." },
    { name: "label", type: "string", default: "", systemIndex: true, description: "What the mark is, in words, read before the range by assistive technology: Locked, Suggested change. Empty uses the kind's English words." },
    { name: "endLabel", attribute: "end-label", type: "string", default: "", systemIndex: true, description: "The words read after the range, so a listener hears where it ends. Empty uses end and the label, in lower case: end locked." },
    { name: "details", type: "string", default: "", systemIndex: true, description: "The id of the element that explains the mark: the suggestion's card or row. It becomes aria-details on the mark." },
  ],
  variants: {
    kind: ["suggestion", "locked", "conflict"],
    surface: ["filled-outlined", "filled", "outlined"],
  },
  defaults: {
    kind: "suggestion",
    surface: "filled-outlined",
    current: false,
    label: "",
    endLabel: "",
    details: "",
  },
  playgroundDefaults: { kind: "suggestion", surface: "filled-outlined" },
  previewGroupOrder: ["In an editable region", "Kind", "Surface", "Current", "Custom Highlight API"],
  previewGroupNotes: {
    "In an editable region": "A short post you can edit: the first sentence is marked locked, and a suggestion wants to replace three words. Put the caret inside a mark, type, select across both: the marks are ordinary inline elements with nothing rendered inside them. Range Mark paints and never locks: nothing here keeps the locked sentence unchanged, so typing at its end extends it. In a product the editor does that.",
    Kind: "The plane says there is a mark; the line says which kind, so the kind never depends on colour: a dashed underline for a suggestion, a box round locked text, a wavy underline for a conflict. The conflict sits inside locked text; the box does not reach into it, so its line stays in place.",
    Surface: "The same sentence three ways. filled-outlined shows the plane and the line; filled the plane alone, which tells the kinds apart by colour alone, so the product names them beside the text; outlined the line alone.",
    Current: "The mark the reader is on takes the current plane and a heavier line, and keeps its kind's line style.",
    "Custom Highlight API": "No element in the text: this page registers a Highlight named range-mark-locked and one named range-mark-suggestion over the two ranges. A highlight is paint only, so a product says what the range is elsewhere. It cannot draw a box, so locked text takes a solid underline.",
  },
  previewCss: `
.range-mark-demo {
  box-sizing: border-box;
  inline-size: min(var(--container-full), var(--container-480));
  margin: var(--spacing-0);
  padding: var(--spacing-16);
  border: var(--border-width-1) solid var(--border-a20);
  border-radius: var(--border-radius-8);
}
.range-mark-demo-note {
  inline-size: min(var(--container-full), var(--container-480));
  margin-block-start: var(--spacing-8);
  margin-block-end: var(--spacing-0);
  color: var(--foreground-dim1);
}
.range-mark-demo-line {
  margin: var(--spacing-0);
}
[data-playground-id="range-mark-playground"] .recipe-playground-preview {
  justify-items: start;
  inline-size: min(var(--container-full), var(--container-600));
}
/* Playground: a label beside each paragraph, on the paragraph's first line. */
.range-mark-stage {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  column-gap: var(--spacing-16);
  align-items: baseline;
}
.range-mark-stage__label {
  grid-column: 1;
  grid-row: 1;
  margin: var(--spacing-0);
  color: var(--foreground-dim3);
  text-align: end;
}
.range-mark-stage__label--mixed {
  grid-row: 2;
}
/* The bordered box spans both rows and shares them, so each label meets its paragraph's baseline. */
.range-mark-stage__post {
  display: grid;
  grid-column: 2;
  grid-row: 1 / span 2;
  grid-template-rows: subgrid;
  row-gap: var(--spacing-12);
  align-items: baseline;
  inline-size: auto;
}
`,
  // Two paragraphs, each its own editable region, so Enter adds a line inside
  // its paragraph. The first paragraph's three marks take the kind you choose
  // and its label names that kind; the second keeps one mark of each kind (a
  // locked sentence with a conflict inside it, and a suggestion) to compare
  // against. surface applies to all six.
  playgroundStage: {
    web:
      '<div class="range-mark-stage">' +
      '<p class="range-mark-stage__label typography-body-14">{{kind}}</p>' +
      '<p class="range-mark-stage__label range-mark-stage__label--mixed typography-body-14">mixed</p>' +
      '<div class="range-mark-demo range-mark-stage__post">' +
      '<p class="range-mark-demo-line typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Marks of the chosen kind">We ship <n-range-mark kind="{{kind}}" surface="{{surface}}">the new editor</n-range-mark> on Tuesday 18 November. It makes <n-range-mark kind="{{kind}}" surface="{{surface}}"{{#current}} current{{/current}}{{#label}} label="{{label}}"{{/label}}{{#endLabel}} end-label="{{endLabel}}"{{/endLabel}}{{#details}} details="{{details}}"{{/details}}>writing a lot more faster</n-range-mark> for everyone on the team, and <n-range-mark kind="{{kind}}" surface="{{surface}}">it keeps your drafts</n-range-mark> when the connection drops.</p>' +
      '<p class="range-mark-demo-line typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Marks of mixed kinds"><n-range-mark kind="locked" surface="{{surface}}">Prices <n-range-mark kind="conflict" surface="{{surface}}">include tax</n-range-mark>.</n-range-mark> Delivery is charged at checkout, and <n-range-mark kind="suggestion" surface="{{surface}}">returns is free</n-range-mark> for thirty days.</p>' +
      '</div>' +
      '</div>',
  },
  slots: [
    { name: "default", description: "The words the mark covers: text and inline elements. The host renders nothing of its own into it.", className: "range-mark", element: "mark" },
  ],
  tokens: {},
  states: ["rest", "current"],
  // Passive: a mark is read, and the text under it may be edited.
  capabilities: {},
  accessibility: {
    ariaRequirements: [
      "The host has role=mark. label and end-label become generated text before and after the range, out of view: a listener hears Locked, the words, then end locked. Generated text is not in the document, so the caret and a selection never land in it.",
      "The kind never depends on colour on the default surface: each kind has its own line (a dashed underline, a box, a wavy underline), and the current mark a heavier line or box.",
      "surface=\"filled\" drops the lines, so the kinds differ by colour alone (WCAG 1.4.1): use it where one kind shows, or where the product names the kind beside the text. Forced colours show the lines on every surface.",
      "details names the element that explains the mark (aria-details): the suggestion's card or row.",
      "A Highlight registered through the CSS Custom Highlight API is paint only: it has no role and no words. Say what the range is in the document, for instance in the card the range belongs to.",
      "In forced colours the plane becomes Mark with MarkText, the underline keeps its style and the box stays, on every surface.",
    ],
  },
  semantics: {
    root: { element: "mark", class: "range-mark", purpose: "The mark; class markup carries data-kind, data-current, data-label and data-label-end, and range-mark--filled or range-mark--outlined for the surface, as Tag does (data-surface marks a painted Surface). The n-range-mark host is itself the mark and carries kind, surface and current.", requiredAttributes: ["data-kind"] },
  },
  packageTypes: ["RangeMarkKind", "RangeMarkSurface"],
  constraints: [
    "Use Range Mark for a range of text with a meaning a person acts on: a suggestion, locked text, a suggestion that overlaps it. A search hit or quoted evidence is the plain mark element; inserted and deleted text is Diff or ins and del.",
    "kind chooses the plane and the line: suggestion uses --background-highlight with a dashed underline, locked uses --background-highlight-locked with a box round the words (an outline in --foreground-dim1, --border-width-1, with --spacing-2 of room at each side), conflict uses --background-highlight-conflict with a wavy underline. current puts any kind on --background-highlight-current with a heavier line, or a --border-width-2 box.",
    "surface chooses which cues show: filled-outlined (the default) the plane and the line, filled the plane alone, outlined the line alone. filled tells the kinds apart by colour alone: use it where one kind shows or the product names the kind beside the text.",
    "The host renders nothing into itself and adds no inline padding to an underlined mark; the box is an outline, and its side padding (--spacing-2) is given back by an equal negative margin. So marking and unmarking never moves the text, and an editor library keeps ownership of the words inside.",
    "Inside an editor that creates its own DOM nodes, create n-range-mark, or the class markup mark.range-mark with data-kind, data-current, data-label, data-label-end and a surface modifier (range-mark--filled, range-mark--outlined), as the node's element.",
    "For a range the editor cannot wrap (one that crosses blocks, a transient preview), register a Highlight named range-mark-suggestion, range-mark-locked, range-mark-conflict or range-mark-current through CSS.highlights; give range-mark-current the higher priority. It paints the same plane and line and nothing else; a highlight cannot draw a box, so range-mark-locked is a solid underline.",
    "A mark is not a control. A product that opens a card from a mark handles the press on the text itself and keeps a real control for the keyboard.",
    "Range Mark paints and never locks. The editor keeps locked text unchanged and decides whether typing at a mark's edge extends the mark; in a plain editable region, typing at the end of a mark extends it.",
    "Marks may nest or abut. An inner mark paints its plane over the outer one. Under an underlined mark it draws its line below the outer line, which still runs under the inner words, so both kinds read; a box does not reach into the words inside it, so a mark inside locked text keeps its line in place.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "editable-post",
      title: "A short post",
      group: "In an editable region",
      props: { kind: "suggestion" },
      html: POST_STATIC,
      webComponentHtml: POST_WEB,
    },
    {
      id: "kind-suggestion",
      title: "suggestion",
      previewLabel: "kind=suggestion",
      group: "Kind",
      props: { kind: "suggestion" },
      html: '<p class="typography-body-16">The release notes say the update is <mark class="range-mark" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change">more faster</mark> than before.</p>',
      webComponentHtml: '<p class="range-mark-demo-line typography-body-16">The release notes say the update is <n-range-mark kind="suggestion">more faster</n-range-mark> than before.</p>',
    },
    {
      id: "kind-locked",
      title: "locked",
      previewLabel: "kind=locked",
      group: "Kind",
      props: { kind: "locked" },
      html: '<p class="typography-body-16"><mark class="range-mark" data-kind="locked" data-label="Locked" data-label-end="end locked">Prices include tax.</mark> Delivery is charged at checkout.</p>',
      webComponentHtml: '<p class="range-mark-demo-line typography-body-16"><n-range-mark kind="locked">Prices include tax.</n-range-mark> Delivery is charged at checkout.</p>',
    },
    {
      id: "kind-conflict",
      title: "conflict",
      previewLabel: "kind=conflict",
      group: "Kind",
      props: { kind: "conflict" },
      html: '<p class="typography-body-16"><mark class="range-mark" data-kind="locked" data-label="Locked" data-label-end="end locked">Prices <mark class="range-mark" data-kind="conflict" data-label="Conflict" data-label-end="end conflict">include tax</mark>.</mark> Delivery is charged at checkout.</p>',
      webComponentHtml: '<p class="range-mark-demo-line typography-body-16"><n-range-mark kind="locked">Prices <n-range-mark kind="conflict">include tax</n-range-mark>.</n-range-mark> Delivery is charged at checkout.</p>',
    },
    {
      id: "surface-filled-outlined",
      title: "filled-outlined",
      previewLabel: "surface=filled-outlined",
      group: "Surface",
      props: { surface: "filled-outlined" },
      html: SURFACE_BOTH_STATIC,
      webComponentHtml: SURFACE_BOTH_WEB,
    },
    {
      id: "surface-filled",
      title: "filled",
      previewLabel: "surface=filled",
      group: "Surface",
      props: { surface: "filled" },
      html: SURFACE_FILLED_STATIC,
      webComponentHtml: SURFACE_FILLED_WEB,
    },
    {
      id: "surface-outlined",
      title: "outlined",
      previewLabel: "surface=outlined",
      group: "Surface",
      props: { surface: "outlined" },
      html: SURFACE_OUTLINED_STATIC,
      webComponentHtml: SURFACE_OUTLINED_WEB,
    },
    {
      id: "current",
      title: "current",
      previewLabel: "current",
      group: "Current",
      props: { kind: "suggestion", current: "true" },
      html: '<p class="typography-body-16">It makes <mark class="range-mark" data-kind="suggestion" data-current data-label="Suggested change" data-label-end="end suggested change">writing a lot more faster</mark>, and <mark class="range-mark" data-kind="suggestion" data-label="Suggested change" data-label-end="end suggested change">it keeps your drafts</mark> when the connection drops.</p>',
      webComponentHtml: '<p class="range-mark-demo-line typography-body-16">It makes <n-range-mark kind="suggestion" current>writing a lot more faster</n-range-mark>, and <n-range-mark kind="suggestion">it keeps your drafts</n-range-mark> when the connection drops.</p>',
    },
    {
      id: "custom-highlight",
      title: "Two registered highlights",
      group: "Custom Highlight API",
      props: {},
      html: '<p class="typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Post">We ship the new editor on Tuesday 18 November. It makes writing a lot more faster for everyone on the team.</p>',
      webComponentHtml: '<p class="range-mark-demo typography-body-16" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Post painted through the Custom Highlight API" data-range-mark-highlight-demo>We ship the new editor on Tuesday 18 November. It makes writing a lot more faster for everyone on the team.</p>',
    },
  ],
});

export class NRangeMark extends NanaosElement {
  static readonly tag = "n-range-mark";

  /** What the mark is: it chooses the plane and the line. */
  @property({ reflect: true }) kind: RangeMarkKind = "suggestion";
  /** Which cues show: the plane and the line, the plane alone, the line alone. */
  @property({ reflect: true }) surface: RangeMarkSurface = "filled-outlined";
  /** The mark the reader is on. */
  @property({ type: Boolean, reflect: true }) current = false;
  /** What the mark is, in words, read before the range. */
  @property() label = "";
  /** The words read after the range. */
  @property({ attribute: "end-label" }) endLabel = "";
  /** The id of the element that explains the mark. */
  @property() details = "";

  // The host is the mark. Nothing is rendered into it: inside an editable
  // region the words belong to the editor, and a node the editor does not know
  // (even a comment) would be removed or would move the caret.
  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    return this.ownerDocument.createDocumentFragment();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const kind = RANGE_MARK_KINDS.includes(this.kind) ? this.kind : (rangeMarkRecipe.defaults.kind as RangeMarkKind);
    const label = this.label.trim() || RANGE_MARK_LABELS[kind];
    this.syncHostAttributes({
      role: "mark",
      "data-label": label,
      "data-label-end": this.endLabel.trim() || `end ${label.toLocaleLowerCase()}`,
      "aria-details": this.details.trim() || null,
    });
  }

  render() {
    return nothing;
  }
}
