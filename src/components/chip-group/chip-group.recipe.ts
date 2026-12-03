import { nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

export type ChipGroupSelection = "none" | "single" | "multiple";
export type ChipGroupWidth = "content" | "full";
export type ChipGroupChangeDetail = {
  selection: ChipGroupSelection;
  index: number;
  selected: boolean;
  selectedIndexes: number[];
  selectedValues: string[];
};

const CHIP_GROUP_SELECTIONS: ChipGroupSelection[] = ["none", "single", "multiple"];

const chipGroupRecipe = defineRecipe({
  name: "Chip Group",
  slug: "chip-group",
  reconciliation: {
    signals: ["chip-group", "pill-group", "filter-chips"],
  },
  tag: "n-chip-group",
  description: "Chip collection with keyboard focus and single- or multi-selection coordination.",
  version: "2.0.1",
  source: "src/components/chip-group/chip-group.recipe.ts",
  summary:
    "Coordinates keyboard focus and single- or multi-selection across chips.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System selection; brand applies Brand selection to every member Chip, including dynamically inserted members. The group owns child appearance." },
    {
      name: "label",
      type: "string",
      default: "Chip group",
      description: "Accessible group label.",
    },
    {
      name: "nowrap",
      type: "boolean",
      default: false,
      description:
        "Chip Group container layout. false wraps chips onto additional lines; true keeps them on one horizontal row and allows horizontal scrolling.",
    },
    {
      name: "selection",
      type: ["none", "single", "multiple"],
      default: "none",
      description: "Selection coordination mode. none lets chips manage their own selected state independently; single ensures at most one chip is selected; multiple allows any combination.",
    },
    {
      name: "width",
      type: ["content", "full"],
      default: "content",
      description: "Inline sizing. content follows the chip collection; full fills the available parent width.",
    },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    layout: ["wrap", "nowrap"],
    selection: ["none", "single", "multiple"],
    width: ["content", "full"],
  },
  defaults: {
    appearance: "neutral",
    label: "Chip group",
    layout: "wrap",
    selection: "none",
    width: "content",
  },
  catalog: {
    page: "companion",
    targetSlug: "chip",
    mode: "group",
    anchor: "playground",
  },
  slots: [
    {
      name: "default",
      description: "One or more Chip items or compatible toolbar controls.",
      className: "chip-group",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default", "focus-management", "single-select", "multi-select"],
  capabilities: {
    interaction: {
      role: "toolbar",
      keyboard: ["ArrowLeft", "ArrowRight", "Home", "End", "Enter", "Space"],
      stateSync: ["aria-label", "data-nowrap", "data-selection", "width"],
      events: ["chip-group-change"],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Chip Group renders role='toolbar'.",
      "Every chip group requires a label or an external aria-labelledby reference.",
      "ArrowLeft, ArrowRight, Home, and End move focus among focusable child chips.",
      "When selection='single' or selection='multiple', filter chip children expose aria-pressed='true|false' and the group coordinates state on click.",
    ],
    keyboard: {
      "group.ArrowRight": "Move to the next chip in LTR and previous chip in RTL.",
      "group.ArrowLeft": "Move to the previous chip in LTR and next chip in RTL.",
      "group.Home": "Move to the first chip.",
      "group.End": "Move to the last chip.",
      "chip.Enter": "Activate the focused chip; toggle selected state when selection is single or multiple.",
      "chip.Space": "Activate the focused chip; toggle selected state when selection is single or multiple.",
    },
  },
  packageTypes: ["ChipGroupSelection", "ChipGroupWidth", "ChipGroupChangeDetail"],
  constraints: [
    "appearance defaults to neutral. neutral uses System selection; brand applies Brand selection to every member Chip, including dynamically inserted members. The group owns child appearance.",
    "Use Chip Group for grouped chip semantics.",
    "Chip Group owns group-level single/multi-select coordination. Button Group is purely structural and has no selection prop.",
    "Use semantic spacing and dimension tokens only.",
    "Do not place unrelated controls in a chip group unless they act as toolbar items.",
    "The chip-group-change selectedValues payload uses a chip's data-value when supplied, then its label or text. This is product-owned identity data, not a Chip prop.",
    "Group-level selection coordinates the children's existing `selected` attribute and `aria-pressed`; the group does not create hidden inputs or form submission state.",
  ],
  events: [
    { name: "chip-group-change", detail: '{ selection: "none" | "single" | "multiple"; index: number; selected: boolean; selectedIndexes: number[]; selectedValues: string[] }', description: "Fires when the chip-group selection changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Groups",
      props: { label: "Filters" },
      html: "<div class=\"chip-group\" role=\"toolbar\" aria-label=\"Filters\" data-selection=\"none\"><button class=\"chip\" data-selectable data-selected type=\"button\" aria-pressed=\"true\"><span class=\"chip__selected-icon icon\" aria-hidden=\"true\">check</span><span class=\"chip__label\">All</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Design</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Engineering</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Product</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Research</span></button></div>",
      webComponentHtml: "<n-chip-group label=\"Filters\"><n-chip selectable label=\"All\" selected></n-chip><n-chip selectable label=\"Design\"></n-chip><n-chip selectable label=\"Engineering\"></n-chip><n-chip selectable label=\"Product\"></n-chip><n-chip selectable label=\"Research\"></n-chip></n-chip-group>",
    },
    {
      id: "single",
      title: "Single select",
      group: "Selection",
      props: { label: "View density", selection: "single" },
      html: "<div class=\"chip-group\" role=\"toolbar\" aria-label=\"View density\" data-selection=\"single\"><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Relaxed</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Comfort</span></button><button class=\"chip\" data-selectable data-selected type=\"button\" aria-pressed=\"true\"><span class=\"chip__selected-icon icon\" aria-hidden=\"true\">check</span><span class=\"chip__label\">Compact</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Dense</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Condensed</span></button></div>",
      webComponentHtml: "<n-chip-group label=\"View density\" selection=\"single\"><n-chip selectable label=\"Relaxed\"></n-chip><n-chip selectable label=\"Comfort\"></n-chip><n-chip selectable label=\"Compact\" selected></n-chip><n-chip selectable label=\"Dense\"></n-chip><n-chip selectable label=\"Condensed\"></n-chip></n-chip-group>",
    },
    {
      id: "multiple",
      title: "Multi select",
      group: "Selection",
      props: { label: "Quick settings", selection: "multiple" },
      html: "<div class=\"chip-group\" role=\"toolbar\" aria-label=\"Quick settings\" data-selection=\"multiple\"><button class=\"chip\" data-selectable data-selected type=\"button\" aria-pressed=\"true\"><span class=\"chip__selected-icon icon\" aria-hidden=\"true\">check</span><span class=\"chip__label\">Notifications</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Sound</span></button><button class=\"chip\" data-selectable data-selected type=\"button\" aria-pressed=\"true\"><span class=\"chip__selected-icon icon\" aria-hidden=\"true\">check</span><span class=\"chip__label\">Vibration</span></button><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">Bluetooth</span></button><button class=\"chip\" data-selectable data-selected type=\"button\" aria-pressed=\"true\"><span class=\"chip__selected-icon icon\" aria-hidden=\"true\">check</span><span class=\"chip__label\">Location</span></button></div>",
      webComponentHtml: "<n-chip-group label=\"Quick settings\" selection=\"multiple\"><n-chip selectable label=\"Notifications\" selected></n-chip><n-chip selectable label=\"Sound\"></n-chip><n-chip selectable label=\"Vibration\" selected></n-chip><n-chip selectable label=\"Bluetooth\"></n-chip><n-chip selectable label=\"Location\" selected></n-chip></n-chip-group>",
    },
    {
      id: "mixed",
      title: "Mixed chips",
      group: "Groups",
      props: { label: "New event" },
      html: "<div class=\"chip-group\" role=\"toolbar\" aria-label=\"New event\" data-selection=\"none\"><button class=\"chip\" data-selectable type=\"button\" aria-pressed=\"false\"><span class=\"chip__label\">All day</span></button><button class=\"chip\" type=\"button\" data-slots=\"label start-icon\"><span class=\"chip__icon icon\" aria-hidden=\"true\">add</span><span class=\"chip__label\">Add to calendar</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Set reminder</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Invite guests</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Attach notes</span></button></div>",
      webComponentHtml: "<n-chip-group label=\"New event\"><n-chip selectable label=\"All day\"></n-chip><n-chip slots=\"label start-icon\" label=\"Add to calendar\" icon=\"add\"></n-chip><n-chip label=\"Set reminder\"></n-chip><n-chip label=\"Invite guests\"></n-chip><n-chip label=\"Attach notes\"></n-chip></n-chip-group>",
    },
    {
      id: "nowrap",
      title: "No wrap",
      group: "Groups",
      props: { label: "Suggested replies", nowrap: "true" },
      html: "<div class=\"chip-group\" role=\"toolbar\" aria-label=\"Suggested replies\" data-selection=\"none\" data-nowrap><button class=\"chip\" type=\"button\"><span class=\"chip__label\">I agree</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Looks good to me</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Thank you</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">Can you clarify?</span></button><button class=\"chip\" type=\"button\"><span class=\"chip__label\">I'll follow up</span></button></div>",
      webComponentHtml: "<n-chip-group label=\"Suggested replies\" nowrap><n-chip label=\"I agree\"></n-chip><n-chip label=\"Looks good to me\"></n-chip><n-chip label=\"Thank you\"></n-chip><n-chip label=\"Can you clarify?\"></n-chip><n-chip label=\"I'll follow up\"></n-chip></n-chip-group>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand" },
      html: "<n-chip-group appearance=\"brand\" label=\"Interests\" selection=\"multiple\"><n-chip label=\"Design\" selectable selected></n-chip><n-chip label=\"Research\" selectable></n-chip></n-chip-group>",
      webComponentHtml: "<n-chip-group appearance=\"brand\" label=\"Interests\" selection=\"multiple\"><n-chip label=\"Design\" selectable selected></n-chip><n-chip label=\"Research\" selectable></n-chip></n-chip-group>",
    },
  ],
});

export class NChipGroup extends NanaosElement {
  static readonly tag = "n-chip-group";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() label = "Chip group";
  @property({ type: Boolean, reflect: true }) nowrap = false;
  @property({ reflect: true }) selection: ChipGroupSelection = "none";
  @property({ reflect: true }) width: ChipGroupWidth = "content";

  private appearanceObserver: MutationObserver | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncHost();
    this.observeAppearance();
    this.host.addEventListener("keydown", this.handleKeyDown);
    this.host.addEventListener("click", this.handleClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.appearanceObserver?.disconnect();
    this.appearanceObserver = null;
    this.host.removeEventListener("keydown", this.handleKeyDown);
    this.host.removeEventListener("click", this.handleClick);
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    this.syncHost();
  }

  protected syncHost(): void {
    this.host.classList.add("chip-group");
    this.host.dataset.appearance = this.appearance === "brand" ? "brand" : "neutral";
    this.syncAppearance();
    this.host.setAttribute("role", "toolbar");
    if (this.label && !this.host.hasAttribute("aria-label") && !this.host.hasAttribute("aria-labelledby")) {
      this.host.setAttribute("aria-label", this.label);
    }
    this.host.toggleAttribute("data-nowrap", this.nowrap);
    this.host.setAttribute("data-selection", this.normalizedSelection());
  }

  // The group owns its members' public appearance, including children mounted
  // after upgrade. Only direct group members participate in this composition.
  private syncAppearance(): void {
    const appearance = this.appearance === "brand" ? "brand" : "neutral";
    for (const chip of this.host.querySelectorAll<HTMLElement>("n-chip, .chip:not(n-chip)")) {
      if (chip.closest<HTMLElement>("n-chip-group") !== this.host || chip.closest("n-chip") && !chip.matches("n-chip")) continue;
      const attribute = chip.matches("n-chip") ? "appearance" : "data-appearance";
      if (chip.getAttribute(attribute) !== appearance) chip.setAttribute(attribute, appearance);
    }
  }

  private observeAppearance(): void {
    const Observer = this.host.ownerDocument.defaultView?.MutationObserver;
    if (this.appearanceObserver || !Observer) return;
    this.appearanceObserver = new Observer(() => this.syncAppearance());
    this.appearanceObserver.observe(this.host, { childList: true, subtree: true });
  }

  private normalizedSelection(): ChipGroupSelection {
    return CHIP_GROUP_SELECTIONS.includes(this.selection) ? this.selection : "none";
  }

  private selectableChips(): HTMLElement[] {
    // Coordinate over the chip host (n-chip) or, for static markup, the .chip element itself.
    return Array.from(
      this.host.querySelectorAll<HTMLElement>(
        "n-chip, :scope > .chip, :scope > * > .chip",
      ),
    ).filter((chip) => this.host.contains(chip));
  }

  private isChipDisabled(chip: HTMLElement): boolean {
    if (chip.hasAttribute("disabled")) return true;
    if (chip.hasAttribute("data-disabled")) return true;
    if (chip.getAttribute("aria-disabled") === "true") return true;
    return false;
  }

  private isChipSelected(chip: HTMLElement): boolean {
    if (chip.tagName.toLowerCase() === "n-chip") {
      const prop = (chip as unknown as { selected?: boolean }).selected;
      if (typeof prop === "boolean") return prop;
    }
    if (chip.hasAttribute("selected")) return true;
    if (chip.hasAttribute("data-selected")) return true;
    const action = chip.matches(".chip") ? chip : chip.querySelector<HTMLElement>(".chip, .chip__action");
    return action?.getAttribute("aria-pressed") === "true";
  }

  private setChipSelected(chip: HTMLElement, selected: boolean): void {
    if (chip.tagName.toLowerCase() === "n-chip") {
      // Delegate to the chip's mutable prop so the chip re-renders consistently.
      (chip as unknown as { selected: boolean }).selected = selected;
      return;
    }
    chip.toggleAttribute("data-selected", selected);
    chip.setAttribute("aria-pressed", String(selected));
  }

  private chipValue(chip: HTMLElement, index: number): string {
    return (
      chip.getAttribute("data-value") ||
      chip.getAttribute("value") ||
      chip.getAttribute("label") ||
      chip.textContent?.trim() ||
      String(index)
    );
  }

  private collectSelected(chips = this.selectableChips()): { selectedIndexes: number[]; selectedValues: string[] } {
    const selectedIndexes: number[] = [];
    const selectedValues: string[] = [];
    chips.forEach((chip, index) => {
      if (this.isChipSelected(chip)) {
        selectedIndexes.push(index);
        selectedValues.push(this.chipValue(chip, index));
      }
    });
    return { selectedIndexes, selectedValues };
  }

  private findClickedChip(event: Event): HTMLElement | null {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target) return null;
    const remove = target.closest<HTMLElement>(".chip__remove");
    if (remove) return null;
    const wcChip = target.closest<HTMLElement>("n-chip");
    if (wcChip && this.host.contains(wcChip)) return wcChip;
    const staticChip = target.closest<HTMLElement>(".chip");
    return staticChip && this.host.contains(staticChip) ? staticChip : null;
  }

  private handleClick = (event: Event): void => {
    const selection = this.normalizedSelection();
    if (selection === "none") return;

    const chip = this.findClickedChip(event);
    if (!chip || this.isChipDisabled(chip)) return;

    // The listener is registered in bubble phase, so n-chip's own click
    // handler (target phase) has already flipped its `selected` prop by now.
    // For static .chip markup that auto-toggle does not exist, so we apply
    // it here. Both cases then enforce the group constraint uniformly.
    const chips = this.selectableChips();
    const index = chips.indexOf(chip);
    if (index < 0) return;

    const isStaticChip = chip.tagName.toLowerCase() !== "n-chip";
    if (isStaticChip) {
      this.setChipSelected(chip, !this.isChipSelected(chip));
    }

    if (selection === "single") {
      const stillSelected = this.isChipSelected(chip);
      chips.forEach((other, otherIndex) => {
        if (otherIndex === index) return;
        if (this.isChipSelected(other)) this.setChipSelected(other, false);
      });
      // If the user clicked an already-selected chip in single mode, n-chip
      // will have toggled it off. That's fine — selection allows zero.
      void stillSelected;
    }

    const { selectedIndexes, selectedValues } = this.collectSelected(chips);
    this.emit<ChipGroupChangeDetail>("chip-group-change", {
      selection,
      index,
      selected: this.isChipSelected(chip),
      selectedIndexes,
      selectedValues,
    });
  };

  private focusableItems(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>(
        ".chip__action:not([disabled]), .chip:not(n-chip):not([disabled]):not([aria-disabled='true'])",
      ),
    ).filter((item) => item.tabIndex !== -1);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;

    const items = this.focusableItems();
    if (items.length === 0) return;

    const active = event.target instanceof HTMLElement ? event.target : null;
    const index = active ? items.indexOf(active) : -1;
    const rtl = getComputedStyle(this.host).direction === "rtl";
    const forwardKey = rtl ? "ArrowLeft" : "ArrowRight";
    const backwardKey = rtl ? "ArrowRight" : "ArrowLeft";
    let nextIndex = index;

    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;
    if (event.key === forwardKey) nextIndex = index >= 0 ? (index + 1) % items.length : 0;
    if (event.key === backwardKey) nextIndex = index >= 0 ? (index - 1 + items.length) % items.length : items.length - 1;

    event.preventDefault();
    items[nextIndex]?.focus();
  };

  render() {
    return nothing;
  }
}
