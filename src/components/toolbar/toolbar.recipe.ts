import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { releaseTabStops, roveTabStop, rovingControls } from "../../capabilities/interaction/roving-tabindex";

export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarSize = "14" | "16" | "18";

const TOOLBAR_ORIENTATIONS: readonly ToolbarOrientation[] = ["horizontal", "vertical"];
const TOOLBAR_SIZES: readonly ToolbarSize[] = ["14", "16", "18"];
// Controls that use the arrow keys themselves keep them.
const TOOLBAR_ARROW_OWNERS =
  'textarea, select, [contenteditable]:not([contenteditable="false"]), input:not([type="button"], [type="checkbox"], [type="radio"], [type="submit"], [type="reset"]), [role="slider"], [role="spinbutton"], [role="combobox"], [role="textbox"]';

// ── Catalog content. Recipe metadata reads literal constants only. ───────────
// An editor's formatting controls in its groups: history, the block type, the
// text style (a Toggle Group that allows several, a group of its own), a link
// with the lists and a quote, and insertions. A group of several controls is
// a div role="group" named for what it holds; the Toolbar stands the groups
// apart and moves a group whole.
const W_HISTORY =
  '<div role="group" aria-label="History">' +
  '<n-button slots="icon-only" icon="undo" surface="transparent" shape="rectangle" label="Undo"></n-button>' +
  '<n-button slots="icon-only" icon="redo" surface="transparent" shape="rectangle" label="Redo"></n-button>' +
  "</div>";
// The block type: its name on a horizontal line; in a vertical rail the T
// alone, its list beside the rail. It opens on hover too.
const W_BLOCK =
  `<n-dropdown-menu label="Paragraph" compact-icon="title" open-on="hover" width="220" slots="label start-icon" selection="single" selected="paragraph" surface="elevated" options='[{"value":"paragraph","label":"Paragraph","startIcon":"format_paragraph"},{"value":"h1","label":"Heading 1","startIcon":"format_h1"},{"value":"h2","label":"Heading 2","startIcon":"format_h2"},{"value":"h3","label":"Heading 3","startIcon":"format_h3"},{"value":"h4","label":"Heading 4","startIcon":"format_h4"},{"value":"bulleted-list","label":"Bulleted list","startIcon":"format_list_bulleted"},{"value":"numbered-list","label":"Numbered list","startIcon":"format_list_numbered"},{"value":"to-do","label":"To-do list","startIcon":"checklist"},{"value":"toggle","label":"Toggle list","startIcon":"arrow_right"},{"value":"quote","label":"Quote","startIcon":"format_quote"},{"value":"callout","label":"Callout","startIcon":"lightbulb"},{"value":"code","label":"Code","startIcon":"code"}]'></n-dropdown-menu>`;
const W_TEXT_STYLE =
  '<n-toggle-group selection-mode="multiple" layout="grouped" surface="filled" slots="start-icon" value="bold" items="Bold:bold:format_bold|Italic:italic:format_italic|Underline:underline:format_underlined|Strikethrough:strikethrough:strikethrough_s" label="Text style"></n-toggle-group>';
const W_LISTS =
  '<div role="group" aria-label="Links and lists">' +
  '<n-toggle slots="start-icon" surface="transparent" label="Link" start-icon="link"></n-toggle>' +
  '<n-button slots="icon-only" icon="format_list_bulleted" surface="transparent" shape="rectangle" label="Bulleted list"></n-button>' +
  '<n-button slots="icon-only" icon="format_list_numbered" surface="transparent" shape="rectangle" label="Numbered list"></n-button>' +
  '<n-button slots="icon-only" icon="format_quote" surface="transparent" shape="rectangle" label="Quote"></n-button>' +
  "</div>";
const W_INSERT =
  '<div role="group" aria-label="Insert">' +
  '<n-button slots="icon-only" icon="image" surface="transparent" shape="rectangle" label="Insert image"></n-button>' +
  '<n-button slots="icon-only" icon="code" surface="transparent" shape="rectangle" label="Code block"></n-button>' +
  "</div>";
const EDITOR_ITEMS_WEB = W_HISTORY + W_BLOCK + W_TEXT_STYLE + W_LISTS + W_INSERT;

// A shorter toolbar for the axis examples: history, and the text style.
const SHORT_ITEMS_WEB =
  W_HISTORY +
  '<div role="group" aria-label="Text style">' +
  '<n-toggle slots="start-icon" surface="transparent" label="Bold" start-icon="format_bold" pressed></n-toggle>' +
  '<n-toggle slots="start-icon" surface="transparent" label="Italic" start-icon="format_italic"></n-toggle>' +
  '<n-toggle slots="start-icon" surface="transparent" label="Link" start-icon="link"></n-toggle>' +
  "</div>";

// Static class markup: the toolbar row with class-markup controls in their
// groups. It reads right with no script; one tab stop, the arrow keys and the
// overflow need n-toolbar.
const S_BUTTON = '<button class="button button--transparent button--16 button--rectangle button--icon-only" type="button" aria-label="';
const S_BUTTON_ICON = '"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">';
const S_BUTTON_END = "</span></span></button>";
const S_TOGGLE = '<button class="toggle toggle--transparent toggle--icon-only" type="button" data-slots="start-icon" data-label-hidden data-start-mark="icon" aria-pressed="';
const S_TOGGLE_ICON = '"><span class="toggle__mark toggle__mark--start toggle__mark--icon toggle__icon icon" aria-hidden="true">';
const S_TOGGLE_LABEL = '</span><span class="toggle__label">';
const S_TOGGLE_END = "</span></button>";
const S_HISTORY = '<div role="group" aria-label="History">' + S_BUTTON + "Undo" + S_BUTTON_ICON + "undo" + S_BUTTON_END + S_BUTTON + "Redo" + S_BUTTON_ICON + "redo" + S_BUTTON_END + "</div>";
const S_STYLE =
  '<div role="group" aria-label="Text style">' +
  S_TOGGLE + 'true" data-pressed' + S_TOGGLE_ICON + "format_bold" + S_TOGGLE_LABEL + "Bold" + S_TOGGLE_END +
  S_TOGGLE + "false" + S_TOGGLE_ICON + "format_italic" + S_TOGGLE_LABEL + "Italic" + S_TOGGLE_END +
  S_TOGGLE + "false" + S_TOGGLE_ICON + "link" + S_TOGGLE_LABEL + "Link" + S_TOGGLE_END +
  "</div>";
const SHORT_ITEMS_STATIC = S_HISTORY + S_STYLE + "</div>";

const toolbarRecipe = defineRecipe({
  name: "Toolbar",
  slug: "toolbar",
  reconciliation: {
    signals: ["toolbar", "tool-bar", "editor-toolbar", "formatting-bar", "menubar", "action-bar"],
  },
  tag: "n-toolbar",
  description: "A row of controls for an editor: one tab stop, arrow keys between the controls, and groups that stand apart.",
  version: "1.0.0",
  source: "src/components/toolbar/toolbar.recipe.ts",
  summary:
    "The consumer authors existing controls as children: Buttons, Toggles, Toggle Groups, Dropdown Menus, several controls that belong together in a div role=\"group\". Toolbar gives them toolbar semantics, one tab stop and arrow-key movement, stands the groups apart, turns its Toggle Groups to its direction, and sizes them through its size context. A horizontal toolbar wider than its line never scrolls, wraps or squeezes: the groups that do not fit move, whole, into a Popover behind a More button, one row per group.",
  previewCustomElement: true,
  props: [
    { name: "label", type: "string", default: "", systemIndex: true, description: "The toolbar's accessible name: Formatting. Every toolbar needs one; a page with two toolbars needs two different names." },
    { name: "orientation", typeName: "ToolbarOrientation", type: ["horizontal", "vertical"], default: "horizontal", systemIndex: true, description: "The direction the controls run and the arrow keys that move between them. A vertical toolbar is a rail as wide as its controls and never overflows. The Toolbar turns its Toggle Groups to the same direction, opens its Dropdown Menus across it (below a horizontal toolbar, beside a vertical one), and in a vertical toolbar a Dropdown Menu with a compactIcon shows that glyph alone." },
    { name: "size", typeName: "ToolbarSize", type: ["14", "16", "18"], default: "16", systemIndex: true, description: "The size context of the controls (32/40/44 frames) and the Toolbar's own gaps. Omitted follows the nearest size context, else 16. A control with its own size keeps it." },
    { name: "overflowLabel", attribute: "overflow-label", type: "string", default: "More", systemIndex: true, description: "The accessible name of the More button and of the panel it opens, for the controls that do not fit the line." },
  ],
  variants: {
    orientation: ["horizontal", "vertical"],
    size: ["14", "16", "18"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "controlSize",
    relations: {
      itemGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "nondecreasing",
        values: { "14": "--spacing-2", "16": "--spacing-4", "18": "--spacing-4" },
        note: "Between controls; 16 and 18 share --spacing-4.",
      },
      groupSpace: {
        kind: "semantic-token",
        family: "spacing",
        progression: "nondecreasing",
        values: { "14": "--spacing-6", "16": "--spacing-12", "18": "--spacing-12" },
        note: "Added to the gap where a group meets what is beside it (8, 16 and 16 in all), the room a group Divider and its margins took before groups stood apart by space alone.",
      },
      controlSize: {
        kind: "component-size",
        resolution: "inherit",
        family: "button.size",
        progression: "strict",
        values: { "14": "14", "16": "16", "18": "18" },
        note: "Buttons, Toggles, Toggle Groups and Dropdown Menu triggers read the Toolbar's size context; nothing is forwarded.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the controls in the toolbar, its gaps and the space between its groups",
      markers: ['.toolbar[data-size="{size}"]'],
    },
  },
  defaults: {
    label: "",
    orientation: "horizontal",
    size: "16",
    overflowLabel: "More",
  },
  playgroundDefaults: { label: "Formatting" },
  previewGroupOrder: ["Editor", "Wider than its line", "Orientation", "Size"],
  previewGroupNotes: {
    Editor: "An editor's formatting controls in their groups: history, the block type, the text style, a link with lists, and insertions. Tab enters on one control; the arrow keys, Home and End move between them. The block type's list opens on hover, a press or the keys.",
    "Wider than its line": "The frame starts 320px wide: the groups that do not fit left the line, whole, for the panel behind More, one row per group. Drag the frame's corner wider, or focus it and press the Right arrow, and they return one group at a time.",
    Orientation: "A vertical toolbar is a rail: the Up and Down arrows move in it, its Toggle Group runs down it, and the block type is the T alone, its list opening beside the rail.",
  },
  previewCss: `
[data-playground-id="toolbar-playground"] .recipe-playground-preview {
  inline-size: min(var(--container-full), var(--container-720));
}
[data-playground-id="toolbar-playground"] .recipe-playground-preview > n-toolbar[orientation="horizontal"],
#examples n-toolbar[orientation="horizontal"] {
  inline-size: var(--container-full);
}
`,
  playgroundStage: {
    web: '<n-toolbar label="{{label}}" orientation="{{orientation}}" size="{{size}}" overflow-label="{{overflowLabel}}">' + EDITOR_ITEMS_WEB + "</n-toolbar>",
  },
  slots: [
    { name: "default", description: "The controls, in order: n-button, n-toggle, n-toggle-group, n-dropdown-menu, several that belong together inside a div role=\"group\" named by aria-label. A group, a Toggle Group and a lone control are each one unit on the line and one row behind More.", className: "toolbar", element: "div" },
  ],
  tokens: {},
  states: ["rest", "focus-visible", "overflowing"],
  capabilities: {
    interaction: {
      focus: ["focus-visible"],
      runtime: "n-toolbar keeps one control in the tab order (roving tabindex over the native controls its child hosts render) and moves focus with the arrow keys of its orientation, Home and End. It turns its Toggle Groups to its direction and opens its Dropdown Menus across it. It measures a horizontal line and moves the trailing groups that do not fit into a Popover behind a More button, one row per group, and back when the line widens.",
    },
  },
  accessibility: {
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      Tab: "Enters the toolbar on the control that had focus last (the first one before that), then leaves it.",
      "ArrowRight / ArrowLeft": "Horizontal: moves focus to the next or previous control, wrapping at the ends. Reversed in right-to-left text.",
      "ArrowDown / ArrowUp": "Vertical: moves focus to the next or previous control, wrapping at the ends. In a horizontal toolbar they stay with the control, so a Dropdown Menu opens.",
      "Home / End": "Moves focus to the first or last control.",
      "Enter / Space": "Activates the focused control: the control's own behavior.",
      Escape: "In the More panel: closes it and returns focus to More.",
    },
    ariaRequirements: [
      "The root is role=toolbar named by label, with aria-orientation. A group of several controls is a div role=group named by aria-label (History, Text style), so a screen reader names the group as focus enters it.",
      "Every control keeps its own role, name and state: an icon-only Button or Toggle is named by its label, a Toggle reports aria-pressed, a Dropdown Menu trigger reports aria-haspopup and aria-expanded.",
      "One control is in the tab order at a time; the arrow keys reach the rest, skipping disabled controls. A control that uses the arrow keys itself (a text input, a slider, a select) keeps them, so leave it with Tab.",
      "The More button is the last control of the line, named by overflow-label, with aria-haspopup=dialog and aria-expanded. Its panel is a dialog holding a second toolbar with the same name, one tab stop and the same arrow keys, each group a row of its own.",
    ],
  },
  semantics: {
    root: { element: "div", class: "toolbar", purpose: "The toolbar; role=toolbar, carries data-orientation and an explicit data-size.", requiredAttributes: ["role", "aria-label", "aria-orientation"] },
    group: { element: "div", purpose: "The consumer's group of controls that belong together: one unit on the line, one row behind More, standing apart from what is beside it.", requiredAttributes: ["role='group'", "aria-label"] },
    more: { element: "n-popover", class: "toolbar__more", purpose: "The Popover behind the More button; rendered only while controls do not fit the line." },
    overflow: { element: "div", class: "toolbar__overflow", purpose: "The groups that left the line, inside the Popover, one row per group; role=toolbar." },
    ruler: { element: "div", class: "toolbar__ruler", purpose: "A wrapping row of no height with one box per control, as wide as that control, so the host asks for the width of the whole toolbar however many controls have left the line." },
  },
  packageTypes: ["ToolbarOrientation", "ToolbarSize"],
  constraints: [
    "--toolbar-gap is a documented input: a composition sets the space between controls with a spacing token (unset, the size's gap). A notes app's selection menu sets --spacing-10 so five 32px controls span its 200px row. The More button still takes the controls that do not fit.",
    "Use Toolbar for the controls of an editor or a canvas: formatting, history, insertions. Use Button Group for two or three related actions with no keyboard model of their own, Tabs to switch panels, and Bulk Actions for the actions on selected rows.",
    "Children are existing hosts: n-button, n-toggle, n-toggle-group, n-dropdown-menu. Several controls that belong together stand in a div role=\"group\" named by aria-label; a Toggle Group is a group of its own. Groups stand apart by space, with no Divider. Toolbar never restyles a control; choose surface=\"transparent\" and shape=\"rectangle\" on icon-only Buttons and surface=\"transparent\" on Toggles for a quiet bar.",
    "The Toolbar sets each Toggle Group's orientation to its own (horizontal in the panel behind More) and each Dropdown Menu's side (bottom on a horizontal line and in the panel, right in a vertical rail), whatever they were authored with. Give a Dropdown Menu with a labelled trigger a compactIcon so a vertical rail can show it as an icon-only Button.",
    "Give every icon-only control a label, and the toolbar a label of its own.",
    "A horizontal toolbar wider than its line moves its trailing groups, whole, into the panel behind More, each a row of its own (a group wider than the panel wraps inside its row); a group that alone is wider than the line leaves it too, and More stands alone. Nothing scrolls or is squeezed, and the controls in the panel are the same elements, with their state and their events.",
    "A vertical toolbar never overflows; it is as tall as its controls.",
    "The Toolbar draws no frame. Place it in the editor's header, or inside a Popover for a floating selection toolbar, which hugs its content and so never overflows.",
    "Size is the controls' size context: 14, 16 or 18, else the nearest context, else 16.",
    "Class markup without n-toolbar shows the row and reads right; one tab stop, the arrow keys and the overflow need the element.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "editor",
      title: "Formatting",
      group: "Editor",
      props: { label: "Formatting" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar label="Formatting">' + EDITOR_ITEMS_WEB + "</n-toolbar>",
    },
    {
      id: "overflow",
      title: "A 320px line",
      group: "Wider than its line",
      props: { label: "Formatting", overflowLabel: "More formatting" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-resize-frame width="320" min-width="120" padding="8"><n-toolbar label="Formatting" overflow-label="More formatting">' + EDITOR_ITEMS_WEB + "</n-toolbar></n-resize-frame>",
    },
    {
      id: "orientation-horizontal",
      title: "horizontal",
      previewLabel: "orientation=horizontal",
      group: "Orientation",
      props: { orientation: "horizontal" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar label="Formatting" orientation="horizontal">' + W_HISTORY + W_BLOCK + W_TEXT_STYLE + "</n-toolbar>",
    },
    {
      id: "orientation-vertical",
      title: "vertical",
      previewLabel: "orientation=vertical",
      group: "Orientation",
      props: { orientation: "vertical" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="vertical" data-orientation="vertical">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar label="Formatting" orientation="vertical">' + W_HISTORY + W_BLOCK + W_TEXT_STYLE + "</n-toolbar>",
    },
    {
      id: "size-14",
      title: "14",
      previewLabel: "size=14",
      group: "Size",
      props: { size: "14" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal" data-size="14">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar size="14" label="Formatting">' + SHORT_ITEMS_WEB + "</n-toolbar>",
    },
    {
      id: "size-16",
      title: "16",
      previewLabel: "size=16",
      group: "Size",
      props: { size: "16" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal" data-size="16">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar size="16" label="Formatting">' + SHORT_ITEMS_WEB + "</n-toolbar>",
    },
    {
      id: "size-18",
      title: "18",
      previewLabel: "size=18",
      group: "Size",
      props: { size: "18" },
      html: '<div class="toolbar" role="toolbar" aria-label="Formatting" aria-orientation="horizontal" data-orientation="horizontal" data-size="18">' + SHORT_ITEMS_STATIC,
      webComponentHtml: '<n-toolbar size="18" label="Formatting">' + SHORT_ITEMS_WEB + "</n-toolbar>",
    },
  ],
});

// The width a unit takes on the line, with the space a group stands apart by.
const outerInlineSize = (element: HTMLElement): number => {
  const style = getComputedStyle(element);
  return element.getBoundingClientRect().width + (Number.parseFloat(style.marginInlineStart) || 0) + (Number.parseFloat(style.marginInlineEnd) || 0);
};

export class NToolbar extends NanaosElement {
  static readonly tag = "n-toolbar";

  /** The toolbar's accessible name. */
  @property() label = "";
  /** The direction the controls run and the arrow keys that move between them. */
  @property({ reflect: true }) orientation: ToolbarOrientation = "horizontal";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: ToolbarSize;
  /** The name of the More button and its panel. */
  @property({ attribute: "overflow-label" }) overflowLabel = "More";

  /** The first control that left the line; Infinity while every control fits. */
  @state() private overflowFrom = Infinity;
  /** Each control's width, for the ruler: the host's width never follows the split. */
  @state() private ruler = "";

  private widths = new WeakMap<HTMLElement, number>();
  private moreInlineSize = 0;
  private items: HTMLElement[] = [];
  private current = new WeakMap<Element, HTMLElement>();
  private fitObserver?: ResizeObserver;
  private observed: Element[] = [];
  private controlObserver?: MutationObserver;
  private fitFrame = 0;
  private syncQueued = false;
  private focusedItem: HTMLElement | null = null;

  private get root(): HTMLElement | null {
    return this.querySelector<HTMLElement>(":scope > .toolbar");
  }

  private normalizedOrientation(): ToolbarOrientation {
    return TOOLBAR_ORIENTATIONS.includes(this.orientation) ? this.orientation : (toolbarRecipe.defaults.orientation as ToolbarOrientation);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Capture: in a vertical toolbar the Up and Down arrows move between
    // controls before a Dropdown Menu trigger reads them as open.
    this.addEventListener("keydown", this.handleKeydown, true);
    this.addEventListener("focusin", this.handleFocusIn);
    this.addEventListener("popover-change", this.handlePopoverChange);
    if (this.hasUpdated) {
      this.observeFit();
      this.observeControls();
      this.syncTabStops();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.handleKeydown, true);
    this.removeEventListener("focusin", this.handleFocusIn);
    this.removeEventListener("popover-change", this.handlePopoverChange);
    this.fitObserver?.disconnect();
    this.observed = [];
    this.controlObserver?.disconnect();
    if (this.fitFrame) cancelAnimationFrame(this.fitFrame);
    this.fitFrame = 0;
    releaseTabStops(this);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Another size or another direction: every control returns to the line
    // once and is measured there.
    if (changed.has("size") || changed.has("orientation")) {
      this.widths = new WeakMap();
      this.overflowFrom = Infinity;
    }
    // The control that holds focus now, in case this render moves it.
    const active = this.ownerDocument.activeElement;
    if (active && this.contains(active)) this.focusedItem = this.items.find((item) => item.contains(active)) ?? null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    // New controls are measured on the line too.
    const items = this.authoredSlot().filter((node): node is HTMLElement => node instanceof HTMLElement);
    if (items.length !== this.items.length || items.some((item, index) => item !== this.items[index])) {
      this.items = items;
      this.widths = new WeakMap();
      this.overflowFrom = Infinity;
    }
    this.directChildren(changed.has("orientation"));
    this.fit();
    this.observeFit();
    this.observeControls();
    this.syncTabStops();
    void this.restoreFocus();
  }

  // A Toggle Group runs in the toolbar's direction and a Dropdown Menu opens
  // across it, whatever they were authored with: on a horizontal line and in
  // the panel behind More (always horizontal) the Toggle Group runs across and
  // the menu opens below; in a vertical rail the Toggle Group runs down and
  // the menu opens beside the rail. A menu that shows its compactIcon in a
  // rail reads the rail when it renders, so a new direction renders it again.
  private directChildren(orientationChanged: boolean): void {
    const orientation = this.normalizedOrientation();
    for (const group of this.querySelectorAll<HTMLElement>("n-toggle-group")) {
      const direction = group.closest(".toolbar__overflow") ? "horizontal" : orientation;
      if (group.getAttribute("orientation") !== direction) group.setAttribute("orientation", direction);
    }
    for (const menu of this.querySelectorAll<HTMLElement & { requestUpdate?: () => void }>("n-dropdown-menu")) {
      const side = orientation === "vertical" && !menu.closest(".toolbar__overflow") ? "right" : "bottom";
      if (menu.getAttribute("side") !== side) menu.setAttribute("side", side);
      if (orientationChanged) menu.requestUpdate?.();
    }
  }

  // ── The line ───────────────────────────────────────────────────────────────
  // A horizontal toolbar wider than its line keeps the units that fit and
  // moves the rest behind More: never a scroll, a second row or a squeezed
  // control. A unit is a group (a div role=group or a Toggle Group) or a lone
  // control, and it moves whole. Widths are read while a unit stands on the
  // line and kept after it leaves, so a resize moves units only when the split
  // changes.
  private fit(): void {
    const root = this.root;
    if (!root) return;
    if (this.normalizedOrientation() !== "horizontal") {
      this.overflowFrom = Infinity;
      this.ruler = "";
      return;
    }
    const items = this.items;
    for (const item of items) if (item.parentElement === root && !item.hidden) this.widths.set(item, outerInlineSize(item));
    const more = root.querySelector<HTMLElement>(":scope > .toolbar__more");
    // The More button's own box: not the auto margin that pushes it to the
    // line's end, and not the panel a Popover that has yet to render still holds.
    const moreButton = more?.querySelector<HTMLElement>('[slot="trigger"]')?.getBoundingClientRect().width;
    if (moreButton) this.moreInlineSize = moreButton;
    const width = (item: HTMLElement): number => this.widths.get(item) ?? 0;
    if (items.some((item) => !this.widths.has(item) && !item.hidden) && this.overflowFrom !== Infinity) {
      this.overflowFrom = Infinity;
      return;
    }
    const gap = Number.parseFloat(getComputedStyle(root).columnGap) || 0;
    const natural = items.reduce((sum, item, index) => sum + width(item) + (index ? gap : 0), 0);
    this.ruler = items.map((item) => Math.ceil(width(item))).join(" ");
    const available = this.clientWidth;
    if (natural <= available + 0.5) {
      this.overflowFrom = Infinity;
      return;
    }
    // Room for More: its own width once it has rendered, a control's frame before.
    const budget = available - (this.moreInlineSize || root.getBoundingClientRect().height) - gap;
    let used = 0;
    let count = 0;
    for (const [index, item] of items.entries()) {
      const next = used + width(item) + (index ? gap : 0);
      if (next > budget + 0.5) break;
      used = next;
      count += 1;
    }
    this.overflowFrom = count;
  }

  private scheduleFit = (): void => {
    // A size change answers on the next frame, so the move never resizes an
    // observed box inside the observer's own delivery.
    this.fitFrame ||= requestAnimationFrame(() => {
      this.fitFrame = 0;
      this.fit();
    });
  };

  // The host and the controls on the line: the line widens or narrows, a
  // control grows when its label changes or a web font lands.
  private observeFit(): void {
    if (typeof ResizeObserver !== "function") return;
    const root = this.root;
    const targets: Element[] = [this, ...this.items.filter((item) => item.parentElement === root)];
    if (targets.length === this.observed.length && targets.every((target, index) => target === this.observed[index])) return;
    this.fitObserver?.disconnect();
    this.fitObserver ??= new ResizeObserver(this.scheduleFit);
    for (const target of targets) this.fitObserver.observe(target);
    this.observed = targets;
  }

  // ── One tab stop ───────────────────────────────────────────────────────────
  // The line and the panel behind More are each a toolbar with one tab stop.
  private zones(): HTMLElement[] {
    const root = this.root;
    const overflow = root?.querySelector<HTMLElement>(".toolbar__overflow") ?? null;
    return [root, overflow].filter((zone): zone is HTMLElement => Boolean(zone));
  }

  // The controls of a zone: not those inside a popup it holds (a Dropdown
  // Menu's items, the panel behind More).
  private controlsOf(zone: HTMLElement): HTMLElement[] {
    const layer = zone.closest("[popover]");
    return rovingControls(zone, (element) => element.closest("[popover]") !== layer);
  }

  private syncTabStops(): void {
    for (const zone of this.zones()) {
      const controls = this.controlsOf(zone);
      const held = this.current.get(zone);
      roveTabStop(controls, held && controls.includes(held) ? held : controls[0] ?? null);
    }
  }

  private queueSync = (): void => {
    if (this.syncQueued) return;
    this.syncQueued = true;
    queueMicrotask(() => {
      this.syncQueued = false;
      if (this.isConnected) this.syncTabStops();
    });
  };

  // The panel behind More is a toolbar of its own: opening it moves focus to
  // its tab stop, and closing it with focus inside returns focus to More.
  private handlePopoverChange = (event: Event): void => {
    this.queueSync();
    const root = this.root;
    const more = root?.querySelector<HTMLElement & { updateComplete?: Promise<unknown> }>(":scope > .toolbar__more");
    if (!root || !more || event.target !== more) return;
    if (!(event as CustomEvent<{ open?: boolean }>).detail?.open) {
      const active = this.ownerDocument.activeElement;
      if (active && more.querySelector(".toolbar__overflow")?.contains(active)) {
        this.focusControl(root, this.controlsOf(root).find((control) => more.contains(control)));
      }
      return;
    }
    void Promise.resolve(more.updateComplete).then(() =>
      requestAnimationFrame(() => {
        const zone = this.root?.querySelector<HTMLElement>(".toolbar__overflow");
        if (!zone) return;
        const controls = this.controlsOf(zone);
        const held = this.current.get(zone);
        this.focusControl(zone, held && controls.includes(held) ? held : controls[0]);
      }),
    );
  };

  // Child hosts render their native control after the toolbar renders, a
  // control becomes disabled, a panel opens: the tab stop is settled again.
  private observeControls(): void {
    if (typeof MutationObserver !== "function") return;
    this.controlObserver ??= new MutationObserver(this.queueSync);
    this.controlObserver.disconnect();
    this.controlObserver.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "hidden", "data-open", "aria-hidden"] });
  }

  private focusControl(zone: HTMLElement, control: HTMLElement | undefined): void {
    if (!control) return;
    this.current.set(zone, control);
    roveTabStop(this.controlsOf(zone), control);
    control.focus();
  }

  private handleFocusIn = (event: FocusEvent): void => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target) return;
    for (const zone of this.zones()) {
      const controls = this.controlsOf(zone);
      if (!controls.includes(target) || this.current.get(zone) === target) continue;
      this.current.set(zone, target);
      roveTabStop(controls, target);
    }
  };

  private handleKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || target.matches(TOOLBAR_ARROW_OWNERS)) return;
    const root = this.root;
    const zone = this.zones().find((entry) => this.controlsOf(entry).includes(target));
    if (!zone) return;
    const controls = this.controlsOf(zone);
    const at = controls.indexOf(target);
    // The panel behind More is always a horizontal toolbar.
    const vertical = zone === root && this.normalizedOrientation() === "vertical";
    const rtl = getComputedStyle(zone).direction === "rtl";
    const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const backward = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    let to = -1;
    if (event.key === forward) to = (at + 1) % controls.length;
    else if (event.key === backward) to = (at - 1 + controls.length) % controls.length;
    else if (event.key === "Home") to = 0;
    else if (event.key === "End") to = controls.length - 1;
    else return;
    event.preventDefault();
    event.stopPropagation();
    this.focusControl(zone, controls[to]);
  };

  // A control that held focus and left the line (or came back) keeps it where
  // it went: on More when it left, on itself when it returned. Only focus the
  // move dropped is restored: focus the person took elsewhere stays there.
  private async restoreFocus(): Promise<void> {
    const item = this.focusedItem;
    this.focusedItem = null;
    const root = this.root;
    const dropped = (): boolean => {
      const active = this.ownerDocument.activeElement;
      return !active || active === this.ownerDocument.body;
    };
    if (!item || !root || !dropped()) return;
    if (item.parentElement === root) {
      this.focusControl(root, this.controlsOf(root).find((entry) => item.contains(entry)));
      return;
    }
    // More may have rendered this very update: its Popover and its Button
    // render first.
    type Rendering = HTMLElement & { updateComplete?: Promise<unknown> };
    const more = root.querySelector<Rendering>(":scope > .toolbar__more");
    const trigger = more?.querySelector<Rendering>('[slot="trigger"]');
    await more?.updateComplete;
    await trigger?.updateComplete;
    if (!this.isConnected || !dropped()) return;
    this.focusControl(root, trigger?.querySelector<HTMLElement>("button") ?? undefined);
  }

  render() {
    const orientation = this.normalizedOrientation();
    const size = this.size != null && TOOLBAR_SIZES.includes(this.size) ? this.size : undefined;
    const items = this.slotted().filter((node): node is HTMLElement => node instanceof HTMLElement);
    const split = orientation === "horizontal" ? Math.min(this.overflowFrom, items.length) : items.length;
    const kept = items.slice(0, split);
    // The panel holds one row per unit that left the line.
    const moved = items.slice(split);
    const label = this.label || undefined;
    const more = moved.length
      ? html`<n-popover class="toolbar__more" aria-label=${this.overflowLabel} side="bottom" align="end" width="content" border-radius="12"><n-button slot="trigger" slots="icon-only" icon="more_horiz" surface="transparent" shape="rectangle" label=${this.overflowLabel}></n-button><div class="toolbar__overflow" role="toolbar" aria-label=${ifDefined(label)} aria-orientation="horizontal">${moved}</div></n-popover>`
      : nothing;
    // One box of no height per control, as wide as the control was on the line.
    const ruler = this.ruler ? this.ruler.split(" ").map((width) => html`<span style=${styleMap({ inlineSize: `${width}px` })}></span>`) : nothing;
    return html`<div class="toolbar" role="toolbar" aria-label=${ifDefined(label)} aria-orientation=${orientation} data-orientation=${orientation} data-size=${ifDefined(size)}>${kept}${more}</div><div class="toolbar__ruler" aria-hidden="true">${ruler}</div>`;
  }
}
