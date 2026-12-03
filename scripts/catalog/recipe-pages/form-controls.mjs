// Playground controls and templates: Radio, Checkbox, Switch, Input, Combobox,
// Toggle, and the Field family.

import { renderPlaygroundPropGroups } from "../../../src/patterns/playground/playground.mjs";
import { escapeHtml, pascalCaseFromKebab } from "../../lib/recipe-shared.mjs";
import {
  renderControlFieldset,
  recipePropDefault,
  renderRadioControl,
  renderPlaygroundModeControl,
  renderTextControl,
  renderHiddenValueControl,
  renderHiddenTextControl,
  renderSelectControl,
  renderBooleanControl,
  renderContentSlotsControl,
  playgroundDefaultProps,
  renderAppearanceControl,
  tagFieldsetMode,
  playgroundPropGroup,
  CONTENT_ROLE_DESCRIPTIONS,
  RADIO_SINGLE_CARD_CONTENT,
  renderOptionalDescriptionControl,
  descriptionApiControls,
  playgroundControlGuidance,
} from "./controls.mjs";
import { playgroundScssTemplate } from "./generic.mjs";
import { counterPlaygroundAttributes, counterPlaygroundContractEntries, counterPlaygroundControls } from "./counter-controls.mjs";

export function radioPlaygroundControls() {
  const modeControl = renderPlaygroundModeControl();

  const singleControls = [
    renderAppearanceControl(),
    renderControlFieldset("label", renderTextControl("label", "Pro")),
    renderOptionalDescriptionControl("descriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps the option label only. On adds accessible supporting text below it in every kind. List help is one body size smaller and uses foreground-dim3. The Playground control is boolean; the generated description value remains text.",
    }),
    renderControlFieldset("size", renderRadioControl("size", ["14", "16", "18"], "16")),
    renderControlFieldset("kind", renderRadioControl("kind", ["base", "card", "list"], "base")),
  ].map((fs) => tagFieldsetMode(fs, "single"));

  const groupControls = [
    renderAppearanceControl("groupAppearance"),
    renderControlFieldset(
      "legend",
      renderTextControl("groupLegend", "Which plan fits your team?")
    ),
    renderOptionalDescriptionControl("groupDescriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps the group legend only. On adds the optional public description API directly below the legend and connects it to the radiogroup as its accessible description. The Playground control is boolean; the generated description value remains text.",
    }),
    renderControlFieldset(
      "orientation",
      renderRadioControl(
        "groupOrientation",
        ["vertical", "horizontal"],
        "vertical"
      )
    ),
    renderControlFieldset("kind", renderRadioControl("groupKind", ["base", "card", "list"], "base")),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  const groupChildControls = [
    renderControlFieldset(
      "size",
      renderRadioControl("childSize", ["14", "16", "18"], "16")
    ),
    renderOptionalDescriptionControl("childDescriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps every option at label only. On adds each option's optional public description API. The Playground control is boolean; the generated description values remain text.",
    }),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  return [
    modeControl,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Radio Props", "radio-props", singleControls, { mode: "single" }),
      playgroundPropGroup("Radio Group Props", "radio-group-props", groupControls, { mode: "group" }),
      playgroundPropGroup("Radio Props", "radio-props", groupChildControls, { mode: "group" }),
    ]),
  ].join("\n\n");
}

export function radioPlaygroundHtmlTemplate() {
  const singleLabel = `{{#kindCard}} label="${RADIO_SINGLE_CARD_CONTENT.label}"{{/kindCard}}{{^kindCard}}{{#label}} label="{{label}}"{{/label}}{{/kindCard}}`;
  const singleDescription = `{{#descriptionEnabled}} description="{{#kindCard}}${RADIO_SINGLE_CARD_CONTENT.description}{{/kindCard}}{{^kindCard}}${CONTENT_ROLE_DESCRIPTIONS.radio}{{/kindCard}}"{{/descriptionEnabled}}`;
  return `{{#modeSingle}}<n-radio appearance="{{appearance}}" size="{{size}}" kind="{{kind}}"${singleLabel}${singleDescription}></n-radio>{{/modeSingle}}{{#modeGroup}}<n-radio-group appearance="{{groupAppearance}}" legend="{{groupLegend}}"{{#groupDescriptionEnabled}} description="You can change plans at any time."{{/groupDescriptionEnabled}} name="plan" value="pro" orientation="{{groupOrientation}}" kind="{{groupKind}}"><n-radio size="{{childSize}}" value="free" label="Free"{{#childDescriptionEnabled}} description="A lightweight setup for trying the workflow."{{/childDescriptionEnabled}}></n-radio><n-radio size="{{childSize}}" value="pro" label="Pro"{{#childDescriptionEnabled}} description="Shared workspaces and stronger controls for growing teams."{{/childDescriptionEnabled}}></n-radio><n-radio size="{{childSize}}" value="enterprise" label="Enterprise"{{#childDescriptionEnabled}} description="Advanced governance for larger organizations."{{/childDescriptionEnabled}}></n-radio></n-radio-group>{{/modeGroup}}`;
}

export function radioPlaygroundScssTemplate() {
  return `@use "src/components/radio/radio.tokens";
@use "src/components/radio/radio";
@use "src/components/radio-group/radio-group.tokens";
@use "src/components/radio-group/radio-group";

.radio-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12);
}`;
}

export function radioPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Radio",
  "properties": {
    "appearance": "{{appearance}}",
    "label": "{{#kindCard}}${RADIO_SINGLE_CARD_CONTENT.label}{{/kindCard}}{{^kindCard}}{{label}}{{/kindCard}}",
    "description": "{{#descriptionEnabled}}{{#kindCard}}${RADIO_SINGLE_CARD_CONTENT.description}{{/kindCard}}{{^kindCard}}${CONTENT_ROLE_DESCRIPTIONS.radio}{{/kindCard}}{{/descriptionEnabled}}",
    "size": "{{size}}",
    "kind": "{{kind}}"
  }
}{{/modeSingle}}{{#modeGroup}}{
  "component": "RadioGroup",
  "properties": {
    "appearance": "{{groupAppearance}}",
    "legend": "{{groupLegend}}",
    "description": "{{#groupDescriptionEnabled}}You can change plans at any time.{{/groupDescriptionEnabled}}",
    "name": "plan",
    "orientation": "{{groupOrientation}}",
    "kind": "{{groupKind}}"
  },
  "children": {
    "size": "{{childSize}}",
    "content": "{{#childDescriptionEnabled}}label + description{{/childDescriptionEnabled}}{{^childDescriptionEnabled}}label{{/childDescriptionEnabled}}"
  }
}{{/modeGroup}}`;
}

export function checkboxPlaygroundControls() {
  const modeControl = renderPlaygroundModeControl();

  const singleControls = [
    renderAppearanceControl(),
    renderControlFieldset(
      "label",
      renderTextControl("label", "Enable notifications")
    ),
    // show-label (recipe default true) is the label Switch the canon names,
    // so the Preview's visually hidden label row can be reproduced.
    renderControlFieldset(
      "label",
      renderBooleanControl("showLabel", "label", true),
      { infoNote: playgroundControlGuidance({ slug: "checkbox" }, { name: "showLabel" }).note },
    ),
    renderOptionalDescriptionControl("descriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps the option label only. On adds the optional public description API below it, connected as the accessible description. A question above one checkbox is a Field label. The Playground control is boolean; the generated description value remains text.",
    }),
    renderControlFieldset("size", renderRadioControl("size", ["14", "16", "18"], "16")),
    renderControlFieldset("click-area", renderRadioControl("clickArea", ["control-and-label", "control"], "control-and-label")),
    renderControlFieldset("shape", renderRadioControl("shape", ["rectangle", "round"], "rectangle")),
    renderControlFieldset("floating", renderBooleanControl("floating", "floating", false), { infoNote: "For a checkbox that stands over a picture: the box is one step larger, filled with the default surface, with a 1px edge. Turn the label off to see the box alone." }),
  ].map((fs) => tagFieldsetMode(fs, "single"));

  const groupControls = [
    renderControlFieldset(
      "legend",
      renderTextControl("groupLegend", "Where should we reach you?")
    ),
    renderOptionalDescriptionControl("groupDescriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps the Fieldset legend only. On adds the optional public description API directly below the legend and references it from the Fieldset. The Playground control is boolean; the generated description value remains text.",
    }),
    renderControlFieldset(
      "orientation",
      // A checkbox group is vertical by default (Checkbox constraints), even
      // though the Playground starts horizontal.
      renderRadioControl(
        "groupOrientation",
        ["horizontal", "vertical"],
        "horizontal",
        { defaultValue: "vertical" }
      )
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  const groupExampleControls = [
    renderControlFieldset(
      "parent",
      renderBooleanControl("groupParent", "include parent", true),
      {
        infoNote:
          "Adds an All notifications checkbox above the child choices. Its checked or mixed state is derived from the child checkboxes.",
      }
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  const groupChildControls = [
    renderAppearanceControl("childAppearance"),
    renderControlFieldset(
      "size",
      renderRadioControl("childSize", ["14", "16", "18"], "16")
    ),
    renderControlFieldset(
      "click-area",
      renderRadioControl(
        "childClickArea",
        ["control-and-label", "control"],
        "control-and-label"
      )
    ),
    renderOptionalDescriptionControl("childDescriptionEnabled", {
      legend: "description",
      infoNote: "Description: off keeps every option at label only. On adds each option's optional public description API. The Playground control is boolean; the generated description values remain text.",
    }),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  return [
    modeControl,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Checkbox Props", "checkbox-props", singleControls, { mode: "single" }),
      playgroundPropGroup("Example", "checkbox-group-example", groupExampleControls, { mode: "group" }),
      playgroundPropGroup("Checkbox Group Props", "checkbox-group-props", groupControls, { mode: "group" }),
      playgroundPropGroup("Checkbox Props", "checkbox-props", groupChildControls, { mode: "group" }),
    ]),
  ].join("\n\n");
}

export function checkboxPlaygroundHtmlTemplate() {
  // checked and indeterminate are the reader's own clicks, invalid and
  // disabled are Preview states, so the template writes no attribute for them.
  const singleTemplate = `<n-checkbox appearance="{{appearance}}" size="{{size}}" click-area="{{clickArea}}"{{#shapeRound}} shape="round"{{/shapeRound}}{{#floating}} floating{{/floating}}{{#label}} label="{{label}}"{{/label}}{{^showLabel}} show-label="false"{{/showLabel}}{{#descriptionEnabled}} description="${CONTENT_ROLE_DESCRIPTIONS.checkbox}"{{/descriptionEnabled}}></n-checkbox>`;
  const childAttrs = ` appearance="{{childAppearance}}" size="{{childSize}}" click-area="{{childClickArea}}"`;
  const childDescription = (text) => `{{#childDescriptionEnabled}} description="${text}"{{/childDescriptionEnabled}}`;
  const groupTemplate = `<fieldset class="field-set" data-checkbox-group data-orientation="{{groupOrientation}}"{{#groupDescriptionEnabled}} aria-describedby="checkbox-playground-group-description"{{/groupDescriptionEnabled}}><legend class="field-legend">{{groupLegend}}</legend>{{#groupDescriptionEnabled}}<p class="field-description" id="checkbox-playground-group-description">Choose every channel that may reach you.</p>{{/groupDescriptionEnabled}}{{#groupParent}}<n-checkbox${childAttrs} label="All notifications" data-checkbox-parent></n-checkbox>{{/groupParent}}<n-checkbox${childAttrs} checked label="Email"${childDescription("Receipts and account notices.")}></n-checkbox><n-checkbox${childAttrs} label="Push"${childDescription("Mentions and replies.")}></n-checkbox><n-checkbox${childAttrs} checked label="SMS"${childDescription("Security codes only.")}></n-checkbox></fieldset>`;
  return `{{#modeSingle}}${singleTemplate}{{/modeSingle}}{{#modeGroup}}${groupTemplate}{{/modeGroup}}`;
}

export function checkboxPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Checkbox",
  "properties": {
    "appearance": "{{appearance}}",
    "label": "{{label}}",
    "show-label": {{#showLabel}}true{{/showLabel}}{{^showLabel}}false{{/showLabel}},
    "description": "{{#descriptionEnabled}}${CONTENT_ROLE_DESCRIPTIONS.checkbox}{{/descriptionEnabled}}",
    "size": "{{size}}",
    "click-area": "{{clickArea}}",
    "shape": "{{shape}}",
    "floating": {{#floating}}true{{/floating}}{{^floating}}false{{/floating}}
  }
}{{/modeSingle}}{{#modeGroup}}{
  "pattern": "fieldset",
  "legend": "{{groupLegend}}",
  "description": "{{#groupDescriptionEnabled}}Choose every channel that may reach you.{{/groupDescriptionEnabled}}",
  "orientation": "{{groupOrientation}}",
  "parent": {{groupParent}},
  "children": {
    "appearance": "{{childAppearance}}",
    "size": "{{childSize}}",
    "click-area": "{{childClickArea}}",
    "content": "{{#childDescriptionEnabled}}label + description{{/childDescriptionEnabled}}{{^childDescriptionEnabled}}label{{/childDescriptionEnabled}}"
  }
}{{/modeGroup}}`;
}

export function switchPlaygroundControls() {
  return [
    renderAppearanceControl(),
    renderPlaygroundModeControl(),
    renderOptionalDescriptionControl("descriptionEnabled", {
      legend: "description",
      infoNote: "Adds an optional description below each Switch label in either example.",
    }),
    renderControlFieldset(
      "size",
      renderRadioControl("size", ["14", "16", "18"], "16")
    ),
    renderControlFieldset(
      "control-position",
      renderRadioControl("controlPosition", ["end", "start"], "end")
    ),
  ].join("\n\n");
}

export function switchPlaygroundScssTemplate() {
  return `@use "src/components/field-set/field-set.tokens";
@use "src/components/field-set/field-set";
@use "src/components/switch/switch.tokens";
@use "src/components/switch/switch";`;
}

export function switchPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Switch",
  "properties": {
    "appearance": "{{appearance}}",
    "label": "Notifications",
    "description": "{{#descriptionEnabled}}${CONTENT_ROLE_DESCRIPTIONS.switch}{{/descriptionEnabled}}",
    "size": "{{size}}",
    "control-position": "{{controlPosition}}"
  }
}{{/modeSingle}}{{#modeGroup}}{
  "pattern": "fieldset",
  "component": "Field Set",
  "properties": {
    "legend": "Notification preferences",
    "size": "{{size}}",
    "gap": "24"
  },
  "children": {
    "component": "Switch",
    "appearance": "{{appearance}}",
    "size": "{{size}}",
    "control-position": "{{controlPosition}}",
    "checked": [true, true, false],
    "description": "{{#descriptionEnabled}}label + description{{/descriptionEnabled}}{{^descriptionEnabled}}label{{/descriptionEnabled}}"
  }
}{{/modeGroup}}`;
}

// The Input Playground uses native input semantics for every type. Input
// reflects browser constraint failures inline; the type presets only change
// sample data and the browser hints needed to exercise that behavior.
const INPUT_PLAYGROUND_TYPE_PRESETS = Object.freeze({
  text: Object.freeze({
    behaviorLabel: "free-form text",
    label: "Full name",
    name: "full-name",
    placeholder: "Alex Morgan",
    description: "Enter your name.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label"],
    icon: "person",
    autoComplete: "name",
    inputMode: "text",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Enter a value.",
    successMessage: "Looks good.",
  }),
  email: Object.freeze({
    behaviorLabel: "email format + autofill",
    label: "Email address",
    name: "email",
    placeholder: "you@example.com",
    description: "Use a complete email address.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label"],
    icon: "mail",
    autoComplete: "email",
    inputMode: "email",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Use a complete email address.",
    successMessage: "Email address looks good.",
  }),
  search: Object.freeze({
    behaviorLabel: "search + clear action",
    label: "Search",
    name: "search",
    placeholder: "Search components",
    description: "Search by title or keyword.",
    descriptionEnabled: false,
    value: "",
    shape: "round",
    slots: ["label", "start-icon"],
    icon: "search",
    autoComplete: "off",
    inputMode: "search",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Enter a search term.",
    successMessage: "Search is ready.",
  }),
  password: Object.freeze({
    behaviorLabel: "show/hide + password manager",
    label: "Password",
    name: "password",
    placeholder: "Enter your password",
    description: "Use the password stored for this account.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label", "end-icon"],
    icon: "lock",
    autoComplete: "current-password",
    inputMode: "text",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Enter your password.",
    successMessage: "Password accepted.",
  }),
  url: Object.freeze({
    behaviorLabel: "website URL; adds https:// if omitted",
    label: "Website",
    name: "website",
    placeholder: "example.com",
    description: "Enter a website address. If you omit https://, we add it when you leave the field.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label"],
    icon: "link",
    autoComplete: "url",
    inputMode: "url",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Enter a website address, such as example.com.",
    successMessage: "Website address looks good.",
  }),
  tel: Object.freeze({
    behaviorLabel: "phone format + autofill",
    label: "Phone number",
    name: "phone",
    placeholder: "+61 400 000 000",
    description: "Use digits with an optional leading +, spaces, hyphens, periods, or parentheses. Set pattern for country-specific rules.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label"],
    icon: "call",
    autoComplete: "tel",
    inputMode: "tel",
    min: "",
    max: "",
    step: "",
    invalidMessage: "Use digits with an optional leading +, spaces, hyphens, periods, or parentheses.",
    successMessage: "Phone number looks good.",
  }),
  number: Object.freeze({
    behaviorLabel: "numeric value + range",
    label: "Quantity",
    name: "quantity",
    placeholder: "0",
    description: "Enter a number from 0 to 100.",
    descriptionEnabled: false,
    value: "",
    shape: "rectangle",
    slots: ["label"],
    icon: "123",
    autoComplete: "off",
    inputMode: "numeric",
    min: "0",
    max: "100",
    step: "1",
    invalidMessage: "Enter a number from 0 to 100.",
    successMessage: "Number is in range.",
  }),
});

export function inputPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const typePresets = INPUT_PLAYGROUND_TYPE_PRESETS;
  const defaultType = String(defaults.type ?? "text");
  const defaultTypePreset = typePresets[defaultType] ?? typePresets.text;
  const typeOptions = (recipe.variants.type ?? Object.keys(typePresets)).map(
    (type) => ({
      value: type,
      label: type,
    }),
  );
  const statusDefault =
    defaults.success === true || defaults.success === "true"
      ? "success"
      : "none";

  const props = [
    renderControlFieldset(
      "type",
      renderRadioControl(
        "type",
        typeOptions,
        defaultType,
      ),
      {
        extraAttrs: `data-playground-control="inputType" data-playground-type-presets="${escapeHtml(JSON.stringify(typePresets))}"`,
        infoNote: Object.entries(typePresets).map(([type, preset]) => `${type}: ${preset.behaviorLabel}.`).join(" "),
      },
    ),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "shape",
        recipe.variants.shape ?? ["rectangle", "round"],
        defaults.shape ?? defaultTypePreset.shape ?? "rectangle",
      ),
    ),
    renderControlFieldset(
      "size",
      renderRadioControl(
        "size",
        recipe.variants.size ?? ["14", "16", "18"],
        defaults.size ?? "16",
      ),
    ),
    renderControlFieldset(
      "border",
      renderBooleanControl("border", "border", defaults.border ?? true),
      { infoNote: "False hides the neutral boundary while retaining keyboard focus and validation feedback." },
    ),
    renderContentSlotsControl(recipe, "slots", {
      selected: defaultTypePreset.slots,
    }),
    renderOptionalDescriptionControl("descriptionEnabled", {
      infoNote: "Description: off keeps the field label only. On adds guidance between the label and control and connects it as the accessible description. The Playground control is boolean; the generated description value remains type-specific help text.",
    }),
    renderControlFieldset(
      "status",
      renderRadioControl(
        "inputStatus",
        ["none", "success"],
        statusDefault,
      ),
      {
        infoNote: "none keeps the default feedback; success shows successful validation. Invalid and disabled states are shown in Preview.",
      },
    ),
    renderControlFieldset("required", renderBooleanControl("required", "required", recipePropDefault(recipe, "required"))),
    // read-only hides the placeholder, so an empty field shows the type's
    // sample text as its value while read-only is on.
    renderControlFieldset("read-only", renderBooleanControl("readOnly", "read-only", recipePropDefault(recipe, "readOnly"))),
    // counter and its counter-limit follow read-only.
    ...counterPlaygroundControls(recipe, defaults),
    renderHiddenValueControl("label", defaultTypePreset.label),
    renderHiddenValueControl("name", defaultTypePreset.name),
    renderHiddenValueControl("placeholder", defaultTypePreset.placeholder),
    renderHiddenValueControl("value", defaults.value ?? defaultTypePreset.value),
    renderHiddenValueControl("icon", defaultTypePreset.slots.includes("start-icon") ? defaultTypePreset.icon : ""),
    renderHiddenValueControl("endIcon", "mic"),
    renderHiddenValueControl("shortcut", "⌘K"),
    renderHiddenValueControl("autoComplete", defaultTypePreset.autoComplete),
    renderHiddenValueControl("inputMode", defaultTypePreset.inputMode),
    renderHiddenValueControl("description", defaultTypePreset.description),
    renderHiddenValueControl("min", defaultTypePreset.min),
    renderHiddenValueControl("max", defaultTypePreset.max),
    renderHiddenValueControl("step", defaultTypePreset.step),
    renderHiddenValueControl("successMessage", defaultTypePreset.successMessage),
  ];
  // clearable adds the clear Button, so it is a Capabilities Switch. A search
  // input already clears, so the Switch shows for every other type.
  const clearableTypes = typeOptions.map(({ value }) => value).filter((type) => type !== "search");
  const capabilities = [
    renderControlFieldset("clearable", renderBooleanControl("clearable", "clearable", recipePropDefault(recipe, "clearable")), {
      extraAttrs: `data-playground-visible-when="type:${clearableTypes.join("|")}"${clearableTypes.includes(defaultType) ? "" : " hidden"}`,
      infoNote: "Adds a labelled clear Button while the field holds a value. Type in the field to see it. A search input clears without it.",
    }),
  ];
  return renderPlaygroundPropGroups([
    playgroundPropGroup("Input Props", "input-props", props),
    playgroundPropGroup("Capabilities", "input-capabilities", capabilities),
  ]);
}

export function inputPlaygroundHtmlTemplate() {
  // end-icon and shortcut are written only while their slot shows them.
  return `<n-input slots="{{slots}}" shape="{{shape}}" size="{{size}}" border="{{border}}" type="{{type}}"{{#icon}} icon="{{icon}}"{{/icon}}{{#slotsEndIcon}} end-icon="{{endIcon}}"{{/slotsEndIcon}}{{#slotsEndShortcut}} shortcut="{{shortcut}}"{{/slotsEndShortcut}} label="{{label}}" name="{{name}}"{{#placeholder}} placeholder="{{placeholder}}"{{/placeholder}}{{#value}} value="{{value}}"{{/value}}{{#readOnly}}{{^value}}{{#placeholder}} value="{{placeholder}}"{{/placeholder}}{{/value}}{{/readOnly}}{{#descriptionEnabled}} description="{{description}}"{{/descriptionEnabled}}{{#autoComplete}} autocomplete="{{autoComplete}}"{{/autoComplete}}{{#inputMode}} inputmode="{{inputMode}}"{{/inputMode}}{{#min}} min="{{min}}"{{/min}}{{#max}} max="{{max}}"{{/max}}{{#step}} step="{{step}}"{{/step}}{{#inputStatusSuccess}} success supporting="{{successMessage}}"{{/inputStatusSuccess}}{{#required}} required{{/required}}{{#readOnly}} read-only{{/readOnly}}${counterPlaygroundAttributes()}{{#clearable}} clearable{{/clearable}}>{{#slotsLabelAside}}<n-tag slot="label-aside" size="14">Optional</n-tag>{{/slotsLabelAside}}</n-input>`;
}

export function inputPlaygroundContractTemplate() {
  return `{
  "component": "Input",
  "properties": {
    "shape": "{{shape}}",
    "size": "{{size}}",
    "border": {{#border}}true{{/border}}{{^border}}false{{/border}},
    "slots": "{{slots}}",
    "icon": "{{icon}}",
    "end-icon": "{{#slotsEndIcon}}{{endIcon}}{{/slotsEndIcon}}",
    "shortcut": "{{#slotsEndShortcut}}{{shortcut}}{{/slotsEndShortcut}}",
    "label": "{{label}}",
    "name": "{{name}}",
    "placeholder": "{{placeholder}}",
    "value": "{{value}}",
    "description": "{{#descriptionEnabled}}{{description}}{{/descriptionEnabled}}",
    "autocomplete": "{{autoComplete}}",
    "inputmode": "{{inputMode}}",
    "min": "{{min}}",
    "max": "{{max}}",
    "step": "{{step}}",
    "status": "{{inputStatus}}",
    "required": {{#required}}true{{/required}}{{^required}}false{{/required}},
    "read-only": {{#readOnly}}true{{/readOnly}}{{^readOnly}}false{{/readOnly}},
${counterPlaygroundContractEntries()}    "clearable": {{#clearable}}true{{/clearable}}{{^clearable}}false{{/clearable}}
  }
}`;
}

// The structured options content writes: the fruit list as options JSON.
const COMBOBOX_PLAYGROUND_FRUITS = ["Apple", "Banana", "Orange", "Mango", "Pear", "Grape", "Peach", "Plum", "Kiwi", "Cherry"];
const COMBOBOX_PLAYGROUND_OPTIONS = JSON.stringify(COMBOBOX_PLAYGROUND_FRUITS.map((label) => ({ label, value: label.toLowerCase() })));

export function comboboxPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const props = [
    // The shared container surface, placed here so it sits in this section.
    renderControlFieldset("surface", renderRadioControl("surface", recipe.variants.surface, recipe.defaults.surface)),
    renderControlFieldset("size", renderRadioControl("size", ["14", "16", "18"], "16")),
    renderContentSlotsControl(recipe),
    ...descriptionApiControls(recipe, defaults, {
      checked: true,
      infoNote: "Turn on to add help below the control and connect it as the input's accessible Description.",
    }),
    renderControlFieldset("multi-select", renderBooleanControl("multiSelect", "multi-select", false)),
    // open is a boolean prop, so it is a Switch named open (Preview: State, open).
    renderControlFieldset("open", renderBooleanControl("open", "open", false)),
    renderControlFieldset(
      "content",
      renderRadioControl(
        "content",
        [
          { value: "items", label: "items" },
          { value: "options", label: "options" },
          { value: "empty", label: "empty" },
        ],
        "items"
      ),
      {
        extraAttrs: 'data-playground-visible-when="filter:false"',
        infoNote: "items is a comma-separated list. options is structured: an array of label and value, JSON in HTML. empty shows the empty text. With filter on, a server answers instead.",
      }
    ),
    renderControlFieldset(
      "empty-text",
      renderTextControl("emptyText", "No matching fruits.", {
        placeholder: "No fruits found.",
      })
    ),
    renderControlFieldset(
      "icon",
      renderSelectControl(
        "icon",
        [
          { value: "", label: "none" },
          { value: "search", label: "search" },
          { value: "public", label: "public" },
          { value: "local_florist", label: "local_florist" },
        ],
        "search",
        undefined,
        { defaultValue: recipePropDefault(recipe, "icon") },
      )
    ),
    renderControlFieldset(
      "auto-highlight",
      renderBooleanControl("autoHighlight", "auto-highlight", false),
    ),
  ];
  // Server search (tracker item A6): one Switch per capability, the
  // values of each right below it while it is on.
  const capabilities = [
    renderControlFieldset("filter", renderBooleanControl("filter", "filter", false), {
      infoNote: "On submits filter=\"none\" with options=\"[]\": the Combobox shows options as given and fires combobox-query-change as the reader types. This page plays the server: it sets loading, answers after 0.7s and replaces options with the first 6 of 16 fruits whose name holds the query.",
    }),
    renderControlFieldset("selected-options", renderBooleanControl("selectedOptions", "selected-options", false), {
      extraAttrs: 'data-playground-visible-when="filter:true" hidden',
      infoNote: "Starts with a value the first results do not offer (Watermelon; with multi-select, Dragon fruit too). selected-options passes those records, so the value and every chip read by name.",
    }),
    renderControlFieldset("loading", renderBooleanControl("loading", "loading", false), {
      infoNote: "Holds the loading state: a Spinner with loading-text (Loading… by default) in the popup, aria-busy on the listbox. Open the popup to see it. With filter on, the page's server also sets it while it answers.",
    }),
    renderControlFieldset("allow-custom-value", renderBooleanControl("allowCustomValue", "allow-custom-value", false), {
      extraAttrs: 'data-playground-visible-when="multiSelect:false"',
      infoNote: "In single selection, Enter or leaving the field commits a typed value the list does not offer. Listed options keep their own values. Type a fruit that is not listed to see it.",
    }),
  ];
  return renderPlaygroundPropGroups([
    playgroundPropGroup("Combobox Props", "combobox-props", props),
    playgroundPropGroup("Capabilities", "combobox-capabilities", capabilities),
  ]);
}

export function comboboxPlaygroundHtmlTemplate() {
  // filter on: a server search. options start empty and the stage's
  // data-live-preview-search names the records the catalog's pretend server
  // answers from (catalog only; Code and Prompt drop it).
  const content = `{{#filter}} filter="none" options="[]" placeholder="Search fruit" data-live-preview-search="fruits"{{/filter}}{{^filter}}{{#contentEmpty}} items="" placeholder="Search fruit"{{/contentEmpty}}{{#contentOptions}} options='${COMBOBOX_PLAYGROUND_OPTIONS}' placeholder="e.g. Apple"{{/contentOptions}}{{#contentItems}} items="${COMBOBOX_PLAYGROUND_FRUITS.join(",")}" placeholder="e.g. Apple"{{/contentItems}}{{/filter}}`;
  const value = `{{#filter}}{{#selectedOptions}}{{^multiSelect}} value="watermelon" selected-options='[{"label":"Watermelon","value":"watermelon"}]'{{/multiSelect}}{{#multiSelect}} value="watermelon,dragon-fruit" selected-options='[{"label":"Watermelon","value":"watermelon"},{"label":"Dragon fruit","value":"dragon-fruit"}]'{{/multiSelect}}{{/selectedOptions}}{{/filter}}{{^filter}}{{#slotsClearAction}}{{^multiSelect}} value="Banana"{{/multiSelect}}{{/slotsClearAction}}{{/filter}}`;
  return `<n-combobox size="{{size}}" slots="{{slots}}" label="Choose a fruit"{{#descriptionEnabled}} description="{{description}}"{{/descriptionEnabled}}${content}{{#icon}} icon="{{icon}}"{{/icon}}{{#emptyText}} empty-text="{{emptyText}}"{{/emptyText}}{{#multiSelect}} multi-select{{/multiSelect}}{{#open}} open{{/open}}${value}{{#loading}} loading{{/loading}}{{#autoHighlight}} auto-highlight{{/autoHighlight}}{{#allowCustomValue}} allow-custom-value{{/allowCustomValue}}></n-combobox>`;
}

export function comboboxPlaygroundContractTemplate() {
  return `{
  "component": "Combobox",
  "playground": {
    "description": "{{#descriptionEnabled}}{{description}}{{/descriptionEnabled}}",
    "multi-select": {{multiSelect}},
    "open": {{#open}}true{{/open}}{{^open}}false{{/open}},
    "content": "{{content}}",
    "icon": "{{icon}}",
    "empty-text": "{{emptyText}}",
    "slots": "{{slots}}",
    "auto-highlight": {{autoHighlight}},
    "filter": {{#filter}}"none"{{/filter}}{{^filter}}"contains"{{/filter}},
    "selected-options": {{#filter}}{{#selectedOptions}}true{{/selectedOptions}}{{^selectedOptions}}false{{/selectedOptions}}{{/filter}}{{^filter}}false{{/filter}},
    "loading": {{loading}},
    "allow-custom-value": {{#multiSelect}}false{{/multiSelect}}{{^multiSelect}}{{#allowCustomValue}}true{{/allowCustomValue}}{{^allowCustomValue}}false{{/allowCustomValue}}{{/multiSelect}}
  }
}`;
}

// Toggle's shared playground exposes Toggle Group for grouped pressed choices.
// Named two-value actions belong to the Binary Selector recipe instead.
const TOGGLE_PLAYGROUND_OPTION_COUNTS = ["2", "3", "4", "5", "6"];
const TOGGLE_PLAYGROUND_DEFAULT_OPTION_COUNT = "3";
const TOGGLE_PLAYGROUND_BINARY_ITEMS = [
  "Dark:dark:dark_mode:fill",
  "Light:light:light_mode:fill",
];
const TOGGLE_PLAYGROUND_ITEMS = [
  "Mon:mon",
  "Tue:tue",
  "Wed:wed",
  "Thu:thu",
  "Fri:fri",
  "Sat:sat",
];
const TOGGLE_PLAYGROUND_LABEL = "{{#optionCount2}}Theme{{/optionCount2}}{{^optionCount2}}Days{{/optionCount2}}";
const TOGGLE_PLAYGROUND_SINGLE_VALUE = "mon";

function togglePlaygroundItemsTemplate() {
  return TOGGLE_PLAYGROUND_OPTION_COUNTS.map(
    (count) => {
      const items = count === "2"
        ? TOGGLE_PLAYGROUND_BINARY_ITEMS
        : TOGGLE_PLAYGROUND_ITEMS.slice(0, Number(count));
      return `{{#optionCount${count}}}${items.join("|")}{{/optionCount${count}}}`;
    }
  ).join("");
}

export function togglePlaygroundControls(recipe, defaultExample, recipes = []) {
  const variants = recipe.variants ?? {};
  const groupRecipe = recipes.find((r) => r.slug === "toggle-group");
  const groupVariants = groupRecipe?.variants ?? {
    selectionMode: ["single", "multiple"],
    selectionIndicator: ["block", "line"],
    size: ["14", "16", "18"],
    layout: ["standalone", "grouped"],
    orientation: ["horizontal", "vertical"],
    surface: ["outlined", "filled"],
  };

  const optionCountControl = renderControlFieldset(
    "options",
    renderRadioControl(
      "optionCount",
      TOGGLE_PLAYGROUND_OPTION_COUNTS,
      TOGGLE_PLAYGROUND_DEFAULT_OPTION_COUNT
    )
  );

  const layoutControls = [
    renderControlFieldset(
      "layout",
      renderRadioControl(
        "layout",
        groupVariants.layout ?? ["standalone", "grouped"],
        groupRecipe?.defaults?.layout ?? "standalone"
      )
    ),
    renderControlFieldset(
      "orientation",
      renderRadioControl(
        "orientation",
        groupVariants.orientation ?? ["horizontal", "vertical"],
        groupRecipe?.defaults?.orientation ?? "horizontal"
      )
    ),
    renderControlFieldset(
      "overflow",
      renderRadioControl(
        "overflow",
        groupVariants.overflow ?? ["separate", "joined", "scroll"],
        groupRecipe?.defaults?.overflow ?? "separate"
      )
    ),
  ];

  // The Toggle page also hosts Toggle Group, so keep the item surface and
  // composition controls together with the group-owned selection controls.
  const toggleControls = [
    renderControlFieldset(
      "surface",
      renderRadioControl(
        "surface",
        groupVariants.surface ?? variants.surface ?? ["outlined", "filled"],
        groupRecipe?.defaults?.surface ?? recipe.defaults?.surface ?? "outlined"
      )
    ),
    renderContentSlotsControl(groupRecipe ?? recipe, "groupSlots", { legend: "slots" }),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "shape",
        variants.shape ?? ["rectangle", "round"],
        recipe.defaults?.shape ?? "rectangle"
      )
    ),
    renderControlFieldset(
      "size",
      renderRadioControl(
        "size",
        groupVariants.size ?? ["14", "16", "18"],
        groupRecipe?.defaults?.size ?? "16"
      )
    ),
    renderHiddenTextControl(renderTextControl("startIcon", "bookmark")),
    renderHiddenTextControl(renderTextControl("startNumber", "3")),
    renderHiddenTextControl(renderTextControl("startTag", "AM")),
    renderHiddenTextControl(renderTextControl("endIcon", "chevron_right")),
    renderHiddenTextControl(renderTextControl("endNumber", "3")),
    renderHiddenTextControl(renderTextControl("endTag", "PM")),
  ];

  const groupControls = [
    renderHiddenValueControl("value", TOGGLE_PLAYGROUND_SINGLE_VALUE),
    renderControlFieldset(
      "selection-mode",
      renderRadioControl(
        "selectionMode",
        groupVariants.selectionMode ?? ["single", "multiple"],
        groupRecipe?.defaults?.selectionMode ?? "single"
      )
    ),
    renderControlFieldset(
      "selection-indicator",
      renderRadioControl(
        "selectionIndicator",
        groupVariants.selectionIndicator ?? ["block", "line"],
        groupRecipe?.defaults?.selectionIndicator ?? "block"
      )
    ),
  ];

  const singleControls = [
    renderContentSlotsControl(recipe, "singleSlots", { legend: "slots" }),
    renderControlFieldset("surface", renderRadioControl("singleSurface", variants.surface, recipe.defaults.surface)),
    renderControlFieldset("shape", renderRadioControl("singleShape", variants.shape, recipe.defaults.shape)),
    renderControlFieldset("size", renderRadioControl("singleSize", variants.size, recipe.defaults.size)),
    renderControlFieldset("pressed", renderBooleanControl("singlePressed", "pressed", false)),
    renderControlFieldset("label", renderTextControl("singleLabel", "Bookmark")),
    renderHiddenValueControl("singleStartIcon", "bookmark"),
    renderHiddenValueControl("singleEndIcon", "chevron_right"),
    renderHiddenValueControl("singleStartNumber", "3"),
    renderHiddenValueControl("singleEndNumber", "6"),
    renderHiddenValueControl("singleStartTag", "AM"),
    renderHiddenValueControl("singleEndTag", "PM"),
  ].map((control) => tagFieldsetMode(control, "single"));
  const groupPropsControls = [...layoutControls, ...groupControls]
    .map((control) => tagFieldsetMode(control, "group"));
  const groupChildControls = toggleControls
    .map((control) => tagFieldsetMode(control, "group"));
  return [
    `${renderPlaygroundModeControl()}`,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Toggle Props", "toggle-props", singleControls, { mode: "single" }),
      playgroundPropGroup("Example", "toggle-group-example", [tagFieldsetMode(optionCountControl, "group")], { mode: "group" }),
      playgroundPropGroup("Toggle Group Props", "toggle-group-props", groupPropsControls, { mode: "group" }),
      playgroundPropGroup("Toggle Props", "toggle-props", groupChildControls, { mode: "group" }),
    ]),
  ].filter(Boolean).join("\n\n");
}

// A mark's payload is written only while its slot is selected, so the code
// never carries an icon, number or tag that renders nothing.
const TOGGLE_PLAYGROUND_MARKS = ["start-icon", "start-number", "start-tag", "end-icon", "end-number", "end-tag"];

function togglePlaygroundMarkAttributes(slotsProp, valueProp) {
  return TOGGLE_PLAYGROUND_MARKS.map((slot) => {
    const name = pascalCaseFromKebab(slot);
    return `{{#${slotsProp}${name}}} ${slot}="{{${valueProp(name)}}}"{{/${slotsProp}${name}}}`;
  }).join("");
}

export function togglePlaygroundHtmlTemplate() {
  const groupMarks = togglePlaygroundMarkAttributes("groupSlots", (name) => name.charAt(0).toLowerCase() + name.slice(1));
  const singleMarks = togglePlaygroundMarkAttributes("singleSlots", (name) => `single${name}`);
  const groupTemplate = `<n-toggle-group slots="{{groupSlots}}" selection-mode="{{selectionMode}}" selection-indicator="{{selectionIndicator}}" size="{{size}}" shape="{{shape}}" layout="{{layout}}" orientation="{{orientation}}" overflow="{{overflow}}" value="{{value}}" items="${togglePlaygroundItemsTemplate()}" label="${TOGGLE_PLAYGROUND_LABEL}" surface="{{surface}}"${groupMarks}></n-toggle-group>`;
  const singleTemplate = `<n-toggle slots="{{singleSlots}}" label="{{singleLabel}}" surface="{{singleSurface}}" shape="{{singleShape}}" size="{{singleSize}}"${singleMarks}{{#singlePressed}} pressed{{/singlePressed}}></n-toggle>`;
  return `{{#modeSingle}}${singleTemplate}{{/modeSingle}}{{#modeGroup}}${groupTemplate}{{/modeGroup}}`;
}

export function togglePlaygroundScssTemplate() {
  return `@use "src/components/toggle/toggle.tokens";
@use "src/components/toggle/toggle";
@use "src/components/toggle-group/toggle-group.tokens";
@use "src/components/toggle-group/toggle-group";

.toggle-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12);
}`;
}

export function togglePlaygroundContractTemplate() {
  const groupContract = `{
  "component": "Toggle Group",
  "properties": {
    "selectionMode": "{{selectionMode}}",
    "selectionIndicator": "{{selectionIndicator}}",
    "items": "${togglePlaygroundItemsTemplate()}",
    "value": "{{value}}",
    "size": "{{size}}",
    "shape": "{{shape}}",
    "layout": "{{layout}}",
    "orientation": "{{orientation}}",
    "overflow": "{{overflow}}",
    "surface": "{{surface}}",
    "slots": "{{groupSlots}}",
    "startIcon": "{{startIcon}}",
    "startNumber": "{{startNumber}}",
    "startTag": "{{startTag}}",
    "endIcon": "{{endIcon}}",
    "endNumber": "{{endNumber}}",
    "endTag": "{{endTag}}"
  }
}`;
  return `{{#modeSingle}}{"component":"Toggle","properties":{"slots":"{{singleSlots}}","label":"{{singleLabel}}","surface":"{{singleSurface}}","shape":"{{singleShape}}","size":"{{singleSize}}","pressed":{{singlePressed}}}}{{/modeSingle}}{{#modeGroup}}${groupContract}{{/modeGroup}}`;
}

// Each Field control type names the single owner of its label and description.
// Only option-bearing types expose per-option descriptions.
const FIELD_PLAYGROUND_CONTROL_TYPES = [
  { value: "input", label: "Input", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "date-input", label: "Date Input", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "time-input", label: "Time Input", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "password", label: "Input · Password", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "textarea", label: "Textarea", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "select", label: "Select", labelOwner: "Field label", descriptionOwner: "Field description" },
  { value: "checkbox", label: "Checkbox", labelOwner: "Checkbox label", descriptionOwner: "Checkbox description" },
  { value: "radio", label: "Radio", labelOwner: "Radio Group legend", descriptionOwner: "Radio Group description", options: true },
  { value: "switch", label: "Switch", labelOwner: "Switch label", descriptionOwner: "Switch description" },
  { value: "radio-card", label: "Radio card", labelOwner: "Radio Group legend", descriptionOwner: "Radio Group description", options: true },
  { value: "toggle-group", label: "Toggle Group", labelOwner: "Field label", descriptionOwner: "Field description" },
];

export function fieldFamilyPlaygroundConfig(recipe, defaultExample, recipes) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const fieldRecipe = recipe.slug === "field" ? recipe : recipes.find((candidate) => candidate.slug === "field");
  const fieldSetGapRelations = recipe.slug === "field-set"
    ? recipe.sizeRelations?.relations?.fieldSetGap?.values
    : null;
  const playgroundSizeRelations = fieldSetGapRelations
    ? {
        gap: Object.fromEntries(
          Object.entries(fieldSetGapRelations)
            .map(([size, token]) => [size, String(token).replace(/^--spacing-/, "")]),
        ),
      }
    : null;
  const sizeControl = renderControlFieldset(
    ["field", "field-set"].includes(recipe.slug) ? "size" : "Field size",
    renderRadioControl(recipe.slug === "field" ? "size" : "fieldSize", fieldRecipe.variants.size, defaults.size ?? defaults.fieldSize ?? fieldRecipe.defaults.size),
    {
      variantNote: "size",
      infoNote: recipe.slug === "field"
        ? "Changes the size of the selected control and optional Field help."
        : recipe.slug === "field-set"
          ? recipe.props.find((prop) => prop.name === "size").description
          : "Applies the same size to each Field and its input control in this example. Fields can also use different sizes within the same group.",
      ...(playgroundSizeRelations
        ? { extraAttrs: `data-playground-size-relations="${escapeHtml(JSON.stringify(playgroundSizeRelations))}"` }
        : {}),
    },
  );
  const common = {
    html: recipe.playgroundStage.web,
    scss: `${playgroundScssTemplate(recipe)}${recipe.previewCss ? `\n${recipe.previewCss.trim()}` : ""}`,
  };
  if (recipe.slug === "field") {
    const showDescription = defaults.showDescription === true || defaults.showDescription === "true";
    const showOptionDescription = defaults.showOptionDescription === true || defaults.showOptionDescription === "true";
    const optionTypes = FIELD_PLAYGROUND_CONTROL_TYPES.filter(({ options }) => options).map(({ value }) => value);
    const selectedType = String(defaults.content ?? "");
    // One section per content choice: the handoff names the actual owner of the
    // label and description, and reports option descriptions only for options.
    const controlJson = FIELD_PLAYGROUND_CONTROL_TYPES.map(({ value, labelOwner, descriptionOwner, options }) => {
      const flag = `content${pascalCaseFromKebab(value)}`;
      const optionDescription = options
        ? ', "optionDescription": {{#showOptionDescription}}true{{/showOptionDescription}}{{^showOptionDescription}}false{{/showOptionDescription}}'
        : "";
      return `{{#${flag}}}{ "type": "${value}", "label": "${labelOwner}", "description": {{#showDescription}}"${descriptionOwner}"{{/showDescription}}{{^showDescription}}null{{/showDescription}}${optionDescription} }{{/${flag}}}`;
    }).join("");
    return {
      ...common,
      controls: [
        sizeControl,
        renderControlFieldset("content", renderRadioControl("content", FIELD_PLAYGROUND_CONTROL_TYPES, defaults.content, { orientation: "vertical" }), {
          extraAttrs: 'data-playground-control="content"',
          infoNote: "Choose the control inside one Field. Text-entry controls and Toggle Group use the Field label; one Checkbox or Switch is named by its own label; Radio and Radio card use the Radio Group legend as the question. Date and time Pickers live at the Pattern layer, not in Field.",
        }),
        renderControlFieldset("description", renderBooleanControl("showDescription", "description", showDescription), {
          infoNote: "One optional description for the whole Field, directly below its label or question: Field description for text-entry controls, the Checkbox or Switch description for one choice, and the Radio Group description for a radio question.",
        }),
        renderControlFieldset("option description", renderBooleanControl("showOptionDescription", "option description", showOptionDescription), {
          extraAttrs: `data-playground-visible-when="content:${optionTypes.join("|")}"${optionTypes.includes(selectedType) ? "" : " hidden"}`,
          infoNote: "Adds a description below each option label. Use it only when an option needs its own explanation; it never repeats the Field description.",
        }),
      ].join("\n\n"),
      json: `{ "component": "Field", "properties": { "size": "{{size}}" }, "control": ${controlJson} }`,
    };
  }
  if (recipe.slug === "field-set") {
    const showContentDescription = defaults.showContentDescription === true || defaults.showContentDescription === "true";
    const showFieldDescription = defaults.showFieldDescription === true || defaults.showFieldDescription === "true";
    const showOptionDescription = defaults.showOptionDescription === true || defaults.showOptionDescription === "true";
    // Checkbox and Switch types are one shared question with direct options;
    // every other type is a section of Fields.
    const questionTypes = ["checkbox", "switch"];
    const sectionTypes = FIELD_PLAYGROUND_CONTROL_TYPES.map(({ value }) => value).filter((value) => !questionTypes.includes(value));
    const selectedType = String(defaults.content ?? "");
    const visibleFor = (values) => `data-playground-visible-when="content:${values.join("|")}"${values.includes(selectedType) ? "" : " hidden"}`;
    const visibilityAttributes = (values) => ({
      "data-playground-visible-when": `content:${values.join("|")}`,
      hidden: !values.includes(selectedType),
    });
    const childJson = FIELD_PLAYGROUND_CONTROL_TYPES.map(({ value }) => {
      const flag = `content${pascalCaseFromKebab(value)}`;
      const [key, prop] = questionTypes.includes(value) ? ["optionDescription", "showOptionDescription"] : ["fieldDescription", "showFieldDescription"];
      return `{{#${flag}}}"${key}": {{#${prop}}}true{{/${prop}}}{{^${prop}}}false{{/${prop}}}{{/${flag}}}`;
    }).join("");
    return {
      ...common,
      controls: renderPlaygroundPropGroups([
        playgroundPropGroup("Example", "field-set-example", [
          renderControlFieldset("content", renderRadioControl("content", FIELD_PLAYGROUND_CONTROL_TYPES, defaults.content, { orientation: "vertical" }), {
            extraAttrs: 'data-playground-control="content"',
            infoNote: "Every type shows the same Field Set section header. Text-entry, Toggle Group, Radio, and Radio card types hold three Fields; Radio questions use their Radio Group legend. Checkbox and Switch hold three direct options.",
          }),
        ]),
        playgroundPropGroup("Field Set Props", "field-set-props", [
          sizeControl,
          renderControlFieldset("description", renderBooleanControl("showContentDescription", "description", showContentDescription), {
            infoNote: "The one shared description, directly below the Field Set legend. It describes the whole group and is never repeated on each Field or option.",
          }),
          renderControlFieldset("gap", renderRadioControl("gap", recipe.variants.gap, defaults.gap), {
            extraAttrs: 'data-playground-control="gap"',
            infoNote: "The selected gap sets the one distance from the Field Set header (legend and optional description) to its content, and between Fields. Checkbox and Switch options keep the compact option rhythm. Sizes 14/16/18 select 24/32/40 by default; changing size resets the gap to its related value.",
          }),
        ]),
        playgroundPropGroup("Field Props", "field-props", [
          renderControlFieldset("description", renderBooleanControl("showFieldDescription", "description", showFieldDescription), {
            extraAttrs: visibleFor(sectionTypes),
            infoNote: "Adds each Field's one description below its label or Radio Group legend.",
          }),
        ], { attributes: visibilityAttributes(sectionTypes) }),
        playgroundPropGroup("Option Props", "option-props", [
          renderControlFieldset("description", renderBooleanControl("showOptionDescription", "description", showOptionDescription), {
            extraAttrs: visibleFor(questionTypes),
            infoNote: "Adds a description below each option label. Use it only when an option needs its own explanation.",
          }),
        ], { attributes: visibilityAttributes(questionTypes) }),
      ]),
      json: `{ "component": "Fieldset", "properties": { "size": "{{fieldSize}}", "gap": "{{gap}}", "description": {{#showContentDescription}}true{{/showContentDescription}}{{^showContentDescription}}false{{/showContentDescription}} }, "example": { "content": "{{content}}", "items": "{{#contentCheckbox}}options{{/contentCheckbox}}{{#contentSwitch}}options{{/contentSwitch}}{{^contentCheckbox}}{{^contentSwitch}}fields{{/contentSwitch}}{{/contentCheckbox}}", "count": 3 }, "children": { "size": "{{fieldSize}}", ${childJson} } }`,
    };
  }
  const composition = defaults.composition ?? "fields";
  return {
    ...common,
    controls: [
      renderControlFieldset("Control type", renderRadioControl("composition", [
        { value: "fields", label: "Field groups" },
        { value: "radio-card", label: "Radio card" },
      ], composition), {
        extraAttrs: 'data-playground-control="composition"',
      }),
      renderControlFieldset("Field groups", renderRadioControl("groupCount", ["1", "2", "3"], defaults.groupCount), {
        extraAttrs: 'data-playground-visible-when="composition:fields"',
      }),
      sizeControl,
    ].join("\n\n"),
    json: '{{#compositionFields}}{ "component": "Field Set", "composition": { "groups": "{{groupCount}}" }, "children": { "fieldSize": "{{fieldSize}}", "controlSize": "{{fieldSize}}" } }{{/compositionFields}}{{#compositionRadioCard}}{ "component": "Field Set", "composition": "Radio card", "children": { "fieldSize": "{{fieldSize}}", "controlSize": "{{fieldSize}}" } }{{/compositionRadioCard}}',
  };
}
