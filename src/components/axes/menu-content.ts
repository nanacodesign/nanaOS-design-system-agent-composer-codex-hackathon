import { html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { styleMap } from "lit/directives/style-map.js";

export const MENU_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "end-shortcut", "description"],
  defaults: ["label"],
  required: ["label"],
  exclusive: [["end-icon", "end-shortcut"]],
} as const;

export type MenuContentOption = {
  label: string;
  value?: string;
  /** Dropdown Menu renders an option with an address as a link; Context Menu has no links. */
  href?: string;
  startIcon?: string;
  endIcon?: string;
  shortcut?: string;
  description?: string;
  disabled?: boolean;
  destructive?: boolean;
  /** Dropdown Menu: the heading of the group the option stands in; Context Menu has no groups. */
  group?: string;
  /** Dropdown Menu: the option stands below the scrolling list and stays in view; Context Menu has no footer. */
  footer?: boolean;
  /** Dropdown Menu: a colour the option names, as a CSS colour or a token reference, shown as a swatch where the start icon goes; Context Menu has no swatch. */
  swatch?: string;
  /** Dropdown Menu: characters the swatch shows in the swatch colour, on no fill: a text colour's sample, such as A. */
  swatchText?: string;
  /** Dropdown Menu: the colour of the swatch's edge, a stronger shade of its hue: a 1px inset edge at --opacity-32 of it, and in a grid (columns 5) a 2px inset edge at full strength on the chosen option. */
  swatchEdge?: string;
  /** Dropdown Menu: a separator stands before the option, which starts a section of its own (with or without a group heading); Context Menu ignores it. */
  separator?: boolean;
};

export type ResolvedMenuContentOption = MenuContentOption & { value: string };

const text = (value: unknown): string => String(value ?? "").trim();
const valueFromLabel = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

/** Structured payloads preserve commas in labels and stable command values. */
export function menuContentOptions(items: string, options: readonly MenuContentOption[] | string): ResolvedMenuContentOption[] {
  let source: unknown = options;
  if (typeof source === "string") {
    try { source = JSON.parse(source); } catch { source = []; }
  }
  if (Array.isArray(source) && source.length) {
    const seen = new Set<string>();
    const normalized = source.flatMap((option) => {
      const label = text(option?.label);
      const value = text(option?.value) || valueFromLabel(label);
      if (!label || seen.has(value)) return [];
      seen.add(value);
      return [{
        label, value, href: text(option?.href),
        startIcon: text(option?.startIcon), endIcon: text(option?.endIcon),
        shortcut: text(option?.shortcut), description: text(option?.description),
        disabled: option?.disabled === true, destructive: option?.destructive === true,
        group: text(option?.group), footer: option?.footer === true,
        swatch: text(option?.swatch), swatchText: text(option?.swatchText), swatchEdge: text(option?.swatchEdge),
        separator: option?.separator === true,
      }];
    });
    if (normalized.length) return normalized;
  }
  return String(items ?? "").split(",").map(text).filter(Boolean).map((label) => ({ label, value: valueFromLabel(label) }));
}

// A Tag projects the text it was given; when a row shows another command (the
// list was filtered), its shortcut is a new Tag, keyed by the text. A swatch
// stands where the start icon goes: the colour the option names, which its
// label also says (WCAG 1.4.1), as a fill, or with swatchText as those
// characters in the colour on no fill; swatchEdge colours its edge.
// The colours reach the swatch as its own custom properties, so the menu's
// CSS decides what each paints. shortcutSurface transparent draws the
// shortcut as the menu's own plain text, with no chip.
export type MenuShortcutSurface = "filled" | "transparent";
export function menuItemContent(prefix: string, item: ResolvedMenuContentOption, slots: readonly string[] | null, descriptionId: string, shortcutSurface: MenuShortcutSurface = "filled") {
  const includes = (slot: string) => slots?.includes(slot) ?? true;
  const swatchStyle: Record<string, string> = { [`--${prefix}-swatch-color`]: item.swatch ?? "" };
  if (item.swatchEdge) swatchStyle[`--${prefix}-swatch-edge-color`] = item.swatchEdge;
  const start = item.swatch
    ? html`<span class="${prefix}__swatch" aria-hidden="true" ?data-swatch-text=${Boolean(item.swatchText)} ?data-swatch-edge=${Boolean(item.swatchEdge)} style=${styleMap(swatchStyle)}>${item.swatchText || nothing}</span>`
    : item.startIcon ? html`<span class="${prefix}__start-icon icon" aria-hidden="true">${item.startIcon}</span>` : nothing;
  return html`${includes("start-icon") ? start : nothing}<span class="${prefix}__item-content"><span class="${prefix}__item-label">${item.label}</span>${includes("description") && item.description ? html`<span class="${prefix}__item-description" id=${descriptionId}>${item.description}</span>` : nothing}</span>${includes("end-icon") && item.endIcon ? html`<span class="${prefix}__end-icon icon" aria-hidden="true">${item.endIcon}</span>` : nothing}${includes("end-shortcut") && item.shortcut ? shortcutSurface === "transparent" ? html`<span class="${prefix}__shortcut ${prefix}__shortcut--transparent" aria-hidden="true">${item.shortcut}</span>` : html`<span class="${prefix}__shortcut" aria-hidden="true">${keyed(item.shortcut, html`<n-tag size="12" shape="rectangle">${item.shortcut}</n-tag>`)}</span>` : nothing}`;
}
