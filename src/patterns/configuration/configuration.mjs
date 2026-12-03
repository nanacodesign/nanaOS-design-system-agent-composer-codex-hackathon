const SIZES = new Set(["14", "16", "18"]);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderAttributes(attributes = {}) {
  return Object.entries(attributes)
    .filter(([, value]) => value !== false && value != null)
    .map(([name, value]) =>
      value === true || value === ""
        ? name
        : `${name}="${escapeHtml(value)}"`,
    )
    .join(" ");
}

// A value's note is its Field's or Field Set's description. tooltip shows it
// in a Tooltip on an info Button beside the label or after the legend's text,
// and it stays the control's or group's description (descriptionPlacement).
function descriptionAttributes(description, descriptionPlacement) {
  const text = String(description ?? "").trim();
  if (!text) return {};
  return {
    description: text,
    ...(descriptionPlacement === "tooltip" || descriptionPlacement === "inline"
      ? { "description-placement": descriptionPlacement }
      : {}),
  };
}

function cleanMarkup(markup) {
  return markup.replace(/[ \t]+$/gm, "");
}

// An omitted size stays omitted: the region reads the nearest size context,
// else its 14 fallback, and its controls read the region.
const sizeAttribute = (size) => (size == null || size === "" ? "" : ` size="${escapeHtml(size)}"`);

let configurationTitleCount = 0;

/** A document-unique id for a region title; a host keeps one for its life. */
export function configurationTitleId() {
  configurationTitleCount += 1;
  return `configuration-title-${configurationTitleCount}`;
}

/**
 * Render the named Configuration region. It is a group of public Field,
 * Field Set, and control Components. Its label names the group; showLabel
 * also shows it as the region's title, in a section legend's type, and the
 * group is then named by that title. A composing Pattern adds its
 * own region class through attributes.class.
 */
export function renderConfiguration({
  content = "",
  label = "Configuration",
  showLabel = false,
  titleId,
  size,
  attributes = {},
} = {}) {
  // Preserve the region name without inventing a shared Field question.
  const regionLabel = label || "Configuration";
  const normalizedSize = size == null || size === "" ? undefined : SIZES.has(String(size)) ? String(size) : "14";
  const { class: extraClass = "", ...otherAttributes } = attributes;
  const className = ["configuration", extraClass].filter(Boolean).join(" ");
  const attrs = renderAttributes(otherAttributes);
  const shown = showLabel === true || showLabel === "" || showLabel === "true";
  const id = shown ? titleId || configurationTitleId() : "";
  const name = shown
    ? `aria-labelledby="${escapeHtml(id)}"`
    : `aria-label="${escapeHtml(regionLabel)}"`;
  const title = shown
    ? `<span class="configuration__title" id="${escapeHtml(id)}">${escapeHtml(regionLabel)}</span>\n`
    : "";
  return cleanMarkup(`<div class="${escapeHtml(className)}" role="group" ${name}${normalizedSize ? ` data-size="${normalizedSize}"` : ""}${attrs ? ` ${attrs}` : ""}>
${title}${content}
</div>`);
}

/** Compose one configured value with the public Field component. */
export function renderConfigurationField({
  label = "",
  labelHtml,
  description = "",
  descriptionPlacement,
  content = "",
  attributes = {},
  extraAttributes = "",
  hideLabel = false,
  labelId = "",
  size,
} = {}) {
  const attrs = [renderAttributes({ ...descriptionAttributes(description, descriptionPlacement), ...attributes }), extraAttributes.trim()]
    .filter(Boolean)
    .join(" ");
  const labelClass = hideLabel ? "configuration__hidden-label" : "configuration__label";
  const labelAttributes = [
    `class="${labelClass}"`,
    labelId ? `id="${escapeHtml(labelId)}"` : "",
  ].filter(Boolean).join(" ");
  const labelContent = labelHtml ?? escapeHtml(label);
  const labelMarkup = labelContent
    ? `  <span slot="label" ${labelAttributes}>${labelContent}</span>\n`
    : "";
  return cleanMarkup(`<n-field class="configuration__field"${sizeAttribute(size)} label="${escapeHtml(label)}"${attrs ? ` ${attrs}` : ""}>
${labelMarkup}${content}
</n-field>`);
}

/**
 * A boolean is one horizontal Field, a settings row: the label at inline-start
 * and a Switch at the row end. The Field label names the Switch, so
 * the Switch shows no text of its own. Checkbox stays for multi-select groups.
 */
export function renderConfigurationBoolean({
  label = "",
  labelHtml,
  description = "",
  descriptionPlacement,
  checked = false,
  attributes = {},
  fieldAttributes = {},
  extraAttributes = "",
  labelId = "",
  size,
} = {}) {
  const switchAttributes = renderAttributes({
    ...attributes,
    size,
    label: "",
    checked: Boolean(checked),
  });
  return renderConfigurationField({
    label,
    labelHtml,
    description,
    descriptionPlacement,
    content: `<n-switch ${switchAttributes}></n-switch>`,
    attributes: { ...fieldAttributes, orientation: "horizontal" },
    extraAttributes,
    labelId,
    size,
  });
}

// Two to six values are a Toggle Group, seven or more a Select. Width never
// decides: a Toggle Group narrower than its Field wraps its choices onto
// joined rows (overflow=joined), so it stays one grouped rail at any
// width. An exclusive choice has one selected cell, so joined rows never merge
// two fills.
const CHOICE_TOGGLE_MAX_ITEMS = 6;

function choiceOptions(options = []) {
  return options
    .map((option) => (typeof option === "object" && option !== null
      ? {
        value: String(option.value ?? option.label ?? ""),
        label: String(option.label ?? option.value ?? ""),
        disabled: Boolean(option.disabled),
      }
      : { value: String(option), label: String(option), disabled: false }));
}

/**
 * Pick the public control for one exclusive choice: a grouped, filled Toggle
 * Group for two to six values, a Select for seven or more. Neither the label
 * lengths nor the width decide: where its Field is narrower than the rail, the
 * Toggle Group wraps its choices onto joined rows (overflow=joined).
 * Returns the control only; compose it in renderConfigurationField, whose
 * label names it.
 *
 * Controls start at their canonical default, so `defaultValue` follows `value`
 * unless a caller names another one or passes null for a choice without one.
 * The control marks that option with data-default, and Configuration draws an
 * asterisk after its label.
 */
export function renderConfigurationChoice({
  options = [],
  value = "",
  defaultValue = value,
  attributes = {},
  size,
} = {}) {
  const items = choiceOptions(options);
  const toggle = items.length >= 2 && items.length <= CHOICE_TOGGLE_MAX_ITEMS;
  // `items` breaks on ":" and "|" and cannot carry an empty value; structured
  // options also carry disabled.
  const structured = items.some((item) => item.disabled || item.value === "" || /[:|]/.test(`${item.label}${item.value}`));
  const itemAttributes = structured
    ? { options: JSON.stringify(items.map(({ label, value: itemValue, disabled }) => (
      disabled ? { label, value: itemValue, disabled } : { label, value: itemValue }))) }
    : { items: items.map((item) => `${item.label}:${item.value}`).join("|") };
  // An empty-valued option such as "none" is named by its label, which both
  // controls resolve like a value.
  const canonical = defaultValue == null
    ? undefined
    : items.find((item) => item.value === String(defaultValue));
  const attrs = renderAttributes({
    label: "",
    size,
    ...(toggle ? { layout: "grouped", surface: "filled", overflow: "joined" } : {}),
    ...itemAttributes,
    value: String(value ?? ""),
    "default-value": canonical ? canonical.value || canonical.label || null : null,
    ...attributes,
  });
  const tag = toggle ? "n-toggle-group" : "n-select";
  return `<${tag} ${attrs}></${tag}>`;
}

/** Compose several related values under one shared question with the public Field Set. */
export function renderConfigurationFieldSet({
  legend = "",
  legendHtml,
  description = "",
  descriptionPlacement,
  content = "",
  attributes = {},
  extraAttributes = "",
  layout = "inline",
  hideLegend = false,
  legendId = "",
  kind = "question",
  size,
} = {}) {
  const attrs = renderAttributes({ ...descriptionAttributes(description, descriptionPlacement), ...attributes });
  // question: a compact choice question (direct options). section: a titled
  // group of Fields that each own their question.
  const fieldSetKind = kind === "section" ? "section" : "question";
  const legendClass = hideLegend
    ? "configuration__legend configuration__hidden-label"
    : "configuration__legend";
  const contentClass = layout === "stack" ? "field-group" : "field-set";
  return cleanMarkup(`<n-field-set class="configuration__field-set"${sizeAttribute(size)} kind="${fieldSetKind}"${attrs ? ` ${attrs}` : ""}${extraAttributes ? ` ${extraAttributes}` : ""}>
  <span slot="legend" class="${legendClass}"${legendId ? ` id="${escapeHtml(legendId)}"` : ""}>${legendHtml ?? escapeHtml(legend)}</span>
  <div class="${contentClass} configuration__options"${layout === "inline" ? ' data-layout="inline"' : ""}>
${content}
  </div>
</n-field-set>`);
}
