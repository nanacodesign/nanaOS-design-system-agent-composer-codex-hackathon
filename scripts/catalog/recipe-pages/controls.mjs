// Playground control primitives shared by every component Playground.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  renderConfigurationChoice,
  renderConfigurationField,
  renderConfigurationFieldSet,
} from "../../../src/patterns/configuration/configuration.mjs";
import { escapeHtml, propDefinitions, kebabAttrName } from "../../lib/recipe-shared.mjs";
import { indent } from "./markup.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");
const r = (...segments) => path.join(repoRoot, ...segments);

const contentSlotRuntime = ts.transpileModule(
  await fs.readFile(r("src/components/axes/content-slots.ts"), "utf8"),
  { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 } },
).outputText.replace(/^export /gm, "");

export function displayPropName(name) {
  return kebabAttrName(name);
}

// Playground legends carry an info tooltip explaining the variant axis they
// drive. The catalog resolves that variant from the control name and its option
// values (catalog/assets/js/variant-notes.js); pass variantNote when a control
// drives a variant under a different name or with rewritten values — e.g. a
// control whose values are CSS class names rather than variant values. Use
// infoNote for component-specific behavior that is not a public variant axis.
export function renderControlFieldset(
  legend,
  body,
  {
    extraAttrs = "",
    variantNote = "",
    infoNote = "",
    description = "",
    descriptionHtml = "",
    hideLegend = false,
    ariaLabel = "",
  } = {}
) {
  if (!body.trim()) return "";
  const hiddenTextControl = renderHiddenTextControl(body);
  if (hiddenTextControl) return hiddenTextControl;
  const noteAttr = variantNote
    ? ` data-variant-note="${escapeHtml(variantNote)}"`
    : "";
  const bodyHelp = [...body.matchAll(/<p class="field-description">([\s\S]*?)<\/p>/g)]
    .map((match) => controlHelpText(match[1])).join(" ");
  body = body.replace(/<p class="field-description">[\s\S]*?<\/p>/g, "").trim();
  const note = [infoNote, description, controlHelpText(descriptionHtml), bodyHelp]
    .filter(Boolean).join("\n");
  const infoAttr = note ? ` data-playground-info="${escapeHtml(note)}"` : "";
  const scalarControl = body.match(/<(n-input|n-select|n-textarea|n-combobox|n-checkbox|n-switch|n-radio-group|n-toggle-group)\b[^>]*>[\s\S]*?<\/\1>/)?.[0] ?? "";
  const fieldControlTag = scalarControl.match(/^<(n-[\w-]+)/)?.[1] ?? "";
  const fieldAuxiliaryMarkup = scalarControl
    ? body
        .replace(scalarControl, "")
        .replace(/<p class="field-description">[\s\S]*?<\/p>/g, "")
        .trim()
    : body.trim();
  const scalarRemainder = fieldAuxiliaryMarkup
    .replace(/<input\b(?=[^>]*\btype="hidden")[^>]*>/g, "")
    .replace(/<datalist\b[\s\S]*?<\/datalist>/g, "")
    .trim();
  const fieldLabel = legend || ariaLabel;
  if (scalarControl && fieldLabel && !scalarRemainder) {
    const fieldAttributes = [extraAttrs, noteAttr, infoAttr].filter(Boolean).join(" ");
    const fieldDescription = "";
    let fieldControl = scalarControl;
    if (["n-input", "n-select", "n-textarea", "n-combobox"].includes(fieldControlTag)) {
      fieldControl = fieldControl
        .replace(/\slabel="[^"]*"/, ' label=""')
        .replace(/\saria-label="[^"]*"/, "");
    } else if (["n-radio-group", "n-toggle-group"].includes(fieldControlTag)) {
      // The Field label is the one question owner; the group keeps no aria-label.
      fieldControl = fieldControl.replace(/\slabel="[^"]*"/, ' label=""');
    } else if (
      ["n-checkbox", "n-switch"].includes(fieldControlTag)
      && !/\sdata-value="/.test(scalarControl)
    ) {
      // A boolean is a horizontal Field, a settings row: its label names a
      // Switch that shows no text of its own, at the row end. A lone
      // Checkbox authored for a boolean becomes that Switch.
      const toggle = fieldControl
        .replace(/\s(?:show-label|click-area)="[^"]*"/g, "")
        .replace(/\slabel="[^"]*"/, ' label=""')
        .replace(/^<n-checkbox\b/, "<n-switch")
        .replace(/<\/n-checkbox>$/, "</n-switch>");
      return renderConfigurationField({
        label: fieldLabel,
        labelHtml: escapeHtml(fieldLabel),
        content: `${fieldDescription}${toggle}${fieldAuxiliaryMarkup}`,
        extraAttributes: ['orientation="horizontal"', fieldAttributes].filter(Boolean).join(" "),
        hideLabel: hideLegend,
      });
    }
    return renderConfigurationField({
      label: fieldLabel,
      labelHtml: escapeHtml(fieldLabel),
      content: `${fieldDescription}${fieldControl}${fieldAuxiliaryMarkup}`,
      extraAttributes: fieldAttributes,
      hideLabel: hideLegend,
    });
  }
  return renderConfigurationFieldSet({
    legend: legend || ariaLabel,
    content: indent(body, 2),
    extraAttributes: `${extraAttrs}${noteAttr}${infoAttr}`.trim(),
    hideLegend,
  });
}

export function playgroundAxisVisibilityAttrs(recipe, dependentAxis, defaults = {}) {
  const condition = recipe.axisVisibleWhen?.[dependentAxis];
  if (!condition) return "";
  const serialized = `${condition.axis}:${condition.values.join("|")}`;
  const controllingValue = defaults[condition.axis] ?? recipe.defaults?.[condition.axis];
  const hidden = condition.values.includes(String(controllingValue ?? ""))
    ? ""
    : " hidden";
  return `data-playground-visible-when="${escapeHtml(serialized)}"${hidden}`;
}

function controlHelpText(markup) {
  return String(markup ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
    .replaceAll("&quot;", '"').replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

function renderControlNote(text) {
  return `<p class="field-description">${escapeHtml(text)}</p>`;
}

/**
 * The canonical default a Configuration choice marks: the recipe's
 * declared default for the prop, even when an example starts the Playground on
 * another value. A default that no option offers, such as an omitted value
 * that follows size, marks nothing; an undeclared one keeps the initial value.
 */
export function recipePropDefault(recipe, name) {
  if (!recipe) return undefined;
  const prop = propDefinitions(recipe).find((entry) => entry.name === name);
  return prop?.default ?? recipe.defaults?.[name];
}

/**
 * One exclusive Configuration choice. The Configuration Pattern picks the
 * control: a grouped Toggle Group for two to four short values, a Select for
 * more values or long labels. The control publishes its value as `name` and
 * marks `options.defaultValue` (the initial value unless given; null for none).
 */
export function renderRadioControl(name, values, selected, options = {}) {
  const labelForValue = options.labelForValue ?? ((value) => value);
  const choices = values.map((option) => {
    const structured = typeof option === "object" && option !== null;
    const value = String(structured ? option.value : option);
    const label = structured ? option.label ?? labelForValue(value) : labelForValue(option);
    return { value, label: String(label), disabled: Boolean(structured && option.disabled) };
  });
  return renderConfigurationChoice({
    options: choices,
    value: selected ?? "",
    defaultValue: options.defaultValue,
    attributes: { "data-prop": name, ...(options.attributes ?? {}) },
  });
}

// Hidden state carrier for the Playground modes (Single / Group unless a recipe
// declares its own playgroundModes): the visible mode tabs in the stage keep it
// in sync, and the generated page script checks its radio by name. It stays a
// Radio Group, never a Configuration choice.
export function renderPlaygroundModeControl(
  modes = [{ value: "single", label: "Single" }, { value: "group", label: "Group" }],
  selected = modes[0]?.value,
) {
  return `<div class="playground__mode-control" role="group" aria-label="mode"><n-radio-group label="mode" name="mode" value="${escapeHtml(selected)}" orientation="horizontal">${modes
    .map(({ value, label = value }) => `<n-radio size="14" name="mode" value="${escapeHtml(value)}" label="${escapeHtml(label)}"${value === selected ? " checked" : ""}><span>${escapeHtml(label)}</span></n-radio>`)
    .join("\n")}</n-radio-group></div>`;
}

export function renderCardGridTemplateColumnsControl(values, selected) {
  const visibleValues = values.slice(0, 5);
  const hasCustomValue =
    selected != null &&
    selected !== "" &&
    !visibleValues.map(String).includes(String(selected));
  const customValue = hasCustomValue ? selected : "";
  const group = renderRadioControl(
    "gridTemplateColumns",
    [...visibleValues, "custom"],
    hasCustomValue ? "custom" : selected,
  );
  return `${group}\n<n-input size="14" type="number" label="Custom grid-template-columns track count" show-label="false" data-prop="customGridTemplateColumns" data-playground-overrides="gridTemplateColumns" data-playground-override-choice="custom" data-playground-override-fallback="auto" min="1" max="12" step="1" inputmode="numeric" value="${escapeHtml(customValue)}" data-playground-visible-when="gridTemplateColumns:custom"${hasCustomValue ? "" : " hidden"}></n-input>`;
}

export function renderTextControl(prop, value, options = {}) {
  const placeholder = options.placeholder
    ? ` placeholder="${escapeHtml(options.placeholder)}"`
    : "";
  return `<n-input size="14" type="text" label="${escapeHtml(
    displayPropName(prop)
  )}" show-label="false" data-prop="${escapeHtml(
    prop
  )}" value="${escapeHtml(value ?? "")}"${placeholder}></n-input>`;
}

export function renderNumberControl(prop, value, options = {}) {
  const min = options.min != null ? ` min="${escapeHtml(options.min)}"` : "";
  const max = options.max != null ? ` max="${escapeHtml(options.max)}"` : "";
  const step = options.step != null ? ` step="${escapeHtml(options.step)}"` : "";
  const inputMode = options.inputMode
    ? ` inputmode="${escapeHtml(options.inputMode)}"`
    : "";
  const ariaLabel = options.ariaLabel
    ? ` aria-label="${escapeHtml(options.ariaLabel)}"`
    : "";
  return `<n-input size="14" type="number" label="${escapeHtml(
    options.label ?? displayPropName(prop)
  )}" show-label="false" data-prop="${escapeHtml(
    prop
  )}"${ariaLabel} value="${escapeHtml(value ?? "")}"${min}${max}${step}${inputMode}></n-input>`;
}

export function renderNumberInputComponentControl(prop, value, options = {}) {
  const label = options.label ?? displayPropName(prop);
  const min = options.min != null ? ` min="${escapeHtml(options.min)}"` : "";
  const max = options.max != null ? ` max="${escapeHtml(options.max)}"` : "";
  const step = options.step != null ? ` step="${escapeHtml(options.step)}"` : "";
  const inputMode = options.inputMode
    ? ` inputmode="${escapeHtml(options.inputMode)}"`
    : "";
  const showLabel = options.showLabel === true ? "" : ' show-label="false"';
  return `<n-input size="14" type="number" label="${escapeHtml(
    label
  )}" value="${escapeHtml(value ?? "")}"${min}${max}${step}${inputMode}${showLabel} data-prop="${escapeHtml(
    prop
  )}"></n-input>`;
}

export function renderTextareaComponentControl(prop, value, options = {}) {
  const label = options.label ?? displayPropName(prop);
  const rows = options.rows != null ? ` rows="${escapeHtml(options.rows)}"` : "";
  const placeholder = options.placeholder
    ? ` placeholder="${escapeHtml(options.placeholder)}"`
    : "";
  const showLabel = options.showLabel === true ? "" : ' show-label="false"';
  const serializedValue = escapeHtml(value ?? "").replaceAll("\n", "&#10;");
  return `<n-textarea size="14" label="${escapeHtml(
    label
  )}" value="${serializedValue}"${rows}${placeholder}${showLabel} data-prop="${escapeHtml(
    prop
  )}"></n-textarea>`;
}

export function renderHiddenValueControl(prop, value) {
  return `<input type="hidden" data-prop="${escapeHtml(
    prop
  )}" value="${escapeHtml(value ?? "")}">`;
}

// Hidden booleans still enter readPlaygroundState. Keep them as booleans so
// Mustache presence sections do not treat the non-empty string "false" as true.
export function renderHiddenBooleanControl(prop, value = false) {
  const checked = value === true || value === "true";
  return `<input type="checkbox" hidden data-prop="${escapeHtml(prop)}"${checked ? " checked" : ""}>`;
}

export function renderHiddenPropControl(recipe, prop, value) {
  const definition = propDefinitions(recipe).find((candidate) => candidate.name === prop);
  return definition?.type === "boolean"
    ? renderHiddenBooleanControl(prop, value)
    : renderHiddenValueControl(prop, value);
}

export function renderVisibleTextControlFieldset(legend, prop, value, options = {}) {
  const fieldId = options.id ?? `playground-${prop}`;
  const legendId = `${fieldId}-legend`;
  const placeholder = options.placeholder
    ? ` placeholder="${escapeHtml(options.placeholder)}"`
    : "";
  const list = options.list ? ` list="${escapeHtml(options.list)}"` : "";
  const datalist = options.datalist
    ? `\n<datalist id="${escapeHtml(
        options.list
      )}" data-material-symbols-options></datalist>`
    : "";
  const autocomplete = options.autocomplete
    ? ` autocomplete="${escapeHtml(options.autocomplete)}"`
    : "";
  const spellcheck = options.spellcheck === false ? ' spellcheck="false"' : "";
  const control = options.list || options.datalist
    ? `<input class="input" type="text" id="${escapeHtml(
        fieldId
      )}" data-prop="${escapeHtml(prop)}" value="${escapeHtml(
        value ?? ""
      )}" aria-labelledby="${escapeHtml(
        legendId
      )}"${placeholder}${list}${autocomplete}${spellcheck}>${datalist}`
    : `<n-input size="14" type="text" input-id="${escapeHtml(
        fieldId
      )}" label="" show-label="false" data-prop="${escapeHtml(
        prop
      )}" value="${escapeHtml(value ?? "")}"${placeholder}${autocomplete}${spellcheck}></n-input>`;
  const extraAttrs = options.extraAttrs ?? "";
  return renderVisibleControlFieldset(
    legend,
    control,
    { extraAttrs, infoNote: [options.infoNote, options.note].filter(Boolean).join("\n") },
    legendId,
  );
}

export function renderHiddenTextControl(body) {
  const inputTag = body.match(
    /<n-input\b(?=[^>]*\btype="(?:text|search)")(?=[^>]*\bdata-prop="([^"]+)")[^>]*>[\s\S]*?<\/n-input>/
  )?.[0] ?? body.match(
    /<input\b(?=[^>]*\btype="(?:text|search)")(?=[^>]*\bdata-prop="([^"]+)")[^>]*>/
  )?.[0];
  if (!inputTag) return "";

  const remainder = body
    .trim()
    .replace(inputTag, "")
    .replace(/<datalist\b[\s\S]*?<\/datalist>/g, "")
    .replace(/<p class="field-description">[\s\S]*?<\/p>/g, "")
    .trim();

  if (remainder) return "";

  const prop = inputTag.match(/\bdata-prop="([^"]+)"/)?.[1] ?? "";
  const value = inputTag.match(/\bvalue="([^"]*)"/)?.[1] ?? "";
  return `<input type="hidden" data-prop="${prop}" value="${value}">`;
}

export function renderSelectControl(
  prop,
  options,
  selected = "",
  label = displayPropName(prop),
  { defaultValue } = {},
) {
  const normalizedOptions = options.map((option) => ({
    value: String(typeof option === "string" ? option : option.value),
    label: String(typeof option === "string" ? option : option.label),
  }));
  const selectedOption =
    normalizedOptions.find((option) => option.value === String(selected)) ??
    normalizedOptions[0];
  if (!selectedOption) return "";

  // The Configuration choice rule picks Toggle Group or Select; the enclosing
  // Field label names the control.
  return renderConfigurationChoice({
    options: normalizedOptions,
    value: selectedOption.value,
    defaultValue,
    attributes: { "data-prop": prop },
  });
}

// One boolean: a Switch that renderControlFieldset places in a horizontal
// Field whose label names it, at the row end.
export function renderBooleanControl(prop, label, value = false) {
  const checked = value === true || String(value).toLowerCase() === "true";
  return `<n-switch size="14" data-prop="${escapeHtml(prop)}" label="${escapeHtml(label)}"${
    checked ? " checked" : ""
  }></n-switch>`;
}

export function renderControlBody(control, note = "") {
  // The field renderer moves this authored help into the label note.
  return note ? `${renderControlNote(note)}\n${control}` : control;
}

export function renderCheckboxListControl(prop, options, selected = [], { separator = ",", emptyValue = "" } = {}) {
  const selectedSet = new Set(selected.map(String));
  return options
    .map((option) => {
      const value = typeof option === "string" ? option : option.value;
      const label = typeof option === "string" ? option : option.label;
      const checked = selectedSet.has(String(value)) ? " checked" : "";
      return `<n-checkbox size="14" data-prop="${escapeHtml(
        prop
      )}" data-value="${escapeHtml(value)}" data-separator="${escapeHtml(separator)}"${emptyValue ? ` data-empty-value="${escapeHtml(emptyValue)}"` : ""} value="${escapeHtml(value)}" label="${escapeHtml(
        label
      )}"${checked}></n-checkbox>`;
    })
    .join("\n");
}

export function renderContentSlotsControl(
  recipe,
  prop = "slots",
  {
    trailingProp = "trailing",
    selected,
    exclude = [],
    rules: suppliedRules,
    owner = recipe.slug,
    legend = displayPropName(prop),
    infoNote = "",
  } = {},
) {
  const rules = suppliedRules ?? recipe.contentSlots ?? recipe.playgroundSlots;
  if (!rules) return "";
  const excluded = new Set(exclude);
  const visibleRules = {
    ...rules,
    values: rules.values.filter((value) => !excluded.has(value)),
    defaults: rules.defaults.filter((value) => !excluded.has(value)),
  };
  const controls = renderCheckboxListControl(
    prop,
    visibleRules.values,
    (Array.isArray(selected)
      ? selected.filter((value) => !excluded.has(value))
      : visibleRules.defaults),
    { separator: " ", emptyValue: recipe.contentSlots?.allowEmpty ? "none" : "" },
  );
  return renderControlFieldset(legend, controls, {
    infoNote,
    extraAttrs: `data-content-slot-rules="${escapeHtml(JSON.stringify(visibleRules))}" data-content-slot-owner="${escapeHtml(owner)}" data-content-slot-trailing="${escapeHtml(trailingProp)}"`,
    ...(recipe.slug === "button" ? { infoNote: "Choose label with optional start/end icons, or icon-only by itself. icon-only disables the other choices; turn it off to restore your previous composition. The icon glyph never supplies the accessible name." } : {}),
  });
}

export function contentSlotsConstraintScript(recipe) {
  if (!recipe.contentSlots && !recipe.playgroundSlots) return "";
  return `<script type="module">
    ${contentSlotRuntime}
    const contentSlotsRoot = document.querySelector('[data-playground-id="${recipe.slug}-playground"]');
    const savedContentSelections = new WeakMap();
    function syncContentSlotControls(event) {
      if (!contentSlotsRoot || (event && !contentSlotsRoot.contains(event.target))) return;
      contentSlotsRoot.querySelectorAll('[data-content-slot-rules]').forEach((fieldset) => {
        const rules = JSON.parse(fieldset.dataset.contentSlotRules);
        const owner = fieldset.dataset.contentSlotOwner;
        const inputs = Array.from(fieldset.querySelectorAll('n-checkbox[data-value]'));
        const changed = event?.composedPath?.().find((node) => node?.matches?.('n-checkbox[data-value]'))
          || event?.target?.closest?.('n-checkbox[data-value]');
        const target = inputs.includes(changed) ? changed : null;
        let selected = inputs.filter((input) => input.checked === undefined ? input.hasAttribute("checked") : Boolean(input.checked)).map((input) => input.dataset.value);
        if (target?.checked) selected = [...selected.filter((value) => value !== target.dataset.value), target.dataset.value];
        const standalone = rules.standalone || [];
        if (target && standalone.includes(target.dataset.value) && !target.checked) {
          selected = savedContentSelections.get(fieldset) || selected;
          savedContentSelections.delete(fieldset);
        }
        const trailingControl = contentSlotsRoot.querySelector('[data-playground-controls] [data-prop="' + fieldset.dataset.contentSlotTrailing + '"]');
        const trailing = String(trailingControl?.value ?? trailingControl?.getAttribute("value") ?? "") || "none";
        if (owner === "chip" && trailing !== "none") selected = selected.filter((value) => value !== "end-icon");
        const solo = selected.find((value) => standalone.includes(value));
        if (solo) {
          const previous = selected.filter((value) => !standalone.includes(value));
          if (previous.length) savedContentSelections.set(fieldset, previous);
          selected = [solo];
        } else if (owner === "button" && !selected.includes("label")) {
          selected.unshift("label");
        }
        const normalized = !selected.length && rules.allowEmpty
          ? []
          : resolveContentSlots((selected.length ? selected : rules.defaults).join(" "), rules) || rules.defaults;
        inputs.forEach((input) => {
          const checked = normalized.includes(input.dataset.value);
          const disabled = (rules.required || []).includes(input.dataset.value) || (solo && input.dataset.value !== solo) || (owner === "button" && !solo && input.dataset.value === "label") || (owner === "chip" && trailing !== "none" && input.dataset.value === "end-icon");
          input.checked = checked;
          input.toggleAttribute("checked", checked);
          input.disabled = disabled;
          input.toggleAttribute("disabled", disabled);
        });
      });
    }
    document.addEventListener("input", syncContentSlotControls, { capture: true });
    document.addEventListener("change", syncContentSlotControls, { capture: true });
    document.addEventListener("checkbox-change", syncContentSlotControls, { capture: true });
    document.addEventListener("toggle-group-change", syncContentSlotControls, { capture: true });
    document.addEventListener("select-change", syncContentSlotControls, { capture: true });
    syncContentSlotControls();
  </script>`;
}

export function playgroundDefaultProps(recipe, example) {
  return {
    ...(recipe.defaults ?? {}),
    ...(example.props ?? {}),
    ...(recipe.playgroundDefaults ?? {}),
    // Brand examples demonstrate an opt-in; they must not redefine the
    // component's initial Playground appearance.
    ...(recipe.variants?.appearance?.includes("neutral") ? { appearance: recipe.defaults?.appearance ?? "neutral" } : {}),
    ...((recipe.contentSlots ?? recipe.playgroundSlots) ? { slots: (recipe.contentSlots ?? recipe.playgroundSlots).defaults.join(" ") } : {}),
    ...(recipe.defaults?.size === "16" && JSON.stringify(recipe.variants?.size) === '["14","16","18"]' ? { size: "16" } : {}),
  };
}

export function renderInitialPlaygroundTemplate(template, state) {
  let output = String(template ?? "");
  let previous;

  do {
    previous = output;
    output = output.replace(
      /\{\{#(\w[\w-]*)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
      (_, key, body) => (state[key] ? body : ""),
    );
    output = output.replace(
      /\{\{\^(\w[\w-]*)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
      (_, key, body) => (state[key] ? "" : body),
    );
  } while (output !== previous);

  return output.replace(
    /\{\{(\w[\w-]*)\}\}/g,
    (_, key) => (state[key] != null ? String(state[key]) : ""),
  );
}

export function playgroundLabelDefault(recipe, example) {
  const defaults = {
    button: "Save changes",
    card: "Card",
    tag: "tag",
  };
  return defaults[recipe.slug] ?? example.title ?? recipe.name;
}

export function playgroundControlGuidance(recipe, prop) {

  // A showLabel Switch reads "label", as the description Switch reads
  // "description".
  if (prop.name === "showLabel") {
    return {
      label: "label",
      legend: "label",
      note: "Off keeps the label visually hidden: it still names the control, and the code writes show-label=\"false\".",
    };
  }

  if (prop.name === "size") {
    return {
      label: "size",
    };
  }

  if (recipe.slug === "switch" && prop.name === "size") {
    return {
      optionLabels: {
        sm: "20",
        md: "24",
      },
    };
  }

  if (recipe.slug === "table" && prop.name === "borderRadius") {
    return {
      label: "border-radius",
    };
  }

  if (recipe.slug === "table-of-contents") {
    const guidance = {
      mode: {
        note: "rail keeps one compact tick per section; each tick links to its section and the panel shows the section being explored. list displays all navigation links directly.",
      },
      panel: {
        note: "single (Single section) shows the title of the explored section beside its tick. all (All sections) shows every section link at its natural height with the explored row aligned to its tick. Keyboard focus and touch always open all sections.",
      },
      position: {
        note: "viewport-left and viewport-right sit inside the visible scrollport edge. content-left and content-right sit just outside the edge of the linked content: the Content Layout reading lane, or the element that contains every linked section. The rail stays vertically centred while scrolling. sticky (list mode) keeps the list in page flow beside the content and holds it at the top of its scrolling area while the content scrolls. Omit position to keep the rail in page flow (component default); this Playground starts at content-right.",
      },
      listItemSurface: {
        label: "list-item-surface",
        note: "Treats each List item. filled uses a background, outlined uses a keyline, and text uses emphasis without a painted row.",
      },
      appearance: {
        label: "appearance",
      },
      borderRadius: {
        label: "border-radius",
        note: "Rounds each navigation row. Omitted, rows follow size: 6 at 14, 8 at 16 and 18. 800 gives compact labels a capsule shape, and 8 suits dense multiline labels. The parent nav and expanded Rail panel keep separate geometry.",
      },
      surface: {
        label: "surface",
        note: "Applies the shared container surface to the internal List and the expanded rail panel.",
      },
    };

    return guidance[prop.name] ?? {};
  }

  if (recipe.slug === "tag") {
    const guidance = {
      surface: {
        label: "surface",
      },
    };

    return guidance[prop.name] ?? {};
  }

  if (recipe.slug !== "combobox") return {};

  const guidance = {
    value: {
      placeholder: "banana",
    },
    defaultValue: {
      placeholder: "Mango",
    },
    emptyText: {
      placeholder: "No fruits found.",
    },
    multiple: {
      label: "multiple",
      note: "Select more than one item. Selected items appear as removable chips.",
    },
  };

  return guidance[prop.name] ?? {};
}

// Routing/labelling props with no visual effect on the playground stage.
const TOAST_FIXED_PLAYGROUND_BEHAVIOR_PROPS = new Set([
  "name",
  "hotkey",
  "containerLabel",
  "closeLabel",
  // Pinned off in the playground: the stage re-renders on control changes,
  // and a body-portaled host would survive each re-render as a duplicate.
  "portal",
]);

// Validation and availability states belong in the Preview examples. Retain
// their boolean defaults without exposing Configuration controls.
export const PREVIEW_ONLY_PLAYGROUND_PROPS = new Set(["invalid", "disabled"]);

// Switch state and form props remain part of the public API, but the single
// Playground mode keeps its controls focused on size and optional content.
const SWITCH_VISIBLE_PLAYGROUND_PROPS = new Set(["size"]);

// Stack-level auto-dismiss choices; Infinity keeps toasts until dismissed.
// Each option reads its submitted literal; the seconds go in the note.
export const TOAST_PLAYGROUND_DURATIONS = ["1500", "4000", "8000", "Infinity"];

export function shouldUseHiddenPlaygroundControl(recipe, prop) {
  if (PREVIEW_ONLY_PLAYGROUND_PROPS.has(prop.name)) return true;
  if (recipe.slug === "switch") {
    return !SWITCH_VISIBLE_PLAYGROUND_PROPS.has(prop.name);
  }
  return (
    recipe.slug === "toast" &&
    TOAST_FIXED_PLAYGROUND_BEHAVIOR_PROPS.has(prop.name)
  );
}

export function playgroundTextInput(selected, prop, label, placeholder) {
  const inputId = `button-playground-${prop.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  return `<n-input size="14"
  type="text"
  input-id="${escapeHtml(inputId)}"
  data-prop="${escapeHtml(prop)}"
  label="${escapeHtml(label)}"
  show-label="false"
  value="${escapeHtml(selected)}"
  placeholder="${escapeHtml(placeholder)}"
  autocomplete="off"
></n-input>`;
}

// A caller with the recipe passes its appearance values and default, so the
// choice follows the recipe; without them it offers neutral and brand.
export function renderAppearanceControl(name = "appearance", values = ["neutral", "brand"], selected = "neutral") {
  return renderControlFieldset(
    "appearance",
    renderRadioControl(name, values, selected),
    { variantNote: "appearance" },
  );
}

export function tagFieldsetMode(fieldset, mode) {
  if (!fieldset) return fieldset;
  return fieldset.replace(
    /^<(n-field(?:-set)?)(?=[\s>])/,
    (_, tag) => `<${tag} data-mode-only="${escapeHtml(mode)}"`
  );
}

// One Props group for renderPlaygroundPropGroups: a section Field Set titled by
// its owner. `mode` limits it to one Playground mode; the renderer decides per
// mode whether the group reads as a section or flat.
export function playgroundPropGroup(title, section, controls, { mode = "", attributes = {} } = {}) {
  const modeAttributes = mode ? { "data-mode-only": mode } : {};
  const sectionAttributes = section ? { "data-playground-section": section } : {};
  return {
    title,
    content: Array.isArray(controls) ? controls.filter(Boolean).join("\n\n") : controls,
    attributes: { ...modeAttributes, ...attributes, ...sectionAttributes },
  };
}

// Shared sample copy for optional Description controls. The Playground uses a
// boolean Switch to include or omit this text while the public API remains a
// string attribute.
export const CONTENT_ROLE_DESCRIPTIONS = {
  accordion: "Common questions about your account, plans, payments and cancellations.",
  checkbox: "We only send important account updates.",
  radio: "Shared workspaces for growing teams.",
  switch: "A summary arrives every Monday.",
  textarea: "Visible to your team only.",
  select: "Used on invoices and reports.",
  combobox: "Pick the fruit for this order.",
  drawer: "You are all caught up.",
  field: "Use your work email to sign in.",
  "field-set": "Choose every channel that may reach you.",
  "hover-card": "Supplemental details help readers decide whether to open the full reference.",
  input: "Enter a value using the expected format.",
  popover: "Use this panel to refine the visible results.",
};
export const RADIO_SINGLE_CARD_CONTENT = {
  label: "Virtual Machine",
  description: "Access a managed virtual machine.",
};
export const DESCRIPTION_TOGGLE_DEFAULT_ON_SLUGS = new Set(["textarea"]);

export function renderOptionalDescriptionControl(prop, {
  legend = "description",
  checked = false,
  infoNote = "Description: off keeps the label or legend only. On adds the optional public description API as accessible help; the Playground toggle is boolean, while the generated description value remains text.",
} = {}) {
  return renderControlFieldset(
    legend,
    renderBooleanControl(prop, legend, checked),
    { infoNote },
  );
}

function playgroundDescriptionValue(recipe, defaults = {}) {
  const value = defaults.description ?? propDefinitions(recipe).find((prop) => prop.name === "description")?.default ?? "";
  const normalized = String(value).trim();
  return normalized || CONTENT_ROLE_DESCRIPTIONS[recipe.slug] || `Additional information for ${recipe.name}.`;
}

export function descriptionApiControls(recipe, defaults = {}, {
  checked = String(defaults.description ?? "").trim().length > 0,
  infoNote = "Turn on to include this component's optional Description text. The checkbox includes the example copy; the public API value remains a string.",
} = {}) {
  return [
    renderOptionalDescriptionControl("descriptionEnabled", { checked, infoNote }),
    renderHiddenValueControl("description", playgroundDescriptionValue(recipe, defaults)),
  ];
}

export function renderVisibleControlFieldset(
  legend,
  body,
  { extraAttrs = "", infoNote = "" } = {},
  legendId = "",
  labelSuffix = "",
) {
  if (!body.trim()) return "";
  const control = body;
  const attributes = [extraAttrs, infoNote ? `data-playground-info="${escapeHtml(infoNote)}"` : ""]
    .filter(Boolean).join(" ");
  return renderConfigurationField({
    label: legend,
    labelHtml: `${escapeHtml(legend)}${labelSuffix}`,
    content: control,
    extraAttributes: attributes,
    labelId: legendId,
  });
}
