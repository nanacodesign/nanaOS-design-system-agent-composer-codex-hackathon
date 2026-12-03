import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

const emptyRecipe = defineRecipe({
  name: "Empty",
  slug: "empty",
  reconciliation: {
    signals: ["empty-state", "emptystate", "no-results", "zero-state"],
  },
  tag: "n-empty",
  description: "Empty-state layout for absent content, setup prompts, and first-run states.",
  version: "2.0.0",
  source: "src/components/empty/empty.recipe.ts",
  summary:
    "Empty-state composition with optional icon, supporting text, and action.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System links and surfaces; brand uses Brand links and surfaces. Child controls retain their own appearance API." },
    { name: "heading", type: "string", default: "No results found", description: "Primary empty-state heading, shown as the title in a strong (not a heading element). The heading slot replaces this text." },
    { name: "description", type: "string", default: "Try adjusting your filters or create a new item.", description: "Supporting empty-state copy." },
    { name: "border", type: "boolean", default: true, description: "Shows the dashed frame. False hides it without changing geometry, for an Empty that stands inside another frame, such as a Table's empty slot." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
  },
  playgroundSlots: {
    values: ["icon", "heading", "description", "action"],
    defaults: ["heading", "description"],
    required: ["heading"],
  },
  defaults: {
    appearance: "neutral",
    heading: "No results found",
    description: "Try adjusting your filters or create a new item.",
  },
  slots: [
    {
      name: "icon",
      description: "Optional decorative icon rendered above the Empty copy block. Use the nanaOS .icon contract.",
      className: "empty__media",
      element: "div",
    },
    {
      name: "heading",
      description: "Optional heading element, h1 to h6, that the consumer writes at the rank the page's outline needs. When it is filled the slotted heading is the title and the heading prop is not rendered; Empty gives it the title's class, so it takes the same typography, colour, spacing and alignment at every rank.",
      className: "empty__title typography-title-16",
      element: "h2",
    },
    {
      name: "action",
      description: "Optional action rendered below the Empty copy block. Use Button or Button Group.",
      className: "empty__content",
      element: "div",
    },
  ],
  tokens: {},
  states: ["default"],
  capabilities: {
    media: {
      icons: ["inbox"],
      passiveOnly: true,
    },
  },
  accessibility: {
    ariaRequirements: [
      "The heading is visible text and should be concise.",
      "The heading prop's title is not a heading element, so an Empty announces no heading by default. Where the Empty stands for a page or a section in the outline, put an h1 to h6 in the heading slot at the rank that outline needs; one page keeps one h1.",
      "The icon slot is decorative and hidden from assistive technology by EmptyMedia.",
      "The action slot must contain Button, Button Group, or a native anchor with an accessible label.",
    ],
  },
  semantics: {
    root: { element: "section", class: "empty" },
    header: { element: "div", class: "empty__header" },
    media: { element: "div", class: "empty__media" },
    heading: { element: "strong", class: "empty__title", purpose: "The title: the heading prop's text in a strong, or the h1 to h6 the heading slot holds, which carries the same class." },
    description: { element: "p", class: "empty__description" },
    content: { element: "div", class: "empty__content" },
  },
  constraints: [
    "appearance defaults to neutral. neutral uses System links and surfaces; brand uses Brand links and surfaces. Child controls retain their own appearance API.",
    "Use Empty for absent content states, not loading states. Use Skeleton or Spinner while work is in progress.",
    "Empty copy uses g16/title:16/body:16:dim3 when description is present; heading-only content uses direct typography-title-16 and remains center-aligned.",
    "The icon and action slots are optional and independent; do not model their presence as variants.",
    "The heading slot takes one h1 to h6 element and replaces the heading prop: the slotted heading is the title and the prop's text is not rendered. Empty puts the title's class (empty__title typography-title-16, and its composition role beside a description) on that element, so its rank changes what is announced and nothing that is seen. With the slot empty, Empty renders the prop's text in a strong exactly as before. A server-rendered page writes the same heading element with those classes. React passes the slot as a child, as it passes every slot: <h2 slot=\"heading\">.",
    "EmptyMedia icons are decorative because the visible heading communicates the state.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Empty",
      props: { heading: "No projects yet", description: "Create your first project to start collecting components." },
      html: "<section class=\"empty\"><div class=\"empty__header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"empty__title typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">No projects yet</strong><p class=\"empty__description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Create your first project to start collecting components.</p></div></section>",
      webComponentHtml: "<n-empty heading=\"No projects yet\" description=\"Create your first project to start collecting components.\"></n-empty>",
    },
    {
      id: "with-slots",
      title: "Icon and action",
      previewLabel: "icon + action",
      group: "Slots",
      props: { heading: "No documents", description: "Upload a document or start from a blank page." },
      html: "<section class=\"empty\"><div class=\"empty__media\" aria-hidden=\"true\"><span class=\"icon\">inbox</span></div><div class=\"empty__header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"empty__title typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">No documents</strong><p class=\"empty__description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Upload a document or start from a blank page.</p></div><div class=\"empty__content\"><button class=\"button button--filled button--16 button--rectangle\" type=\"button\"><span class=\"button__label\">Create document</span></button></div></section>",
      webComponentHtml: "<n-empty heading=\"No documents\" description=\"Upload a document or start from a blank page.\"><span slot=\"icon\" class=\"icon\">inbox</span><n-button slot=\"action\" surface=\"filled\" size=\"16\" shape=\"rectangle\"><span class=\"button__label\">Create document</span></n-button></n-empty>",
    },
    {
      id: "heading-slot",
      title: "With a heading element",
      previewLabel: "heading slot",
      group: "Slots",
      props: { description: "Sign in again to go on where you left off." },
      html: "<section class=\"empty\"><div class=\"empty__header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><h2 class=\"empty__title typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">Your session has ended</h2><p class=\"empty__description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\" data-composition-foreground=\"dim3\">Sign in again to go on where you left off.</p></div></section>",
      webComponentHtml: "<n-empty description=\"Sign in again to go on where you left off.\"><h2 slot=\"heading\">Your session has ended</h2></n-empty>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand" },
      html: "<n-empty appearance=\"brand\" heading=\"No results found\" description=\"Try another search.\"></n-empty>",
      webComponentHtml: "<n-empty appearance=\"brand\" heading=\"No results found\" description=\"Try another search.\"></n-empty>",
    },
    {
      id: "border-false",
      title: "Without the frame",
      group: "Frame",
      props: { border: "false" },
      html: "<section class=\"empty\" data-border=\"false\"><div class=\"empty__header typography-composition\" data-gap=\"16\" data-composition-id=\"g16/title:16/body:16:dim3\"><strong class=\"empty__title typography-title-16\" data-composition-role=\"title\" data-composition-slot=\"title\">No articles yet</strong><p class=\"empty__description typography-body-16\" data-composition-role=\"body\" data-composition-slot=\"body\">Articles you write show here.</p></div></section>",
      webComponentHtml: "<n-empty border=\"false\" heading=\"No articles yet\" description=\"Articles you write show here.\"></n-empty>",
    },
  ],
});

export class NEmpty extends NanaosElement {
  static readonly tag = "n-empty";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() heading = "No results found";
  @property() description = "Try adjusting your filters or create a new item.";
  /** The dashed frame. False hides it where another frame already holds the Empty. */
  @property({ type: Boolean }) border = true;

  private hasSlot(name: "icon" | "action"): boolean {
    return Boolean(this.host.querySelector(`[slot="${name}"]`));
  }

  /**
   * The consumer's heading element (h1 to h6) in the heading slot. It is the
   * title: it carries the title's class and, beside a description, the
   * title's composition role, so its rank changes only what is announced.
   */
  private headingElements(hasDescription: boolean): HTMLElement[] {
    const headings = this.authoredSlot("heading").filter((node): node is HTMLElement => node instanceof HTMLElement);
    for (const heading of headings) {
      heading.classList.add("empty__title", "typography-title-16");
      if (hasDescription) {
        heading.dataset.compositionRole = "title";
        heading.dataset.compositionSlot = "title";
      } else {
        delete heading.dataset.compositionRole;
        delete heading.dataset.compositionSlot;
      }
    }
    return headings;
  }

  render() {
    const hasDescription = Boolean(this.description.trim());
    // A filled heading slot replaces the heading prop's text; an empty one
    // renders the prop in a strong, which announces no heading.
    const title = this.headingElements(hasDescription).length
      ? this.slotted("heading")
      : hasDescription
        ? html`<strong class="empty__title typography-title-16" data-composition-role="title" data-composition-slot="title">${this.heading}</strong>`
        : html`<strong class="empty__title typography-title-16">${this.heading}</strong>`;
    const header = hasDescription
      ? html`<div class="empty__header typography-composition" data-gap="16" data-composition-id="g16/title:16/body:16:dim3">${title}<p class="empty__description typography-body-16" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">${this.description}</p></div>`
      : html`<div class="empty__header">${title}</div>`;
    return html`<section class="empty" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} data-border=${this.border ? nothing : "false"}>${this.hasSlot("icon") ? html`<div class="empty__media" aria-hidden="true">${this.slotted("icon")}</div>` : nothing}${header}${this.hasSlot("action") ? html`<div class="empty__content">${this.slotted("action")}</div>` : nothing}</section>`;
  }
}

