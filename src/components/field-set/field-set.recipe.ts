import { html, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveTextCompositionSize, textCompositionSlotIds } from "../../capabilities/text-composition-size.mjs";

let nextFieldSetId = 0;

const FIELD_SET_HEADER_COMPOSITION = {
  address: "g14/title:18/body:16:dim3",
  baseSize: "16",
  slots: {
    title: { values: { "14": "16", "16": "18", "18": "20" } },
    body: { values: { "14": "14", "16": "16", "18": "18" } },
  },
} as const;
const FIELD_SET_QUESTION_COMPOSITION = {
  address: "g12/body:16/body:16:dim3",
  baseSize: "16",
  anchor: "body",
  gap: { "14": "10", "16": "12", "18": "14" },
} as const;

const FIELD_SET_SIZES = ["14", "16", "18"] as const;
const FIELD_SET_KINDS = ["section", "question"] as const;
const FIELD_SET_DESCRIPTION_PLACEMENTS = ["inline", "tooltip"] as const;
const FIELD_SET_GAPS = ["20", "24", "32", "40"] as const;
const FIELD_SET_GAP_RELATION = {
  "14": "--spacing-24",
  "16": "--spacing-32",
  "18": "--spacing-40",
} as const;
function isFieldSetSize(value: string): value is (typeof FIELD_SET_SIZES)[number] {
  return (FIELD_SET_SIZES as readonly string[]).includes(value);
}
const FIELD_SET_CHOICE_SELECTOR = "n-checkbox, .checkbox-field, n-switch, .switch-field, n-radio, .radio-field, n-radio-group, [role='radiogroup'], [role='radio'], [role='checkbox'], [role='switch']";
const FIELD_SET_NATIVE_CONTROL_SELECTOR = "input:not([type='hidden'], [type='button'], [type='submit'], [type='reset'], [type='image']), select, textarea";
const FIELD_SET_QUESTION_OWNER_SELECTOR = "n-field, .field, n-field-set, n-input, n-select, n-combobox, n-textarea, n-date-input, n-time-input, .input-field, .select, .combobox, .textarea-field";

const FIELD_SET_TEXT_INPUTS_EXAMPLE = `<n-field-set size="16" legend="Profile details" description="Add the related name and work information.">
  <n-field size="16" label="Full name"><n-input size="16" label="" show-label="false" name="contact-name" placeholder="Jane Smith"></n-input></n-field>
  <n-field size="16" label="Display name"><n-input size="16" label="" show-label="false" name="contact-display-name" placeholder="jane-smith"></n-input></n-field>
  <n-field size="16" label="Company"><n-input size="16" label="" show-label="false" name="contact-company" placeholder="nanaOS"></n-input></n-field>
</n-field-set>`;
const FIELD_SET_EMAIL_INPUTS_EXAMPLE = `<n-field-set size="16" legend="Contact addresses" description="Add the email addresses used for account communication.">
  <n-field size="16" label="Primary email"><n-input size="16" label="" show-label="false" name="primary-email" type="email" placeholder="jane@example.com"></n-input></n-field>
  <n-field size="16" label="Work email"><n-input size="16" label="" show-label="false" name="work-email" type="email" placeholder="jane@example.com"></n-input></n-field>
  <n-field size="16" label="Backup email"><n-input size="16" label="" show-label="false" name="backup-email" type="email" placeholder="backup@example.com"></n-input></n-field>
</n-field-set>`;
const FIELD_SET_PASSWORD_INPUTS_EXAMPLE = `<n-field-set size="16" legend="Account security" description="Enter the credentials for this account.">
  <n-field size="16" label="Current password"><n-input size="16" label="" show-label="false" name="current-password" type="password" placeholder="Current password"></n-input></n-field>
  <n-field size="16" label="New password"><n-input size="16" label="" show-label="false" name="new-password" type="password" placeholder="New password"></n-input></n-field>
  <n-field size="16" label="Confirm password"><n-input size="16" label="" show-label="false" name="confirm-password" type="password" placeholder="Confirm password"></n-input></n-field>
</n-field-set>`;
const FIELD_SET_TEXTAREAS_EXAMPLE = `<n-field-set size="16" legend="Project details" description="Add the related notes for this request.">
  <n-field size="16" label="Project summary"><n-textarea size="16" label="" show-label="false" name="project-summary" rows="2" placeholder="What are you working on?"></n-textarea></n-field>
  <n-field size="16" label="Audience"><n-textarea size="16" label="" show-label="false" name="project-audience" rows="2" placeholder="Who is this for?"></n-textarea></n-field>
  <n-field size="16" label="Additional notes"><n-textarea size="16" label="" show-label="false" name="project-notes" rows="2" placeholder="Anything else to share?"></n-textarea></n-field>
</n-field-set>`;
const FIELD_SET_SELECTS_EXAMPLE = `<n-field-set size="16" legend="Work location" description="Choose the location details for your profile.">
  <n-field size="16" label="Country"><n-select size="16" label="" name="country" items="Australia:au|New Zealand:nz|United States:us" value="au"></n-select></n-field>
  <n-field size="16" label="State or territory"><n-select size="16" label="" name="region" items="New South Wales:nsw|Victoria:vic|Queensland:qld" placeholder="Select a region"></n-select></n-field>
  <n-field size="16" label="Time zone"><n-select size="16" label="" name="timezone" items="Sydney:sydney|Melbourne:melbourne|Brisbane:brisbane" value="sydney"></n-select></n-field>
</n-field-set>`;
const FIELD_SET_COMBOBOXES_EXAMPLE = `<n-field-set size="16" legend="Office locations" description="Search for the office closest to your team.">
  <n-field size="16" label="Primary office"><n-combobox size="16" label="" slots="none" items="Sydney,Melbourne,Brisbane" placeholder="Search offices"></n-combobox></n-field>
  <n-field size="16" label="Secondary office"><n-combobox size="16" label="" slots="none" items="Sydney,Melbourne,Brisbane" placeholder="Search offices"></n-combobox></n-field>
  <n-field size="16" label="Visitor office"><n-combobox size="16" label="" slots="none" items="Sydney,Melbourne,Brisbane" placeholder="Search offices"></n-combobox></n-field>
</n-field-set>`;
const FIELD_SET_DATE_INPUTS_EXAMPLE = `<n-field-set size="16" legend="Project dates" description="Set the related dates for this project.">
  <n-field size="16" label="Start date"><n-date-input size="16" label="" name="project-start" value="2026-10-01"></n-date-input></n-field>
  <n-field size="16" label="Review date"><n-date-input size="16" label="" name="project-review" value="2026-10-15"></n-date-input></n-field>
  <n-field size="16" label="Due date"><n-date-input size="16" label="" name="project-due" value="2026-10-30"></n-date-input></n-field>
</n-field-set>`;
const FIELD_SET_TIME_INPUTS_EXAMPLE = `<n-field-set size="16" legend="Meeting times" description="Choose the times for the project check-ins.">
  <n-field size="16" label="Planning"><n-time-input size="16" label="" name="planning-time" value="09:00"></n-time-input></n-field>
  <n-field size="16" label="Review"><n-time-input size="16" label="" name="review-time" value="12:30"></n-time-input></n-field>
  <n-field size="16" label="Handoff"><n-time-input size="16" label="" name="handoff-time" value="17:00"></n-time-input></n-field>
</n-field-set>`;
const FIELD_SET_CHECKBOXES_EXAMPLE = `<n-field-set size="16" legend="Updates" description="Select every type of update you want to receive.">
  <n-checkbox size="16" name="updates" value="product" label="Product news"></n-checkbox>
  <n-checkbox size="16" name="updates" value="events" label="Event invitations" checked></n-checkbox>
  <n-checkbox size="16" name="updates" value="research" label="Research requests"></n-checkbox>
</n-field-set>`;
const FIELD_SET_SWITCHES_EXAMPLE = `<n-field-set size="16" legend="Notifications" description="Choose which alerts appear on your account.">
  <n-switch size="16" name="notifications-mentions" label="Mentions" checked></n-switch>
  <n-switch size="16" name="notifications-assignments" label="Assignments"></n-switch>
  <n-switch size="16" name="notifications-reminders" label="Reminders"></n-switch>
</n-field-set>`;
const FIELD_SET_RADIO_OPTIONS_EXAMPLE = `<n-field-set size="16" legend="Delivery method" description="Choose one way to receive your order.">
  <n-radio-group label="Delivery method" name="delivery-method" value="standard" orientation="vertical">
    <n-radio size="16" value="standard" label="Standard delivery"></n-radio>
    <n-radio size="16" value="express" label="Express delivery"></n-radio>
    <n-radio size="16" value="pickup" label="Pick up in store"></n-radio>
  </n-radio-group>
</n-field-set>`;
const FIELD_SET_RADIO_CARDS_EXAMPLE = `<n-field-set size="16" legend="Compute environment" description="Choose the environment that fits this workload.">
  <n-radio-group label="Compute environment" name="compute-environment-cards" value="kubernetes" orientation="vertical" kind="card">
    <n-radio size="16" value="kubernetes" label="Kubernetes" description="Run GPU workloads on a cluster."></n-radio>
    <n-radio size="16" value="virtual-machine" label="Virtual machine" description="Access a dedicated virtual machine."></n-radio>
    <n-radio size="16" value="serverless" label="Serverless" description="Run short jobs without managing infrastructure."></n-radio>
  </n-radio-group>
</n-field-set>`;

const FIELD_SET_TOGGLE_GROUPS_EXAMPLE = `<n-field-set size="16" legend="Editor preferences" description="Choose how text is laid out while you write.">
  <n-field size="16" label="Text alignment"><n-toggle-group size="16" label="" items="Left:left|Center:center|Right:right" value="left" layout="grouped" surface="filled"></n-toggle-group></n-field>
  <n-field size="16" label="Line spacing"><n-toggle-group size="16" label="" items="Single:single|Wide:wide|Double:double" value="single" layout="grouped" surface="filled"></n-toggle-group></n-field>
  <n-field size="16" label="Wrap mode"><n-toggle-group size="16" label="" items="Soft:soft|Hard:hard|Off:off" value="soft" layout="grouped" surface="filled"></n-toggle-group></n-field>
</n-field-set>`;

const FIELD_SET_CONTROL_EXAMPLES = [
  {
    id: "text-inputs", title: "Text input fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_TEXT_INPUTS_EXAMPLE,
    webComponentHtml: FIELD_SET_TEXT_INPUTS_EXAMPLE,
  },
  {
    id: "email-inputs", title: "Email input fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_EMAIL_INPUTS_EXAMPLE,
    webComponentHtml: FIELD_SET_EMAIL_INPUTS_EXAMPLE,
  },
  {
    id: "password-inputs", title: "Password input fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_PASSWORD_INPUTS_EXAMPLE,
    webComponentHtml: FIELD_SET_PASSWORD_INPUTS_EXAMPLE,
  },
  {
    id: "textareas", title: "Textarea fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_TEXTAREAS_EXAMPLE,
    webComponentHtml: FIELD_SET_TEXTAREAS_EXAMPLE,
  },
  {
    id: "selects", title: "Select fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_SELECTS_EXAMPLE,
    webComponentHtml: FIELD_SET_SELECTS_EXAMPLE,
  },
  {
    id: "comboboxes", title: "Combobox fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_COMBOBOXES_EXAMPLE,
    webComponentHtml: FIELD_SET_COMBOBOXES_EXAMPLE,
  },
  {
    id: "date-inputs", title: "Date input fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_DATE_INPUTS_EXAMPLE,
    webComponentHtml: FIELD_SET_DATE_INPUTS_EXAMPLE,
  },
  {
    id: "time-inputs", title: "Time input fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_TIME_INPUTS_EXAMPLE,
    webComponentHtml: FIELD_SET_TIME_INPUTS_EXAMPLE,
  },
  {
    id: "checkboxes", title: "Checkbox choices", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_CHECKBOXES_EXAMPLE,
    webComponentHtml: FIELD_SET_CHECKBOXES_EXAMPLE,
  },
  {
    id: "switches", title: "Switch choices", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_SWITCHES_EXAMPLE,
    webComponentHtml: FIELD_SET_SWITCHES_EXAMPLE,
  },
  {
    id: "radio-options", title: "Radio choices", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_RADIO_OPTIONS_EXAMPLE,
    webComponentHtml: FIELD_SET_RADIO_OPTIONS_EXAMPLE,
  },
  {
    id: "radio-cards", title: "Radio card choices", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_RADIO_CARDS_EXAMPLE,
    webComponentHtml: FIELD_SET_RADIO_CARDS_EXAMPLE,
  },
  {
    id: "toggle-groups", title: "Toggle Group fields", group: "Controls", previewCustomElement: true,
    html: FIELD_SET_TOGGLE_GROUPS_EXAMPLE,
    webComponentHtml: FIELD_SET_TOGGLE_GROUPS_EXAMPLE,
  },
];

function fieldSetContentRole(element: Element): "question" | "section" | null {
  // Stop at an independent question owner before inspecting its controls.
  // Layout wrappers, option labels, help, and decorative content do not own a
  // question. This remains stable before and after custom-element hydration.
  if (element.matches(FIELD_SET_QUESTION_OWNER_SELECTOR)) return "section";
  if (element.matches("fieldset") && Array.from(element.children).some(child => child.matches("legend"))) return "section";
  if (element.matches("n-radio-group, [role='radiogroup']")
    && (element.getAttribute("legend")?.trim()
      || Array.from(element.children).some(child => child.matches(".radio-group__legend") && child.textContent?.trim()))) return "section";
  if (element.matches(`${FIELD_SET_CHOICE_SELECTOR}, ${FIELD_SET_NATIVE_CONTROL_SELECTOR}`)) return "question";

  const roles = Array.from(element.children).map(fieldSetContentRole);
  if (roles.includes("section")) return "section";
  return roles.includes("question") ? "question" : null;
}

const fieldSetRecipe = defineRecipe({
  name: "Fieldset",
  slug: "field-set",
  reconciliation: {
    signals: ["fieldset", "field-set", "form-group", "form-section"],
  },
  tag: "n-field-set",
  version: "2.0.0",
  source: "src/components/field-set/field-set.recipe.ts",
  description: "Related controls grouped by a native fieldset and legend.",
  summary: "Fieldset is an independent component that groups related Field components under one native legend. Field owns an individual input; the Form pattern combines Fields and optional Fieldsets into one user task.",
  externalSource: { visual: "https://ui.shadcn.com/docs/components/base/field", headless: "https://base-ui.com/react/components/fieldset" },
  catalog: { page: "companion", targetSlug: "field", mode: "field-set" },
  props: [
    { name: "size", type: [...FIELD_SET_SIZES], default: "16", description: "Coordinates section header or choice-question typography with the default Field Set content gap. Section titles resolve to 16/18/20; choice questions use Body 14/16/18. Descriptions match the body size 14/16/18 in dim3. Section gaps resolve to 24/32/40. A choice question uses the shared label → description gap 10/12/14, then sits --spacing-24 above its options; option rows sit --spacing-24 apart (6/8/10 on one line). An omitted size follows the nearest size context, else 16. Child Fields and size-capable controls with no size of their own read this size as their context; an explicit gap overrides the related gap." },
    { name: "kind", type: [...FIELD_SET_KINDS], default: "section", description: "section (default) renders every Field Set with the section header: a title legend, an optional description, and one Field Set gap above the content, whatever the content holds. question renders a compact choice question (Body legend, 10/12/14 to its description, 8/8/10 above the options) when the content directly groups choices, for example Playground configuration groups or a question nested in a section." },
    { name: "legend", type: "string", default: "Group title", description: "The group title, rendered as the fieldset's first legend." },
    { name: "description", type: "string", default: "", description: "Optional shared description associated with the fieldset." },
    { name: "descriptionPlacement", attribute: "description-placement", type: [...FIELD_SET_DESCRIPTION_PLACEMENTS], default: "inline", systemIndex: true, description: "Where the description shows. inline draws it under the label. tooltip moves it into a Tooltip on an info Button beside the label, shown on hover and keyboard focus (WCAG 1.4.13); the description stays in the DOM, visually hidden, so the control is still described by it. Use tooltip only for help a person can do without while filling the field; keep instructions they need, such as a format, inline. The info Button stands in the legend after its text, and the group is named by the legend's text alone (aria-labelledby), so the Button's name never joins it." },
    { name: "disabled", type: "boolean", default: false, description: "Disables the native descendant controls through fieldset semantics, preserving each child's own disabled state." },
    { name: "gap", type: [...FIELD_SET_GAPS], default: "32", description: "Accepts 20, 24, 32, or 40. Controls spacing from a title-only legend to the Fields, from a shared description to the Fields, and between Fields. When a description is present, the legend-to-description gap follows Text Composition. By default, sizes 14/16/18 select gaps 24/32/40; size 16 defaults to 32. Set this prop to override the section gap. Direct Checkbox and Switch rows keep the --spacing-24 option gap." },
  ],
  sizeRelations: {
    axis: "size",
    anchor: "pairedFieldSize",
    relations: {
      pairedFieldSize: {
        kind: "component-size", resolution: "inherit", family: "field.size", progression: "strict",
        values: { "14": "14", "16": "16", "18": "18" },
        note: "Child Fields and size-capable controls with no size of their own read the Fieldset's size as their size context; nothing is forwarded. Fieldset size also scales its own header and selects the default group gap.",
      },
      fieldSetGap: {
        kind: "semantic-token", family: "spacing", progression: "strict",
        values: FIELD_SET_GAP_RELATION,
        note: "The default Fieldset content gap follows size; an explicit gap prop overrides this relation.",
      },
    },
    compositions: { header: FIELD_SET_HEADER_COMPOSITION, question: FIELD_SET_QUESTION_COMPOSITION },
    invariants: { sectionHeaderGap: "--spacing-14" },
    context: {
      participates: true,
      fallback: "16",
      governs: "the field set: legend, description, default content gap and option row gaps, and the child Fields and controls as their size context",
      markers: ['.field-set[data-size="{size}"]'],
    },
  },
  variants: { size: [...FIELD_SET_SIZES], gap: [...FIELD_SET_GAPS], kind: [...FIELD_SET_KINDS], descriptionPlacement: [...FIELD_SET_DESCRIPTION_PLACEMENTS] },
  defaults: { size: "16", legend: "Group title", description: "", descriptionPlacement: "inline", disabled: "false", gap: "32", kind: "section" },
  playgroundDefaults: { content: "input", fieldSize: "16", showContentDescription: "false", showFieldDescription: "false", showOptionDescription: "false", gap: "32" },
  slots: [
    { name: "default", className: "field-set__content", element: "div", description: "Related Field components or existing controls. The fields remain in a single column by default." },
    { name: "legend", className: "field-legend", element: "legend", description: "Optional rich group question or section title; replaces the legend prop and keeps the native legend first. Child anatomy selects the question body role or section title role." },
    { name: "description", className: "field-description", element: "p", description: "Optional shared description associated with the fieldset. Its body role and foreground rung follow the question or section composition; it remains separate from the native legend." },
  ],
  tokens: {},
  states: ["default", "disabled"],
  capabilities: {},
  previewCss: `
[data-playground-id="field-set-playground"] .field-set__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(var(--dimension-0), 1fr));
  gap: var(--spacing-16);
}

[data-playground-id="field-set-playground"] .field-set__row > * {
  min-inline-size: var(--dimension-0);
}

[data-playground-id="field-set-playground"] .radio-group[data-orientation="horizontal"][data-kind="card"] .radio-field {
  padding: var(--spacing-10) var(--spacing-12);
  align-items: center;
  gap: var(--spacing-8);
  min-inline-size: var(--dimension-0);
}

[data-playground-id="field-set-playground"] .payment-method-option {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-6);
  font-weight: var(--font-weight-medium);
  font-size: var(--font-size-14);
}

[data-playground-id="field-set-playground"] .payment-brand-logo {
  display: block;
  height: 16px;
  width: auto;
  max-width: 100%;
}
`,
  accessibility: {
    ariaRequirements: ["Always render a native fieldset with its first child legend; the legend supplies the group name.", "aria-describedby refers to the shared description when provided, visible or, with descriptionPlacement=tooltip, visually hidden while its Tooltip shows it on the info Button's hover and keyboard focus (WCAG 1.4.13).", "A disabled fieldset disables native descendants without overwriting the child components' disabled properties.", "Choose Fieldset by the meaning shared by inputs, including radio choices with a single final value."],
    keyboard: { Tab: "Native enabled descendant controls retain their existing tab order; Fieldset itself is not focusable." },
  },
  semantics: { root: { element: "fieldset", class: "field-set", requiredChildren: ["legend"] }, legend: { element: "legend", class: "field-legend", purpose: "Native group name." } },
  constraints: [
    "Fieldset does not render a form and can be used inside or outside an existing form.",
    "Fieldset contains Fields, not the other way around. Direct Field or existing control children are supported.",
    "Fieldset gap accepts 20, 24, 32, and 40. By default, size 14/16/18 selects spacing 24/32/40; size 16 therefore defaults to 32. Set gap explicitly to override the size relation.",
    "Provide a meaningful non-empty legend; grouping is based on semantic relationships, not the count of stored values.",
    "Submission, async work, business validation, and action placement belong to the Form pattern and consumer application.",
    "Section Field Sets resolve legend title-16/18/20 and description body-14/16/18. kind=question Field Sets with direct choices resolve legend and description to the same body-14/16/18. Every description uses foreground-dim3. The selected gap controls title-to-Fields spacing when there is no description, description-to-Fields spacing when one is present, and spacing between Field items. Section legend-to-description spacing follows its Text Composition. Choice questions use 10/12/14 between legend and description, matching Field and Radio Group, and 8/8/10 above their options.",
    "Fieldset owns semantic grouping and the child layout. Its mandatory native legend stays first; the optional description is a separate paragraph connected through aria-describedby. Every Field Set uses its g14/title:18/body:16:dim3 header composition; kind=\"question\" with direct choices uses g12/body:16/body:16:dim3, with a size-resolved 10/12/14 legend → description gap. Fieldset v2 removes the named supplemental content slot: keep group controls in the default slot and use description for concise shared guidance. Child Fields and size-capable controls with no size of their own read the Fieldset's size as their size context; the Fieldset does not mutate slotted child props.",
    "Every Field Set is a section by default: its legend is a section title in --foreground-default, an optional description follows 14px below, and the content sits one Field Set gap below the header whether or not a description exists. Direct Checkbox and Switch rows keep the --spacing-24 option gap. Set kind=\"question\" only for a compact choice question, such as a Playground configuration group or a question nested in a section; it then selects the question header when the content directly groups choices (n-checkbox, n-switch, n-radio-group, or [role='radiogroup']). Option labels use --foreground-default in every usable state.",
  ],
  markup: {
    compositionTitle: "Fieldset header and content",
    compositionTrees: [
      {
        name: "Native Fieldset section header",
        description: "A Field Set containing child Fields keeps its legend as the first child and uses the section title composition. The separate optional description stays associated through aria-describedby. From size 16, the title scales 18→16/20 and the description 16→14/18 at sizes 14/18. The selected Field Set gap controls title-to-Fields spacing when no description is present.",
        textComposition: "g14/title:18/body:16:dim3",
        lines: [
          "fieldset.field-set.typography-composition[data-composition-id='g14/title:18/body:16:dim3']",
          "├── legend.field-legend (title-16/18/20 by size)",
          "├── p.field-description (optional body-14/16/18, foreground-dim3)",
          "└── div.field-set__content (Field components)",
        ],
      },
      {
        name: "Native Fieldset choice question (kind=question)",
        description: "With kind=question, Checkbox, Switch, Radio, or native controls without an independent question use the Field question and help composition through layout wrappers. The native legend remains first; its repeated body slots use canonical body and body-2 identities. Fields and Radio Groups with their own legends select the section composition instead.",
        textComposition: "g12/body:16/body:16:dim3",
        lines: [
          "fieldset.field-set.typography-composition[data-composition-id='g12/body:16/body:16:dim3']",
          "├── legend.field-legend (body-14/16/18, foreground-default)",
          "├── p.field-description (optional body-14/16/18, foreground-dim3)",
          "└── div.field-set__content (direct choices or data-checkbox-group)",
        ],
      },
    ],
  },
  // Playground stage, one Field Set per content choice. Text-entry and
  // radio types form a section of Fields; Checkbox and Switch types form one
  // shared question whose options are direct children. Each text role has one
  // owner: Field label and description, a Radio Group legend and description,
  // or an option label and option description.
  playgroundStage: {
    web: `{{#contentInput}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Username"{{#showFieldDescription}} description="Use letters, numbers, and hyphens."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-username" placeholder="Enter a username"></n-input></n-field>
  <n-field size="{{fieldSize}}" label="Display name"{{#showFieldDescription}} description="Shown on your public profile."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-display-name" placeholder="Enter a display name"></n-input></n-field>
  <n-field size="{{fieldSize}}" label="Company"{{#showFieldDescription}} description="The organization you work for."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-company" placeholder="Enter a company name"></n-input></n-field>
</n-field-set>{{/contentInput}}{{#contentDateInput}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Start date"{{#showFieldDescription}} description="The first day of the project."{{/showFieldDescription}}><n-date-input size="{{fieldSize}}" label="" name="set-date-1" value="2026-10-01"></n-date-input></n-field>
  <n-field size="{{fieldSize}}" label="Review date"{{#showFieldDescription}} description="When the team reviews progress."{{/showFieldDescription}}><n-date-input size="{{fieldSize}}" label="" name="set-date-2" value="2026-10-15"></n-date-input></n-field>
  <n-field size="{{fieldSize}}" label="Due date"{{#showFieldDescription}} description="The final delivery date."{{/showFieldDescription}}><n-date-input size="{{fieldSize}}" label="" name="set-date-3" value="2026-10-30"></n-date-input></n-field>
</n-field-set>{{/contentDateInput}}{{#contentTimeInput}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Planning time"{{#showFieldDescription}} description="When the planning session starts."{{/showFieldDescription}}><n-time-input size="{{fieldSize}}" label="" name="set-time-1" value="09:00"></n-time-input></n-field>
  <n-field size="{{fieldSize}}" label="Review time"{{#showFieldDescription}} description="When the daily review starts."{{/showFieldDescription}}><n-time-input size="{{fieldSize}}" label="" name="set-time-2" value="12:30"></n-time-input></n-field>
  <n-field size="{{fieldSize}}" label="Handoff time"{{#showFieldDescription}} description="When work passes to the next team."{{/showFieldDescription}}><n-time-input size="{{fieldSize}}" label="" name="set-time-3" value="17:00"></n-time-input></n-field>
</n-field-set>{{/contentTimeInput}}{{#contentPassword}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Current password"{{#showFieldDescription}} description="The password you use today."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-password-1" type="password" autocomplete="current-password" placeholder="Enter a password"></n-input></n-field>
  <n-field size="{{fieldSize}}" label="New password"{{#showFieldDescription}} description="Use at least 12 characters."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-password-2" type="password" autocomplete="new-password" placeholder="Enter a password"></n-input></n-field>
  <n-field size="{{fieldSize}}" label="Confirm password"{{#showFieldDescription}} description="Enter the new password again."{{/showFieldDescription}}><n-input size="{{fieldSize}}" label="" show-label="false" name="set-password-3" type="password" autocomplete="new-password" placeholder="Enter a password"></n-input></n-field>
</n-field-set>{{/contentPassword}}{{#contentTextarea}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Project summary"{{#showFieldDescription}} description="What the project is about."{{/showFieldDescription}}><n-textarea size="{{fieldSize}}" label="" show-label="false" name="set-message-1" rows="2" placeholder="Add your notes"></n-textarea></n-field>
  <n-field size="{{fieldSize}}" label="Audience"{{#showFieldDescription}} description="Who the project is for."{{/showFieldDescription}}><n-textarea size="{{fieldSize}}" label="" show-label="false" name="set-message-2" rows="2" placeholder="Add your notes"></n-textarea></n-field>
  <n-field size="{{fieldSize}}" label="Additional notes"{{#showFieldDescription}} description="Anything else the team should know."{{/showFieldDescription}}><n-textarea size="{{fieldSize}}" label="" show-label="false" name="set-message-3" rows="2" placeholder="Add your notes"></n-textarea></n-field>
</n-field-set>{{/contentTextarea}}{{#contentSelect}}<n-field-set legend="Account details"{{#showContentDescription}} description="Manage the related details for this account."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Primary team"{{#showFieldDescription}} description="The team that owns this work."{{/showFieldDescription}}><n-select size="{{fieldSize}}" label="" name="set-team-1" items="Design:design|Engineering:engineering|Product:product" placeholder="Choose a team"></n-select></n-field>
  <n-field size="{{fieldSize}}" label="Review team"{{#showFieldDescription}} description="The team that reviews changes."{{/showFieldDescription}}><n-select size="{{fieldSize}}" label="" name="set-team-2" items="Design:design|Engineering:engineering|Product:product" placeholder="Choose a team"></n-select></n-field>
  <n-field size="{{fieldSize}}" label="Support team"{{#showFieldDescription}} description="The team that answers questions."{{/showFieldDescription}}><n-select size="{{fieldSize}}" label="" name="set-team-3" items="Design:design|Engineering:engineering|Product:product" placeholder="Choose a team"></n-select></n-field>
</n-field-set>{{/contentSelect}}{{#contentCheckbox}}<n-field-set legend="Email updates"{{#showContentDescription}} description="Select every type of update you want to receive."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-checkbox size="{{fieldSize}}" name="set-updates" value="product" label="Product news"{{#showOptionDescription}} description="New features and improvements."{{/showOptionDescription}}></n-checkbox>
  <n-checkbox size="{{fieldSize}}" name="set-updates" value="events" label="Event invitations" checked{{#showOptionDescription}} description="Webinars and community events."{{/showOptionDescription}}></n-checkbox>
  <n-checkbox size="{{fieldSize}}" name="set-updates" value="research" label="Research requests"{{#showOptionDescription}} description="Invitations to join user research."{{/showOptionDescription}}></n-checkbox>
</n-field-set>{{/contentCheckbox}}{{#contentSwitch}}<n-field-set legend="Push notifications"{{#showContentDescription}} description="Choose which alerts appear on your devices."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-switch size="{{fieldSize}}" name="set-mentions" label="Mentions" checked{{#showOptionDescription}} description="When someone mentions you."{{/showOptionDescription}}></n-switch>
  <n-switch size="{{fieldSize}}" name="set-assignments" label="Assignments"{{#showOptionDescription}} description="When work is assigned to you."{{/showOptionDescription}}></n-switch>
  <n-switch size="{{fieldSize}}" name="set-reminders" label="Reminders"{{#showOptionDescription}} description="Before a task is due."{{/showOptionDescription}}></n-switch>
</n-field-set>{{/contentSwitch}}{{#contentRadio}}<n-field-set legend="Project emails"{{#showContentDescription}} description="Choose how often each email arrives."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}"><n-radio-group legend="Email digest"{{#showFieldDescription}} description="A summary of activity across your projects."{{/showFieldDescription}} name="set-radio-1" value="daily"><n-radio size="{{fieldSize}}" value="daily" label="Daily"></n-radio><n-radio size="{{fieldSize}}" value="weekly" label="Weekly"></n-radio><n-radio size="{{fieldSize}}" value="never" label="Never"></n-radio></n-radio-group></n-field>
  <n-field size="{{fieldSize}}"><n-radio-group legend="Activity summary"{{#showFieldDescription}} description="Changes in projects you follow."{{/showFieldDescription}} name="set-radio-2" value="daily"><n-radio size="{{fieldSize}}" value="daily" label="Daily"></n-radio><n-radio size="{{fieldSize}}" value="weekly" label="Weekly"></n-radio><n-radio size="{{fieldSize}}" value="never" label="Never"></n-radio></n-radio-group></n-field>
  <n-field size="{{fieldSize}}"><n-radio-group legend="Project report"{{#showFieldDescription}} description="Progress reports for projects you own."{{/showFieldDescription}} name="set-radio-3" value="daily"><n-radio size="{{fieldSize}}" value="daily" label="Daily"></n-radio><n-radio size="{{fieldSize}}" value="weekly" label="Weekly"></n-radio><n-radio size="{{fieldSize}}" value="never" label="Never"></n-radio></n-radio-group></n-field>
</n-field-set>{{/contentRadio}}{{#contentRadioCard}}<n-field-set legend="Web app environments"{{#showContentDescription}} description="Choose where each stage of the project runs."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}"><n-radio-group legend="Development"{{#showFieldDescription}} description="Where you build and test changes."{{/showFieldDescription}} name="set-radiocard-1" value="kubernetes" kind="card"><n-radio size="{{fieldSize}}" value="kubernetes" label="Kubernetes"></n-radio><n-radio size="{{fieldSize}}" value="vm" label="Virtual machine"></n-radio><n-radio size="{{fieldSize}}" value="serverless" label="Serverless"></n-radio></n-radio-group></n-field>
  <n-field size="{{fieldSize}}"><n-radio-group legend="Staging"{{#showFieldDescription}} description="Where the team reviews releases."{{/showFieldDescription}} name="set-radiocard-2" value="kubernetes" kind="card"><n-radio size="{{fieldSize}}" value="kubernetes" label="Kubernetes"></n-radio><n-radio size="{{fieldSize}}" value="vm" label="Virtual machine"></n-radio><n-radio size="{{fieldSize}}" value="serverless" label="Serverless"></n-radio></n-radio-group></n-field>
  <n-field size="{{fieldSize}}"><n-radio-group legend="Production"{{#showFieldDescription}} description="Where customers use the product."{{/showFieldDescription}} name="set-radiocard-3" value="kubernetes" kind="card"><n-radio size="{{fieldSize}}" value="kubernetes" label="Kubernetes"></n-radio><n-radio size="{{fieldSize}}" value="vm" label="Virtual machine"></n-radio><n-radio size="{{fieldSize}}" value="serverless" label="Serverless"></n-radio></n-radio-group></n-field>
</n-field-set>{{/contentRadioCard}}{{#contentToggleGroup}}<n-field-set legend="Editor preferences"{{#showContentDescription}} description="Choose how text is laid out while you write."{{/showContentDescription}} size="{{fieldSize}}" gap="{{gap}}">
  <n-field size="{{fieldSize}}" label="Text alignment"{{#showFieldDescription}} description="Applies to the selected paragraph."{{/showFieldDescription}}><n-toggle-group size="{{fieldSize}}" label="" items="Left:left|Center:center|Right:right" value="left" layout="grouped" surface="filled"></n-toggle-group></n-field>
  <n-field size="{{fieldSize}}" label="Line spacing"{{#showFieldDescription}} description="The space between lines of body text."{{/showFieldDescription}}><n-toggle-group size="{{fieldSize}}" label="" items="Single:single|Wide:wide|Double:double" value="single" layout="grouped" surface="filled"></n-toggle-group></n-field>
  <n-field size="{{fieldSize}}" label="Wrap mode"{{#showFieldDescription}} description="How long lines break at the editor edge."{{/showFieldDescription}}><n-toggle-group size="{{fieldSize}}" label="" items="Soft:soft|Hard:hard|Off:off" value="soft" layout="grouped" surface="filled"></n-toggle-group></n-field>
</n-field-set>{{/contentToggleGroup}}`,
  },
  examples: [
    { id: "direct", title: "Direct fields", group: "Composition", html: '<fieldset class="field-set typography-composition" data-size="16" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:18/body:16:dim3"><legend class="field-legend typography-title-18" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Contact details</legend><div class="field"><div class="field__content"><label class="field__label" for="fs-direct-email">Email</label></div><div class="field__control"><input class="input" id="fs-direct-email" type="email" placeholder="you@example.com"></div></div></fieldset>', webComponentHtml: '<n-field-set legend="Contact details"><n-field label="Email"><n-input label="" show-label="false" type="email" placeholder="you@example.com"></n-input></n-field></n-field-set>' },
    { id: "grouped", title: "Related fields", group: "Composition", html: '<fieldset class="field-set typography-composition" data-size="16" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:18/body:16:dim3" data-has-description aria-describedby="fs-description"><legend class="field-legend typography-title-18" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Billing address</legend><p class="field-description typography-body-16" id="fs-description" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The address associated with your payment method.</p><div class="field-set__content" data-gap="32"><label class="input-field"><span class="input-label">City</span><input class="input" value="Sydney"></label><label class="input-field"><span class="input-label">Postcode</span><input class="input" value="2000"></label></div></fieldset>', webComponentHtml: '<n-field-set legend="Billing address" description="The address associated with your payment method."><n-field label="City"><n-input label="" show-label="false" value="Sydney"></n-input></n-field><n-field label="Postcode"><n-input label="" show-label="false" value="2000"></n-input></n-field></n-field-set>' },
    { id: "radio-card", title: "Choice card", group: "Composition", html: '<fieldset class="field-set typography-composition" data-size="16" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:18/body:16:dim3" data-has-description aria-describedby="fs-compute-environment-description"><legend class="field-legend typography-title-18" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Compute Environment</legend><p class="field-description typography-body-16" id="fs-compute-environment-description" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Select the compute environment for your cluster.</p><div class="field-set__content" data-gap="32"><div class="radio-group" role="radiogroup" aria-label="Compute Environment" data-orientation="vertical" data-kind="card"><label class="radio-field" data-kind="card"><span class="radio" data-size="16" data-checked><input class="radio__native" type="radio" name="compute-environment" value="kubernetes" checked aria-checked="true"><span class="radio__ring" aria-hidden="true"><span class="radio__indicator" data-checked></span></span></span><span class="radio-content"><span class="radio-label">Kubernetes</span><span class="radio-description">Run GPU workloads on a K8s cluster.</span></span></label><label class="radio-field" data-kind="card"><span class="radio" data-size="16" data-unchecked><input class="radio__native" type="radio" name="compute-environment" value="vm" aria-checked="false"><span class="radio__ring" aria-hidden="true"><span class="radio__indicator" data-unchecked></span></span></span><span class="radio-content"><span class="radio-label">Virtual Machine</span><span class="radio-description">Access a cluster to run GPU workloads.</span></span></label></div></div></fieldset>', webComponentHtml: '<n-field-set legend="Compute Environment" description="Select the compute environment for your cluster."><n-radio-group label="Compute Environment" name="compute-environment" value="kubernetes" kind="card"><n-radio value="kubernetes" label="Kubernetes" description="Run GPU workloads on a cluster."></n-radio><n-radio value="vm" label="Virtual Machine" description="Access a cluster to run GPU workloads."></n-radio></n-radio-group></n-field-set>' },
    { id: "disabled", title: "Disabled group", group: "State", props: { disabled: "true" }, html: '<fieldset class="field-set typography-composition" data-size="16" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:18/body:16:dim3" disabled><legend class="field-legend typography-title-18" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Delivery address</legend><label class="input-field"><span class="input-label">Street address</span><input class="input" placeholder="Street and number"></label></fieldset>', webComponentHtml: '<n-field-set legend="Delivery address" disabled><n-field label="Street address"><n-input label="" show-label="false" placeholder="Street and number"></n-input></n-field></n-field-set>' },
    { id: "compact-fields", title: "Compact fields, independent group title", group: "Composition", html: '<fieldset class="field-set typography-composition" data-size="14" data-field-set-gap="32" data-gap="14" data-composition-id="g14/title:16/body:14:dim3"><legend class="field-legend typography-title-16" data-composition-role="title" data-composition-slot="title" data-composition-foreground="default">Contact details</legend><div class="field-set__content" data-gap="32"><div class="field" data-size="14"><div class="field__content"><label class="field__label" for="fs-compact-email">Email</label></div><div class="field__control"><input class="input" data-size="14" id="fs-compact-email" type="email" placeholder="you@example.com"></div></div><div class="field" data-size="14"><div class="field__content"><label class="field__label" for="fs-compact-phone">Phone</label></div><div class="field__control"><input class="input" data-size="14" id="fs-compact-phone" type="tel" placeholder="+61"></div></div></div></fieldset>', webComponentHtml: '<n-field-set size="14" legend="Contact details"><n-field size="14" label="Email"><n-input size="14" label="" show-label="false" name="email" type="email" placeholder="you@example.com"></n-input></n-field><n-field size="14" label="Phone"><n-input size="14" label="" show-label="false" name="phone" type="tel" placeholder="+61"></n-input></n-field></n-field-set>' },
    ...FIELD_SET_CONTROL_EXAMPLES,
    {
      id: "focus-related-fields", title: "Focus stays with one Field", group: "Interaction", previewCustomElement: true,
      html: '<n-field-set legend="Contact information" description="Use Tab and Shift+Tab. The section title and Field labels stay unchanged as each control boundary shows focus."><n-field><n-input label="First name" name="contact-first" autocomplete="given-name"></n-input></n-field><n-field label="Last name"><n-input label="" show-label="false" name="contact-last" autocomplete="family-name"></n-input></n-field><n-field label="Email"><n-input label="" show-label="false" name="contact-email" type="email" autocomplete="email"></n-input></n-field></n-field-set>',
      webComponentHtml: '<n-field-set legend="Contact information" description="Use Tab and Shift+Tab. The section title and Field labels stay unchanged as each control boundary shows focus."><n-field><n-input label="First name" name="contact-first" autocomplete="given-name"></n-input></n-field><n-field label="Last name"><n-input label="" show-label="false" name="contact-last" autocomplete="family-name"></n-input></n-field><n-field label="Email"><n-input label="" show-label="false" name="contact-email" type="email" autocomplete="email"></n-input></n-field></n-field-set>',
    },
    {
      id: "description-tooltip", title: "Description in a tooltip", group: "Composition", previewCustomElement: true,
      html: '<n-field-set legend="Shipping address" description="Where the order goes. The courier calls this number on the day." description-placement="tooltip"><n-field label="Street"><n-input label="" show-label="false" name="ship-street" autocomplete="street-address"></n-input></n-field><n-field label="Phone"><n-input label="" show-label="false" name="ship-phone" type="tel" autocomplete="tel"></n-input></n-field></n-field-set>',
      webComponentHtml: '<n-field-set legend="Shipping address" description="Where the order goes. The courier calls this number on the day." description-placement="tooltip"><n-field label="Street"><n-input label="" show-label="false" name="ship-street" autocomplete="street-address"></n-input></n-field><n-field label="Phone"><n-input label="" show-label="false" name="ship-phone" type="tel" autocomplete="tel"></n-input></n-field></n-field-set>',
    },
  ],
});

export class NFieldSet extends NanaosElement {
  static readonly tag = "n-field-set";

  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";
  @property() legend = fieldSetRecipe.defaults.legend;
  @property() description = "";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) gap?: (typeof FIELD_SET_GAPS)[number];
  /** section (default) always renders the section header; question allows the compact choice-question header. */
  @property({ reflect: true }) kind: (typeof FIELD_SET_KINDS)[number] = "section";
  @property({ attribute: "description-placement", reflect: true }) descriptionPlacement: (typeof FIELD_SET_DESCRIPTION_PLACEMENTS)[number] = "inline";
  @state() private hasDescriptionSlot = false;
  @state() private questionComposition = false;
  private readonly descriptionId = `n-field-set-${++nextFieldSetId}-description`;
  private readonly legendTextId = this.descriptionId.replace(/-description$/, "-legend");
  private descriptionElement: HTMLElement | null = null;
  private observer?: MutationObserver;
  private loaded = false;

  protected override willUpdate(_changed: PropertyValues<this>): void { if (!this.hasUpdated) this.refreshSlots(); }
  protected override firstUpdated(_changed: PropertyValues<this>): void { this.loaded = true; this.connect(); }
  override connectedCallback(): void { super.connectedCallback(); if (this.loaded) this.connect(); }
  override disconnectedCallback(): void { super.disconnectedCallback(); this.observer?.disconnect(); this.observer = undefined; }

  private refreshSlots(): void {
    const hasDescriptionSlot = Array.from(this.host.querySelectorAll('[slot="description"]'))
      .some(element => element.parentElement === this.host || element.parentElement === this.descriptionElement);
    const content = this.host.querySelector(":scope > fieldset > .field-set__content");
    const children = this.loaded
      ? Array.from(content?.children ?? [])
      : Array.from(this.host.children).filter(element => !element.hasAttribute("slot"));
    const roles = children.map(fieldSetContentRole);
    const questionComposition = roles.includes("question") && !roles.includes("section");

    if (this.hasDescriptionSlot !== hasDescriptionSlot) this.hasDescriptionSlot = hasDescriptionSlot;
    if (this.questionComposition !== questionComposition) this.questionComposition = questionComposition;
  }

  private connect(): void {
    if (this.observer) return;
    this.refreshSlots();
    this.observer = new MutationObserver(() => this.refreshSlots());
    this.observer.observe(this.host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["slot", "role", "class", "legend", "type"],
    });
  }

  render() {
    // An omitted size writes no marker and no per size value: the field set
    // reads --size-context, else 16, and its CSS branches paint the header
    // typography and the default gap. Roles come from the fallback address.
    const size = this.size == null ? undefined : isFieldSetSize(this.size) ? this.size : "16";
    const explicitGap = this.gap && FIELD_SET_GAPS.includes(this.gap) ? this.gap : undefined;
    const relatedGap = size === undefined ? undefined : FIELD_SET_GAP_RELATION[size].replace("--spacing-", "");
    const gap = explicitGap ?? relatedGap;
    const hasDescription = Boolean(this.description?.trim()) || this.hasDescriptionSlot;
    const compositionBinding = this.kind === "question" && this.questionComposition ? FIELD_SET_QUESTION_COMPOSITION : FIELD_SET_HEADER_COMPOSITION;
    const composition = resolveTextCompositionSize(compositionBinding, size ?? "16");
    // A gap the binding keeps at every size is not a per size value.
    const compositionGap = size !== undefined || !("gap" in compositionBinding) ? composition.gap : undefined;
    const [legend, body] = composition.slots;
    const [legendSlotId, descriptionSlotId] = textCompositionSlotIds(composition.slots);
    const legendNodes = this.slotted("legend");
    const descriptionNodes = this.slotted("description");
    // tooltip: the description moves into a Tooltip on an info Button after
    // the legend's text and stays in the DOM, visually hidden, as the group's
    // description. The group is named by the legend's text alone.
    const tooltip = this.descriptionPlacement === "tooltip" && hasDescription;
    const nodesText = (nodes: Node[]) => nodes.map((node) => node.textContent ?? "").join("").replace(/\s+/g, " ").trim();
    const legendText = nodesText(legendNodes) || this.legend.trim() || fieldSetRecipe.defaults.legend;
    const descriptionText = this.description.trim() || nodesText(descriptionNodes);
    const legendContent = legendNodes.length ? legendNodes : this.legend.trim() || fieldSetRecipe.defaults.legend;
    const legendInner = tooltip
      ? html`<span class="field-legend__text" id=${this.legendTextId}>${legendContent}</span><n-tooltip class="field-description-tooltip" side="top" content=${descriptionText}><n-button slot="trigger" class="field-description-tooltip__trigger" type="button" surface="transparent" size="14" slots="icon-only" icon="info" label=${legendText}></n-button></n-tooltip>`
      : legendContent;
    return html`<fieldset class="field-set typography-composition" ?disabled=${this.disabled} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-size=${ifDefined(size)} data-field-set-gap=${ifDefined(gap)} data-has-description=${ifDefined(hasDescription && !tooltip ? "" : undefined)} data-description-placement=${ifDefined(tooltip ? "tooltip" : undefined)} aria-labelledby=${ifDefined(tooltip ? this.legendTextId : undefined)} aria-describedby=${ifDefined(hasDescription ? this.descriptionId : undefined)} data-gap=${ifDefined(compositionGap)} data-composition-id=${ifDefined(size === undefined ? undefined : composition.id)}><legend class="field-legend" data-composition-role=${legend.role} data-composition-slot=${legendSlotId} data-composition-foreground=${legend.foreground}>${legendInner}</legend><p class="field-description" id=${this.descriptionId} ?hidden=${!hasDescription} data-composition-role=${body.role} data-composition-slot=${descriptionSlotId} data-composition-foreground=${body.foreground} ${ref((element?: Element) => { this.descriptionElement = (element as HTMLElement | undefined) ?? null; })}>${descriptionNodes.length ? descriptionNodes : this.description}</p><div class="field-set__content" data-gap=${ifDefined(gap)}>${this.slotted()}</div></fieldset>`;
  }
}
