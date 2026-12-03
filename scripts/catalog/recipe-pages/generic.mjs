// Generic Playground controls and templates for recipes without their own.

import { renderConfigurationField } from "../../../src/patterns/configuration/configuration.mjs";
import { escapeHtml, propDefinitions, kebabAttrName } from "../../lib/recipe-shared.mjs";
import { isContentSlotDrivenProp } from "./markup.mjs";
import { COUNTER_PLAYGROUND_PROPS, counterPlaygroundAttributes, counterPlaygroundContractEntries, counterPlaygroundControls, hasCounterPlayground } from "./counter-controls.mjs";
import {
  displayPropName,
  renderControlFieldset,
  playgroundAxisVisibilityAttrs,
  recipePropDefault,
  renderRadioControl,
  renderPlaygroundModeControl,
  renderCardGridTemplateColumnsControl,
  renderTextControl,
  renderHiddenValueControl,
  renderHiddenPropControl,
  renderVisibleTextControlFieldset,
  renderBooleanControl,
  renderCheckboxListControl,
  renderControlBody,
  renderContentSlotsControl,
  playgroundDefaultProps,
  playgroundLabelDefault,
  playgroundControlGuidance,
  TOAST_PLAYGROUND_DURATIONS,
  shouldUseHiddenPlaygroundControl,
  DESCRIPTION_TOGGLE_DEFAULT_ON_SLUGS,
  descriptionApiControls,
} from "./controls.mjs";
import {
  tableOfContentsPlaygroundHtmlTemplate,
} from "./collections.mjs";

const TABS_PLAYGROUND_SAMPLE_ICONS = "home,code,settings";

/**
 * playgroundOptions folds optional add-ons into one Checkbox Field Set,
 * "option", closing Configuration. Each Checkbox submits one canonical
 * literal of its prop or slot, and an unchecked prop uses emptyValue or its
 * default; requires (prop:value|value;…) names the choices an option needs
 * to render, which the page moves there when it is checked.
 */
function renderPlaygroundOptions(recipe, defaults) {
  const checks = recipe.playgroundOptions.map(({ prop, value, label, requires, emptyValue }) => {
    const selected = String(defaults[prop] ?? "").split(/\s+/).includes(value);
    const box = renderCheckboxListControl(prop, [{ value, label: label ?? prop }], selected ? [value] : [], {
      separator: " ",
      emptyValue: emptyValue ?? String(recipePropDefault(recipe, prop) ?? ""),
    });
    return requires ? box.replace("<n-checkbox ", `<n-checkbox data-playground-requires="${escapeHtml(requires)}" `) : box;
  });
  const notes = [...new Set(recipe.playgroundOptions.map((option) => option.prop))].map((prop) => {
    const labels = recipe.playgroundOptions.filter((option) => option.prop === prop).map((option) => option.label ?? prop);
    const note = playgroundControlGuidance(recipe, { name: prop, type: "string" }).note;
    return note ? `• ${labels.join(", ")}: ${note}` : "";
  }).filter(Boolean);
  return renderControlFieldset("option", checks.join("\n"), { infoNote: notes.join("\n") });
}

export function genericPlaygroundControls(recipe, defaultExample) {

  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const groups = [];
  const optionProps = new Set((recipe.playgroundOptions ?? []).map((option) => option.prop));
  const counterBlock = hasCounterPlayground(recipe);
  if (recipe.playgroundModes?.length) {
    groups.push(renderPlaygroundModeControl(recipe.playgroundModes));
  }
  if (Object.prototype.hasOwnProperty.call(recipe.playgroundDefaults ?? {}, "options")) {
    groups.push(renderHiddenValueControl("options", defaults.options ?? ""));
  }

  for (const prop of propDefinitions(recipe)) {
    if (prop.playgroundControl === false || optionProps.has(prop.name)) continue;
    // counter and its counter-limit follow read-only in the Props.
    if (counterBlock && COUNTER_PLAYGROUND_PROPS.has(prop.name)) {
      if (prop.name === "counter") groups.push(...counterPlaygroundControls(recipe, defaults));
      continue;
    }
    if (recipe.playgroundDefaults?.options && ["items", "options"].includes(prop.name)) continue;
    if (prop.name === "open" || (recipe.slug === "dropdown-menu" && prop.name === "disabled")) continue;
    const propGroups = groups;
    if (recipe.contentSlots && prop.name === "slots") {
      propGroups.push(renderContentSlotsControl(recipe));
      if (recipe.slug === "tabs") {
        propGroups.push(renderHiddenValueControl("icon", defaults.icon || TABS_PLAYGROUND_SAMPLE_ICONS));
      }
      continue;
    }
    if (isContentSlotDrivenProp(recipe, prop)) continue;

    // Switch exposes only size in the Playground. Its boolean state props
    // must stay out of the generated state entirely: hidden text inputs would
    // turn the string "false" into a truthy mustache value and render
    // attributes such as disabled on the default specimen.
    if (recipe.slug === "switch" && prop.type === "boolean") continue;

    const sample = recipe.slug === "tabs" ? { icon: TABS_PLAYGROUND_SAMPLE_ICONS, counts: "3,6,9" } : {};
    let current = defaults[prop.name] ?? prop.default ?? "";
    if (recipe.slug === "tabs" && current === "" && sample[prop.name]) current = sample[prop.name];
    if (prop.name === "description" && prop.type === "string") {
      propGroups.push(...descriptionApiControls(recipe, { ...defaults, description: current }, {
        checked: DESCRIPTION_TOGGLE_DEFAULT_ON_SLUGS.has(recipe.slug) || String(current).trim().length > 0,
      }));
      continue;
    }
    const visibilityAttrs = playgroundAxisVisibilityAttrs(
      recipe,
      prop.name,
      defaults,
    );
    const fieldsetOptions = (options = {}) => ({
      ...options,
      extraAttrs: [visibilityAttrs, options.extraAttrs]
        .filter(Boolean)
        .join(" "),
    });
    if (shouldUseHiddenPlaygroundControl(recipe, prop)) {
      propGroups.push(renderHiddenPropControl(recipe, prop.name, current));
      continue;
    }

    if (recipe.slug === "toast" && prop.name === "duration") {
      propGroups.push(
        renderControlFieldset(
          displayPropName(prop.name),
          renderControlBody(
            renderRadioControl(
              prop.name,
              TOAST_PLAYGROUND_DURATIONS,
              String(current),
              { defaultValue: recipePropDefault(recipe, prop.name) },
            ),
            "Milliseconds before a toast dismisses itself: 1500 is 1.5s, 4000 is 4s, 8000 is 8s. Infinity keeps toasts until dismissed.",
          ),
          fieldsetOptions(),
        ),
      );
      continue;
    }

    if (
      recipe.slug === "card-grid" &&
      prop.name === "gridTemplateColumns" &&
      Array.isArray(prop.type)
    ) {
      propGroups.push(
        renderConfigurationField({
          label: displayPropName(prop.name),
          content: renderCardGridTemplateColumnsControl(prop.type, current).replace('label="grid-template-columns"', 'label=""'),
          attributes: { "data-variant-note": "grid-template-columns", "data-playground-info": "auto fits as many tracks as the available width allows. Choose a track count or custom to enter a count from 1 to 12. custom is an example editor choice; generated code uses the entered number." },
        }),
      );
      continue;
    }

    const guidance = playgroundControlGuidance(recipe, prop);
    if (Array.isArray(prop.type)) {
      // Select's floating popup always keeps its boundary in Configuration.
      // The public transparent value stays accepted.
      const controlValues = recipe.slug === "select" && prop.name === "surface"
        ? prop.type.filter((value) => value !== "transparent")
        : prop.type;
      const values = guidance.optionLabels
        ? controlValues.map((value) => ({
            value,
            label: guidance.optionLabels[value] ?? value,
          }))
        : controlValues;
      // A choice that matters only under another control's value names it
      // (Dialog's close-placement under show-heading off); hidden, it leaves
      // the state, so its template attribute is a presence section.
      const guidanceVisibility = guidance.visibleWhen
        ? `data-playground-visible-when="${escapeHtml(`${guidance.visibleWhen.axis}:${guidance.visibleWhen.value}`)}"${String(defaults[guidance.visibleWhen.axis] ?? "") === guidance.visibleWhen.value ? "" : " hidden"}`
        : "";
      propGroups.push(
        renderControlFieldset(
          guidance.label ?? displayPropName(prop.name),
          renderRadioControl(prop.name, values, current, {
            defaultValue: recipePropDefault(recipe, prop.name),
          }),
          fieldsetOptions({
            extraAttrs: guidanceVisibility,
            variantNote: visibilityAttrs ? displayPropName(prop.name) : "",
            infoNote:
              recipe.slug === "select" && prop.name === "surface"
                ? "• outlined: frames the listbox with a border.\n• elevated: adds the floating shadow and a quiet edge."
                : "",
          }),
        )
      );
      continue;
    }

    if (prop.type === "boolean") {
      const label = guidance.label ?? displayPropName(prop.name);
      propGroups.push(
        renderControlFieldset(
          guidance.legend ?? displayPropName(prop.name),
          renderControlBody(
            renderBooleanControl(
              prop.name,
              label,
              current === true || current === "true"
            ),
            guidance.note,
          ),
          fieldsetOptions(),
        ),
      );
      continue;
    }

    if (prop.type === "string") {
      // Field and Field Set edit their copy in visible text Fields.
      if (["field", "field-set"].includes(recipe.slug)) {
        propGroups.push(renderVisibleTextControlFieldset(
          prop.name === "legend" ? "Group title" : prop.displayName ?? displayPropName(prop.name),
          prop.name,
          current,
          { id: `${recipe.slug}-playground-${prop.name}`, note: guidance.note ?? prop.description, placeholder: guidance.placeholder },
        ));
        continue;
      }
      propGroups.push(
        renderControlFieldset(
          displayPropName(prop.name),
          renderControlBody(
            renderTextControl(prop.name, current, {
              placeholder: guidance.placeholder,
            }),
            guidance.note,
          ),
          fieldsetOptions(),
        ),
      );
    }
  }

  // A recipe without a public slots prop may still offer Playground slots
  // (playgroundSlots, as the Slider's start and end units do): the same
  // checkbox question drives the stage template's {{#slots<Name>}} flags.
  if (recipe.playgroundSlots && !recipe.contentSlots && !optionProps.has("slots")) {
    groups.push(renderContentSlotsControl(recipe, "slots", {
      infoNote: playgroundControlGuidance(recipe, { name: "slots", type: "string" }).note ?? "",
    }));
  }
  if (optionProps.size) groups.push(renderPlaygroundOptions(recipe, defaults));

  if ((recipe.slots ?? []).some((slot) => slot.name === "default")) {
    const hasLabelProp = propDefinitions(recipe).some(
      (prop) => prop.name === "label"
    );
    if (!hasLabelProp) {
      groups.push(
        renderControlFieldset(
          "label",
          renderTextControl(
            "label",
            playgroundLabelDefault(recipe, defaultExample)
          )
        )
      );
    }
  }

  return groups.filter(Boolean).join("\n\n");
}

// Only a boolean the Playground holds in its state may write "false": one
// without a control would read as off and override its default.
function booleanOffWritesFalse(recipe, prop) {
  const optionProps = new Set((recipe.playgroundOptions ?? []).map((option) => option.prop));
  return (prop.default === true || prop.default === "true")
    && prop.playgroundControl !== false
    && !optionProps.has(prop.name)
    && recipe.slug !== "switch";
}

export function genericPlaygroundHtmlTemplate(recipe) {
  if (recipe.playgroundStage?.web) {
    return recipe.playgroundStage.web;
  }

  if (recipe.slug === "tabs") {
    return `<n-tabs slots="{{slots}}" items="{{items}}" active="{{active}}"{{#value}} value="{{value}}"{{/value}} label="{{label}}" layout="{{layout}}" appearance="{{appearance}}" surface="{{surface}}" indicator="{{indicator}}" shape="{{shape}}" size="{{size}}" orientation="{{orientation}}"{{#slotsStartIcon}} icon="{{icon}}"{{/slotsStartIcon}}{{#slotsEndNumber}} counts="{{counts}}"{{/slotsEndNumber}}></n-tabs>`;
  }

  if (recipe.slug === "toast") {
    const toastId = `${recipe.slug}-playground-toast`;
    const toastButtons = [
      ["Show toast", { heading: "Event created", description: "Monday, June 15 at 9:00." }],
      ["Success", { heading: "Saved", description: "The component is ready.", messageTone: "success" }],
      ["Warning", { heading: "Check details", description: "Some fields need attention.", messageTone: "warning" }],
      ["Danger", { heading: "Upload failed", description: "Check the file size.", messageTone: "danger" }],
      ["Note", { heading: "Heads up", description: "A new version is available.", messageTone: "note" }],
      ["Action + cancel", { heading: "Moved", description: "The component was moved to Drafts.", action: { label: "Undo" }, cancel: { label: "Dismiss" } }],
    ].map(([label, options]) => {
      const serializedOptions = escapeHtml(JSON.stringify(options));
      return `<n-button surface="outlined" data-live-preview-action="toast" data-live-preview-target="${toastId}" data-live-preview-options="${serializedOptions}" onclick="document.getElementById('${toastId}').show(${serializedOptions})"><span class="button__label">${label}</span></n-button>`;
    }).join("");
    const promiseOptions = escapeHtml(JSON.stringify({ loading: "Saving changes…", success: "Changes saved", error: "Could not save" }));
    return `<div style="display:flex;flex-wrap:wrap;gap:var(--spacing-8);">${toastButtons}<n-button surface="outlined" data-live-preview-action="toast-promise" data-live-preview-target="${toastId}" data-live-preview-options="${promiseOptions}" data-live-preview-delay="1600" onclick="document.getElementById('${toastId}').promiseToast(new Promise(function (resolve) { setTimeout(resolve, 1600); }), ${promiseOptions})"><span class="button__label">Promise</span></n-button></div><n-toast id="${toastId}" portal="false" position="{{position}}"{{#expand}} expand{{/expand}}{{#visibleToasts}} visible-toasts="{{visibleToasts}}"{{/visibleToasts}}{{#closeButton}} close-button{{/closeButton}}{{#richColors}} rich-colors{{/richColors}}{{#duration}} duration="{{duration}}"{{/duration}}></n-toast>`;
  }
  if (recipe.slug === "breadcrumb") {
    return `<n-breadcrumb{{#label}} label="{{label}}"{{/label}} truncate="{{truncate}}"{{#collapse}} collapse{{/collapse}}{{#underline}} underline{{/underline}}{{#items}} items="{{items}}"{{/items}}{{#href}} href="{{href}}"{{/href}}></n-breadcrumb>`;
  }
  if (recipe.slug === "table-of-contents") return tableOfContentsPlaygroundHtmlTemplate();

  const counterBlock = hasCounterPlayground(recipe);
  const attrs = propDefinitions(recipe)
    .filter((prop) => !isContentSlotDrivenProp(recipe, prop))
    .filter((prop) => prop.name !== "open" && !(recipe.slug === "dropdown-menu" && prop.name === "disabled"))
    .map((prop) => {
      if (counterBlock && COUNTER_PLAYGROUND_PROPS.has(prop.name))
        return prop.name === "counter" ? counterPlaygroundAttributes() : "";
      const attr = prop.attribute || kebabAttrName(prop.name);
      // read-only hides the placeholder, so an empty field takes the recipe's
      // sample value while read-only is on.
      if (prop.name === "value" && recipe.playgroundReadOnlyValue)
        return `{{#value}} ${attr}="{{value}}"{{/value}}{{#readOnly}}{{^value}} ${attr}="${escapeHtml(recipe.playgroundReadOnlyValue)}"{{/value}}{{/readOnly}}`;
      // A boolean that defaults to true is on without its attribute, so its
      // Switch turned off writes attr="false" (show-label="false").
      if (prop.type === "boolean")
        return booleanOffWritesFalse(recipe, prop)
          ? `{{^${prop.name}}} ${attr}="false"{{/${prop.name}}}`
          : `{{#${prop.name}}} ${attr}{{/${prop.name}}}`;
      if (prop.name === "description")
        return `{{#descriptionEnabled}} ${attr}="{{description}}"{{/descriptionEnabled}}`;
      if (prop.type === "string")
        return `{{#${prop.name}}} ${attr}="{{${prop.name}}}"{{/${prop.name}}}`;
      if (recipe.axisVisibleWhen?.[prop.name])
        return `{{#${prop.name}}} ${attr}="{{${prop.name}}}"{{/${prop.name}}}`;
      // A number with no value writes nothing (no maxlength="").
      if (prop.type === "number")
        return `{{#${prop.name}}} ${attr}="{{${prop.name}}}"{{/${prop.name}}}`;
      // Only an enum with a control always holds a value. Any other prop (an
      // object such as anchor-rect or parts, or one kept out of the
      // Playground) writes its attribute only while the state carries one,
      // so a prop with no control never writes attr="".
      if (!Array.isArray(prop.type) || prop.playgroundControl === false)
        return `{{#${prop.name}}} ${attr}="{{${prop.name}}}"{{/${prop.name}}}`;
      return ` ${attr}="{{${prop.name}}}"`;
    })
    .join("");

  // Select's default slot takes an authored native control,
  // not label text: the label is the host's attribute, and words written in
  // the slot would show beside the rendered label.
  const defaultSlot = (recipe.slots ?? []).some(
    (slot) => slot.name === "default"
  )
    ? ["popover", "textarea", "select"].includes(recipe.slug)
      ? ""
      : `<span>${"{{label}}"}</span>`
    : "";
  return `<${recipe.tag}${attrs}>${defaultSlot}</${recipe.tag}>`;
}

export function playgroundScssTemplate(recipe) {
  if (recipe.slug === "card-grid") {
    return `@use "src/components/card-grid/card-grid.tokens";
@use "src/components/card-grid/card-grid";`;
  }

  return `@use "src/components/${recipe.slug}/${recipe.slug}.tokens";
@use "src/components/${recipe.slug}/${recipe.slug}";

.${recipe.slug}-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12);
}`;
}

export function playgroundContractTemplate(recipe) {
  if (recipe.slug === "tabs") {
    return `{
  "component": "Tabs",
  "properties": {
    "slots": "{{slots}}",
    "items": "{{items}}",
    "active": "{{active}}",
    "value": "{{value}}",
    "label": "{{label}}",
    "layout": "{{layout}}",
    "appearance": "{{appearance}}",
    "surface": "{{surface}}",
    "indicator": "{{indicator}}",
    "shape": "{{shape}}",
    "size": "{{size}}",
    "orientation": "{{orientation}}"{{#slotsStartIcon}},
    "icon": "{{icon}}"{{/slotsStartIcon}}{{#slotsEndNumber}},
    "counts": "{{counts}}"{{/slotsEndNumber}}
  }
}`;
  }

  const counterBlock = hasCounterPlayground(recipe);
  const props = propDefinitions(recipe)
    .filter((prop) => prop.playgroundControl !== false)
    .filter((prop) => !(counterBlock && COUNTER_PLAYGROUND_PROPS.has(prop.name)))
    .filter((prop) => !(recipe.playgroundDefaults?.options && prop.name === "items"))
    .filter((prop) => !isContentSlotDrivenProp(recipe, prop) && !(recipe.slug === "dropdown-menu" && prop.name === "disabled"));
  const conditionalProps = props.filter(
    (prop) => recipe.axisVisibleWhen?.[prop.name],
  );
  const unconditionalProps = props.filter(
    (prop) => !recipe.axisVisibleWhen?.[prop.name],
  );
  const conditionalEntries = conditionalProps
    .map(
      (prop) =>
        `{{#${prop.name}}}    "${displayPropName(prop.name)}": "{{${prop.name}}}",\n{{/${prop.name}}}`,
    )
    .join("");
  const unconditionalEntries = unconditionalProps
    .map((prop) => prop.name === "description"
      ? `    "description": "{{#descriptionEnabled}}{{description}}{{/descriptionEnabled}}"`
      : `    "${displayPropName(prop.name)}": "{{${prop.name}}}"`)
    .join(",\n");
  const propEntries = `${counterBlock ? counterPlaygroundContractEntries() : ""}${conditionalEntries}${unconditionalEntries}`;
  return `{
  "component": "${recipe.name}",
  "properties": {
${propEntries || "    "}
  }
}`;
}
