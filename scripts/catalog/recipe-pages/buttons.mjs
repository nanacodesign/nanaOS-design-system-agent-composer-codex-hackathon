// Playground controls and templates: Button, Badge, Chip, Tag.

import { renderPlaygroundPropGroups } from "../../../src/patterns/playground/playground.mjs";
import { propDefinitions } from "../../lib/recipe-shared.mjs";
import {
  renderControlFieldset,
  recipePropDefault,
  renderRadioControl,
  renderPlaygroundModeControl,
  renderTextControl,
  renderNumberInputComponentControl,
  renderHiddenValueControl,
  renderSelectControl,
  renderBooleanControl,
  renderControlBody,
  renderContentSlotsControl,
  playgroundDefaultProps,
  playgroundLabelDefault,
  playgroundTextInput,
  renderAppearanceControl,
  tagFieldsetMode,
  playgroundPropGroup,
  renderVisibleControlFieldset,
  renderVisibleTextControlFieldset,
} from "./controls.mjs";

export function buttonPlaygroundControls(recipe, defaultExample, recipes = []) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const groupRecipe = recipes.find((r) => r.slug === "button-group");
  const groupVariants = groupRecipe?.variants ?? {
    orientation: ["horizontal", "vertical"],
    connection: ["standard", "connected"],
    gap: ["0", "4", "8", "16", "32"],
  };
  const groupDefaults = groupRecipe
    ? playgroundDefaultProps(groupRecipe, groupRecipe.examples[0])
    : {};
  const childButtonSurfaces = (recipe.variants.surface ?? [
    "filled",
    "outlined",
    "transparent",
  ]).filter((surface) => surface !== "link");
  const childButtonIcons = recipe.variants.icon ?? [
    "none",
    "start",
    "end",
    "only",
  ];

  const modeControl = renderPlaygroundModeControl();
  const singleControls = [
    renderAppearanceControl(),
    renderControlFieldset(
      "size",
      renderRadioControl("size", recipe.variants.size, defaults.size ?? "16")
    ),
    renderControlFieldset(
      "compact",
      renderBooleanControl("compact", "compact", false),
      { infoNote: "For a dense screen. The type size stays; the frame goes one rung down: 28/32/40 at 14/16/18 in place of 32/40/44, with no block padding and 8/12/16 inside its ends. Link and labeled transparent have no frame and ignore it." },
    ),
    renderControlFieldset(
      "surface",
      renderRadioControl(
        "surface",
        recipe.variants.surface,
        defaults.surface ?? "filled"
      )
    ),
    renderControlFieldset(
      "destructive",
      renderBooleanControl("destructive", "destructive", false)
    ),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "shape",
        recipe.variants.shape,
        defaults.shape ?? "rectangle"
      ),
      { infoNote: "Round icon-only buttons are circular." },
    ),
    renderContentSlotsControl(recipe),
    renderVisibleControlFieldset("label", [
      playgroundTextInput(
        playgroundLabelDefault(recipe, defaultExample),
        "label",
        "Button label",
        "Enter button text",
      ),
      '<p class="field-description" id="button-label-error" data-button-label-error role="status" hidden>Choose a button name. Icon names are not used as accessible labels.</p>',
    ].join("\n")),
    renderVisibleControlFieldset("start-icon", playgroundTextInput(
      "add",
      "startIcon",
      "Start icon",
      "Material Symbols name, e.g. add",
    ), {
      extraAttrs: 'data-button-icon-input="start-icon"',
      infoNote: "Enter a Material Symbols name for the icon before the visible label, such as add. The catalog preview uses the full Material Symbols font.",
    }),
    renderVisibleControlFieldset("end-icon", playgroundTextInput(
      "arrow_forward",
      "endIcon",
      "End icon",
      "Material Symbols name, e.g. arrow_forward",
    ), {
      extraAttrs: 'data-button-icon-input="end-icon"',
      infoNote: "Enter a Material Symbols name for the icon after the visible label, such as arrow_forward. The catalog preview uses the full Material Symbols font.",
    }),
    // end-shortcut shows nothing without its payload, so the hint is a text
    // Field while that slot is chosen.
    renderVisibleControlFieldset("shortcut", playgroundTextInput(
      "⌘S",
      "shortcut",
      "Shortcut",
      "Key hint, e.g. ⌘S",
    ), {
      extraAttrs: `data-playground-visible-when="slotsEndShortcut:true"${String(defaults.slots ?? "").split(/\s+/).includes("end-shortcut") ? "" : " hidden"}`,
      infoNote: "Enter the passive key hint shown after the label, such as ⌘S. The product owns the key binding.",
    }),

    renderVisibleControlFieldset("icon", [
      playgroundTextInput(
        "add",
        "icon",
        "Icon name",
        "Material Symbols name, e.g. add",
      ),
      '<p class="field-description" id="button-icon-error" data-button-icon-error role="status" hidden>Choose the icon for this button.</p>',
    ].join("\n"), {
      extraAttrs: 'data-button-icon-input="icon-only" hidden',
      infoNote: "Enter a Material Symbols name for the single icon, such as add. It has no start/end position and does not supply the button name.",
    }),
  ].map((fs) => tagFieldsetMode(fs, "single"));

  const groupChildFieldsets = [
    renderAppearanceControl("childAppearance"),
    renderControlFieldset(
      "size",
      renderRadioControl("childSize", recipe.variants.size, defaults.size ?? "16", {
        defaultValue: recipePropDefault(recipe, "size"),
      })
    ),
    renderControlFieldset(
      "surface",
      renderRadioControl("childSurface", childButtonSurfaces, "outlined", {
        defaultValue: recipePropDefault(recipe, "surface"),
      })
    ),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "childShape",
        recipe.variants.shape,
        "round"
      ),
      { descriptionHtml: "Applies to standard groups. Connected groups use rounded outer ends and rectangular inner corners." }
    ),
    renderContentSlotsControl(recipe, "childSlots"),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  const groupExampleControls = [
    renderControlFieldset(
      "button count",
      renderControlBody(
        renderNumberInputComponentControl(
          "childCount",
          "3",
          {
            label: "Button count",
            min: 1,
            max: 100,
            step: 1,
            inputMode: "numeric",
            showLabel: false,
          }
        )
      )
    ),
  ].map((control) => tagFieldsetMode(control, "group"));

  const groupOwnFieldsets = [
    renderControlFieldset(
      "orientation",
      renderRadioControl(
        "groupOrientation",
        groupVariants.orientation,
        groupDefaults.orientation ?? "horizontal"
      )
    ),
    renderControlFieldset(
      "connection",
      renderRadioControl(
        "groupConnection",
        groupVariants.connection,
        groupDefaults.connection ?? "standard"
      )
    ),
    renderControlFieldset(
      "gap",
      renderRadioControl(
        "groupGap",
        groupVariants.gap,
        groupDefaults.gap ?? "8"
      )
    ),
    renderControlFieldset(
      "wrap",
      renderBooleanControl("groupWrap", "wrap", false)
    ),
    renderControlFieldset(
      "label",
      renderTextControl("groupLabel", groupDefaults.label ?? "View size")
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  return [
    modeControl,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Button Props", "button-props", singleControls, { mode: "single" }),
      playgroundPropGroup("Example", "button-group-example", groupExampleControls, { mode: "group" }),
      playgroundPropGroup("Button Group Props", "button-group-props", groupOwnFieldsets, { mode: "group" }),
      playgroundPropGroup("Button Props", "button-props", groupChildFieldsets, { mode: "group" }),
    ]),
  ].join("\n\n");
}

export function buttonPlaygroundHtmlTemplate() {
  const singleTemplate = `<n-button appearance="{{appearance}}" slots="{{slots}}" size="{{size}}"{{#compact}} compact{{/compact}} surface="{{surface}}" shape="{{shape}}" label="{{label}}"{{#slotsStartIcon}} start-icon="{{startIcon}}"{{/slotsStartIcon}}{{#slotsEndIcon}} end-icon="{{endIcon}}"{{/slotsEndIcon}}{{#slotsEndShortcut}}{{#shortcut}} shortcut="{{shortcut}}"{{/shortcut}}{{/slotsEndShortcut}}{{#slotsIconOnly}} icon="{{icon}}"{{/slotsIconOnly}}{{#surfaceLink}} as="a" href="#button-link-preview"{{/surfaceLink}}{{^surfaceLink}}{{#destructive}} destructive{{/destructive}}{{/surfaceLink}}></n-button>`;
  const renderChild = (icon, label) =>
    `<n-button appearance="{{childAppearance}}" size="{{childSize}}" surface="{{childSurface}}" shape="{{childShape}}" slots="{{childSlots}}" label="${label}"{{#childSlotsStartIcon}} start-icon="${icon}"{{/childSlotsStartIcon}}{{#childSlotsEndIcon}} end-icon="${icon}"{{/childSlotsEndIcon}}{{#childSlotsIconOnly}} icon="${icon}"{{/childSlotsIconOnly}}></n-button>`;
  const groupChildPresets = [
    ["menu", "Comfort"],
    ["tune", "Compact"],
    ["visibility", "Dense"],
    ["link", "Quiet"],
  ];
  const groupChildren = Array.from({ length: 100 }, (_, index) => {
    const [icon, label] = groupChildPresets[index] ?? ["add", `Button ${index + 1}`];
    const countFlag = `childCountAtLeast${index + 1}`;
    return `{{#${countFlag}}}${renderChild(icon, label)}{{/${countFlag}}}`;
  }).join("");
  const groupTemplate = [
    `<n-button-group orientation="{{groupOrientation}}" connection="{{groupConnection}}" gap="{{groupGap}}"{{#groupWrap}} wrap{{/groupWrap}}{{#groupLabel}} label="{{groupLabel}}"{{/groupLabel}}>`,
    groupChildren,
    `</n-button-group>`,
  ].join("");
  return `{{#modeSingle}}${singleTemplate}{{/modeSingle}}{{#modeGroup}}${groupTemplate}{{/modeGroup}}`;
}

export function buttonPlaygroundScssTemplate() {
  return `@use "src/components/button/button.tokens";
@use "src/components/button/button";
@use "src/components/button-group/button-group.tokens";
@use "src/components/button-group/button-group";

.button-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12);
}`;
}

export function buttonPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Button",
  "properties": {
    "appearance": "{{appearance}}",
    "size": "{{size}}",
    "compact": {{compact}},
    "surface": "{{surface}}",
    "destructive": {{#surfaceLink}}false{{/surfaceLink}}{{^surfaceLink}}{{destructive}}{{/surfaceLink}},
    "shape": "{{shape}}",
    "slots": "{{slots}}"{{#slotsEndShortcut}},
    "shortcut": "{{shortcut}}"{{/slotsEndShortcut}}
  },
  "element": "{{#surfaceLink}}a{{/surfaceLink}}{{^surfaceLink}}button{{/surfaceLink}}"
}{{/modeSingle}}{{#modeGroup}}{
  "component": "Button Group",
  "properties": {
    "orientation": "{{groupOrientation}}",
    "connection": "{{groupConnection}}",
    "gap": "{{groupGap}}",
    "label": "{{groupLabel}}",
    "count": "{{childCount}}"
  },
  "children": {
    "appearance": "{{childAppearance}}",
    "size": "{{childSize}}",
    "surface": "{{childSurface}}",
    "shape": "{{childShape}}",
    "slots": "{{childSlots}}"
  }
}{{/modeGroup}}`;
}

export function chipPlaygroundControls(recipe, defaultExample, recipes = []) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const groupRecipe = recipes.find((r) => r.slug === "chip-group");
  const groupDefaults = groupRecipe
    ? playgroundDefaultProps(groupRecipe, groupRecipe.examples[0])
    : {};
  const prop = (name) =>
    propDefinitions(recipe).find((entry) => entry.name === name);
  const propValues = (name, fallback) => {
    const definition = prop(name);
    if (Array.isArray(definition?.type)) return definition.type;
    return recipe.variants?.[name] ?? fallback;
  };
  const propDefault = (name, fallback) => {
    const definition = prop(name);
    return (
      defaults[name] ??
      definition?.default ??
      recipe.defaults?.[name] ??
      fallback
    );
  };
  const statePropByVariant = {
    elevated: "elevated",
    dragged: "dragged",
  };
  const isDefaultTrue = (name) =>
    propDefault(name, false) === true || propDefault(name, false) === "true";
  // The selection example names the selectable and selected pair: none (the
  // recipe default, an action chip), selectable, or selected.
  const selectionOf = (isTrue) =>
    isTrue("selected") ? "selected" : isTrue("selectable") ? "selectable" : "none";
  const selectionDefault = selectionOf(isDefaultTrue);
  const selectionRecipeDefault = selectionOf((name) =>
    [true, "true"].includes(recipePropDefault(recipe, name)));
  const stateValues = [
    "default",
    "elevated",
    "dragged",
  ];
  const stateDefault =
    stateValues.find((variant) => {
      const stateProp = statePropByVariant[variant];
      return stateProp ? isDefaultTrue(stateProp) : false;
    }) ?? "default";
  // none keeps each selectable chip toggling on its own, so every value of
  // the group's selection is a real choice.
  const groupSelections = groupRecipe?.variants?.selection ?? ["none", "single", "multiple"];
  const groupDefaultSelection = groupSelections.includes(groupDefaults.selection)
    ? groupDefaults.selection
    : groupSelections[0];
  const groupWidths = groupRecipe?.variants?.width ?? ["content", "full"];
  // A content-slot Field shows while its slot is chosen (slotsStartIcon:true).
  const slotVisibility = (prop, slot) => {
    const flag = `${prop}${slot.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("")}`;
    const chosen = String(defaults.slots ?? "").split(/\s+/).includes(slot);
    return `data-playground-visible-when="${flag}:true"${chosen ? "" : " hidden"}`;
  };

  const modeControl = renderPlaygroundModeControl();

  const singleControls = [
    renderControlFieldset(
      "size",
      renderRadioControl(
        "size",
        propValues("size", ["14", "16", "18"]),
        propDefault("size", "16")
      )
    ),
    renderControlFieldset(
      "appearance",
      renderRadioControl("appearance", propValues("appearance", ["neutral", "brand"]), propDefault("appearance", "neutral"))
    ),
    renderContentSlotsControl(recipe),
    renderControlFieldset("end-icon", renderTextControl("endIcon", "arrow_forward")),
    renderControlFieldset(
      "label",
      renderTextControl(
        "label",
        defaults.label || defaultExample.props?.label || "Chip"
      )
    ),
    renderControlFieldset(
      "icon",
      renderSelectControl(
        "icon",
        [
          { value: "", label: "none" },
          { value: "add", label: "add" },
          { value: "check", label: "check" },
          { value: "verified", label: "verified" },
          { value: "bookmark", label: "bookmark" },
        ],
        defaults.icon || "add",
        undefined,
        { defaultValue: recipePropDefault(recipe, "icon") },
      ),
      // icon draws only in the start-icon slot.
      { extraAttrs: slotVisibility("slots", "start-icon") },
    ),
    renderControlFieldset(
      "trailing",
      renderRadioControl(
        "trailing",
        propValues("trailing", ["none", "remove", "menu"]),
        "none"
      ),
      {
        infoNote:
          "For selectable chips, remove replaces the leading check and appears only while selected. Non-selectable chips keep the remove control visible.",
      }
    ),
  ].map((fs) => tagFieldsetMode(fs, "single"));

  const singleExampleControls = [
    renderControlFieldset(
      "body",
      renderRadioControl("bodyMode", ["active", "inert"], "active")
    ),
    renderControlFieldset(
      "selection",
      renderRadioControl(
        "chipSelection",
        ["none", "selectable", "selected"],
        selectionDefault,
        { defaultValue: selectionRecipeDefault }
      )
    ),
    renderControlFieldset(
      "state",
      renderRadioControl("chipState", stateValues, stateDefault)
    ),
  ].map((fs) => tagFieldsetMode(fs, "single"));

  const groupControls = [
    renderAppearanceControl("groupAppearance"),
    renderControlFieldset(
      "nowrap",
      renderBooleanControl(
        "groupNowrap",
        "nowrap",
        groupDefaults.nowrap === true || groupDefaults.nowrap === "true"
      ),
      { variantNote: "layout" }
    ),
    renderControlFieldset(
      "selection",
      renderRadioControl(
        "groupSelection",
        groupSelections,
        groupDefaultSelection,
        { defaultValue: recipePropDefault(groupRecipe, "selection") }
      )
    ),
    renderControlFieldset(
      "width",
      renderRadioControl(
        "groupWidth",
        groupWidths,
        groupDefaults.width ?? "content",
        { defaultValue: recipePropDefault(groupRecipe, "width") }
      )
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  const groupChildControls = [
    renderControlFieldset(
      "size",
      renderRadioControl(
        "childSize",
        propValues("size", ["14", "16", "18"]),
        propDefault("size", "16")
      )
    ),
    renderContentSlotsControl(recipe, "childSlots", { trailingProp: "childTrailing" }),
    renderHiddenValueControl("childEndIcon", "arrow_forward"),
    renderControlFieldset(
      "icon",
      renderSelectControl(
        "childIcon",
        [
          { value: "", label: "none" },
          { value: "add", label: "add" },
          { value: "check", label: "check" },
          { value: "verified", label: "verified" },
          { value: "bookmark", label: "bookmark" },
        ],
        defaults.icon || "add",
        undefined,
        { defaultValue: recipePropDefault(recipe, "icon") },
      ),
      { extraAttrs: slotVisibility("childSlots", "start-icon") },
    ),
    renderControlFieldset(
      "trailing",
      renderRadioControl(
        "childTrailing",
        propValues("trailing", ["none", "remove", "menu"]),
        "none"
      ),
      {
        infoNote:
          "Applies to each child Chip. With remove, only selected selectable chips show the close control, replacing the leading check.",
      }
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  return [
    modeControl,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Example", "chip-example", singleExampleControls, { mode: "single" }),
      playgroundPropGroup("Chip Props", "chip-props", singleControls, { mode: "single" }),
      playgroundPropGroup("Chip Group Props", "chip-group-props", groupControls, { mode: "group" }),
      playgroundPropGroup("Chip Props", "chip-props", groupChildControls, { mode: "group" }),
    ]),
  ].join("\n\n");
}

export function chipPlaygroundHtmlTemplate() {
  const selectionAttrs = `{{#chipSelectionSelectable}}{{^bodyModeInert}} selectable{{/bodyModeInert}}{{/chipSelectionSelectable}}{{#chipSelectionSelected}}{{#bodyModeInert}} selected{{/bodyModeInert}}{{^bodyModeInert}} selectable selected{{/bodyModeInert}}{{/chipSelectionSelected}}`;
  const stateAttrs = `{{#chipStateElevated}} elevated{{/chipStateElevated}}{{#chipStateDragged}} dragged{{/chipStateDragged}}`;
  const baseAttrs = `size="{{size}}" appearance="{{appearance}}" label="{{label}}"${selectionAttrs}${stateAttrs}`;
  // Each content payload is written only with the slot that draws it.
  const contentAttrs = `{{#slotsStartIcon}}{{#icon}} icon="{{icon}}"{{/icon}}{{/slotsStartIcon}}{{#slotsEndIcon}} end-icon="{{endIcon}}"{{/slotsEndIcon}}`;
  const trailingAttrs = `{{^trailingNone}} trailing="{{trailing}}"{{/trailingNone}}{{#trailingRemove}}{{#bodyModeInert}} body-inert{{/bodyModeInert}} trailing-label="Remove {{label}}"{{/trailingRemove}}`;
  const childAttrs = `size="{{childSize}}" selectable`;
  const groupChip = (label, icon, selected = false) => {
    const selectedAttr = selected ? " selected" : "";
    const groupTrailingAttrs = `{{^childTrailingNone}} trailing="{{childTrailing}}"{{/childTrailingNone}}{{#childTrailingRemove}} trailing-label="Remove ${label}"{{/childTrailingRemove}}`;
    return `<n-chip ${childAttrs} slots="{{childSlots}}" label="${label}"${selectedAttr}{{#childSlotsStartIcon}}{{#childIcon}} icon="{{childIcon}}"{{/childIcon}}{{/childSlotsStartIcon}}{{#childSlotsEndIcon}} end-icon="{{childEndIcon}}"{{/childSlotsEndIcon}}${groupTrailingAttrs}>{{#childSlotsImage}}<img slot="image" class="chip__image" src="/assets/placeholders/avatars/${icon}.png" alt="${label}">{{/childSlotsImage}}</n-chip>`;
  };
  return `{{#modeSingle}}<n-chip ${baseAttrs} slots="{{slots}}"${contentAttrs}${trailingAttrs}>{{#slotsImage}}<img slot="image" class="chip__image" src="/assets/placeholders/avatars/green.png" alt="{{label}}">{{/slotsImage}}</n-chip>{{/modeSingle}}{{#modeGroup}}<n-chip-group appearance="{{groupAppearance}}" label="Filters" selection="{{groupSelection}}" width="{{groupWidth}}"{{#groupNowrap}} nowrap{{/groupNowrap}}>${groupChip(
    "All",
    "green",
    true
  )}${groupChip("Design", "pink")}${groupChip(
    "Engineering",
    "yellow"
  )}${groupChip("Product", "green")}${groupChip(
    "Research",
    "pink"
  )}</n-chip-group>{{/modeGroup}}`;
}

export function chipPlaygroundScssTemplate() {
  return `@use "src/components/chip/chip.tokens";
@use "src/components/chip/chip";
@use "src/components/chip-group/chip-group.tokens";
@use "src/components/chip-group/chip-group";
@use "src/components/avatar/avatar.tokens";
@use "src/components/avatar/avatar";

.chip-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12);
}`;
}

export function chipPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Chip",
  "properties": {
    "size": "{{size}}",
    "appearance": "{{appearance}}",
    "slots": "{{slots}}",
    "label": "{{label}}",
    "icon": "{{icon}}",
    "endIcon": "{{endIcon}}",
    "selectable": {{#chipSelectionNone}}false{{/chipSelectionNone}}{{^chipSelectionNone}}{{#bodyModeInert}}false{{/bodyModeInert}}{{^bodyModeInert}}true{{/bodyModeInert}}{{/chipSelectionNone}},
    "selected": {{#chipSelectionSelected}}true{{/chipSelectionSelected}}{{^chipSelectionSelected}}false{{/chipSelectionSelected}},
    "trailing": "{{trailing}}",
    "body-inert": {{#bodyModeInert}}true{{/bodyModeInert}}{{^bodyModeInert}}false{{/bodyModeInert}},
    "elevated": {{#chipStateElevated}}true{{/chipStateElevated}}{{^chipStateElevated}}false{{/chipStateElevated}},
    "dragged": {{#chipStateDragged}}true{{/chipStateDragged}}{{^chipStateDragged}}false{{/chipStateDragged}}
  }
}{{/modeSingle}}{{#modeGroup}}{
  "component": "Chip Group",
  "properties": {
    "appearance": "{{groupAppearance}}",
    "label": "Filters",
    "width": "{{groupWidth}}",
    "nowrap": {{groupNowrap}},
    "selection": "{{groupSelection}}"
  },
  "children": {
    "size": "{{childSize}}",
    "slots": "{{childSlots}}",
    "icon": "{{childIcon}}",
    "endIcon": "{{childEndIcon}}",
    "trailing": "{{childTrailing}}"
  }
}{{/modeGroup}}`;
}

export function tagPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const variants = recipe.variants ?? {};

  const modeControl = renderPlaygroundModeControl();
  const selectedSlots = String(defaults.slots ?? "").split(/\s+/);
  // Each mark value is a visible text Field while its content slot is chosen;
  // the slots checkbox publishes the slotsStartIcon-style flag it waits on.
  const markTextField = (slot, prop, value, infoNote) => {
    const flag = `slots${slot.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("")}`;
    return renderVisibleTextControlFieldset(slot, prop, value, {
      id: `tag-playground-${slot}`,
      autocomplete: "off",
      spellcheck: false,
      infoNote,
      extraAttrs: `data-playground-visible-when="${flag}:true"${selectedSlots.includes(slot) ? "" : " hidden"}`,
    });
  };

  const tagControls = [
    renderControlFieldset(
      "surface",
      renderRadioControl(
        "surface",
        variants.surface ?? ["filled", "outlined"],
        defaults.surface ?? "filled"
      )
    ),
    renderControlFieldset(
      "appearance",
      renderRadioControl(
        "appearance",
        variants.appearance ?? ["neutral", "brand", "success", "error"],
        defaults.appearance ?? "neutral"
      )
    ),
    renderControlFieldset(
      "emphasis",
      renderRadioControl(
        "emphasis",
        variants.emphasis ?? ["base", "dim1", "dim2", "dim3"],
        defaults.emphasis ?? "base"
      ),
      { infoNote: "brand on a filled Tag, success, and error set the label color themselves, so emphasis shows with neutral, or with brand on an outlined Tag." },
    ),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "shape",
        variants.shape ?? ["round", "rectangle"],
        defaults.shape ?? "round"
      )
    ),
    renderControlFieldset(
      "size",
      renderRadioControl(
        "size",
        variants.size ?? ["12", "14", "16", "18"],
        defaults.size ?? "14"
      )
    ),
    renderContentSlotsControl(recipe),
    tagFieldsetMode(
      renderVisibleTextControlFieldset("label", "label", playgroundLabelDefault(recipe, defaultExample), {
        id: "tag-playground-label",
        autocomplete: "off",
        infoNote: "The Tag's visible text. Group mode shows its own sample words.",
      }),
      "single"
    ),
    markTextField("start-icon", "startIcon", defaults.startIcon || "code",
      "Enter a Material Symbols name for the icon before the label, such as code."),
    markTextField("start-number", "startNumber", defaults.startNumber || "3",
      "Enter a short count shown before the label, such as 3."),
    markTextField("end-icon", "endIcon", defaults.endIcon || "chevron_right",
      "Enter a Material Symbols name for the icon after the label, such as chevron_right."),
    markTextField("end-number", "endNumber", defaults.endNumber || "6",
      "Enter a short count shown after the label, such as 6."),
  ];

  const groupControls = [
    renderControlFieldset(
      "count",
      renderRadioControl("groupCount", ["3", "5"], "5")
    ),
    renderControlFieldset(
      "gap",
      renderRadioControl("groupGap", ["12", "16"], "12")
    ),
  ].map((fs) => tagFieldsetMode(fs, "group"));

  return [
    modeControl,
    renderPlaygroundPropGroups([
      playgroundPropGroup("Example", "tag-group-example", groupControls, { mode: "group" }),
      playgroundPropGroup("Tag Props", "tag-props", tagControls, {}),
    ]),
  ]
    .filter(Boolean)
    .join("\n\n");
}

const tagPlaygroundAttrs =
  'slots="{{slots}}" surface="{{surface}}" appearance="{{appearance}}" emphasis="{{emphasis}}" shape="{{shape}}" size="{{size}}"{{#slotsStartIcon}} start-icon="{{startIcon}}"{{/slotsStartIcon}}{{#slotsStartNumber}} start-number="{{startNumber}}"{{/slotsStartNumber}}{{#slotsEndIcon}} end-icon="{{endIcon}}"{{/slotsEndIcon}}{{#slotsEndNumber}} end-number="{{endNumber}}"{{/slotsEndNumber}}';

export function tagPlaygroundHtmlTemplate() {
  return `{{#modeSingle}}<n-tag ${tagPlaygroundAttrs}>{{label}}</n-tag>{{/modeSingle}}{{#modeGroup}}<div class="tag-list tag-list--gap-{{groupGap}}"><n-tag ${tagPlaygroundAttrs}>design</n-tag><n-tag ${tagPlaygroundAttrs}>tokens</n-tag><n-tag ${tagPlaygroundAttrs}>catalog</n-tag>{{#groupCount5}}<n-tag ${tagPlaygroundAttrs}>passive</n-tag><n-tag ${tagPlaygroundAttrs}>system</n-tag>{{/groupCount5}}</div>{{/modeGroup}}`;
}

export function tagPlaygroundContractTemplate() {
  return `{{#modeSingle}}{
  "component": "Tag",
  "properties": {
    "surface": "{{surface}}",
    "appearance": "{{appearance}}",
    "emphasis": "{{emphasis}}",
    "shape": "{{shape}}",
    "size": "{{size}}",
    "slots": "{{slots}}",
    "startIcon": "{{startIcon}}",
    "startNumber": "{{startNumber}}",
    "endIcon": "{{endIcon}}",
    "endNumber": "{{endNumber}}",
    "label": "{{label}}"
  },
  "interactive": false
}{{/modeSingle}}{{#modeGroup}}{
  "component": "Tag Group",
  "container": "tag-list",
  "properties": {
    "surface": "{{surface}}",
    "appearance": "{{appearance}}",
    "emphasis": "{{emphasis}}",
    "shape": "{{shape}}",
    "size": "{{size}}",
    "slots": "{{slots}}",
    "startIcon": "{{startIcon}}",
    "startNumber": "{{startNumber}}",
    "endIcon": "{{endIcon}}",
    "endNumber": "{{endNumber}}",
    "count": "{{groupCount}}",
    "gap": "{{groupGap}}"
  },
  "interactive": false
}{{/modeGroup}}`;
}
