// =============================================================================
// Overlay content capability — renders the head region every floating surface
// shares: a title and description as one Text Composition. Every surface draws
// the same head, "g14/title:16/body:14:dim1" (a Hover Card link preview adds
// "/tag:14"); only the inset and region rhythm follow its size. The surface
// passes the address as a literal, so the Text Composition registry finds it
// in the surface's own source. Region rhythm lives in _content.scss.
// =============================================================================

import { nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { html, literal } from "lit/static-html.js";
import { parseTextCompositionAddress } from "../../foundations/semantics/typography/text-composition/address.mjs";

// block: a surface of its own (Popover). heading: a dialog surface whose title
// is its heading (Dialog, Drawer). phrasing: a surface that may open inside
// running text, so every part stays phrasing content (Hover Card).
const ELEMENTS = {
  block: { head: literal`div`, title: literal`div`, description: literal`p` },
  heading: { head: literal`div`, title: literal`h2`, description: literal`p` },
  phrasing: { head: literal`span`, title: literal`span`, description: literal`span` },
} as const;

export type OverlayHeadOptions = {
  /** Full address; slots without copy drop out of the rendered id. */
  address: string;
  heading: string;
  description: string;
  /** Tag row content under the description; the address carries its tag slot. */
  tag?: unknown;
  elements?: keyof typeof ELEMENTS;
  /** Labels the surface (aria-labelledby). */
  headingId?: string;
  /** Describes the surface (aria-describedby). */
  descriptionId?: string;
  /** Component hooks kept on the head, title, and description. */
  className?: { head?: string; title?: string; description?: string };
};

/** Authored nodes that draw something: an element or non-whitespace text. */
export function hasOverlayRegionContent(nodes: readonly Node[]): boolean {
  return nodes.some((node) => node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim())));
}

export function overlayHead(options: OverlayHeadOptions): TemplateResult | typeof nothing {
  const { heading, description, tag, className = {} } = options;
  if (!heading && !description && !tag) return nothing;

  const parsed = parseTextCompositionAddress(options.address);
  const slot = (role: string) => parsed.slots.find((entry) => entry.role === role);
  const title = slot("title");
  const body = slot("body");
  const tagSlot = slot("tag");
  if (!title || !body) throw new RangeError(`Overlay head: ${options.address} needs a title and a body slot.`);
  if (tag && !tagSlot) throw new RangeError(`Overlay head: ${options.address} has no tag slot for the tag row.`);

  const mark = (entry: { role: string; size?: string; foreground: string }) => `${entry.role}:${entry.size}${entry.foreground === "default" ? "" : `:${entry.foreground}`}`;
  const rendered = [`g${parsed.gap}`, heading ? mark(title) : "", description ? mark(body) : "", tag && tagSlot ? mark(tagSlot) : ""];
  const join = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");
  const element = ELEMENTS[options.elements ?? "block"];

  return html`<${element.head} class=${join(className.head, "typography-composition")} data-gap=${parsed.gap} data-composition-id=${rendered.filter(Boolean).join("/")}>${heading ? html`<${element.title} class=${join(className.title, `typography-title-${title.size}`)} id=${ifDefined(options.headingId)} data-composition-role="title" data-composition-slot="title">${heading}</${element.title}>` : nothing}${description ? html`<${element.description} class=${join(className.description, `typography-body-${body.size}`)} id=${ifDefined(options.descriptionId)} data-composition-role="body" data-composition-slot="body" data-composition-foreground=${body.foreground}>${description}</${element.description}>` : nothing}${tag ? html`<span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row">${tag}</span>` : nothing}</${element.head}>`;
}
