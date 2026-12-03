import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { formatTime, validateTemporal } from "../../capabilities/interaction/date-time.mjs";
import { validationLanguage } from "../../capabilities/interaction/validation-messages.mjs";
import { takesFocusAfterSubmission, watchSubmissions } from "../../capabilities/interaction/form-submission.mjs";
import { OwnedAriaReferences } from "../../capabilities/interaction/owned-aria-references";

// A native form: Filter prints what it submits, Reset returns both fields to
// the times they started with, text and submitted value together.
const TIME_INPUT_FORM = `<form class="time-input-demo-form" method="get" action="#filtered" data-time-input-demo="native-form"><n-time-input label="Start" name="start" value="09:00"></n-time-input><n-time-input label="End" name="end" value="17:30" required></n-time-input><n-button-group gap="8" label="Form actions"><n-button type="submit" size="14"><button type="submit">Filter</button></n-button><n-button type="reset" size="14" surface="outlined"><button type="reset">Reset</button></n-button></n-button-group></form>`;

const timeInputRecipe = defineRecipe({
  name: "Time Input",
  slug: "time-input",
  reconciliation: {
    signals: ["time-input", "time-field", "timeinput"],
  },
  tag: "n-time-input",
  version: "2.0.0",
  description: "Editable time with preserved drafts, canonical form values, and accessible validation.",
  summary: "Type or paste a time. Invalid drafts stay editable; valid values use a stable HH:mm format. Works alone or inside Field.",
  source: "src/components/time-input/time-input.recipe.ts",
  props: [
    { name: "value", type: "string", default: "", description: "Canonical HH:mm wall-clock time; empty means no value." },
    { name: "label", type: "string", default: "Time", description: "Accessible input name. Leave empty when an external Field supplies its label." },
    { name: "showLabel", type: "boolean", default: true, description: "Show the control label; false preserves a visually hidden accessible label." },
    { name: "description", type: "string", default: "", description: "Help text associated with the input." },
    { name: "name", type: "string", default: "", description: "FormData key for the validated canonical value." },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Shared Input typography and spacing size. An omitted size follows the nearest size context, else 16." },
    { name: "surface", type: ["outlined", "transparent"], default: "outlined", description: "outlined paints an independent control; transparent composes into a joined picker row." },
    { name: "placeholder", type: "string", default: "", description: "Optional input hint. It does not replace the label." },
    { name: "min", type: "string", default: "", description: "Inclusive minimum canonical time." },
    { name: "max", type: "string", default: "", description: "Inclusive maximum canonical time." },
    { name: "required", type: "boolean", default: false, description: "Require a valid value before form submission." },
    { name: "disabled", type: "boolean", default: false, description: "Disable editing and omit the submitted value." },
    { name: "readOnly", type: "boolean", default: false, description: "Preserve focus and copying while preventing edits. It paints state-readonly-background and shows no caret or placeholder, as a read-only Input does." },
    { name: "invalid", type: "boolean", default: false, description: "External validation state, including Field feedback." },
    { name: "errorMessage", type: "string", default: "", description: "External validation message, for example a date-range or time-zone error. Blocks native form submission." },
    { name: "hourCycle", type: ["12", "24"], default: "12", description: "Display time using AM/PM or a 24-hour clock. Both input formats are accepted." },
    { name: "minuteStep", type: "number", default: 1, description: "Allowed minute increment, independent of a picker's suggestion interval." },
  ],
  variants: { size: ["14", "16", "18"], surface: ["outlined", "transparent"], hourCycle: ["12", "24"] },
  playgroundReadOnlyValue: "09:00",
  defaults: { value: "", label: "Time", showLabel: "true", description: "", name: "", size: "16", surface: "outlined", hourCycle: "12", minuteStep: "1" },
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
      governs: "the time input: the shared Input label, description, control frame and text",
      // The inner .input copy is already a boundary through Input's .input marker.
      markers: ['.time-input[data-size="{size}"]'],
    },
  },
  previewCss: `
.time-input-demo-form {
  display: grid;
  gap: var(--spacing-24);
  inline-size: var(--container-320);
  max-inline-size: var(--container-full);
}
  `,
  slots: [],
  tokens: {},
  states: ["hover", "focus-visible", "invalid", "disabled", "read-only"],
  capabilities: { interaction: { nativeControl: "input", keyboard: ["Tab", "Enter"], event: "time-change", stateSync: ["value", "aria-invalid", "aria-describedby", "required", "disabled"] } },
  accessibility: {
    requiresFocusVisible: true, minTargetSize: "{target-size.semantic.32}",
    ariaRequirements: ["A native text input preserves typing, selection, paste and IME.", "Labels and descriptions are associated without overwriting Field references.", "Validation uses native custom validity, aria-invalid and a persistent polite error message.", "The hidden canonical value is never a focus target. Invalid drafts block submission and cannot submit a stale value."],
  },
  constraints: [
    "The shared Input anatomy keeps the default visible label or label-and-description block spacing-14 above the control at size 14/16/18. Label-to-description spacing keeps 10/12/14, and error feedback keeps its separate 6/8/10 cadence.",
    "The shared Input anatomy paints the Surface field candidate on the enabled interior and a semantic disabled fill; surface=transparent stays transparent.","This is an input component, not a popup or calendar.", "Validation words (a required time, an invalid draft, min, max and the minute step) are the Time Input's own, in the page's language: the nearest lang attribute, else English. A language with no words here reads the English words, marked with their lang. errorMessage, the product's own words, wins.", "Components consume semantic tokens only.", "surface=transparent is for a named joined group whose parent supplies a visible keyboard focus indicator.", "Blank optional values submit an empty string; disabled controls do not submit.",
    "Form participation is native controls inside the host: the visible text input carries constraint validation (required, an invalid draft, min and max block the form's submission) and a hidden input carries the canonical HH:mm value under name; a form reset returns the field to the value it started with, text and submitted value together."],
  events: [
    { name: "time-input", detail: "{ value: string; draft: string; valid: boolean }", description: "Draft changes, including incomplete and invalid input. Does not imply a committed value." },
    { name: "time-change", detail: "{ value: string }", description: "A valid value is committed by Enter or blur." },
  ],
  examples: [
    { id: "default", title: "Default", group: "Input", props: { value: "09:00" }, html: '<label class="input-label">Time<input class="input" type="text" value="9:00 AM"></label>', webComponentHtml: '<n-time-input value="09:00"></n-time-input>' },
    { id: "field", title: "Field-owned label", group: "Composition", props: { value: "09:00" }, html: '<label class="input-label">Start time<input class="input" type="text" value="9:00 AM"></label>', webComponentHtml: '<n-field label="Start time" description="Type a time or paste one."><n-time-input label="" name="start-time" value="09:00"></n-time-input></n-field>' },
    { id: "compact", title: "Size 14", group: "Size", props: { size: "14", value: "09:00" }, html: '<input class="input" data-size="14" aria-label="Time" value="09:00">', webComponentHtml: '<n-time-input size="14" value="09:00"></n-time-input>' },
    { id: "large", title: "Size 18", group: "Size", props: { size: "18", value: "09:00" }, html: '<input class="input" data-size="18" aria-label="Time" value="09:00">', webComponentHtml: '<n-time-input size="18" value="09:00"></n-time-input>' },
    { id: "disabled", title: "Disabled", group: "State", props: { disabled: "true", value: "09:00" }, html: '<input class="input" aria-label="Time" disabled value="09:00">', webComponentHtml: '<n-time-input disabled value="09:00"></n-time-input>' },
    { id: "readonly", title: "Read only", group: "State", props: { readOnly: "true", value: "09:00" }, html: '<input class="input" aria-label="Time" readonly value="09:00">', webComponentHtml: '<n-time-input read-only value="09:00"></n-time-input>' },
    { id: "invalid", title: "Invalid value", group: "Status", props: { invalid: "true", value: "09:00" }, html: '<input class="input" aria-label="Time" aria-invalid="true" value="09:00">', webComponentHtml: '<n-field label="Time" error="Check this time."><n-time-input label="" value="09:00"></n-time-input></n-field>' },
    { id: "native-form", title: "In a native form: submit and reset", group: "Form", previewCustomElement: true, props: { name: "start", value: "09:00" }, html: TIME_INPUT_FORM, webComponentHtml: TIME_INPUT_FORM },
    { id: "joined", title: "Joined surface", group: "Surface", props: { surface: "transparent", value: "09:00" }, html: '<input class="input" aria-label="Time" value="09:00">', webComponentHtml: '<n-time-input surface="transparent" value="09:00"></n-time-input>' },
  ],
});

let instanceCount = 0;
export class NTimeInput extends NanaosElement {
  static readonly tag = "n-time-input";

  // The value watcher stays synchronous (see syncValue), so value is an accessor.
  @property({ reflect: true })
  get value(): string { return this.currentValue; }
  set value(next: string) {
    const previous = this.currentValue;
    this.currentValue = next;
    if (this.hasUpdated && next !== previous) this.syncValue();
  }
  @property() label = "Time";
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
  @property({ attribute: "hour-cycle" }) hourCycle: "12" | "24" = "12";
  @property({ type: Number, attribute: "minute-step" }) minuteStep = 1;
  @state() draft = "";
  @state() touched = false;
  @state() fieldErrorOwned = false;
  private currentValue = "";
  private baseId = "time-input-" + ++instanceCount;
  private input: HTMLInputElement | null = null;
  private form: HTMLFormElement | null = null;
  private initialValue = "";
  private focused = false;
  private edited = false;
  private validationRequested = false;
  private feedbackObserver: MutationObserver | null = null;
  private aria = new OwnedAriaReferences();
  constructor() {
    super();
    // Reflect the initial value on the host, as the former reflected field did.
    this.requestUpdate("value", undefined);
  }
  private display(value: string): string { return formatTime(value, this.hourCycle); }
  private result() { return validateTemporal("time", this.draft, { required: this.required, min: this.min, max: this.max, minuteStep: this.minuteStep, language: validationLanguage(this.host) }); }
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
    if (!this.hasUpdated) { this.initialValue = this.value; this.draft = this.display(this.value); }
    else if (changed.has("hourCycle")) this.syncFormat();
  }
  private syncValue() {
    this.draft = this.display(this.value);
    // Pickers publish their change immediately after assigning value.
    // Native validity and FormData must describe that value in the same turn.
    const result = this.result();
    if (this.input) this.input.value = this.draft;
    this.input?.setCustomValidity(this.validationMessage(result.message));
    this.syncFormValue(result.value, result.valid);
  }
  private syncFormat() { if (!this.focused && this.result().valid) this.draft = this.display(this.result().value); }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    const result = this.result();
    const error = !this.fieldOwnsError() && (this.touched && !result.valid || Boolean(this.errorMessage));
    this.aria.sync(this.input, {
      "aria-labelledby": this.label.trim() ? [this.baseId + "-label"] : [],
      "aria-describedby": [this.description && this.baseId + "-help", error && this.baseId + "-error"].filter(Boolean) as string[],
    });
    this.input?.setCustomValidity(this.validationMessage(result.message));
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
  // After the native reset, as Input and Date Input do: a microtask would run
  // between the reset event and the reset itself when a person presses the
  // reset button, and the native reset would then empty the text this handler
  // just wrote.
  private reset = (event: Event) => { setTimeout(() => { if (!event.defaultPrevented && this.host.isConnected) { this.edited = false; this.validationRequested = false; this.touched = false; this.value = this.initialValue; this.draft = this.display(this.initialValue);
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
    this.syncFormValue(result.value, result.valid);
    this.emit("time-change", { value: result.value });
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
    return html`<div class="time-input input-field temporal-input" data-container-surface=${this.surface} data-size=${ifDefined(size)}>${this.label.trim() ? html`<label id=${this.baseId + "-label"} for=${this.baseId} class=${"input-label" + (this.showLabel ? "" : " input-label--visually-hidden")}>${this.label}</label>` : nothing}${this.description ? html`<p class="input-description" id=${this.baseId + "-help"}>${this.description}</p>` : nothing}<input ${ref((el?: Element) => { this.input = (el as HTMLInputElement | undefined) ?? null; })} id=${this.baseId} class="input temporal-input__control" type="text" data-size=${ifDefined(size)} .value=${live(this.draft)} placeholder=${this.placeholder || "9:00 AM"} ?disabled=${this.disabled} ?readonly=${this.readOnly} ?required=${this.required} autocomplete="off" spellcheck="false" aria-invalid=${ifDefined(invalid ? "true" : undefined)} data-invalid=${ifDefined(invalid ? "" : undefined)} @focus=${() => { this.focused = true; }} @input=${(event: Event) => { this.edited = true; this.draft = (event.target as HTMLInputElement).value; this.touched = this.validationRequested || this.touched && Boolean(this.draft.trim()); const next = this.result(); this.input?.setCustomValidity(this.validationMessage(next.message)); this.syncFormValue(next.value, next.valid); this.emit("time-input", { value: next.value, draft: this.draft, valid: next.valid }); }} @blur=${() => { this.focused = false; this.commit(); }} @invalid=${this.handleInvalid} @keydown=${(event: KeyboardEvent) => { if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); this.commit(); } }}><input type="hidden" name=${ifDefined(this.name || undefined)} .value=${live(result.valid && !this.errorMessage ? result.value : "")} ?disabled=${this.disabled}><p class="temporal-input__error" id=${this.baseId + "-error"} aria-live="polite" lang=${ifDefined(showError && !this.errorMessage && result.messageLang ? result.messageLang : undefined)} ?hidden=${!showError}>${showError ? this.errorMessage || result.message : ""}</p></div>`;
  }
}
