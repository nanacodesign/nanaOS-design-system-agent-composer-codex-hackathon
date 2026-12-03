import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { formatDate, safeLocale, validateTemporal } from "../../capabilities/interaction/date-time.mjs";
import { validationLanguage } from "../../capabilities/interaction/validation-messages.mjs";
import { takesFocusAfterSubmission, watchSubmissions } from "../../capabilities/interaction/form-submission.mjs";
import { OwnedAriaReferences } from "../../capabilities/interaction/owned-aria-references";

// A filter form that works as a native form. The first Date Input holds an
// authored native date input and waits to hydrate (defer-hydration), so it
// shows what the page looks like before the script runs; the catalog page's
// Run the script button releases it (page-scripts.mjs). The second has no
// native markup. Filter and Reset each hold an authored native button and
// wait the same way, so the form submits and resets before the script. The
// build reads this top-level const string literal statically.
const DATE_INPUT_NATIVE_FORM = `<form class="date-input-demo-form" method="get" action="#filtered" data-date-input-demo="native-form"><n-date-input label="From" defer-hydration><input type="date" name="from" value="2026-11-01" aria-label="From"></n-date-input><n-date-input label="To" name="to" value="2026-11-30" required></n-date-input><n-button-group gap="8" label="Form actions"><n-button type="submit" size="14" defer-hydration><button type="submit">Filter</button></n-button><n-button type="reset" size="14" surface="outlined" defer-hydration><button type="reset">Reset</button></n-button><n-button type="button" size="14" surface="outlined" data-demo-upgrade><span class="button__label">Run the script</span></n-button></n-button-group></form>`;

const dateInputRecipe = defineRecipe({
  name: "Date Input",
  slug: "date-input",
  reconciliation: {
    signals: ["date-input", "date-field", "dateinput"],
  },
  tag: "n-date-input",
  version: "2.0.0",
  description: "Locale-aware date editing with selectable month display, optional date-order override, preserved drafts, canonical form values, and accessible validation.",
  summary: "Type or paste a date using the page locale. Choose a text or numeric month display and optionally override numeric date order. Invalid drafts stay editable; valid values use YYYY-MM-DD.",
  source: "src/components/date-input/date-input.recipe.ts",
  props: [
    { name: "value", type: "string", default: "", description: "Canonical YYYY-MM-DD date; empty means no value." },
    { name: "label", type: "string", default: "Date", description: "Accessible input name. Leave empty when an external Field supplies its label." },
    { name: "showLabel", type: "boolean", default: true, description: "Show the control label; false preserves a visually hidden accessible label." },
    { name: "description", type: "string", default: "", description: "Help text associated with the input." },
    { name: "name", type: "string", default: "", description: "FormData key for the validated canonical value. An authored native date input's own name is used when this is blank." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Shared Input typography and spacing size. An omitted size follows the nearest size context, else 16." },
    { name: "surface", type: ["outlined", "transparent"], default: "outlined", description: "outlined paints an independent control; transparent composes into a joined picker row." },
    { name: "placeholder", type: "string", default: "", description: "Optional input hint. It does not replace the label." },
    { name: "min", type: "string", default: "", description: "Inclusive minimum canonical date." },
    { name: "max", type: "string", default: "", description: "Inclusive maximum canonical date." },
    { name: "required", type: "boolean", default: false, playgroundControl: false, description: "Require a valid value before form submission." },
    { name: "disabled", type: "boolean", default: false, playgroundControl: false, description: "Disable editing and omit the submitted value." },
    { name: "readOnly", type: "boolean", default: false, playgroundControl: false, description: "Preserve focus and copying while preventing edits. It paints state-readonly-background and shows no caret or placeholder, as a read-only Input does." },
    { name: "invalid", type: "boolean", default: false, playgroundControl: false, description: "External validation state, including Field feedback." },
    { name: "errorMessage", type: "string", default: "", description: "External validation message, for example a date-range or time-zone error. Blocks native form submission." },
    { name: "monthDisplay", type: ["text", "numeric"], default: "text", description: "Display the month using its locale-aware text form or as a number. Numeric date order is controlled separately by dateOrder." },
    { name: "dateOrder", type: ["auto", "ymd", "dmy", "mdy"], default: "auto", description: "Display and parse numeric dates in the locale order, or override it with year-month-day, day-month-year, or month-day-year. Form values remain YYYY-MM-DD." },
    { name: "locale", type: "string", default: "auto", description: "Use the nearest lang attribute, then the browser locale. Set a BCP 47 locale to override automatic selection." },
  ],
  variants: { size: ["14", "16", "18"], surface: ["outlined", "transparent"], monthDisplay: ["text", "numeric"], dateOrder: ["auto", "ymd", "dmy", "mdy"] },
  defaults: { value: "", label: "Date", showLabel: "true", description: "", name: "", size: "16", surface: "outlined", monthDisplay: "text", dateOrder: "auto", locale: "auto" },
  sizeRelations: {
    axis: "size", anchor: "textTypography",
    relations: {
      textTypography: { kind: "typography-style", family: "label", progression: "strict", values: { "14": "label-14-style-400", "16": "label-16-style-400", "18": "label-18-style-400" } },
      labelControlGap: {
        kind: "semantic-token", family: "spacing", progression: "nondecreasing",
        values: { "14": "--spacing-14", "16": "--spacing-14", "18": "--spacing-14" },
        note: "The default visible label or label-and-description block sits spacing-14 above the control at every public size; shared Input row rhythm and error feedback remain size-dependent.",
      },
    },
    invariants: { activationTarget: "--target-size-32" },
    context: {
      participates: true,
      fallback: "16",
      governs: "the date input: the shared Input label, description, control frame and text",
      // The inner .input copy is already a boundary through Input's .input marker.
      markers: ['.date-input[data-size="{size}"]'],
    },
  },
  previewCss: `
.date-input-demo-form {
  display: grid;
  gap: var(--spacing-24);
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
}
  `,
  slots: [
    {
      name: "default",
      description: "Optional authored native date input (an input element of type date, with a name, a YYYY-MM-DD value and an aria-label) as the host's child. Before the script runs, and without it, that input is the control: it shows, submits its YYYY-MM-DD value, resets and validates as any native date input. Once the host renders, it is kept in place as the hidden carrier of the canonical value, and its name, value, min, max, required and disabled state become the Date Input's.",
      className: "",
      element: "input",
    },
  ],
  tokens: {},
  states: ["hover", "focus-visible", "invalid", "disabled", "read-only"],
  capabilities: { interaction: { nativeControl: "input", keyboard: ["Tab", "Enter"], event: "date-change", stateSync: ["value", "aria-invalid", "aria-describedby", "required", "disabled"] } },
  accessibility: {
    requiresFocusVisible: true, minTargetSize: "{target-size.semantic.32}",
    ariaRequirements: ["A native text input preserves typing, selection, paste and IME.", "Labels and descriptions are associated without overwriting Field references.", "Validation uses native custom validity, aria-invalid and a persistent polite error message.", "The hidden canonical value is never a focus target. Invalid drafts block submission and cannot submit a stale value."],
  },
  constraints: [
    "The shared Input anatomy keeps the default visible label or label-and-description block spacing-14 above the control at size 14/16/18. Label-to-description spacing keeps 10/12/14, and error feedback keeps its separate 6/8/10 cadence.",
    "The shared Input anatomy paints the Surface field candidate on the enabled interior and a semantic disabled fill; surface=transparent stays transparent.","This is an input component, not a popup or calendar.", "Validation words (a required date, an invalid draft, min and max) are the Date Input's own, in the page's language: the locale prop when it is set, else the nearest lang attribute, else English. A language with no words here reads the English words, marked with their lang. errorMessage, the product's own words, wins.", "Components consume semantic tokens only.", "surface=transparent is for a named joined group whose parent supplies a visible keyboard focus indicator.", "Blank optional values submit an empty string; disabled controls do not submit.",
    "Form participation is native controls inside the host: the visible text input carries constraint validation (required, an invalid draft, min and max block the form's submission) and a hidden input carries the canonical YYYY-MM-DD value under name; a form reset returns the field to the value it started with.",
    "An authored native date input (an input element of type date) as the host's child is the control from the first paint: without script, or before it runs, it is a working native date input in the field's frame at the host's size, with the host's label attribute shown as text above it where the rendered label will stand, so nothing moves on upgrade (that text is not the control's name: the authored input carries an aria-label with the same words), and it submits the same YYYY-MM-DD value the component does. On upgrade it is kept in place and becomes the hidden carrier of the canonical value (its type turns to hidden); the host's own value, name, min and max win over the input's when both are set."],
  events: [
    { name: "date-input", detail: "{ value: string; draft: string; valid: boolean }", description: "Draft changes, including incomplete and invalid input. Does not imply a committed value." },
    { name: "date-change", detail: "{ value: string }", description: "A valid value is committed by Enter or blur." },
  ],
  examples: [
    { id: "default", title: "Default", group: "Input", props: { value: "2026-07-20" }, html: '<label class="input-label">Date<input class="input" type="text" value="20 July 2026"></label>', webComponentHtml: '<n-date-input value="2026-07-20"></n-date-input>' },
    { id: "field", title: "Field-owned label", group: "Composition", props: { value: "2026-07-20" }, html: '<label class="input-label">Start date<input class="input" type="text" value="20 July 2026"></label>', webComponentHtml: '<n-field label="Start date" description="Type a date or paste one."><n-date-input label="" name="start-date" value="2026-07-20"></n-date-input></n-field>' },
    { id: "compact", title: "Size 14", group: "Size", props: { size: "14", value: "2026-07-20" }, html: '<input class="input" data-size="14" aria-label="Date" value="2026-07-20">', webComponentHtml: '<n-date-input size="14" value="2026-07-20"></n-date-input>' },
    { id: "large", title: "Size 18", group: "Size", props: { size: "18", value: "2026-07-20" }, html: '<input class="input" data-size="18" aria-label="Date" value="2026-07-20">', webComponentHtml: '<n-date-input size="18" value="2026-07-20"></n-date-input>' },
    { id: "disabled", title: "Disabled", group: "State", props: { disabled: "true", value: "2026-07-20" }, html: '<input class="input" aria-label="Date" disabled value="2026-07-20">', webComponentHtml: '<n-date-input disabled value="2026-07-20"></n-date-input>' },
    { id: "readonly", title: "Read only", group: "State", props: { readOnly: "true", value: "2026-07-20" }, html: '<input class="input" aria-label="Date" readonly value="2026-07-20">', webComponentHtml: '<n-date-input read-only value="2026-07-20"></n-date-input>' },
    { id: "invalid", title: "Invalid value", group: "Status", props: { invalid: "true", value: "2026-07-20" }, html: '<input class="input" aria-label="Date" aria-invalid="true" value="2026-07-20">', webComponentHtml: '<n-field label="Date" error="Check this date."><n-date-input label="" value="2026-07-20"></n-date-input></n-field>' },
    { id: "native-form", title: "In a native form: an authored native date input", group: "Form", previewCustomElement: true, props: { name: "from", value: "2026-11-01" }, html: DATE_INPUT_NATIVE_FORM, webComponentHtml: DATE_INPUT_NATIVE_FORM },
    { id: "joined", title: "Joined surface", group: "Surface", props: { surface: "transparent", value: "2026-07-20" }, html: '<input class="input" aria-label="Date" value="2026-07-20">', webComponentHtml: '<n-date-input surface="transparent" value="2026-07-20"></n-date-input>' },
  ],
});

let instanceCount = 0;
export class NDateInput extends NanaosElement {
  static readonly tag = "n-date-input";

  // The value watcher stays synchronous (see syncValue), so value is an accessor.
  @property({ reflect: true })
  get value(): string { return this.currentValue; }
  set value(next: string) {
    const previous = this.currentValue;
    this.currentValue = next;
    if (this.hasUpdated && next !== previous) this.syncValue();
  }
  @property() label = "Date";
  @property({ type: Boolean, attribute: "show-label" }) showLabel = true;
  @property() description = "";
  @property() name = "";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property({ reflect: true }) surface: "outlined" | "transparent" = "outlined";
  @property() placeholder = "";
  @property() min = "";
  @property() max = "";
  @property({ type: Boolean }) required = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, attribute: "read-only" }) readOnly = false;
  @property({ type: Boolean }) invalid = false;
  @property({ attribute: "error-message" }) errorMessage = "";
  @property({ attribute: "month-display" }) monthDisplay: "text" | "numeric" = "text";
  @property({ attribute: "date-order" }) dateOrder: "auto" | "ymd" | "dmy" | "mdy" = "auto";
  @property() locale = "auto";
  @state() draft = "";
  @state() touched = false;
  @state() fieldErrorOwned = false;
  private currentValue = "";
  private baseId = "date-input-" + ++instanceCount;
  private input: HTMLInputElement | null = null;
  private form: HTMLFormElement | null = null;
  private initialValue = "";
  private focused = false;
  private edited = false;
  private validationRequested = false;
  private feedbackObserver: MutationObserver | null = null;
  private lastRenderedDisplay = "";
  private aria = new OwnedAriaReferences();
  // A native date input the author wrote inside the host: the control before
  // the script runs, then the hidden carrier of the canonical value.
  private authoredInput: HTMLInputElement | null = null;
  constructor() {
    super();
    // Reflect the initial value on the host, as the former reflected field did.
    this.requestUpdate("value", undefined);
  }
  private effectiveLocale(): string { return safeLocale(this.locale, this.host); }
  private display(value: string): string { return formatDate(value, { monthDisplay: this.monthDisplay, dateOrder: this.dateOrder, locale: this.effectiveLocale() }); }
  private result() { return validateTemporal("date", this.draft, { required: this.required, min: this.min, max: this.max, monthDisplay: this.monthDisplay, dateOrder: this.dateOrder, locale: this.effectiveLocale(), language: validationLanguage(this.host, this.locale) }); }
  private fieldOwnsError(): boolean { return this.fieldErrorOwned; }
  private validationMessage(message: string): string { return this.errorMessage || message; }
  // The field prints its own words under itself, so the browser's bubble is
  // cancelled. That also cancels the browser's move to the field: after a
  // submission the person made, the first failing field takes the focus here.
  private handleInvalid = (event: Event): void => {
    this.validationRequested = true;
    this.touched = true;
    event.preventDefault();
    if (takesFocusAfterSubmission(this.input)) this.input?.focus();
  };
  override connectedCallback() {
    super.connectedCallback();
    watchSubmissions(this.ownerDocument);
    this.fieldErrorOwned = this.host.hasAttribute("data-field-error-owned");
    this.feedbackObserver?.disconnect();
    this.feedbackObserver = new MutationObserver(() => { this.fieldErrorOwned = this.host.hasAttribute("data-field-error-owned"); });
    this.feedbackObserver.observe(this.host, { attributes: true, attributeFilter: ["data-field-error-owned"] });
    if (this.hasUpdated) this.requestUpdate();
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.hasUpdated) {
      const authored = this.authoredSlot().find((node): node is HTMLInputElement => node instanceof HTMLInputElement && (node.type === "date" || node.type === "hidden")) ?? null;
      this.authoredInput = authored;
      let authoredDefault: string | null = null;
      if (authored) {
        // Its state becomes the Date Input's, unless the host says otherwise.
        if (!this.name && authored.name) this.name = authored.name;
        if (!this.currentValue && !this.host.hasAttribute("value")) this.currentValue = authored.value;
        if (!this.min && authored.min) this.min = authored.min;
        if (!this.max && authored.max) this.max = authored.max;
        if (authored.required) this.required = true;
        if (authored.disabled) this.disabled = true;
        // Upgraded in place: the visible text input is the interface now, and
        // this input only carries the value. A hidden input takes no part in
        // validation, so the constraints move to the text input.
        const value = authored.value;
        // What a native reset returns to: the value the author wrote, not a
        // date the person picked before the script ran.
        authoredDefault = this.host.hasAttribute("value") ? null : authored.defaultValue;
        authored.type = "hidden";
        authored.value = value;
        for (const name of ["required", "min", "max", "aria-label", "id"]) authored.removeAttribute(name);
      }
      this.initialValue = authoredDefault ?? this.value; this.draft = this.display(this.value); this.lastRenderedDisplay = this.draft;
    }
    else if (changed.has("monthDisplay") || changed.has("dateOrder") || changed.has("locale")) this.syncDisplay();
  }
  private syncValue() {
    this.draft = this.display(this.value);
    this.lastRenderedDisplay = this.draft;
    // Pickers publish their change immediately after assigning value.
    // Native validity and FormData must describe that value in the same turn.
    const result = this.result();
    if (this.input) this.input.value = this.draft;
    this.input?.setCustomValidity(this.validationMessage(result.message));
    this.syncFormValue(result.value, result.valid);
  }
  private syncDisplay() {
    if (this.focused) return;
    if (this.draft === this.lastRenderedDisplay) {
      this.draft = this.display(this.value);
      this.lastRenderedDisplay = this.draft;
      return;
    }
    const result = this.result();
    if (result.valid) { this.draft = this.display(result.value); this.lastRenderedDisplay = this.draft; }
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    const result = this.result();
    const error = !this.fieldOwnsError() && (this.touched && !result.valid || Boolean(this.errorMessage));
    this.aria.sync(this.input, {
      "aria-labelledby": this.label.trim() ? [this.baseId + "-label"] : [],
      "aria-describedby": [this.description && this.baseId + "-help", error && this.baseId + "-error"].filter(Boolean) as string[],
    });
    this.input?.setCustomValidity(this.validationMessage(result.message));
    // An authored carrier is not bound by the template: it follows here.
    const carrier = this.authoredInput;
    if (carrier) {
      if (carrier.name !== this.name) carrier.name = this.name;
      if (carrier.disabled !== this.disabled) carrier.disabled = this.disabled;
      const value = result.valid && !this.errorMessage ? result.value : "";
      if (carrier.value !== value) carrier.value = value;
    }
    const form = this.input?.form ?? null;
    if (form !== this.form) {
      this.form?.removeEventListener("reset", this.reset);
      this.form = form;
      this.form?.addEventListener("reset", this.reset);
    }
  }
  // The form is forgotten with its listener, so a host that is moved (a
  // framework reparenting it, a list reordering) listens for reset again on
  // the render connectedCallback asks for.
  override disconnectedCallback() { super.disconnectedCallback(); this.feedbackObserver?.disconnect(); this.form?.removeEventListener("reset", this.reset); this.form = null; }
  // After the native reset, as Input does: a microtask would run between the
  // reset event and the reset itself when a person presses the reset button,
  // and the native reset would then empty the text this handler just wrote.
  private reset = (event: Event) => { setTimeout(() => { if (!event.defaultPrevented && this.host.isConnected) { this.edited = false; this.validationRequested = false; this.touched = false; this.value = this.initialValue; this.draft = this.display(this.initialValue); this.lastRenderedDisplay = this.draft;
    // The native reset emptied the visible text input, which has no default of
    // its own. When the value never left its start nothing above changed, so
    // ask for the render that writes the text back.
    this.requestUpdate(); } }, 0); };
  async focusInput() { this.input?.focus(); }
  async checkValidity(): Promise<boolean> { return this.input?.checkValidity() ?? this.result().valid; }
  private commit = () => {
    if (this.disabled || this.readOnly) return;
    this.touched = this.validationRequested || (this.edited && Boolean(this.draft.trim()));
    const result = this.result();
    if (!result.valid || this.errorMessage) return;
    this.value = result.value;
    this.draft = this.display(result.value);
    this.lastRenderedDisplay = this.draft;
    this.syncFormValue(result.value, result.valid);
    this.emit("date-change", { value: result.value });
  };
  private syncFormValue(value: string, valid: boolean) {
    const hidden = this.host.querySelector<HTMLInputElement>('input[type="hidden"]');
    if (hidden) hidden.value = valid && !this.errorMessage ? value : "";
  }
  render() {
    const result = this.result(), error = this.touched && !result.valid;
    const showError = !this.fieldOwnsError() && (error || Boolean(this.errorMessage));
    const invalid = this.invalid || error || this.errorMessage;
    // An omitted size writes no marker: the shared Input roots read --size-context, else 16.
    const size = this.size == null ? undefined : this.size === "14" || this.size === "18" ? this.size : "16";
    return html`<div class="date-input input-field temporal-input" data-container-surface=${this.surface} data-size=${ifDefined(size)}>${this.label.trim() ? html`<label id=${this.baseId + "-label"} for=${this.baseId} class=${"input-label" + (this.showLabel ? "" : " input-label--visually-hidden")}>${this.label}</label>` : nothing}${this.description ? html`<p class="input-description" id=${this.baseId + "-help"}>${this.description}</p>` : nothing}<input ${ref((el?: Element) => { this.input = (el as HTMLInputElement | undefined) ?? null; })} id=${this.baseId} class="input temporal-input__control" type="text" data-size=${ifDefined(size)} .value=${live(this.draft)} placeholder=${this.placeholder || this.display("2026-07-20")} ?disabled=${this.disabled} ?readonly=${this.readOnly} ?required=${this.required} autocomplete="off" spellcheck="false" aria-invalid=${ifDefined(invalid ? "true" : undefined)} data-invalid=${ifDefined(invalid ? "" : undefined)} @focus=${() => { this.focused = true; }} @input=${(event: Event) => { this.edited = true; this.draft = (event.target as HTMLInputElement).value; this.touched = this.validationRequested || this.touched && Boolean(this.draft.trim()); const next = this.result(); this.input?.setCustomValidity(this.validationMessage(next.message)); this.syncFormValue(next.value, next.valid); this.emit("date-input", { value: next.value, draft: this.draft, valid: next.valid }); }} @blur=${() => { this.focused = false; this.commit(); }} @invalid=${this.handleInvalid} @keydown=${(event: KeyboardEvent) => { if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); this.commit(); } }}>${this.authoredInput ? this.slotted() : html`<input type="hidden" name=${ifDefined(this.name || undefined)} .value=${live(result.valid && !this.errorMessage ? result.value : "")} ?disabled=${this.disabled}>`}<p class="temporal-input__error" id=${this.baseId + "-error"} aria-live="polite" lang=${ifDefined(showError && !this.errorMessage && result.messageLang ? result.messageLang : undefined)} ?hidden=${!showError}>${showError ? this.errorMessage || result.message : ""}</p></div>`;
  }
}
