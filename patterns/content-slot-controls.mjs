import { renderConfigurationFieldSet } from "./configuration/configuration.mjs";

// Editor subsets of public component content slots. These do not define a
// Pattern-root slots API or replace ordered structural insertion points.
export const PATTERN_CONTENT_SLOT_RULES = Object.freeze({
  button: Object.freeze({ values: ["label", "start-icon", "end-icon", "icon-only"], defaults: ["label"], standalone: "icon-only" }),
  "binary-selector": Object.freeze({ values: ["label", "start-icon"], defaults: ["start-icon"] }),
  "asset-button": Object.freeze({ values: ["label", "start-icon", "icon-only"], defaults: ["icon-only"], standalone: "icon-only" }),
});

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));

export function normalizePatternChildSlots(component, value) {
  const rules = PATTERN_CONTENT_SLOT_RULES[component];
  if (!rules) throw new TypeError(`Unsupported pattern child: ${component}`);
  let selected = rules.defaults;
  if (value !== undefined && value !== null && String(value).trim()) {
    selected = String(value).trim().split(/\s+/);
    const invalid = selected.filter((slot) => !rules.values.includes(slot));
    if (invalid.length) throw new RangeError(`Unsupported ${component} content slots: ${invalid.join(", ")}`);
  }
  if (rules.standalone && selected.includes(rules.standalone)) {
    if (selected.length !== 1) throw new RangeError(`${rules.standalone} must be selected alone`);
    return rules.standalone;
  }
  // As on Button, the standalone value is the one selection without a label;
  // any other selection without label resolves to the child's defaults.
  if (rules.standalone && !selected.includes("label")) selected = rules.defaults;
  return rules.values.filter((slot) => selected.includes(slot)).join(" ") || rules.defaults.join(" ");
}

// In the Header Drawer a Button keeps a visible label: icon-only shows the
// label beside its icon at the start.
export function headerDrawerChildSlots(component, value) {
  const slots = normalizePatternChildSlots(component, value);
  return slots === "icon-only" ? "label start-icon" : slots;
}

// The slots multi-select is a question Field Set of Checkbox options.
export function renderPatternContentSlotsControl(component, value) {
  const rules = PATTERN_CONTENT_SLOT_RULES[component];
  const selected = normalizePatternChildSlots(component, value).split(" ");
  return renderConfigurationFieldSet({
    legend: "slots",
    attributes: { "data-slot-variant": "slots", "data-pattern-content-slots": component },
    content: rules.values.map((slot) => `<span class="configuration__option"><n-checkbox size="14" data-pattern-slot-value="${slot}" value="${slot}" label="${escapeHtml(slot)}"${selected.includes(slot) ? " checked" : ""}></n-checkbox></span>`).join(""),
  });
}

const previousSelections = new WeakMap();
const checkboxChecked = (input) => input.checked === undefined ? input.hasAttribute("checked") : Boolean(input.checked);
const checkboxValue = (input) => input.value ?? input.getAttribute("value") ?? "";

export function syncPatternContentSlotsControl(fieldset, changed) {
  if (!fieldset?.matches?.("[data-pattern-content-slots]")) return null;
  const component = fieldset.dataset.patternContentSlots;
  const rules = PATTERN_CONTENT_SLOT_RULES[component];
  const inputs = [...fieldset.querySelectorAll("n-checkbox[data-pattern-slot-value]")];
  let selected = inputs.filter(checkboxChecked).map(checkboxValue);
  if (rules.standalone && changed && checkboxValue(changed) === rules.standalone) {
    if (checkboxChecked(changed)) {
      const previous = selected.filter((slot) => slot !== rules.standalone);
      if (previous.length) previousSelections.set(fieldset, previous);
      selected = [rules.standalone];
    } else if (previousSelections.has(fieldset)) {
      selected = previousSelections.get(fieldset);
      previousSelections.delete(fieldset);
    }
  }
  const standalone = rules.standalone && selected.includes(rules.standalone);
  if (standalone) selected = [rules.standalone];
  else if (rules.standalone && !selected.includes("label")) selected.unshift("label");
  const normalized = normalizePatternChildSlots(component, selected.join(" "));
  const values = normalized.split(" ");
  for (const input of inputs) {
    const value = checkboxValue(input);
    const checked = values.includes(value);
    const disabled = Boolean(standalone ? value !== rules.standalone : rules.standalone && value === "label");
    input.checked = checked;
    input.toggleAttribute("checked", checked);
    input.disabled = disabled;
    input.toggleAttribute("disabled", disabled);
  }
  return normalized;
}

// The Footer regions in the order they render; the list order never changes it.
export const FOOTER_REGIONS = ["directory", "wordmark", "baseline"];

export function footerRegionsFromSlots(values) {
  const regions = new Set(values);
  return FOOTER_REGIONS.filter((region) => regions.has(region)).join(" ");
}

export function syncFooterRegionSlots(fieldset) {
  const inputs = [...fieldset.querySelectorAll("n-checkbox")];
  let checked = inputs.filter(checkboxChecked);
  if (!checked.length) { inputs[0].checked = true; checked = [inputs[0]]; }
  inputs.forEach((input) => {
    const disabled = checked.length === 1 && checkboxChecked(input);
    input.disabled = disabled;
    input.toggleAttribute("disabled", disabled);
  });
  return footerRegionsFromSlots(checked.map(checkboxValue));
}
