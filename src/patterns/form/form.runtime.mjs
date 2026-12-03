const bindings = new WeakMap();
// The values last saved belong to the form and its draft, not to one binding:
// a form bound again under the same draftKey (new options, a re-render) keeps
// comparing against them. One map for every copy of this module, as the
// message ids above.
const SAVED_STATES = Symbol.for("nanaos.form.saved-states.v1");
const savedStates = (globalThis[SAVED_STATES] ??= new WeakMap());
// The n-form bundle and source Pattern modules may contain distinct copies of
// this module. Every copy draws message ids from one global count, so two
// bound Forms never point aria-describedby at the same id.
const MESSAGE_SEQUENCE = Symbol.for("nanaos.form.message-sequence.v1");
const nextMessageSequence = () => (globalThis[MESSAGE_SEQUENCE] = (globalThis[MESSAGE_SEQUENCE] ?? 0) + 1);

const controlSelector = "[data-form-control]";
const customValueSelector = "n-select, n-switch";
const temporalDraftEvents = ["date-input", "time-input"];
const controlCommitEvents = ["date-change", "time-change", "date-picker-change", "file-upload-change"];
const changeEvents = ["input", "change", "select-change", "checkbox-change", "radio-group-change", "switch-change", ...temporalDraftEvents, ...controlCommitEvents];

// Unsaved changes. A Drawer or Dialog moves its content to <body>
// and leaves a comment where it was; the moved element names that comment
// under this shared key (src/capabilities/overlay/portal-anchor.ts), so a
// form finds the sheet it was authored in through every portal.
const PORTAL_ANCHOR = Symbol.for("nanaos.portal.anchor.v1");
const overlaySelector = "n-drawer, n-dialog";
// Not the person's dismissal: the product closed the sheet, or Back did.
const unguardedDismissals = new Set(["imperative", "back"]);
// A press beside the sheet or a swipe, often made only to look at the page:
// the sheet closes without a question and keeps the changes, a Toast says they
// are not saved yet, and the sheet shows them again when it opens.
const keptDismissals = new Set(["backdrop", "outside-press", "swipe"]);
// Controls whose value a draft keeps. A password, a card number or a
// one-time code is never kept, whatever store the product gives.
const draftHosts = "n-input, n-textarea, n-select, n-radio-group, n-switch, n-checkbox, n-radio";
const secretAutocomplete = /^(?:current-password|new-password|one-time-code|cc-)/;

/** The Drawer or Dialog a node was authored in, followed through portals. */
function overlayOf(node) {
  for (let current = node; current; current = current[PORTAL_ANCHOR] ?? current.parentNode) {
    if (current.nodeType === 1 && current.matches(overlaySelector)) return current;
  }
  return null;
}

let componentRegistration = null;
// The confirmation and the kept-changes Toast are public elements the runtime
// creates; register them before creating them, once per realm.
function registerUnsavedChangeComponents(win) {
  const registry = win.customElements;
  const tags = ["n-dialog", "n-button", "n-toast"];
  if (!registry) return Promise.resolve(false);
  if (tags.every(tag => registry.get(tag))) return Promise.resolve(true);
  if (registry !== globalThis.customElements) return Promise.all(tags.map(tag => registry.whenDefined(tag))).then(() => true);
  componentRegistration ??= Promise.all([
    import("../../../packages/web-components/n-dialog.js"),
    import("../../../packages/web-components/n-button.js"),
    import("../../../packages/web-components/n-toast.js"),
  ]).then(modules => {
    modules.forEach(module => module.defineCustomElement());
    return true;
  }, () => false);
  return componentRegistration;
}

function nativeControls(host) {
  if (host.matches("input, textarea, select, button")) return [host];
  return [...host.querySelectorAll('input:not([type="hidden"]), textarea, select, button[role="combobox"], button[role="switch"]')];
}

function disabled(host) {
  // :disabled covers a form-associated host (Date Picker), a disabled fieldset
  // included; a host with no native control is not disabled for having none.
  const controls = nativeControls(host);
  // formDisabled is the effective state a form-associated host reports when
  // its options alone disable it (Date Picker).
  return host.disabled === true || host.hasAttribute("disabled") || host.matches(":disabled") || host.formDisabled === true
    || host.closest("n-field[disabled], n-field-set[disabled]") !== null
    || (controls.length > 0 && controls.every(control => control.disabled || control.matches(":disabled")));
}

function attribute(element, name, value) {
  if (value === null) {
    if (element.hasAttribute(name)) element.removeAttribute(name);
  } else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

// Text a person sees: aria-hidden parts (a Checkbox's check glyph) are left out.
function visibleText(node) {
  if (!node) return "";
  const copy = node.cloneNode(true);
  copy.querySelectorAll?.('[aria-hidden="true"]').forEach(hidden => hidden.remove());
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

function controlValue(host) {
  if (host.matches("n-select, n-radio-group")) return String(host.value ?? host.getAttribute("value") ?? "");
  if (host.matches("n-switch, n-checkbox, n-radio")) return Boolean(host.checked);
  // Date Picker submits through ElementInternals; its hidden inputs carry no value for the form.
  if (host.matches("n-date-picker")) return host.formValue ?? "";
  return nativeControls(host)[0]?.value ?? "";
}

function keepsDraft(host) {
  if (!host.matches(draftHosts)) return false;
  const control = nativeControls(host)[0];
  if ((host.getAttribute("type") ?? control?.type) === "password") return false;
  // The last autocomplete token names the field: "shipping cc-number".
  const autocomplete = (host.getAttribute("autocomplete") ?? control?.getAttribute("autocomplete") ?? "").trim().split(/\s+/).pop();
  return !(autocomplete && secretAutocomplete.test(autocomplete));
}

// A draft names each value by its control's name, or by its place when it has none.
function draftName(host, index) {
  return host.name || host.getAttribute("name") || nativeControls(host)[0]?.name || `#${index}`;
}

function storageOf(win) {
  try {
    return win.sessionStorage;
  } catch {
    // A blocked store keeps no draft; the form still works.
    return null;
  }
}

/**
 * Bind an authored Form after its custom elements have hydrated. Component
 * Field owns connected labels and feedback; controls own entry and selection.
 * Native markup without n-field names its item with data-form-item and its
 * message with data-form-error-message.
 *
 * A page a server wrote after a failed submit is adopted, never duplicated:
 * a visible [data-form-error-summary] with list items, a visible
 * [data-form-error-message] whose control carries aria-invalid="true", and,
 * beside such a summary, an n-field error, become the runtime's own state.
 * The form counts as submitted, so edits revalidate at once; summary links
 * to a control's id focus that control; each message clears when its input
 * becomes valid.
 */
export function bindFormPattern(form, options = {}) {
  if (!form?.matches?.("form")) return () => {};
  bindings.get(form)?.();
  const win = form.ownerDocument.defaultView;
  const hosts = [...form.querySelectorAll(controlSelector)];
  const status = form.querySelector("[data-form-status]");
  const summary = form.querySelector("[data-form-error-summary]");
  const summaryList = summary?.querySelector("[data-form-error-list]");
  const originalSummary = summaryList?.innerHTML ?? "";
  const originalSummaryHidden = summary?.hidden ?? true;
  const originalNoValidate = form.noValidate;
  const originalStatus = status?.textContent ?? "";
  const originalStatusState = status?.getAttribute("data-status") ?? null;
  const nativeAttributes = new Map();
  const listeners = [];
  let disposed = false;
  let resetting = false;
  let submitted = false;
  let summaryKey = null;
  // A summary the server rendered after a failed submit: shown, with items.
  const adoptedSummary = Boolean(summary && !summary.hidden && summaryList?.querySelector("li"));
  const doc = form.ownerDocument;
  // The Drawer or Dialog the form was authored in, if any.
  const overlay = overlayOf(form);
  // A draft keeps unsaved changes under the product's key, in this tab unless
  // the product gives another store (getItem, setItem, removeItem).
  const draftKey = typeof options.draftKey === "string" && options.draftKey ? options.draftKey : null;
  const draftStore = draftKey ? options.draftStore ?? storageOf(win) : null;
  const previousState = savedStates.get(form);
  const savedState = draftKey && previousState?.draftKey === draftKey ? previousState : { draftKey, defaults: new Map(), values: new Map() };
  savedStates.set(form, savedState);
  let confirmation = null;
  let confirming = false;

  const records = hosts.map(host => {
    // A composed public control can own its Field internally (File Upload).
    const field = host.closest("n-field") ?? host.querySelector(":scope > n-field");
    const item = host.closest("[data-form-item]") ?? host;
    const error = field ? null : item.querySelector("[data-form-error-message]");
    const help = field ? null : host.querySelector(".select__supporting");
    for (const node of [error, help]) {
      if (node && !node.id) node.id = `form-pattern-message-${nextMessageSequence()}`;
    }
    // A server-rendered error: a shown message whose control is marked
    // invalid, or a Field error beside a server-rendered summary. It becomes
    // the runtime's message, so it clears once the input is valid.
    const fieldError = field?.error ?? field?.getAttribute("error") ?? "";
    const serverMessage = field
      ? (adoptedSummary ? fieldError : "")
      : error && !error.hidden && nativeControls(host).some(control => control.getAttribute("aria-invalid") === "true")
        ? visibleText(error)
        : "";
    const adopted = Boolean(serverMessage);
    return {
      host, field, error, help, visited: false, edited: false, message: serverMessage, adopted,
      externalFieldError: adopted ? "" : fieldError,
      originalFieldError: fieldError,
      originalFieldInvalid: field?.invalid === true || field?.hasAttribute("invalid") === true,
      lastOwnedFieldError: fieldError,
      externalFieldInvalid: !adopted && (field?.invalid === true || field?.hasAttribute("invalid") === true),
      lastOwnedFieldInvalid: adopted || field?.invalid === true || field?.hasAttribute("invalid") === true,
      defaultValue: savedState.defaults.has(host) ? savedState.defaults.get(host) : controlValue(host),
      // The value last saved: changes are what differs from it.
      savedValue: savedState.values.has(host) ? savedState.values.get(host) : controlValue(host),
      defaultIndeterminate: host.indeterminate === true,
      externalInvalid: host.invalid === true,
      lastOwnedInvalid: host.invalid === true,
      originalError: error?.textContent ?? "",
      originalErrorHidden: error?.hidden ?? true,
    };
  });

  records.forEach(record => {
    savedState.defaults.set(record.host, record.defaultValue);
    savedState.values.set(record.host, record.savedValue);
  });

  function listen(target, type, handler, capture = false) {
    target.addEventListener(type, handler, capture);
    listeners.push(() => target.removeEventListener(type, handler, capture));
  }

  function announce(message, state = null) {
    if (!status) return;
    status.textContent = message;
    attribute(status, "data-status", state);
  }

  function rememberExternalInvalid(record) {
    if (record.field) {
      const invalid = record.field.invalid === true;
      const error = record.field.error ?? "";
      if (invalid !== record.lastOwnedFieldInvalid) record.externalFieldInvalid = invalid;
      if (error !== record.lastOwnedFieldError) record.externalFieldError = error;
      record.lastOwnedFieldInvalid = invalid;
      record.lastOwnedFieldError = error;
      return;
    }
    if (!("invalid" in record.host)) return;
    const invalid = record.host.invalid === true;
    if (invalid !== record.lastOwnedInvalid) {
      record.externalInvalid = invalid;
      record.lastOwnedInvalid = invalid;
    }
  }

  function syncAccessibility(record) {
    rememberExternalInvalid(record);
    // Field owns its descendant ARIA relationships, including async component
    // rerenders. A second observer must not race it or duplicate its messages.
    if (record.field) return;
    const { host, message, error, help } = record;
    const targets = nativeControls(host);
    if (host.matches("n-radio-group")) targets.push(host);
    for (const control of targets) {
      // An adopted server error's aria-invalid is the runtime's own, not a
      // consumer's: it clears with the message. Dispose restores it.
      if (!nativeAttributes.has(control)) nativeAttributes.set(control, {
        record,
        describedby: control.getAttribute("aria-describedby"),
        invalid: record.adopted ? null : control.getAttribute("aria-invalid"),
        originalInvalid: control.getAttribute("aria-invalid"),
        lastInvalid: control.getAttribute("aria-invalid"),
        required: control.getAttribute("aria-required"),
      });
      const state = nativeAttributes.get(control);
      if (!("invalid" in host) && control.getAttribute("aria-invalid") !== state.lastInvalid) {
        state.invalid = control.getAttribute("aria-invalid");
      }
      const ids = new Set((control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
      if (error) ids.delete(error.id);
      if (help) ids.add(help.id);
      if (message && error) ids.add(error.id);
      attribute(control, "aria-describedby", [...ids].join(" ") || null);
      const externalInvalid = "invalid" in host ? record.externalInvalid ? "true" : null : state.invalid;
      state.lastInvalid = message ? "true" : externalInvalid;
      attribute(control, "aria-invalid", state.lastInvalid);
      if (host.required === true || host.hasAttribute("required") || host.hasAttribute("data-form-required")) {
        attribute(control, "aria-required", "true");
      }
    }
  }

  function syncAllAccessibility() {
    if (!disposed) records.forEach(syncAccessibility);
  }

  function showError(record, message) {
    rememberExternalInvalid(record);
    record.message = message;
    if (record.field) {
      record.lastOwnedFieldError = message || record.externalFieldError;
      record.lastOwnedFieldInvalid = Boolean(message) || record.externalFieldInvalid;
      record.field.error = record.lastOwnedFieldError;
      record.field.invalid = record.lastOwnedFieldInvalid;
      return;
    }
    if ("invalid" in record.host) {
      record.lastOwnedInvalid = Boolean(message) || record.externalInvalid;
      record.host.invalid = record.lastOwnedInvalid;
    }
    if (record.error) {
      record.error.textContent = message || record.originalError;
      record.error.hidden = !message;
    }
    syncAccessibility(record);
  }

  function validate(record) {
    const { host } = record;
    if (disabled(host) || host.readOnly === true || host.hasAttribute("read-only")) {
      showError(record, "");
      return true;
    }
    const required = host.required === true || host.hasAttribute("required") || host.hasAttribute("data-form-required")
      || record.field?.required === true || record.field?.hasAttribute("required") === true;
    const value = controlValue(host);
    // An empty draft is neutral until an explicit submit, including a value
    // the user typed and then cleared. Number inputs can expose an empty value
    // while retaining a malformed draft, so native badInput still validates.
    const controls = nativeControls(host);
    const blank = value === "" || value === false;
    if (!submitted && blank && !controls.some(control => control.validity?.badInput)) {
      showError(record, "");
      return true;
    }
    const missing = required && blank;
    // A form-associated host (Date Picker) reports its own validity.
    const invalid = controls.find(control => control.willValidate && !control.validity.valid)
      ?? (host.willValidate === true && host.validity?.valid === false ? host : undefined);
    const message = missing || invalid
      ? host.getAttribute("data-form-error") || invalid?.validationMessage || "Complete this required input."
      : "";
    showError(record, message);
    return !message;
  }

  function recordFor(target, includeDescendants = false) {
    const host = target.closest?.(controlSelector);
    const direct = records.find(record => record.host === host);
    if (direct || !includeDescendants) return direct;
    // A composing Pattern can emit its public commit from its own root. Map
    // that event to a sole marked control without inventing sample selectors
    // or guessing which control an ambiguous multi-input Pattern changed.
    const contained = records.filter(record => target.contains?.(record.host));
    return contained.length === 1 ? contained[0] : undefined;
  }

  function syncTextValue(host) {
    // Textarea re-renders from its value prop. Keep that prop current before
    // invalid or supporting state changes so validation never erases typing.
    if (host.matches("n-input, n-textarea")) host.value = nativeControls(host)[0]?.value ?? "";
  }

  function handleChange(event) {
    if (resetting) return;
    const record = recordFor(event.target, controlCommitEvents.includes(event.type));
    if (!record) return;
    syncTextValue(record.host);
    record.edited = true;
    // These controls keep incomplete typing neutral until the next commit.
    // Field feedback must follow that same policy instead of retaining a
    // second, previously committed error while the component edits its draft.
    const draft = temporalDraftEvents.includes(event.type) || event.type === "input" && (record.host.matches("n-date-input, n-time-input")
      || record.host.matches("n-input") && ["email", "url", "tel"].includes(record.host.type ?? record.host.getAttribute("type")));
    if (!submitted && draft) showError(record, "");
    else if (record.visited || submitted || controlCommitEvents.includes(event.type)) validate(record);
    updateSummary();
    announce("");
    writeDraft();
  }

  function handleBlur(event) {
    const record = recordFor(event.target);
    if (!record || record.host.contains(event.relatedTarget)) return;
    // A pointer press focuses the action before its click. Showing an error
    // here can move that action before pointerup and cancel the native click.
    // Submit validates the form; reset clears its client validation state.
    const next = event.relatedTarget;
    if (next?.form === form && ["submit", "reset"].includes(next.type)) return;
    syncTextValue(record.host);
    if (!submitted && !record.edited) return;
    record.visited = true;
    validate(record);
    updateSummary();
  }

  function updateSummary() {
    if (!summary || !summaryList) return;
    const invalid = submitted ? records.filter(record => record.message) : [];
    const nextKey = JSON.stringify(invalid.map(record => [records.indexOf(record), record.message]));
    // Keeping unchanged links attached preserves the pointer click when focus
    // leaves an invalid input for its summary link and blur validates again.
    if (nextKey === summaryKey) return;
    summaryKey = nextKey;
    summaryList.textContent = "";
    summary.hidden = invalid.length === 0;
    invalid.forEach((record, index) => {
      const item = form.ownerDocument.createElement("li");
      const link = form.ownerDocument.createElement("a");
      link.href = "#";
      link.dataset.formErrorIndex = String(records.indexOf(record));
      link.textContent = `${recordLabel(record, index)}: ${record.message}`;
      item.append(link);
      summaryList.append(item);
    });
  }

  // The name a person sees for an input: its Field's label, its own label,
  // then a native control's label element or aria-label.
  function recordLabel(record, index) {
    const control = nativeControls(record.host)[0];
    return record.field?.label || record.field?.getAttribute("label") || record.host.label || record.host.getAttribute("label")
      || visibleText(control?.labels?.[0]) || control?.getAttribute("aria-label") || `Input ${index + 1}`;
  }

  function focusRecord(record) {
    const control = nativeControls(record.host).find(control => !control.hidden && !control.disabled && !control.matches(":disabled"))
      ?? record.host.querySelector("button:not([disabled])");
    control?.focus();
  }

  function handleSummaryClick(event) {
    const link = event.target.closest?.("[data-form-error-index]");
    if (!link || !summary?.contains(link)) return;
    const record = records[Number(link.dataset.formErrorIndex)];
    if (!record) return;
    event.preventDefault();
    focusRecord(record);
  }

  function reconcileFormData(event) {
    // Select and Switch currently use hidden inputs. Reconcile their public
    // values synchronously, including disabled and unchecked cases, without
    // relying on an asynchronous custom-element render before FormData reads.
    const customs = hosts.filter(host => host.matches(customValueSelector) && (host.name || host.getAttribute("name")));
    const names = new Set(customs.map(host => host.name || host.getAttribute("name")));
    const elements = [...form.elements];
    const nativeValues = control => {
      if (!control.matches("input, textarea, select")) return [];
      if (control.disabled || control.matches(":disabled") || ["button", "submit", "reset", "image"].includes(control.type)) return [];
      if (["checkbox", "radio"].includes(control.type) && !control.checked) return [];
      if (control.type === "file") return control.files.length ? [...control.files] : [new win.File([], "", { type: "application/octet-stream" })];
      if (control.tagName === "SELECT") return [...control.selectedOptions].filter(option => !option.disabled && !option.matches(":disabled")).map(option => option.value);
      return [control.value];
    };
    for (const name of names) {
      // Preserve entries that did not come from ordinary native controls,
      // including a same-name submitter supplied to new FormData(form, button).
      // The formdata event does not expose that submitter itself.
      const remaining = event.formData.getAll(name);
      const consume = value => {
        const index = remaining.findIndex(entry => entry === value || (typeof entry !== "string" && typeof value !== "string"
          && entry.name === value.name && entry.size === value.size && entry.type === value.type));
        if (index >= 0) remaining.splice(index, 1);
      };
      event.formData.delete(name);
      const emitted = new Set();
      const appendCustom = host => {
        if (emitted.has(host)) return;
        emitted.add(host);
        if (disabled(host)) return;
        const value = host.matches("n-switch")
          ? host.checked ? host.value || "on" : host.uncheckedValue || ""
          : host.value || "";
        if (host.matches("n-select") || value !== "") event.formData.append(name, value);
      };
      for (const control of elements) {
        if (control.name !== name) continue;
        const values = nativeValues(control);
        values.forEach(consume);
        const custom = control.closest(customValueSelector);
        if (customs.includes(custom)) {
          appendCustom(custom);
          continue;
        }
        values.forEach(value => event.formData.append(name, value));
      }
      customs.filter(host => (host.name || host.getAttribute("name")) === name).forEach(appendCustom);
      remaining.forEach(value => event.formData.append(name, value));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitted = true;
    let firstInvalid;
    for (const record of records) {
      syncTextValue(record.host);
      record.visited = true;
      if (!validate(record)) firstInvalid ??= record;
    }
    updateSummary();
    if (firstInvalid) {
      const count = records.filter(record => record.message).length;
      announce(`Review ${count === 1 ? "the highlighted input" : `the ${count} highlighted inputs`}.`, "error");
      focusRecord(firstInvalid);
      return;
    }
    const formData = new win.FormData(form, event.submitter ?? undefined);
    const detail = { form, formData, submitter: event.submitter ?? null };
    const values = records.map(record => controlValue(record.host));
    announce(options.successMessage ?? "Form is valid.");
    const submit = new win.CustomEvent("form-pattern-submit", { bubbles: true, cancelable: true, detail });
    form.dispatchEvent(submit);
    if (submit.defaultPrevented) return;
    // The submitted values count as saved once the product has them: when
    // onSubmit returns, or when the promise it returns resolves. A rejected
    // promise leaves them unsaved, and the draft keeps them.
    const result = options.onSubmit?.(detail);
    if (typeof result?.then === "function") result.then(() => markSaved(values), () => {});
    else markSaved(values);
  }

  // Puts a value into a control and into the native control it renders, so a
  // re-render keeps it: reset gives each control its default, a draft gives
  // back the value the person had entered.
  function applyValue(record, value, indeterminate = false) {
    const { host } = record;
    if (host.matches("n-switch, n-checkbox, n-radio")) {
      host.checked = value;
      if ("indeterminate" in host) host.indeterminate = indeterminate;
      if (host.matches("n-checkbox, n-radio")) {
        const control = nativeControls(host)[0];
        if (control) {
          control.checked = value && !indeterminate;
          control.indeterminate = indeterminate;
        }
      }
    } else if (host.matches("n-input, n-textarea, n-select, n-radio-group")) {
      host.value = value;
      if (host.matches("n-select")) host.open = false;
      if (host.matches("n-radio-group")) {
        for (const control of nativeControls(host)) {
          if (control.type !== "radio") continue;
          const radio = control.closest("n-radio");
          const checked = Boolean(value) && (radio?.value ?? control.value) === value;
          if (radio) radio.checked = checked;
          control.checked = checked;
        }
      }
    }
    if (host.matches("n-input, n-textarea")) nativeControls(host)[0].value = value;
  }

  // ── Unsaved changes ──────────────────────────────────────────
  // A change is a value that differs from the one last saved. While the form
  // has one, a draft keeps it (when the product names one with draftKey), and
  // the Drawer or Dialog that holds the form does not close by mistake: a
  // press beside it or a swipe does nothing, and Escape, its close button or
  // a close action asks before the changes go.

  function hasChanges() {
    return records.some(record => controlValue(record.host) !== record.savedValue);
  }

  function writeDraft() {
    if (!draftStore) return;
    const values = {};
    records.forEach((record, index) => {
      const value = controlValue(record.host);
      if (keepsDraft(record.host) && value !== record.savedValue) values[draftName(record.host, index)] = value;
    });
    try {
      if (Object.keys(values).length) draftStore.setItem(draftKey, JSON.stringify({ values }));
      else draftStore.removeItem(draftKey);
    } catch {
      // A full or blocked store keeps no draft; the form still works.
    }
  }

  // Values the person entered before leaving: put back into their controls,
  // where they still differ. The saved values stay as they were, so the form
  // counts them as changes.
  function restoreDraft() {
    if (!draftStore) return;
    let values;
    try {
      values = JSON.parse(draftStore.getItem(draftKey) ?? "null")?.values;
    } catch {
      return;
    }
    if (!values || typeof values !== "object") return;
    records.forEach((record, index) => {
      const name = draftName(record.host, index);
      if (!keepsDraft(record.host) || !Object.hasOwn(values, name)) return;
      const value = values[name];
      if (typeof value !== typeof record.savedValue || value === controlValue(record.host)) return;
      applyValue(record, value);
      record.edited = true;
    });
  }

  // The page's unnamed Toast stack takes the message. A page without one gets
  // one when a form in a sheet binds: a stack added while a modal sheet shows
  // is inert until it closes, and its live region must be in place before it
  // speaks.
  async function ensureToastStack() {
    if (!(await registerUnsavedChangeComponents(win)) || disposed) return null;
    let stack = doc.querySelector("n-toast:not([name])");
    if (!stack) {
      stack = doc.createElement("n-toast");
      stack.setAttribute("data-form-toast", "");
      doc.body.append(stack);
    }
    return win.customElements.get("n-toast")?.toast ?? null;
  }

  // The sheet closed on a press beside it or a swipe: the changes stay in the
  // form and the draft, and a Toast says they are not saved yet.
  async function keepChanges() {
    writeDraft();
    const toast = await ensureToastStack();
    toast?.(options.keptMessage ?? "Your changes aren't saved yet.");
  }

  // The changes go: every control takes back the value last saved, the draft
  // goes with them, and messages clear as after a reset.
  function discardChanges() {
    resetting = true;
    submitted = false;
    for (const record of records) {
      record.visited = false;
      record.edited = false;
      applyValue(record, record.savedValue);
      showError(record, "");
    }
    updateSummary();
    resetting = false;
    writeDraft();
  }

  // The product has the values: what was submitted is saved, and a draft
  // keeps only what changed after it.
  function markSaved(values) {
    if (disposed) return;
    records.forEach((record, index) => {
      record.savedValue = values[index];
      savedState.values.set(record.host, values[index]);
    });
    writeDraft();
  }

  function confirmationButton(label) {
    const button = doc.createElement("n-button");
    button.slot = "actions";
    button.setAttribute("size", "14");
    button.setAttribute("slots", "label");
    button.setAttribute("label", label);
    return button;
  }

  let pendingOverlay = null;
  // Ends the question. Keep editing leaves everything as it was; Discard puts
  // back the values last saved and closes the sheet as a product would. The Dialog
  // gives the focus back inside the sheet first, so the sheet's own close then
  // returns it to the control that opened the sheet.
  async function settleConfirmation(discard, closedByDialog = false) {
    if (!confirming || !confirmation) return;
    confirming = false;
    const overlay = pendingOverlay;
    pendingOverlay = null;
    if (!closedByDialog) confirmation.open = false;
    await confirmation.updateComplete;
    if (!discard || disposed) return;
    discardChanges();
    // A sheet gives the focus back to its opener only when the focus is inside
    // it or lost. After a press beside the sheet it may still be on the
    // closing question, so let it go first.
    if (overlayOf(doc.activeElement) !== overlay) doc.activeElement?.blur?.();
    overlay.open = false;
  }

  // An alert dialog (WCAG 3.3.4): Keep editing first, so it takes the focus,
  // and Discard as the destructive action. Escape or a press beside it keeps
  // editing. It asks before a sheet closes.
  async function confirmDiscard(overlay) {
    if (confirming) return;
    confirming = true;
    pendingOverlay = overlay;
    if (!(await registerUnsavedChangeComponents(win)) || disposed) {
      confirming = false;
      pendingOverlay = null;
      return;
    }
    if (!confirmation) {
      confirmation = doc.createElement("n-dialog");
      confirmation.setAttribute("heading", options.discardQuestion ?? "Discard your changes?");
      confirmation.setAttribute("description", options.discardDescription ?? "The changes you made in this form will be lost.");
      confirmation.setAttribute("role-mode", "alertdialog");
      confirmation.setAttribute("show-close", "false");
      confirmation.setAttribute("data-form-discard", "");
      const keep = confirmationButton(options.keepEditingLabel ?? "Keep editing");
      keep.setAttribute("surface", "transparent");
      // Beside another action, a labeled transparent Button takes back its inset.
      keep.setAttribute("gutter", "");
      const discard = confirmationButton(options.discardLabel ?? "Discard");
      discard.setAttribute("destructive", "");
      keep.addEventListener("click", () => void settleConfirmation(false));
      discard.addEventListener("click", () => void settleConfirmation(true));
      confirmation.addEventListener("dialog-change", event => {
        if (event.target === confirmation && event.detail?.open === false) void settleConfirmation(false, true);
      });
      confirmation.append(keep, discard);
      doc.body.append(confirmation);
    }
    await confirmation.updateComplete;
    if (!disposed && confirming) confirmation.open = true;
  }

  function handleOverlayChange(event) {
    const detail = event.detail;
    if (disposed || !event.cancelable || detail?.open !== false || unguardedDismissals.has(detail.reason)) return;
    if (event.target !== overlayOf(form) || !hasChanges()) return;
    if (keptDismissals.has(detail.reason)) {
      void keepChanges();
      return;
    }
    event.preventDefault();
    void confirmDiscard(event.target);
  }

  function handleReset(event) {
    // The reset event precedes the browser's default action. A microtask may
    // still run before that action, so restore component and native values in
    // the next task, including unchanged props that will not cause a re-render.
    win.setTimeout(() => {
      if (disposed || event.defaultPrevented) return;
      resetting = true;
      submitted = false;
      for (const record of records) {
        record.visited = false;
        record.edited = false;
        applyValue(record, record.defaultValue, record.defaultIndeterminate);
        showError(record, "");
      }
      announce("Form reset.");
      updateSummary();
      // A reset discards the changes and the draft with them.
      writeDraft();
      resetting = false;
    }, 0);
  }

  // Adopt a page written after a failed submit: it was submitted once, each
  // summary link to a control's id focuses that control, and the list stays
  // as the server wrote it until a message changes.
  if (adoptedSummary || records.some(record => record.adopted)) submitted = true;
  if (adoptedSummary) {
    for (const link of summaryList.querySelectorAll('a[href^="#"]')) {
      let id = link.getAttribute("href").slice(1);
      try { id = decodeURIComponent(id); } catch { /* keep the raw fragment */ }
      const index = records.findIndex(record => record.host.id === id || nativeControls(record.host).some(control => control.id === id));
      if (index >= 0) link.dataset.formErrorIndex = String(index);
    }
    summaryKey = JSON.stringify(records.filter(record => record.message).map(record => [records.indexOf(record), record.message]));
  }

  form.noValidate = true;
  changeEvents.forEach(type => listen(form, type, handleChange));
  listen(form, "focusout", handleBlur);
  listen(form, "submit", handleSubmit);
  listen(form, "reset", handleReset);
  listen(form, "formdata", reconcileFormData);
  if (summary) listen(summary, "click", handleSummaryClick);
  // Captured on the document: a Pattern that owns the sheet (Relationship
  // Picker) stops the change event at its root, after the sheet asked.
  listen(doc, "drawer-change", handleOverlayChange, true);
  listen(doc, "dialog-change", handleOverlayChange, true);
  const observer = typeof win.MutationObserver === "function" ? new win.MutationObserver(syncAllAccessibility) : null;
  observer?.observe(form, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-describedby", "aria-invalid", "invalid"] });
  if (overlay) void ensureToastStack();
  syncAllAccessibility();
  // The draft goes back into its controls without a word: the person
  // sees their own values, and Cancel or Escape still offers to discard them.
  restoreDraft();

  function dispose() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    listeners.forEach(remove => remove());
    confirmation?.remove();
    confirmation = null;
    form.noValidate = originalNoValidate;
    if (status) {
      status.textContent = originalStatus;
      attribute(status, "data-status", originalStatusState);
    }
    if (summary) summary.hidden = originalSummaryHidden;
    if (summaryList) summaryList.innerHTML = originalSummary;
    for (const record of records) {
      rememberExternalInvalid(record);
      if (record.field) {
        // An adopted server error goes back as the server wrote it.
        record.field.error = record.adopted ? record.originalFieldError : record.externalFieldError;
        record.field.invalid = record.adopted ? record.originalFieldInvalid : record.externalFieldInvalid;
        continue;
      }
      if ("invalid" in record.host) record.host.invalid = record.externalInvalid;
      if (record.error) {
        record.error.textContent = record.originalError;
        record.error.hidden = record.originalErrorHidden;
      }
    }
    nativeAttributes.forEach((state, control) => {
      attribute(control, "aria-describedby", state.describedby);
      const { record } = state;
      attribute(control, "aria-invalid", "invalid" in record.host ? record.externalInvalid ? "true" : null : record.adopted ? state.originalInvalid : state.invalid);
      attribute(control, "aria-required", state.required);
    });
    if (bindings.get(form) === dispose) bindings.delete(form);
  }
  bindings.set(form, dispose);
  return dispose;
}
