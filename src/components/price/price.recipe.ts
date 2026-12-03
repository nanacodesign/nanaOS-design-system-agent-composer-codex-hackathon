import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";

export type PriceUnit = "major" | "minor";
export type PriceSize = "14" | "16" | "18";

const PRICE_UNITS: readonly PriceUnit[] = ["major", "minor"];
const PRICE_SIZES: readonly PriceSize[] = ["14", "16", "18"];

// Catalog content. Recipe metadata reads literal constants only.
const PRICE_AMOUNT = '<n-price amount="29" currency="USD" locale="en-US"></n-price>';
const PRICE_PERIOD = '<n-price amount="29" currency="USD" locale="en-US" period="per month"></n-price>';
const PRICE_NOTE = '<n-price amount="29" currency="USD" locale="en-US" period="per month" note="Test mode"></n-price>';
const PRICE_EUR = '<n-price amount="1234.5" currency="EUR" locale="de-DE" note="inkl. MwSt."></n-price>';
const PRICE_JPY = '<n-price amount="3200" currency="JPY" locale="ja-JP"></n-price>';
const PRICE_USD = '<n-price amount="39" currency="USD" locale="en-US" period="per month"></n-price>';
const PRICE_MINOR = '<n-price amount="2900" unit="minor" currency="AUD" locale="en-AU" period="per year" note="Billed once a year"></n-price>';
const PRICE_VALUE = '<n-price value="From $29" period="per month"></n-price>';

const PRICE_AMOUNT_STATIC = '<div class="price"><data class="price__amount" value="29.00">$29.00</data></div>';
const PRICE_PERIOD_STATIC = '<div class="price"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per month</span></div>';
const PRICE_NOTE_STATIC = '<div class="price"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per month</span><span class="price__note">Test mode</span></div>';
const PRICE_EUR_STATIC = '<div class="price"><data class="price__amount" value="1234.50">1.234,50&nbsp;€</data><span class="price__note">inkl. MwSt.</span></div>';
const PRICE_JPY_STATIC = '<div class="price"><data class="price__amount" value="3200">￥3,200</data></div>';
const PRICE_USD_STATIC = '<div class="price"><data class="price__amount" value="39.00">$39.00</data> <span class="price__period">per month</span></div>';
const PRICE_MINOR_STATIC = '<div class="price"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per year</span><span class="price__note">Billed once a year</span></div>';
const PRICE_VALUE_STATIC = '<div class="price"><data class="price__amount">From $29</data> <span class="price__period">per month</span></div>';

const priceRecipe = defineRecipe({
  name: "Price",
  slug: "price",
  reconciliation: {
    signals: ["price", "pricing", "amount", "currency", "money", "cost"],
  },
  tag: "n-price",
  description: "One price: an amount with its currency, formatted for the locale, with an optional billing period and note.",
  version: "1.0.0",
  source: "src/components/price/price.recipe.ts",
  summary:
    "The consumer supplies the amount and its ISO 4217 currency; Price formats them for the locale (the locale prop, else the nearest lang, else the browser's) with Intl.NumberFormat and shows the result in tabular figures on its own emphasis scale. unit=minor takes the amount in the currency's smallest unit, as payment APIs give it. period follows the amount on the same line; note sits under it. value replaces the formatted amount with text the consumer formatted itself. The amount and the period are inline text of one block, so the price reads as one phrase. Static markup writes the formatted text itself and needs no script.",
  previewCustomElement: true,
  props: [
    { name: "amount", type: "string", default: "", systemIndex: true, description: "The amount as a number: 29, 29.5, or 2900 with unit=minor. It is formatted with the currency for the locale." },
    { name: "currency", type: "string", default: "", systemIndex: true, description: "The ISO 4217 currency code of the amount: USD, EUR, JPY, KRW, AUD." },
    { name: "unit", type: ["major", "minor"], default: "major", systemIndex: true, description: "What the amount counts. major: the currency's main unit (29.5 dollars). minor: its smallest unit (2950 cents), divided by the currency's own number of decimals." },
    { name: "locale", type: "string", default: "", systemIndex: true, description: "A BCP 47 locale for the format: en-US, de-DE, ja-JP. Omitted, Price uses the nearest lang attribute, else the browser's locale." },
    { name: "value", type: "string", default: "", systemIndex: true, description: "A price the consumer formatted itself, shown as given in place of the formatted amount: From $29, Free." },
    { name: "period", type: "string", default: "", systemIndex: true, description: "The billing period, after the amount on the same line, in the page language: per month, per year." },
    { name: "note", type: "string", default: "", systemIndex: true, description: "A short remark under the price: Test mode, Billed once a year, including tax." },
    { name: "size", type: ["14", "16", "18"], default: "16", systemIndex: true, description: "Text size of the price. Omitted follows the nearest size context, else 16." },
    { name: "display", type: "boolean", default: false, systemIndex: true, description: "Paints the amount two title steps larger: title-24 at size 14, title-28 at 16, title-36 at 18. Use it for the one price a product or a plan leads with; the period and the note keep the Price's size." },
  ],
  variants: {
    unit: ["major", "minor"],
    size: ["14", "16", "18"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "textTypography",
    relations: {
      textTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" },
        note: "The period and the note use the body role at the Price's size, in the quiet ink.",
      },
      amountTypography: {
        kind: "typography-style",
        family: "title",
        progression: "strict",
        values: { "14": "title-18-style", "16": "title-20-style", "18": "title-24-style" },
        note: "The amount has its own emphasis scale, with tabular figures.",
      },
      displayAmountTypography: {
        kind: "typography-style",
        family: "title",
        progression: "strict",
        values: { "14": "title-24-style", "16": "title-28-style", "18": "title-36-style" },
        note: "display paints the amount two title steps over its own scale.",
      },
      noteGap: {
        kind: "semantic-token",
        family: "spacing",
        progression: "nondecreasing",
        values: { "14": "--spacing-2", "16": "--spacing-4", "18": "--spacing-4" },
        note: "The amount's line to the note stays tight; 16 and 18 share --spacing-4.",
      },
    },
    invariants: {
      line: "The amount and the period are inline text separated by one space; neither is a flex or grid item.",
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the amount, the period and the note of the Price",
      markers: ['.price[data-size="{size}"]'],
    },
  },
  defaults: {
    amount: "",
    currency: "",
    unit: "major",
    locale: "",
    value: "",
    period: "",
    note: "",
    size: "16",
    display: false,
  },
  playgroundDefaults: { amount: "29", currency: "USD", locale: "en-US", period: "per month", note: "Test mode" },
  previewGroupOrder: ["Price", "Locale and currency", "Unit", "Size", "Display"],
  previewGroupNotes: {
    "Locale and currency": "The same component formats each currency the way its locale writes it: the symbol's side, the separators and the number of decimals.",
    "Unit": "unit=minor takes 2900 for 29.00 AUD; value shows text the consumer formatted itself.",
  },
  slots: [],
  tokens: {},
  states: ["rest"],
  // Passive: a price is read, not operated.
  capabilities: {},
  accessibility: {
    ariaRequirements: [
      "Price renders plain text in reading order: the amount, the period, the note. The amount and the period are inline text of one block, so assistive technology reads them as one phrase.",
      "The amount is one text node as the locale writes it, in a data element whose value is the plain decimal amount; the currency symbol is never split from the number or drawn as an image.",
      "Write period and note as words in the page language (per month, not /mo), so they read the same aloud.",
      "Price has no role, no label and no tab stop. Say what the price is for in the text around it: the product's name in the same card or section.",
    ],
  },
  semantics: {
    root: { element: "div", class: "price", purpose: "The Price; carries an explicit data-size, and data-display for the display amount." },
    amount: { element: "data", class: "price__amount", purpose: "The formatted amount, in tabular figures; value holds the plain decimal amount." },
    period: { element: "span", class: "price__period", purpose: "The billing period, after one space on the amount's line." },
    note: { element: "span", class: "price__note", purpose: "The remark, as the next line of the same block." },
  },
  packageTypes: ["PriceUnit", "PriceSize"],
  constraints: [
    "Use Price for one amount of money a person can pay or has paid. Use Stat for a figure on a dashboard, and plain text for an amount inside a sentence.",
    "Price formats with Intl.NumberFormat style currency and the currency's own number of decimals. It never converts between currencies and never rounds beyond what the currency writes.",
    "Pass the amount as the payment source gives it: unit=minor for an integer in the smallest unit, so no decimal arithmetic happens before the format.",
    "Set locale, or lang on an ancestor, when the page renders on a server and again in the browser, so both write the same text. Static markup writes the formatted text and a data value itself.",
    "value replaces the formatted amount for a price that is not one number: From $29, Free, Contact us. amount and currency are ignored while value is set.",
    "An amount that is not a number renders no amount; an unknown currency code renders the amount followed by the code.",
    "Price draws no frame, padding or surface, and holds no action. A buy button or form sits beside it in the product's own layout or in a Card.",
    "Text size is 14, 16, or 18; an omitted size follows the nearest size context (a Card, a data-size-context region), else 16.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    { id: "amount", title: "Amount", previewLabel: "amount + currency", group: "Price", props: { amount: "29", currency: "USD", locale: "en-US" }, html: PRICE_AMOUNT_STATIC, webComponentHtml: PRICE_AMOUNT },
    { id: "period", title: "With a period", previewLabel: "period", group: "Price", props: { amount: "29", currency: "USD", locale: "en-US", period: "per month" }, html: PRICE_PERIOD_STATIC, webComponentHtml: PRICE_PERIOD },
    { id: "note", title: "With a period and a note", previewLabel: "period + note", group: "Price", props: { amount: "29", currency: "USD", locale: "en-US", period: "per month", note: "Test mode" }, html: PRICE_NOTE_STATIC, webComponentHtml: PRICE_NOTE },
    { id: "locale-de", title: "Euro, German", previewLabel: "currency=EUR locale=de-DE", group: "Locale and currency", props: { amount: "1234.5", currency: "EUR", locale: "de-DE", note: "inkl. MwSt." }, html: PRICE_EUR_STATIC, webComponentHtml: PRICE_EUR },
    { id: "locale-ja", title: "Yen, Japanese", previewLabel: "currency=JPY locale=ja-JP", group: "Locale and currency", props: { amount: "3200", currency: "JPY", locale: "ja-JP" }, html: PRICE_JPY_STATIC, webComponentHtml: PRICE_JPY },
    { id: "locale-us", title: "Dollar, US English", previewLabel: "currency=USD locale=en-US", group: "Locale and currency", props: { amount: "39", currency: "USD", locale: "en-US", period: "per month" }, html: PRICE_USD_STATIC, webComponentHtml: PRICE_USD },
    { id: "unit-minor", title: "minor", previewLabel: "unit=minor", group: "Unit", props: { amount: "2900", unit: "minor", currency: "AUD", locale: "en-AU", period: "per year", note: "Billed once a year" }, html: PRICE_MINOR_STATIC, webComponentHtml: PRICE_MINOR },
    { id: "value", title: "value", previewLabel: "value", group: "Unit", props: { value: "From $29", period: "per month" }, html: PRICE_VALUE_STATIC, webComponentHtml: PRICE_VALUE },
    {
      id: "size-14", title: "14", previewLabel: "size=14", group: "Size", props: { size: "14" },
      html: '<div class="price" data-size="14"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per month</span><span class="price__note">Test mode</span></div>',
      webComponentHtml: '<n-price size="14" amount="29" currency="USD" locale="en-US" period="per month" note="Test mode"></n-price>',
    },
    {
      id: "size-16", title: "16", previewLabel: "size=16", group: "Size", props: { size: "16" },
      html: '<div class="price" data-size="16"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per month</span><span class="price__note">Test mode</span></div>',
      webComponentHtml: '<n-price size="16" amount="29" currency="USD" locale="en-US" period="per month" note="Test mode"></n-price>',
    },
    {
      id: "size-18", title: "18", previewLabel: "size=18", group: "Size", props: { size: "18" },
      html: '<div class="price" data-size="18"><data class="price__amount" value="29.00">$29.00</data> <span class="price__period">per month</span><span class="price__note">Test mode</span></div>',
      webComponentHtml: '<n-price size="18" amount="29" currency="USD" locale="en-US" period="per month" note="Test mode"></n-price>',
    },
    {
      id: "display", title: "display", previewLabel: "display", group: "Display", props: { display: "true" },
      html: '<div class="price" data-display><data class="price__amount" value="148.00">$148.00</data></div>',
      webComponentHtml: '<n-price display amount="148" currency="USD" locale="en-US"></n-price>',
    },
  ],
});

export class NPrice extends NanaosElement {
  static readonly tag = "n-price";

  /** The amount as a number; a string keeps what the attribute wrote. */
  @property() amount: string | number = "";
  /** ISO 4217 currency code. */
  @property() currency = "";
  @property({ reflect: true }) unit: PriceUnit = "major";
  /** BCP 47 locale; omitted reads the nearest lang, else the browser's. */
  @property() locale = "";
  /** A price formatted by the consumer, shown in place of the amount. */
  @property() value = "";
  @property() period = "";
  @property() note = "";
  /** Omitted follows the nearest size context, else the documented 16. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: PriceSize;
  /** Paints the amount two title steps larger. */
  @property({ type: Boolean, reflect: true }) display = false;

  // The text to show and the plain decimal amount for the data element.
  private formatted(): { text: string; value?: string } {
    if (this.value) return { text: this.value };
    const raw = String(this.amount ?? "").trim();
    const amount = Number(raw);
    if (!raw || !Number.isFinite(amount)) return { text: "" };
    const currency = String(this.currency ?? "").trim().toUpperCase();
    if (!currency) return { text: raw };
    const lang = this.locale || this.closest("[lang]")?.getAttribute("lang") || undefined;
    const format = (locale: string | undefined) => new Intl.NumberFormat(locale, { style: "currency", currency });
    try {
      let formatter: Intl.NumberFormat;
      try {
        formatter = format(lang);
      } catch (error) {
        // An unknown locale falls back to the browser's; an unknown currency throws again below.
        if (!(error instanceof RangeError) || !lang) throw error;
        formatter = format(undefined);
      }
      const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
      const unit = PRICE_UNITS.includes(this.unit) ? this.unit : (priceRecipe.defaults.unit as PriceUnit);
      const major = unit === "minor" ? amount / 10 ** digits : amount;
      return { text: formatter.format(major), value: major.toFixed(digits) };
    } catch {
      return { text: `${raw} ${currency}` };
    }
  }

  render() {
    const size = this.size != null && PRICE_SIZES.includes(this.size) ? this.size : undefined;
    const { text, value } = this.formatted();
    const amount = text ? html`<data class="price__amount" value=${ifDefined(value)}>${text}</data>` : nothing;
    // One space keeps the amount and the period two words of one line.
    const period = this.period ? html`${text ? " " : nothing}<span class="price__period">${this.period}</span>` : nothing;
    const note = this.note ? html`<span class="price__note">${this.note}</span>` : nothing;
    return html`<div class="price" data-size=${ifDefined(size)} ?data-display=${this.display}>${amount}${period}${note}</div>`;
  }
}
