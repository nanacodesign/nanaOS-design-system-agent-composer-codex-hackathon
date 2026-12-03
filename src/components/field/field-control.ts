/** Associates Field metadata with an existing light-DOM control without owning its value. */
export interface FieldControlOptions {
  controlContainer: HTMLElement | null;
  label: HTMLLabelElement | null;
  description: HTMLElement | null;
  error: HTMLElement | null;
  controlId: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

type OwnedAttribute = { previous: string | null; applied: string };
type OwnedBoolean = { previous: boolean; applied: boolean };
type BooleanControl = HTMLElement & Record<string, unknown>;

const CONTROL_SELECTOR = [
  'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
  "select", "textarea", '[role="combobox"]', '[role="switch"]',
  '[role="checkbox"]', '[role="radiogroup"]', '[role="slider"]',
  // A Toggle Group is a named group like a radiogroup: Field names it through
  // aria-labelledby and its own `label` stays blank. The class scope keeps
  // Playground configuration regions (also role=group) out of the association.
  '.toggle-group[role="group"]',
  // A Date Picker's visible trigger: the Field label leads its name and the
  // Field description and error describe it.
  "n-button[data-date-picker-trigger] > button",
].join(",");
const CONTROL_HOST_SELECTOR = "n-date-input,n-time-input,n-input,n-textarea,n-select,n-checkbox,n-radio-group,n-radio,n-switch,n-combobox,n-slider,n-toggle-group";
// Where a control inside the Field is not the Field's. In a text being
// written (a textbox, or a region an engine edits) a role such as checkbox is
// the text's content: a to-do item an editor writes. In a popup the Field
// holds (a dialog, a menu, a listbox) a control is the popup's own, named by
// the popup: the Rich Text Editor's link editor holds an Input.
const NOT_FIELD_CONTROL_SCOPE = '[role="textbox"], [contenteditable]:not([contenteditable="false"]), [role="dialog"], [role="menu"], [role="listbox"]';
// Native label association applies only to labelable elements. A group such as
// a radiogroup is named through aria-labelledby alone.
const LABELABLE_SELECTOR = "input,select,textarea,button,meter,output,progress";
const TEXT_CONTROL_SELECTOR = [
  'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"])',
  "select", "textarea", '[role="combobox"]',
].join(",");
export class FieldControlAssociation {
  private control: HTMLElement | null = null;
  private attributes = new Map<HTMLElement, Map<string, OwnedAttribute>>();
  private booleans = new Map<HTMLElement, Map<string, OwnedBoolean>>();
  private tokenReferences = new Map<string, string[]>();
  private controlContainer: HTMLElement | null = null;

  constructor(private host: HTMLElement) {}

  sync(options: FieldControlOptions): void {
    const field = options.controlContainer?.closest(".field") ?? null;
    const control = Array.from(options.controlContainer?.querySelectorAll<HTMLElement>(CONTROL_SELECTOR) ?? [])
      .find((candidate) => candidate.closest("n-field") === this.host && candidate.closest(".field") === field && !this.outOfReach(candidate)) ?? null;
    if (control !== this.control || options.controlContainer !== this.controlContainer) {
      this.release();
      this.control = control;
      this.controlContainer = options.controlContainer;
    }
    if (this.controlContainer) {
      this.attribute(this.controlContainer, "data-field-control", control
        ? control.matches(TEXT_CONTROL_SELECTOR) ? "text" : "choice"
        : "none");
    }
    if (!control) {
      options.label?.removeAttribute("for");
      return;
    }

    if (!control.id) this.attribute(control, "id", options.controlId);
    if (options.label) {
      if (control.matches(LABELABLE_SELECTOR)) options.label.htmlFor = control.id;
      else options.label.removeAttribute("for");
    }
    // A command trigger keeps its own text (the chosen date) in its name after
    // the Field label; ARIA gives a button no required or invalid state.
    const trigger = control.matches("button");
    this.tokens("aria-labelledby", options.label ? [options.label.id, ...(trigger ? [control.id] : [])] : []);
    this.tokens("aria-describedby", [options.description?.id, options.error?.id].filter((id): id is string => Boolean(id)));

    // Custom controls retain their own event/value logic and visual state. Set
    // only existing public booleans, then also cover the actual accessible node.
    const controlHost = control.closest<HTMLElement>(CONTROL_HOST_SELECTOR);
    if (controlHost && controlHost.closest("n-field") === this.host) {
      // A visible Field error is the message owner. Controls can retain their
      // native validity while omitting duplicate local feedback. Set this
      // before invalid so a control's next render observes the same ownership.
      this.attribute(controlHost, "data-field-error-owned", options.error ? "" : null);
      this.boolean(controlHost, "disabled", options.disabled);
      this.boolean(controlHost, "required", options.required);
      this.boolean(controlHost, "invalid", options.invalid);
    }
    this.boolean(control, "disabled", options.disabled);
    this.boolean(control, "required", options.required);
    this.attribute(control, "aria-invalid", options.invalid && !trigger ? "true" : null);
    this.attribute(control, "aria-required", options.required && !trigger ? "true" : null);
    this.attribute(control, "aria-disabled", options.disabled ? "true" : null);
    this.attribute(control, "data-invalid", options.invalid ? "" : null);
    this.attribute(control, "data-required", options.required ? "" : null);
    this.attribute(control, "data-disabled", options.disabled ? "" : null);
    if (this.controlContainer) {
      // A group host such as n-toggle-group reflects `disabled` on itself, not
      // on the role=group element Field associates with.
      this.attribute(this.controlContainer, "data-field-control-disabled", options.disabled
        || control.matches(':disabled,[disabled],[data-disabled],[aria-disabled="true"]')
        || Boolean(controlHost?.matches('[disabled],[data-disabled],[aria-disabled="true"]')) ? "" : null);
    }
  }

  // A candidate inside text or inside a popup of this Field belongs there.
  private outOfReach(candidate: HTMLElement): boolean {
    const scope = candidate.parentElement?.closest(NOT_FIELD_CONTROL_SCOPE);
    return Boolean(scope && this.host.contains(scope));
  }

  release(): void {
    for (const name of this.tokenReferences.keys()) this.tokens(name, []);
    for (const [element, names] of this.attributes) {
      for (const name of names.keys()) this.attribute(element, name, null);
    }
    for (const [element, names] of this.booleans) {
      for (const name of names.keys()) this.boolean(element, name, false);
    }
    this.attributes.clear();
    this.booleans.clear();
    this.tokenReferences.clear();
    this.controlContainer = null;
    this.control = null;
  }

  private tokens(name: string, next: string[]): void {
    if (!this.control) return;
    const current = this.control.getAttribute(name)?.split(/\s+/).filter(Boolean) ?? [];
    const previous = this.tokenReferences.get(name) ?? [];
    const retained = current.filter((token) => !previous.includes(token));
    const added = next.filter((token) => !retained.includes(token));
    // The Field label is the question, so it leads the control's own name;
    // Field help follows the control's own help (see OwnedAriaReferences).
    const value = (name === "aria-labelledby" ? [...added, ...retained] : [...retained, ...added]).join(" ");
    if (value) {
      if (value !== this.control.getAttribute(name)) this.control.setAttribute(name, value);
    } else if (this.control.hasAttribute(name)) this.control.removeAttribute(name);
    this.tokenReferences.set(name, added);
  }

  private attribute(element: HTMLElement, name: string, value: string | null): void {
    const names = this.attributes.get(element) ?? new Map<string, OwnedAttribute>();
    const record = names.get(name);
    const current = element.getAttribute(name);
    if (value === null) {
      if (record && current === record.applied) {
        if (record.previous === null) element.removeAttribute(name);
        else element.setAttribute(name, record.previous);
      }
      names.delete(name);
      return;
    }
    const previous = record && current === record.applied ? record.previous : current;
    names.set(name, { previous, applied: value });
    this.attributes.set(element, names);
    if (current !== value) element.setAttribute(name, value);
  }

  private boolean(element: HTMLElement, name: string, enabled: boolean): void {
    const target = element as BooleanControl;
    if (typeof target[name] !== "boolean") return;
    const names = this.booleans.get(element) ?? new Map<string, OwnedBoolean>();
    const record = names.get(name);
    const current = target[name] as boolean;
    if (!enabled) {
      if (record && current === record.applied) target[name] = record.previous;
      names.delete(name);
      return;
    }
    const previous = record && current === record.applied ? record.previous : current;
    names.set(name, { previous, applied: true });
    this.booleans.set(element, names);
    if (!current) target[name] = true;
  }
}
