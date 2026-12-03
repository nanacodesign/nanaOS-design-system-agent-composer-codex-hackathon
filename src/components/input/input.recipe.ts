import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveTextCompositionSize } from "../../capabilities/text-composition-size.mjs";
import { resolveContentSlots, snapshotAuthoredChildNodes } from "../axes/content-slots";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";
import { characterCounterLabel, characterCounterState, characterCounterText, characterLimit, countCharacters, createCharacterCounterAnnouncer } from "../../capabilities/interaction/character-count";
import { readNativeValidity } from "../../capabilities/interaction/native-validity/native-validity.mjs";
import { validationLanguage } from "../../capabilities/interaction/validation-messages.mjs";
import { takesFocusAfterSubmission, watchSubmissions } from "../../capabilities/interaction/form-submission.mjs";
import {
  getInputValidationMessage,
  isAllowedTelephoneEdit,
  isAllowedTelephoneValue,
  resolveInputPattern,
  telephoneInputNotice,
} from "./input-validation.mjs";

const INPUT_CONTENT_SLOTS = {
  values: ["label", "start-icon", "end-icon", "end-shortcut", "label-aside"],
  defaults: ["label"],
  allowEmpty: true,
  exclusive: [["end-icon", "end-shortcut"]],
} as const;

// A password field that works before its script. The frames hold only
// nanaos.css and the markup, so n-input is never defined there: the authored
// native input is the control, in the field's frame, and no visibility Button
// stands in it; Sign in is an n-button around an authored native button, which
// submits the form there. Under them the same form stands in the page: its Email field
// has rendered around its authored input, and its Password field waits to
// hydrate (defer-hydration); the catalog page's Run the script button releases
// it (page-scripts.mjs) and the host takes the input over in place. The build
// reads these top-level const string literals statically.
const INPUT_AUTHORED_PASSWORD = `<n-input label="Password"><input type="password" name="password" autocomplete="current-password" required aria-label="Password"></n-input>`;
const INPUT_BEFORE_SCRIPT_FRAMES = `<div class="no-script-frames"><iframe class="no-script-frame" data-block-size="320" title="Password field before its script, Light" srcdoc="&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Password field before its script, Light&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}form{display:grid;gap:var(--spacing-24);max-inline-size:var(--container-320)}n-button{justify-self:start}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;form method=&quot;get&quot; action=&quot;about:blank&quot; target=&quot;input-demo-sink&quot;&gt;&lt;n-input label=&quot;Email&quot;&gt;&lt;input type=&quot;email&quot; name=&quot;email&quot; autocomplete=&quot;username&quot; value=&quot;you@example.com&quot; aria-label=&quot;Email&quot;&gt;&lt;/n-input&gt;&lt;n-input label=&quot;Password&quot;&gt;&lt;input type=&quot;password&quot; name=&quot;password&quot; autocomplete=&quot;current-password&quot; required aria-label=&quot;Password&quot;&gt;&lt;/n-input&gt;&lt;n-button type=&quot;submit&quot;&gt;&lt;button type=&quot;submit&quot;&gt;Sign in&lt;/button&gt;&lt;/n-button&gt;&lt;/form&gt;&lt;iframe name=&quot;input-demo-sink&quot; title=&quot;Where this example sends the form&quot; hidden&gt;&lt;/iframe&gt;&lt;/body&gt;&lt;/html&gt;"></iframe><iframe class="no-script-frame" data-block-size="320" title="Password field before its script, Dark" srcdoc="&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;dark&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Password field before its script, Dark&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}form{display:grid;gap:var(--spacing-24);max-inline-size:var(--container-320)}n-button{justify-self:start}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;form method=&quot;get&quot; action=&quot;about:blank&quot; target=&quot;input-demo-sink&quot;&gt;&lt;n-input label=&quot;Email&quot;&gt;&lt;input type=&quot;email&quot; name=&quot;email&quot; autocomplete=&quot;username&quot; value=&quot;you@example.com&quot; aria-label=&quot;Email&quot;&gt;&lt;/n-input&gt;&lt;n-input label=&quot;Password&quot;&gt;&lt;input type=&quot;password&quot; name=&quot;password&quot; autocomplete=&quot;current-password&quot; required aria-label=&quot;Password&quot;&gt;&lt;/n-input&gt;&lt;n-button type=&quot;submit&quot;&gt;&lt;button type=&quot;submit&quot;&gt;Sign in&lt;/button&gt;&lt;/n-button&gt;&lt;/form&gt;&lt;iframe name=&quot;input-demo-sink&quot; title=&quot;Where this example sends the form&quot; hidden&gt;&lt;/iframe&gt;&lt;/body&gt;&lt;/html&gt;"></iframe></div>`;
const INPUT_BEFORE_SCRIPT_FORM = `<form class="input-demo-form" method="get" action="#signed-in" data-input-demo="native-form" data-demo-mask="password"><n-input label="Email"><input type="email" name="email" autocomplete="username" value="you@example.com" aria-label="Email"></n-input><n-input label="Password" defer-hydration><input type="password" name="password" autocomplete="current-password" required aria-label="Password"></n-input><n-button-group gap="8" label="Form actions"><n-button type="submit" size="14" defer-hydration><button type="submit">Sign in</button></n-button><n-button type="reset" size="14" surface="outlined" defer-hydration><button type="reset">Reset</button></n-button><n-button type="button" size="14" surface="outlined" data-demo-upgrade><span class="button__label">Run the script</span></n-button></n-button-group></form>`;
const INPUT_BEFORE_SCRIPT = `${INPUT_BEFORE_SCRIPT_FRAMES}${INPUT_BEFORE_SCRIPT_FORM}`;

const INPUT_SHAPES = ["rectangle", "round"] as const;
const INPUT_TYPES = ["text", "email", "search", "password", "url", "tel", "number"] as const;
const INPUT_END_MARKS = ["none", "shortcut", "mic"] as const;
const INPUT_SIZES = ["14", "16", "18"] as const;
const INPUT_SINGLE_CONTENT_SIZE = {
  address: "g12/body:16/body:16:dim3",
  baseSize: "16",
  anchor: "body",
  gap: { "14": "10", "16": "12", "18": "14" },
} as const;

const INPUT_DEFAULT_SHAPE: InputShape = "rectangle";
const INPUT_DEFAULT_TYPE: InputType = "text";
const INPUT_DEFAULT_ICON = "";
const INPUT_DEFAULT_END_MARK: InputEndMark = "none";
const INPUT_DEFAULT_SIZE: InputSize = "16";

function normalizeSchemeLessWebsiteAddress(value: string): string {
  const address = value.trim();
  // Browser URL parsers can accept and percent-encode whitespace in a host.
  // Keep ambiguous address drafts untouched instead of making them absolute.
  if (!address || /\s/.test(address) || /^(?:\/(?!\/)|\.{1,2}\/|\?|#)/.test(address)) return value;

  const scheme = address.match(/^([a-z][a-z\d+.-]*):/i)?.[1];
  const schemeLooksLikeHost = Boolean(scheme && (
    scheme.toLowerCase() === "localhost"
    || scheme.includes(".")
    || /^\[[\da-f:.]+\]$/i.test(scheme)
  ));
  if (scheme && !schemeLooksLikeHost) return value;

  const candidate = address.startsWith("//") ? `https:${address}` : `https://${address}`;
  try {
    return new URL(candidate).hostname ? candidate : value;
  } catch {
    return value;
  }
}

export type InputShape = "rectangle" | "round";
export type InputType = "text" | "email" | "search" | "password" | "url" | "tel" | "number";
export type InputEndMark = "none" | "shortcut" | "mic";
export type InputSize = (typeof INPUT_SIZES)[number];

function defersNativeValidation(type: InputType): boolean {
  return type === "email" || type === "url";
}

const inputRecipe = defineRecipe({
  name: "Input",
  slug: "input",
  reconciliation: {
    signals: ["text-input", "textinput", "textfield", "text-field", "input"],
  },
  tag: "n-input",
  description: "Single-line text-like input with an outlined boundary and transparent interior.",
  version: "3.0.0",
  source: "src/components/input/input.recipe.ts",
  previewCustomElement: true,
  summary:
    "Single-line input with label, content description, leading icon, and trailing affordance. Password inputs include a labelled visibility toggle by default. Hover and focus emphasize the control boundary. The label keeps a steady color whether the control supplies it or Field supplies it.",
  props: [
    { name: "slots", type: "string", default: "", description: "Visible field composition. The native input always remains. Password inputs show their visibility Button by default; include end-icon to keep it in an explicit composition. Hiding label keeps its accessible name; description is controlled by the description prop." },
    { name: "endIcon", type: "string", default: "mic", description: "Decorative Material Symbols glyph payload for the end-icon content slot. Password inputs use their owned visibility action in this position." },
    { name: "shortcut", type: "string", default: "⌘K", description: "Passive keyboard hint payload for end-shortcut. The consumer owns the key binding." },
    {
      name: "shape",
      type: ["rectangle", "round"],
      default: "rectangle",
      description: "Corner shape axis.",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16." },
    {
      name: "border",
      type: "boolean",
      default: true,
      description: "Shows the field boundary. False hides its neutral border without changing geometry or background; keyboard focus and validation feedback remain visible.",
    },
    {
      name: "label",
      type: "string",
      default: "Label",
      playgroundControl: false,
      description: "Visible field label.",
    },
    {
      name: "showLabel",
      type: "boolean",
      default: true,
      description: "Shows the label visibly. False keeps the label text visually hidden for accessibility.",
    },
    { name: "icon", type: "string", default: "", description: "Optional leading Material Symbols glyph rendered inside the field. Leave empty for no icon." },
    {
      name: "endMark",
      type: ["none", "shortcut", "mic"],
      default: "none",
      description: "Optional trailing mark rendered inside the field. Shortcut reuses Tag for a passive Command-K hint; mic uses the approved .icon registry.",
    },
    {
      name: "clearable",
      type: "boolean",
      default: false,
      description: "Shows a labelled clear action while the editable input has a value. Search inputs are clearable by default.",
    },
    {
      name: "description",
      type: "string",
      default: "",
      description: "Optional help that describes the input. Rendered between the label and control and connected as the accessible description, never the accessible name. Blank or whitespace-only values render nothing.",
    },
    {
      name: "supporting",
      type: "string",
      default: "",
      description: "Message after the control: the validation message while invalid, or the confirmation while success, rendered after description. Outside those states it renders nothing. Use description for help.",
    },
    {
      name: "placeholder",
      type: "string",
      default: "",
      playgroundControl: false,
      description: "Native input placeholder text.",
    },
    {
      name: "type",
      type: ["text", "email", "search", "password", "url", "tel", "number"],
      default: "text",
      description: "Native HTML input type. Email and URL errors appear after blur following an edit or native form validation; typing stays neutral. Enter triggers feedback when it submits a form. Number errors can appear immediately. Default telephone inputs accept digits, one leading +, spaces, hyphens, periods, and parentheses; unsupported input is blocked, and complete format is checked on blur or form validation. Set pattern for a country-specific rule. A scheme-less website host receives https:// on blur or Enter.",
    },
    {
      name: "value",
      type: "string",
      default: "",
      description: "Initial input value.",
    },
    {
      name: "name",
      type: "string",
      default: "",
      description: "Native input name, forwarded to the inner native input so the field participates in form submission (FormData) and reset.",
    },
    {
      name: "required",
      type: "boolean",
      default: false,
      description: "Marks the field required for native constraint validation. Untouched and cleared blank fields stay neutral before native form validation. Nonempty malformed values follow the type's editing/blur timing. Explicit native validation still rejects required blanks. The input remains a native light-DOM form control.",
    },
    {
      name: "readOnly",
      type: "boolean",
      default: false,
      description: "Makes the native input read-only while retaining readable value, focus, selection/copy, and form submission. It paints state-readonly-background (background-dim1 in Light, background-dim2 in Dark) and the text keeps foreground-default. Nothing invites typing: no caret, no placeholder, no counter, the arrow pointer, and the resting edge through hover and pointer focus. It stays a Tab stop with its keyboard ring, so the value can be reached, read and copied.",
    },
    {
      name: "autoComplete",
      type: "string",
      default: "",
      description: "Native autocomplete token (e.g. email, current-password, off), forwarded to the inner native input to drive browser autofill.",
    },
    {
      name: "inputMode",
      type: "string",
      default: "",
      description: "Native inputmode hint (e.g. numeric, email, tel) for on-screen keyboards, forwarded to the inner native input.",
    },
    {
      name: "enterKeyHint",
      type: "string",
      default: "",
      description: "Native enterkeyhint (enter, done, go, next, previous, search, send): the action a soft keyboard labels its Enter key with, forwarded to the inner native input. The field's owner sets it to what Enter does there, so the key never promises an action the field does not take.",
    },
    {
      name: "pattern",
      type: "string",
      default: "",
      description: "Native whole-value format constraint. Telephone inputs use a built-in character rule unless a custom pattern is supplied.",
    },
    {
      name: "minLength",
      type: "number",
      default: 0,
      description: "Native minlength floor, forwarded to the inner native input for constraint validation; 0 leaves the field with no minimum.",
    },
    {
      name: "maxLength",
      attribute: "maxlength",
      type: "number",
      default: 0,
      description: "Native maxlength limit, forwarded to the inner native input; 0 leaves the field unlimited. The counter never reads it; its limit is counterLimit. The HTML attribute is maxlength.",
    },
    {
      name: "counter",
      type: "boolean",
      default: false,
      systemIndex: true,
      description: "Draws a character counter after the field, at its end: the count and its limit, counterLimit, after a slash. Without counterLimit, or while the field is read-only and nothing can be typed, the counter draws nothing; maxLength is never its limit. Characters are counted as a person counts them, one per grapheme cluster, so an emoji is one. In the last tenth of the limit the counter reads as near (status-warning ink) and past it as over (status-error ink); the state is also on the host as data-counter-state (near or over). The visible count is hidden from assistive technology, which gets counterLabel instead: as part of the field's description on focus, and from a polite status once typing rests near or past the limit.",
    },
    {
      name: "counterLimit",
      attribute: "counter-limit",
      type: "number",
      default: 0,
      systemIndex: true,
      description: "Advisory limit the counter measures against, in characters as a person counts them. The text may pass it: nothing is blocked, the counter reads as over and the product decides what that means (a post over a platform's limit can still be edited and saved as a draft). 0, the default, draws no counter. maxLength is a separate hard limit the counter never reads: it stops typing and cuts a paste off, counting UTF-16 units. The HTML attribute is counter-limit.",
    },
    {
      name: "counterLabel",
      attribute: "counter-label",
      type: "string",
      default: "{count} of {limit} characters",
      systemIndex: true,
      description: "Wording of the count for assistive technology; {count} and {limit} are replaced, written in the number format of the nearest lang. The HTML attribute is counter-label.",
    },
    {
      name: "min",
      type: "string",
      default: "",
      description: "Native numeric minimum, forwarded when type=number.",
    },
    {
      name: "max",
      type: "string",
      default: "",
      description: "Native numeric maximum, forwarded when type=number.",
    },
    {
      name: "step",
      type: "string",
      default: "",
      description: "Native numeric step, forwarded when type=number.",
    },
    {
      name: "inputId",
      type: "string",
      default: "",
      description: "Optional id for the inner native input. The HTML attribute is input-id.",
    },
    {
      name: "invalid",
      type: "boolean",
      default: false,
      description: "Marks the internal input invalid for product or Field validation. The explicit message owns this state; otherwise native type constraints can display their own feedback.",
    },
    {
      name: "success",
      type: "boolean",
      default: false,
      description: "Marks the internal input as successfully validated.",
    },
    {
      name: "disabled",
      type: "boolean",
      default: false,
      description: "Disables the internal native input.",
    },
  ],
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "compositions": {
      singleContent: INPUT_SINGLE_CONTENT_SIZE,
    },
    "relations": {
      rectangleRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "Default rectangular corners follow size; explicit radius, round shapes, and joined interior corners retain their own geometry.",
      },
      "frame": {
        "kind": "semantic-token",
        "family": "dimension",
        "progression": "strict",
        "values": { "14": "--dimension-32", "16": "--dimension-40", "18": "--dimension-44" }
      },
      "textTypography": {
        "kind": "typography-style",
        "family": "label",
        "progression": "strict",
        "values": {
          "14": "label-14-style-400",
          "16": "label-16-style-400",
          "18": "label-18-style-400"
        }
      },
      "inlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      },
      "contentGap": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10"
        },
        "note": "Root row rhythm for supporting feedback. The visible label block-to-control boundary uses labelControlGap."
      },
      "labelControlGap": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "nondecreasing",
        "values": {
          "14": "--spacing-14",
          "16": "--spacing-14",
          "18": "--spacing-14"
        },
        "note": "The default visible label or label-and-description block sits spacing-14 above the control at every public size; the root row rhythm and supporting feedback remain size-dependent."
      },
      "blockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "nondecreasing",
        "values": {
          "14": "--spacing-4",
          "16": "--spacing-8",
          "18": "--spacing-8"
        },
        "note": "The native input line box includes font metrics beyond the authored label line-height. Block padding caps at spacing-8 for size 18 so the complete line box fits the 44px frame."
      },
      shortcutTag: {
        kind: "component-size",
        resolution: "map",
        family: "tag.size",
        progression: "nondecreasing",
        values: { "14": "14", "16": "14", "18": "16" },
        note: "The shortcut end mark Tag sits one step under the input up to 18. The control writes this value as the Tag's size context on .input-end-mark, so the template passes the Tag no size.",
      },
      actionButton: {
        kind: "component-size",
        resolution: "map",
        family: "button.size",
        progression: "nondecreasing",
        values: { "14": "14", "16": "14", "18": "16" },
        note: "Clear and password visibility Buttons read this value as their size context from .input-actions. With both actions shown, the password Button keeps an explicit 14.",
      },
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the input: label, description, control frame and text, adornments, supporting text, and the shortcut Tag and action Buttons one step under it",
      markers: ['.input-field[data-size="{size}"]', '.input-control[data-size="{size}"]', '.input[data-size="{size}"]'],
    },
  },
  variants: {
    shape: ["rectangle", "round"],
    size: ["14", "16", "18"],
    type: ["text", "email", "search", "password", "url", "tel", "number"],
    endMark: ["none", "shortcut", "mic"],
  },
  defaults: {
    shape: "rectangle",
    size: "16",
    border: true,
    label: "Label",
    showLabel: "true",
    icon: "",
    endMark: "none",
    clearable: "false",
    description: "",
    supporting: "",
    placeholder: "",
    type: "text",
    value: "",
  },
  previewGroupOrder: ["Basics", "Interaction", "Size", "Icon", "End mark", "Shapes", "Types", "Status", "State", "Before its script"],
  previewGroupNotes: {
    "Before its script":
      "The frames hold only nanaos.css and the markup, so n-input is never defined there: the native input the author wrote inside the host is the control. It takes the field's frame, the keyboard and the browser's autofill, and the form submits, resets and validates by itself (press Sign in with the password empty). No visibility Button stands in the field, because that Button needs the script. Under the frames the same form stands in this page: the Email field has rendered around its authored input, and the Password field waits through defer-hydration. Type in it, then press Run the script: the host takes the same input over in place with what was typed, and the visibility Button appears. The page prints what the form holds, with the password as bullets.",
  },
  contentSlots: INPUT_CONTENT_SLOTS,
  slots: [
    {
      name: "label",
      description: "Optional rich label content that replaces the plain label text (e.g. a label with inline formatting or an icon). Falls back to the label prop when empty.",
      className: "input-label",
      element: "span",
    },
    {
      name: "label-aside",
      description: "Optional inline control rendered beside the label in the label row, such as a 'Forgot password?' link. The input is named by aria-labelledby pointing at the label text, so the aside is excluded from the accessible name.",
      className: "input-label-row",
      element: "div",
    },
    {
      name: "default",
      description: "Optional rich message after the control, shown in place of an omitted supporting prop while invalid or success; accepts arbitrary nodes. The label, optional leading icon, optional trailing end mark, and input are supplied by props. One authored native input element (type text, email, search, password, url, tel or number) as the host's child is not supporting content: give it a name and an aria-label. Before the script runs, and without it, that input is the control: it shows in the field's frame, takes the keyboard, and submits, resets and validates as any native input. Once the host renders, the same element stays the control, in place, with its value, focus and selection, and its type, name, value, placeholder, constraints and autocomplete become the Input's.",
      className: "input-supporting",
      element: "span",
    },
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "disabled", "invalid", "success", "read-only"],
  capabilities: {
    interaction: {
      nativeControl: "input",
      focus: ["focus", "focus-visible"],
      validation: ["native-constraints", "aria-invalid", "data-invalid", "data-success"],
      stateSync: ["data-invalid", "data-success", "data-disabled", "aria-invalid", "aria-describedby"],
    },
    motion: {
      enter: { hook: "@starting-style", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Actual focus emphasizes the control boundary independently of focus-visible when border=true. border=false retains the keyboard focus-visible ring and explicit validation boundaries. Label color stays --foreground-default in every usable state; disabled label colors and explicit validation boundaries keep their existing priority. External Field labels retain their Field association.",
      "Internal native input is associated with a label; showLabel=true renders it visibly by default.",
      "counter: the visible count is aria-hidden; the input's aria-describedby names a visually hidden sentence (counterLabel) that always holds the current count, and a polite status repeats that sentence only after typing has rested for a second while the count is in the last tenth of the limit or past it. A field that loads near its limit says nothing until the person types.",
      "When showLabel=false, label text remains visually hidden so the control does not rely on placeholder alone.",
      "required: the label ends in an aria-hidden * (Field's marker); the native required attribute carries the semantics, so the name never includes the mark.",
      "Leading icons are decorative, aria-hidden, and must not replace the label.",
      "End marks are decorative, aria-hidden, and must not replace the label, placeholder, or supporting text.",
      "Password inputs expose a labelled Button in the end-icon position. It uses visibility_off while masked and visibility while revealed, and its action preserves the native input value. The element renders it, so before the script runs, and in static markup, no Button that does nothing is shown or read.",
      "An authored native input before its script is named by its own aria-label: the host's label attribute shows as text above it, which is not a programmatic label. Once the host renders, the input is named by the rendered label through aria-labelledby.",
      "A non-empty, editable search input exposes a labelled Button that clears the query and restores focus to the input.",
      "Clear affordance presence is visual only: its inactive wrapper is immediately inert and aria-hidden while supported browsers finish the exit fade. Clearing updates the native value and input event immediately.",
      "Native constraint failures set aria-invalid and the existing invalid visual state after input, blur, or an invalid form submission, except email and URL feedback which wait until blur after an edit or native form validation. Default telephone inputs block unsupported insertions and announce the allowed characters; incomplete phone syntax stays neutral while focused and is checked on blur or form validation. Number and custom-pattern telephone validity can appear immediately. Consumer-provided invalid and supporting values remain supported.",
      "Pair success validation with visible validation text when the status communicates a completed check.",
      "The input is named by its own label text through aria-labelledby, so content description, validation text, and label-aside actions never join the accessible name.",
      "Content description and the validation message are connected with aria-describedby in that order. The control adds and removes only its own references and preserves Field or consumer references.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
  },
  constraints: [
    "Geometry inputs a composition sets on the host or an ancestor with a semantic token: --input-block-size (the field's least height), --input-padding-block, --input-padding-inline and --input-border-radius. Unset, each keeps its size's value. The Rich Text Editor's block menu sets them for Notion's measured 28px search field.",
    "counter is opt-in and drawn by the component (src/capabilities/interaction/character-count.ts): the count and its limit after a slash, after the field at its end, on the line of the supporting message when there is one. Its limit is counterLimit alone; without it, or while the field is read-only, nothing is drawn. It counts grapheme clusters through Intl.Segmenter (code points where that is missing), so an emoji, a flag or a letter with combining marks is one character. counterLimit is advisory: the text may pass it and the counter reads as over; maxLength stays the browser's hard limit, counted in UTF-16 units, and is never the counter's limit. near is the last tenth of the limit, the limit included (status-warning ink); over is past it (status-error ink); the host carries data-counter-state=near|over for the product. The counter never marks the field invalid: validation stays the product's. The numbers carry the state too, so ink is never the only signal.",
    "Enabled fields paint the Surface field candidate at rest, hover, focus, and validation states (read-only paints state-readonly-background): background-default in Light, one rung (4 L) over the composing rung in Dark. Borderless fields (border=false) stay transparent. Disabled keeps its semantic background. Search and other consumers must not override Input background; the one composed exception is the Filter toolbar Search, which the Surface rule leaves transparent beside the outlined Filter trigger.",
    "Untouched and cleared blank fields stay neutral before native form validation, including required fields. Explicit native invalid events still expose required failures. Native form reset restores neutral feedback; consumer-provided invalid and supporting stay authoritative.",
    "Use the Input component for single-line text-like entry only. Select, combobox, textarea, date, and token inputs stay separate form-compatible controls.",
    "Input has a default outlined boundary and transparent interior. border=false hides the neutral boundary at rest, on hover, and on pointer focus while retaining border width, background, keyboard focus-visible, and explicit validation boundaries. Invalid and success are validation status; disabled and focus-visible are interaction states. None are variants.",
    "Size 14/16/18 anchors editable text and coordinates padding, feedback spacing, adornments, and the 32/40/44 minimum control frame. The default visible label block-to-control gap remains spacing-14 at every size. Rectangle corners use radius 4 at size 14 and radius 8 at 16/18; round shape uses radius 48. Long or zoomed content may grow beyond the minimum frame.",
    "showLabel is a presentation prop, not a variant axis; hiding the visible label must keep the accessible label text in the DOM.",
    "Entered values use --foreground-default; the placeholder uses --foreground-dim3, the lowest text rung, so it never reads as a value.",
    "The native input type supplies email, URL, required, pattern, and numeric range/step constraints. Input mirrors invalid native constraints in aria-invalid, the existing invalid visual state, and supporting feedback after input, blur, or native form validation. Email and URL feedback is deferred until blur following an edit or native form validation; editing alone stays quiet. Default telephone format feedback is deferred while focused and checked on blur or form validation; number and custom-pattern telephone constraints can appear immediately.",
    "The feedback for a failed native constraint is the Input's own words, in the page's language (the nearest lang attribute, else English; a language with no words here reads English, marked with its lang), never the browser's message, which follows the browser's language. A message the product set with setCustomValidity, and the product's supporting words on an invalid Input, win. The Input cancels the browser's bubble; after a submission the person made (a press on the form's submit button, or Enter in a field) the first control of the form that fails takes the focus. A script's checkValidity() moves no focus.",
    "type=tel defaults to digits, one optional leading +, spaces, hyphens, periods, or parentheses. Unsupported characters and misplaced or repeated plus signs are blocked during direct input and rejected on paste, with a polite status message. The complete value is checked on blur or native form validation; it does not validate a country's numbering plan or number assignment. Consumers can supply pattern for a specific format. Empty optional values remain valid.",
    "type=url accepts a scheme-less website host and adds https:// on blur or Enter; explicit schemes are preserved and relative paths are not rewritten. Invalid feedback appears on blur after an edit or native form validation, not while editing. This syntax normalization does not check reachability.",
    "Content contract: label names the input; optional description is Content Description help. Blank description renders no node, spacing, or reference. supporting is the message after the control: the validation message while invalid, or the confirmation while success, after the description, so neither replaces the other and no text is rendered twice. Outside those states supporting renders nothing.",
    "The visible Input label uses body typography for its selected size and --foreground-default. When a visible label and description are both present, they use sizeRelations.compositions.singleContent, based on g12/body:16/body:16:dim3. Sizes 14/16/18 keep 10/12/14 from label to description, while the described label block-to-control boundary is spacing-14 at every size. Without description, the default visible label-to-control gap is also spacing-14. Supporting validation keeps its separate 6/8/10 cadence after the control. Description follows the label and precedes the control. The label remains the accessible name, and a hidden label does not create visible composition spacing. Explicit non-composition data-gap layouts retain their authored spacing.",
    "icon is a decorative leading affordance, not a replacement for label or supporting text. Use the .icon class and approved Material Symbols names only.",
    "endMark is a decorative trailing affordance, not an action target. Shortcut hints reuse Tag for the passive visual chip; mic uses the .icon class and approved Material Symbols names only.",
    "type=password owns a default visibility Button in the end-icon position. An explicit slots composition can retain it with end-icon or hide it with slots=none or slots=label; end-shortcut remains a separate passive hint. The Button is script-only: the element renders it, so it exists only once script can drive it. Static class markup and an authored native input before its script carry no visibility Button, and nothing stands in for one: no CSS reveal, and never a text field in place of a password field.",
    "An authored native input element as the host's child is that control from the first paint: without script, or before it runs, it is a working native input with the field's frame at the host's size and the host's label attribute shown as text above it; give it an aria-label for that state. On upgrade the host takes it over in place: the same element stays the control, so what was typed, a browser's autofill, focus and the selection are kept and nothing moves; its type, name, value, placeholder, required, disabled, readonly, autocomplete, inputmode, enterkeyhint, pattern, minlength, maxlength, min, max and step become the Input's unless the host sets them, and a form reset returns to the value the author wrote. It applies to every Input type: text, email, search, password, url, tel and number; an input of another type is left as the author wrote it.",
    "Clear behavior is component-owned: clearable inputs and search inputs suppress browser-native cancel controls and render the approved close Icon through Button so color and interaction do not vary by user agent.",
    "Use existing semantic background, foreground, border, focus, disabled, state, and status tokens. Do not add input-specific tokens unless justifies component-private state indirection.",
    "Round shape uses existing semantic radius tokens.",
  ],
  examples: [
    {
      id: "parent-surface",
      title: "Parent-owned field surface",
      group: "Composition",
      props: {},
      previewCustomElement: true,
      html: "<div style=\"display:grid;gap:var(--spacing-16);padding:var(--spacing-16);background:var(--background-dim2)\"><n-input label=\"Project\" value=\"nanaOS\"></n-input><n-input type=\"search\" label=\"Search projects\" placeholder=\"Search projects\" border=\"false\" clearable></n-input></div>",
      webComponentHtml: "<div style=\"display:grid;gap:var(--spacing-16);padding:var(--spacing-16);background:var(--background-dim2)\"><n-input label=\"Project\" value=\"nanaOS\"></n-input><n-input type=\"search\" label=\"Search projects\" placeholder=\"Search projects\" border=\"false\" clearable></n-input></div>",
    },
    {
      "id": "size-14",
      "title": "Size 14",
      "previewLabel": "size=14",
      "group": "Sizes",
      "props": {
        "size": "14"
      },
      "html": "<n-input size=\"14\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>",
      "webComponentHtml": "<n-input size=\"14\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>"
    },
    {
      "id": "size-16",
      "title": "Size 16",
      "previewLabel": "size=16",
      "group": "Sizes",
      "props": {
        "size": "16"
      },
      "html": "<n-input size=\"16\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>",
      "webComponentHtml": "<n-input size=\"16\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>"
    },
    {
      "id": "size-18",
      "title": "Size 18",
      "previewLabel": "size=18",
      "group": "Sizes",
      "props": {
        "size": "18"
      },
      "html": "<n-input size=\"18\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>",
      "webComponentHtml": "<n-input size=\"18\" label=\"Search\" type=\"search\" icon=\"search\" placeholder=\"Search components\"></n-input>"
    },
    {
      id: "default",
      title: "Default",
      group: "Basics",
      props: {
        shape: "rectangle",
        size: "16",
        type: "text",
        label: "Full name",
        name: "full-name",
        placeholder: "Alex Morgan",
        autoComplete: "name",
        inputMode: "text",
      },
      html: "<label class=\"input-field\"><span class=\"input-label\">Full name</span><input class=\"input\" data-size=\"16\" type=\"text\" name=\"full-name\" placeholder=\"Alex Morgan\" autocomplete=\"name\" inputmode=\"text\"></label>",
      webComponentHtml: "<n-input label=\"Full name\" name=\"full-name\" placeholder=\"Alex Morgan\" autocomplete=\"name\" inputmode=\"text\"></n-input>",
    },
    {
      id: "borderless",
      title: "Borderless Search",
      previewLabel: "border=false",
      group: "Basics",
      props: { border: "false", shape: "rectangle", size: "16", type: "search", slots: "start-icon", label: "Search", showLabel: "false", icon: "search", placeholder: "Search projects" },
      html: '<n-input border="false" shape="rectangle" size="16" type="search" slots="start-icon" label="Search" show-label="false" icon="search" placeholder="Search projects"></n-input>',
      webComponentHtml: '<n-input border="false" shape="rectangle" size="16" type="search" slots="start-icon" label="Search" show-label="false" icon="search" placeholder="Search projects"></n-input>',
    },
    {
      id: "value",
      title: "Value",
      group: "Basics",
      props: { shape: "rectangle", size: "16", type: "text", label: "Project", value: "nanaOS" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Project</span><input class=\"input\" data-size=\"16\" type=\"text\" value=\"nanaOS\"></label>",
      webComponentHtml: "<n-input label=\"Project\" value=\"nanaOS\"></n-input>",
    },
    {
      id: "description",
      title: "Label and description",
      previewLabel: "description",
      group: "Basics",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email", placeholder: "name@example.com", description: "We only use this address for account updates." },
      html: "<label class=\"input-field typography-composition\" data-size=\"16\" data-gap=\"12\" data-composition-id=\"g12/body:16/body:16:dim3\"><span class=\"typography-composition__line\" data-composition-line=\"0\" data-composition-gap-before=\"0\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"input-label typography-body-16\" id=\"input-description-label\" data-composition-role=\"body\" data-composition-slot=\"composition-item-1\" data-composition-foreground=\"default\">Email</span></span><span class=\"typography-composition__line\" data-composition-line=\"1\" data-composition-gap-before=\"12\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"input-description typography-body-16\" id=\"input-description-description\" data-composition-role=\"body\" data-composition-slot=\"composition-item-2\" data-composition-foreground=\"dim3\">We only use this address for account updates.</span></span><input class=\"input\" data-size=\"16\" type=\"email\" placeholder=\"name@example.com\" aria-labelledby=\"input-description-label\" aria-describedby=\"input-description-description\"></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email\" placeholder=\"name@example.com\" description=\"We only use this address for account updates.\"></n-input>",
    },
    {
      id: "label-aside",
      title: "Label aside",
      previewLabel: "slot=label-aside",
      group: "Basics",
      props: { shape: "rectangle", size: "16", type: "password", label: "Password", value: "secret" },
      html: "<label class=\"input-field\"><div class=\"input-label-row\"><span class=\"input-label\" id=\"input-label-aside-label\">Password</span><a class=\"button button--link button--14\" href=\"#forgot-password\"><span class=\"button__label\">Forgot password?</span></a></div><input class=\"input\" data-size=\"16\" type=\"password\" value=\"secret\" aria-labelledby=\"input-label-aside-label\"></label>",
      webComponentHtml: "<n-input type=\"password\" label=\"Password\" value=\"secret\"><n-button slot=\"label-aside\" as=\"a\" surface=\"link\" size=\"14\" href=\"#forgot-password\"><span class=\"button__label\">Forgot password?</span></n-button></n-input>",
    },
    {
      id: "label-visible",
      title: "Label visible",
      previewLabel: "showLabel=true",
      group: "Basics",
      props: { shape: "rectangle", size: "16", type: "search", label: "Search", showLabel: "true", placeholder: "Search components" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Search</span><input class=\"input\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></label>",
      webComponentHtml: "<n-input type=\"search\" label=\"Search\" show-label=\"true\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "label-hidden",
      title: "Label hidden",
      previewLabel: "showLabel=false",
      group: "Basics",
      props: { shape: "rectangle", size: "16", type: "search", label: "Search", showLabel: "false", placeholder: "Search components" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Search</span><input class=\"input\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></label>",
      webComponentHtml: "<n-input type=\"search\" label=\"Search\" show-label=\"false\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "counter",
      title: "Character counter",
      previewLabel: "counter counter-limit=40",
      group: "Counter",
      previewCustomElement: true,
      props: { counter: "true", counterLimit: "40", label: "Title" },
      html: "<label class=\"input-field\" for=\"input-counter\" data-counter><span class=\"input-label\" id=\"input-counter-label\">Title</span><input class=\"input\" id=\"input-counter\" type=\"text\" value=\"Density without clutter\" aria-labelledby=\"input-counter-label\" aria-describedby=\"input-counter-count\"><span class=\"input-counter\"><span class=\"input-counter__count\" aria-hidden=\"true\">23/40</span><span class=\"input-counter__label\" id=\"input-counter-count\">23 of 40 characters</span><span class=\"input-counter__status\" role=\"status\" aria-live=\"polite\"></span></span></label>",
      webComponentHtml: "<n-input label=\"Title\" counter counter-limit=\"40\" value=\"Density without clutter\"></n-input>",
    },
    {
      id: "icon-none",
      title: "No icon",
      previewLabel: "icon=''",
      group: "Icon",
      props: { shape: "round", size: "16", type: "search", label: "Search", showLabel: "false", icon: "", placeholder: "Search components" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" show-label=\"false\" icon=\"\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "search-icon",
      title: "Search icon",
      previewLabel: "icon=search",
      group: "Icon",
      props: { shape: "round", size: "16", type: "search", label: "Search", showLabel: "false", icon: "search", placeholder: "Search components" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\"><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" show-label=\"false\" icon=\"search\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "no-end-mark",
      title: "No end mark",
      previewLabel: "endMark=none",
      group: "End mark",
      props: { shape: "round", size: "16", type: "search", label: "Search", showLabel: "false", icon: "search", endMark: "none", placeholder: "Search components" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\"><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" show-label=\"false\" icon=\"search\" end-mark=\"none\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "shortcut-end-mark",
      title: "Shortcut end mark",
      previewLabel: "endMark=shortcut",
      group: "End mark",
      props: { shape: "round", size: "16", type: "search", label: "Command search", showLabel: "false", icon: "search", endMark: "shortcut", placeholder: "Search commands" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Command search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\" data-end-mark=\"shortcut\"><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search commands\"><span class=\"input-end-mark input-end-mark--shortcut\" aria-hidden=\"true\"><n-tag class=\"input-shortcut-tag\" surface=\"filled\" shape=\"rectangle\" size=\"14\">⌘K</n-tag></span></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Command search\" show-label=\"false\" icon=\"search\" end-mark=\"shortcut\" placeholder=\"Search commands\"></n-input>",
    },
    {
      id: "mic-end-mark",
      title: "Mic end mark",
      previewLabel: "endMark=mic",
      group: "End mark",
      props: { shape: "round", size: "16", type: "search", label: "Voice search", showLabel: "false", icon: "search", endMark: "mic", placeholder: "Ask nanaOS" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Voice search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\" data-end-mark=\"mic\"><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Ask nanaOS\"><span class=\"input-end-mark input-end-mark--icon icon\" aria-hidden=\"true\">mic</span></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Voice search\" show-label=\"false\" icon=\"search\" end-mark=\"mic\" placeholder=\"Ask nanaOS\"></n-input>",
    },
    {
      id: "rectangle",
      title: "Rectangle",
      previewLabel: "shape=rectangle",
      group: "Shapes",
      props: { shape: "rectangle", size: "16", type: "text", label: "Project", placeholder: "nanaOS" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Project</span><input class=\"input\" data-size=\"16\" type=\"text\" placeholder=\"nanaOS\"></label>",
      webComponentHtml: "<n-input shape=\"rectangle\" label=\"Project\" placeholder=\"nanaOS\"></n-input>",
    },
    {
      id: "round",
      title: "Round",
      previewLabel: "shape=round",
      group: "Shapes",
      props: { shape: "round", size: "16", type: "search", label: "Search", placeholder: "Search components" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search components\"></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "text",
      title: "Text",
      previewLabel: "type=text",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "text", label: "Full name", name: "full-name", placeholder: "Alex Morgan", autoComplete: "name", inputMode: "text" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Full name</span><input class=\"input\" data-size=\"16\" type=\"text\" name=\"full-name\" placeholder=\"Alex Morgan\" autocomplete=\"name\" inputmode=\"text\"></label>",
      webComponentHtml: "<n-input type=\"text\" label=\"Full name\" name=\"full-name\" placeholder=\"Alex Morgan\" autocomplete=\"name\" inputmode=\"text\"></n-input>",
    },
    {
      id: "search",
      title: "Search",
      previewLabel: "type=search",
      group: "Types",
      props: { shape: "round", size: "16", type: "search", label: "Search", showLabel: "false", icon: "search", name: "search", placeholder: "Search components", autoComplete: "off", inputMode: "search", enterKeyHint: "search" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\"><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" name=\"search\" placeholder=\"Search components\" autocomplete=\"off\" inputmode=\"search\" enterkeyhint=\"search\"></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" show-label=\"false\" icon=\"search\" name=\"search\" placeholder=\"Search components\" autocomplete=\"off\" inputmode=\"search\" enterkeyhint=\"search\"></n-input>",
    },
    {
      id: "search-clear",
      title: "Search with clear action",
      previewLabel: "clear",
      group: "Types",
      props: { shape: "round", size: "16", type: "search", label: "Search", showLabel: "false", icon: "search", value: "nanaOS", placeholder: "Search components" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\" id=\"input-search-clear-label\">Search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\" data-clear><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" value=\"nanaOS\" placeholder=\"Search components\" aria-labelledby=\"input-search-clear-label\"><span class=\"input-actions\"><span class=\"input-clear-presence\" data-clear-visible><n-button class=\"input-clear\" surface=\"transparent\" shape=\"round\" size=\"14\" type=\"button\" aria-label=\"Clear search\" slots=\"icon-only\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon\">close</span></span></n-button></span></span></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Search\" show-label=\"false\" icon=\"search\" value=\"nanaOS\" placeholder=\"Search components\"></n-input>",
    },
    {
      id: "email",
      title: "Email",
      previewLabel: "type=email",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email address", name: "email", placeholder: "you@example.com", autoComplete: "email", inputMode: "email" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Email address</span><input class=\"input\" data-size=\"16\" type=\"email\" name=\"email\" placeholder=\"you@example.com\" autocomplete=\"email\" inputmode=\"email\"></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email address\" name=\"email\" placeholder=\"you@example.com\" autocomplete=\"email\" inputmode=\"email\"></n-input>",
    },
    {
      id: "email-clearable",
      title: "Clearable email",
      previewLabel: "clearable",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email", clearable: "true", value: "nana@example.com" },
      html: "<label class=\"input-field\"><span class=\"input-label\" id=\"input-email-clearable-label\">Email</span><span class=\"input-control\" data-size=\"16\" data-clear><input class=\"input\" data-size=\"16\" type=\"email\" value=\"nana@example.com\" aria-labelledby=\"input-email-clearable-label\"><span class=\"input-actions\"><span class=\"input-clear-presence\" data-clear-visible><n-button class=\"input-clear\" surface=\"transparent\" shape=\"round\" size=\"14\" type=\"button\" aria-label=\"Clear Email\"><span class=\"button__icon\" aria-hidden=\"true\"><span class=\"icon\">close</span></span></n-button></span></span></span></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email\" clearable value=\"nana@example.com\"></n-input>",
    },
    {
      id: "url",
      title: "URL",
      previewLabel: "type=url",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "url", label: "Website", name: "website", placeholder: "example.com", autoComplete: "url", inputMode: "url" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Website</span><input class=\"input\" data-size=\"16\" type=\"url\" name=\"website\" placeholder=\"example.com\" autocomplete=\"url\" inputmode=\"url\"></label>",
      webComponentHtml: "<n-input type=\"url\" label=\"Website\" name=\"website\" placeholder=\"example.com\" autocomplete=\"url\" inputmode=\"url\"></n-input>",
    },
    {
      id: "password",
      title: "Password",
      previewLabel: "type=password",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "password", label: "Password", name: "password", placeholder: "Enter your password", autoComplete: "current-password", inputMode: "text", icon: "lock" },
      html: "<label class=\"input-field\"><span class=\"input-label\" id=\"input-password-label\">Password</span><span class=\"input-control\" data-size=\"16\" data-icon=\"lock\"><span class=\"input-icon icon\" aria-hidden=\"true\">lock</span><input class=\"input\" data-size=\"16\" type=\"password\" name=\"password\" placeholder=\"Enter your password\" autocomplete=\"current-password\" inputmode=\"text\" aria-labelledby=\"input-password-label\"></span></label>",
      webComponentHtml: "<n-input type=\"password\" label=\"Password\" name=\"password\" placeholder=\"Enter your password\" autocomplete=\"current-password\" inputmode=\"text\" icon=\"lock\"></n-input>",
    },
    {
      id: "before-script",
      title: "Password field before its script",
      previewLabel: "an authored native input",
      group: "Before its script",
      previewCustomElement: true,
      props: { type: "password", label: "Password", name: "password", autoComplete: "current-password", required: "true" },
      html: INPUT_AUTHORED_PASSWORD,
      webComponentHtml: INPUT_BEFORE_SCRIPT,
    },
    {
      id: "tel",
      title: "Telephone",
      previewLabel: "type=tel",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "tel", label: "Phone number", name: "phone", placeholder: "+61 400 000 000", autoComplete: "tel", inputMode: "tel", icon: "call" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Phone number</span><span class=\"input-control\" data-size=\"16\" data-icon=\"call\"><span class=\"input-icon icon\" aria-hidden=\"true\">call</span><input class=\"input\" data-size=\"16\" type=\"tel\" name=\"phone\" placeholder=\"+61 400 000 000\" autocomplete=\"tel\" inputmode=\"tel\"></span></label>",
      webComponentHtml: "<n-input type=\"tel\" label=\"Phone number\" name=\"phone\" placeholder=\"+61 400 000 000\" autocomplete=\"tel\" inputmode=\"tel\" icon=\"call\"></n-input>",
    },
    {
      id: "number",
      title: "Number",
      previewLabel: "type=number",
      group: "Types",
      props: { shape: "rectangle", size: "16", type: "number", label: "Quantity", name: "quantity", placeholder: "0", autoComplete: "off", inputMode: "numeric", min: "0", max: "100", step: "1" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Quantity</span><input class=\"input\" data-size=\"16\" type=\"number\" name=\"quantity\" placeholder=\"0\" autocomplete=\"off\" inputmode=\"numeric\" min=\"0\" max=\"100\" step=\"1\"></label>",
      webComponentHtml: "<n-input type=\"number\" label=\"Quantity\" name=\"quantity\" placeholder=\"0\" autocomplete=\"off\" inputmode=\"numeric\" min=\"0\" max=\"100\" step=\"1\"></n-input>",
    },
    {
      id: "invalid",
      title: "Invalid",
      previewLabel: "status=invalid",
      group: "Status",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email", value: "nana", invalid: "true" },
      html: "<label class=\"input-field\"><span class=\"input-label\" id=\"input-invalid-label\">Email</span><input class=\"input\" data-size=\"16\" type=\"email\" aria-invalid=\"true\" data-invalid value=\"nana\" aria-labelledby=\"input-invalid-label\" aria-describedby=\"input-invalid-supporting\"><span class=\"input-supporting\" id=\"input-invalid-supporting\" role=\"alert\">Use a complete email address.</span></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email\" value=\"nana\" invalid supporting=\"Use a complete email address.\"></n-input>",
    },
    {
      id: "success",
      title: "Success",
      previewLabel: "status=success",
      group: "Status",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email", value: "nana@example.com", success: "true" },
      html: "<label class=\"input-field\"><span class=\"input-label\" id=\"input-success-label\">Email</span><input class=\"input\" data-size=\"16\" type=\"email\" data-success value=\"nana@example.com\" aria-labelledby=\"input-success-label\" aria-describedby=\"input-success-supporting\"><span class=\"input-supporting\" id=\"input-success-supporting\" role=\"status\">Email looks good.</span></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email\" value=\"nana@example.com\" success supporting=\"Email looks good.\"></n-input>",
    },
    {
      id: "description-invalid",
      title: "Description with validation message",
      previewLabel: "description + invalid",
      group: "Status",
      props: { shape: "rectangle", size: "16", type: "email", label: "Email", value: "nana", invalid: "true", description: "We only use this address for account updates.", supporting: "Use a complete email address." },
      html: "<label class=\"input-field typography-composition\" data-size=\"16\" data-gap=\"12\" data-composition-id=\"g12/body:16/body:16:dim3\"><span class=\"typography-composition__line\" data-composition-line=\"0\" data-composition-gap-before=\"0\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"input-label typography-body-16\" id=\"input-description-invalid-label\" data-composition-role=\"body\" data-composition-slot=\"composition-item-1\" data-composition-foreground=\"default\">Email</span></span><span class=\"typography-composition__line\" data-composition-line=\"1\" data-composition-gap-before=\"12\" data-composition-inline-gap=\"12\" data-composition-wrap-gap=\"12\"><span class=\"input-description typography-body-16\" id=\"input-description-invalid-description\" data-composition-role=\"body\" data-composition-slot=\"composition-item-2\" data-composition-foreground=\"dim3\">We only use this address for account updates.</span></span><input class=\"input\" data-size=\"16\" type=\"email\" aria-invalid=\"true\" data-invalid value=\"nana\" aria-labelledby=\"input-description-invalid-label\" aria-describedby=\"input-description-invalid-description input-description-invalid-supporting\"><span class=\"input-supporting\" id=\"input-description-invalid-supporting\" role=\"alert\">Use a complete email address.</span></label>",
      webComponentHtml: "<n-input type=\"email\" label=\"Email\" value=\"nana\" invalid description=\"We only use this address for account updates.\" supporting=\"Use a complete email address.\"></n-input>",
    },
    {
      id: "disabled",
      title: "Disabled",
      previewLabel: "state=disabled",
      group: "State",
      props: { shape: "rectangle", size: "16", type: "text", label: "Archived owner", value: "nana", disabled: "true" },
      html: "<label class=\"input-field\"><span class=\"input-label\">Archived owner</span><input class=\"input\" data-size=\"16\" type=\"text\" value=\"nana\" disabled data-disabled></label>",
      webComponentHtml: "<n-input label=\"Archived owner\" value=\"nana\" disabled></n-input>",
    },
    {
      id: "disabled-shortcut-end-mark",
      title: "Disabled shortcut end mark",
      previewLabel: "state=disabled endMark=shortcut",
      group: "State",
      props: { shape: "round", size: "16", type: "search", label: "Command search", showLabel: "false", icon: "search", endMark: "shortcut", placeholder: "Search commands", disabled: "true" },
      html: "<label class=\"input-field\" data-label-hidden><span class=\"input-label input-label--visually-hidden\">Command search</span><span class=\"input-control\" data-size=\"16\" data-icon=\"search\" data-end-mark=\"shortcut\" data-disabled><span class=\"input-icon icon\" aria-hidden=\"true\">search</span><input class=\"input input--round\" data-size=\"16\" type=\"search\" placeholder=\"Search commands\" disabled data-disabled><span class=\"input-end-mark input-end-mark--shortcut\" aria-hidden=\"true\"><n-tag class=\"input-shortcut-tag\" surface=\"filled\" shape=\"rectangle\" size=\"14\">⌘K</n-tag></span></span></label>",
      webComponentHtml: "<n-input shape=\"round\" type=\"search\" label=\"Command search\" show-label=\"false\" icon=\"search\" end-mark=\"shortcut\" placeholder=\"Search commands\" disabled></n-input>",
    },
    {
      id: "slots-search",
      title: "Content slots",
      group: "Slots",
      previewCustomElement: true,
      props: {"slots":"label start-icon end-shortcut","icon":"search","description":"Search by title or keyword"},
      html: "<n-input slots=\"label start-icon end-shortcut\" label=\"Search\" icon=\"search\" description=\"Search by title or keyword\" placeholder=\"Search the catalog\"></n-input>",
      webComponentHtml: "<n-input slots=\"label start-icon end-shortcut\" label=\"Search\" icon=\"search\" description=\"Search by title or keyword\" placeholder=\"Search the catalog\"></n-input>",
    },
    {
      id: "focus-label-owners", title: "Focus follows the input · click or Tab", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-input label="Email" type="email" placeholder="Click or Tab here"></n-input><n-field label="Alternate email"><n-input label="" show-label="false" type="email" placeholder="Then move here"></n-input></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-input label="Email" type="email" placeholder="Click or Tab here"></n-input><n-field label="Alternate email"><n-input label="" show-label="false" type="email" placeholder="Then move here"></n-input></n-field></div>',
    },
  ],
});

type InputFocusModality = "none" | "pointer" | "keyboard";
type InputActivationModality = Exclude<InputFocusModality, "none">;

const inputFocusNavigationKeys = new Set(["Tab"]);

let inputIdCounter = 0;

// What the host writes onto an authored native input it has taken over.
type AuthoredInputBindings = {
  attributes: Record<string, string | undefined>;
  disabled: boolean;
  required: boolean;
  readOnly: boolean;
  value: string;
};
type AuthoredInputSelection = { start: number | null; end: number | null; direction: "forward" | "backward" | "none" };

// An authored native input the host can take over: a direct, unnamed child
// whose type is one of the Input's own (no type is text). A hidden, file,
// checkbox or date input is left as the author wrote it.
const isAdoptableInput = (node: Node): node is HTMLInputElement =>
  node instanceof HTMLInputElement && (INPUT_TYPES as readonly string[]).includes((node.getAttribute("type") ?? INPUT_DEFAULT_TYPE).toLowerCase());
let lastInputFocusModality: InputActivationModality = "pointer";

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    () => {
      lastInputFocusModality = "pointer";
    },
    { capture: true, passive: true },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (inputFocusNavigationKeys.has(event.key)) lastInputFocusModality = "keyboard";
    },
    { capture: true },
  );
}

export class NInput extends NanaosElement {
  static readonly tag = "n-input";

  @property({ reflect: true }) shape: InputShape = INPUT_DEFAULT_SHAPE;
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: InputSize;
  @property({ type: Boolean }) border = true;
  @property({ reflect: true }) slots?: string;
  @property({ attribute: "end-icon" }) endIcon = "mic";
  @property() shortcut = "⌘K";
  @property() label = "Label";
  @property({ type: Boolean, attribute: "show-label" }) showLabel = true;
  @property() icon = INPUT_DEFAULT_ICON;
  @property({ attribute: "end-mark" }) endMark: InputEndMark = INPUT_DEFAULT_END_MARK;
  @property() description = "";
  @property() supporting = "";
  @property() placeholder = "";
  @property() type: InputType = INPUT_DEFAULT_TYPE;
  // The value watcher runs at assignment: input
  // handlers clear the telephone notice through it and then recompute it.
  @property({ reflect: true })
  get value(): string {
    return this.valueState;
  }
  set value(next: string) {
    const previous = this.valueState;
    this.valueState = next;
    if (this.hasUpdated && next !== previous) this.handleValueChange(next);
  }
  @property() name = "";
  @property({ type: Boolean }) required = false;
  @property({ type: Boolean, attribute: "read-only" }) readOnly = false;
  @property({ attribute: "autocomplete" }) autoComplete = "";
  @property({ attribute: "inputmode" }) inputMode = "";
  @property({ attribute: "enterkeyhint" }) enterKeyHint = "";
  @property() pattern = "";
  @property({ type: Number, attribute: "minlength" }) minLength = 0;
  @property({ type: Number, attribute: "maxlength" }) maxLength = 0;
  @property({ type: Boolean, reflect: true }) counter = false;
  @property({ type: Number, attribute: "counter-limit" }) counterLimit = 0;
  @property({ attribute: "counter-label" }) counterLabel = "{count} of {limit} characters";
  @property() min = "";
  @property() max = "";
  @property() step = "";
  @property({ attribute: "input-id" }) inputId = "";
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ type: Boolean, reflect: true }) success = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, reflect: true }) clearable = false;

  @state() focusModality: InputFocusModality = "none";
  @state() currentValue = "";
  @state() passwordVisible = false;
  @state() nativeInvalid = false;
  @state() nativeValidationMessage = "";
  @state() telephoneInputNotice = "";
  // The language the Input's own words are written in; empty for the
  // product's words (a message set with setCustomValidity).
  private nativeValidationLang = "";
  private telephoneNoticeLang = "";
  // counter: what the polite status last said. It speaks only after the person
  // has typed, so a field that loads near its limit stays quiet.
  @state() private counterAnnouncement = "";
  private counterTouched = false;
  private counterAnnouncer = createCharacterCounterAnnouncer((text) => {
    this.counterAnnouncement = text;
  });

  private valueState = "";
  private fallbackId = `n-input-${++inputIdCounter}`;
  private inputElement: HTMLInputElement | null = null;
  private initialValue = "";
  private hasNativeValidationAttempt = false;
  private hasNativeSubmissionAttempt = false;
  private hasUserEditedValue = false;
  private nativeForm: HTMLFormElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};
  // Slotted, author-owned label content. A [slot="label"] replaces the plain
  // label text (rich node label); a [slot="label-aside"] is an inline control
  // beside the label (e.g. a "Forgot password?" link). When an aside is present
  // the input is named by aria-labelledby pointing at the label text only, so
  // the aside's text never pollutes the accessible name.
  private hasLabelSlot = false;
  private hasLabelAside = false;
  private hasSupportingSlot = false;
  // An authored native input as the host's child is the control before the
  // script runs, and without it. On the first render the host takes it over
  // in place: the same element stays the control, so its value, a browser's
  // autofill, focus and the selection are kept. render() says what the
  // element must carry and updated() writes it, the way the template writes
  // the input it creates itself.
  private authoredInput: HTMLInputElement | null = null;
  private authoredBindings: AuthoredInputBindings | null = null;
  private authoredValue: string | undefined;
  private authoredDefaultValue = "";
  private authoredSelection: AuthoredInputSelection | null = null;

  constructor() {
    super();
    // Register the default like a plain reactive field, so it reflects on first render.
    this.requestUpdate("value", undefined);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      const authored = this.authoredSlot().find(isAdoptableInput) ?? null;
      this.authoredInput = authored;
      if (authored) this.readAuthoredInput(authored);
      this.hasLabelSlot = Boolean(this.host.querySelector('[slot="label"]'));
      this.hasLabelAside = Boolean(this.host.querySelector('[slot="label-aside"]'));
      // The authored native input is the control, never supporting content.
      this.hasSupportingSlot = snapshotAuthoredChildNodes(this.host).some((node) => node !== authored && (node.nodeType === 3
        ? Boolean(node.textContent?.trim())
        : node instanceof HTMLElement && !node.hasAttribute("slot")));
      this.currentValue = this.value;
      this.initialValue = authored ? this.authoredDefaultValue : this.value;
    }
    if (this.hasUpdated && changed.has("type")) this.handleTypeChange();
  }

  handleValueChange(value: string): void {
    this.currentValue = value;
    this.telephoneInputNotice = "";
  }

  handleTypeChange(): void {
    if (this.normalizedType() !== "password") this.passwordVisible = false;
    this.telephoneInputNotice = "";
    this.hasUserEditedValue = false;
    this.hasNativeSubmissionAttempt = false;
    this.resetNativeValidation();
  }

  // An authored native input is the control from the first paint; on upgrade
  // its state becomes the Input's, unless the host says otherwise. What the
  // person typed before the script ran is the value; the value the author
  // wrote is what a form reset returns to.
  private readAuthoredInput(authored: HTMLInputElement): void {
    const host = this.host;
    const attribute = (name: string): string => authored.getAttribute(name) ?? "";
    if (!host.hasAttribute("type")) this.type = (attribute("type").toLowerCase() || INPUT_DEFAULT_TYPE) as InputType;
    if (!this.name && authored.name) this.name = authored.name;
    if (!this.inputId && authored.id) this.inputId = authored.id;
    if (!this.placeholder && authored.placeholder) this.placeholder = authored.placeholder;
    if (authored.required) this.required = true;
    if (authored.disabled) this.disabled = true;
    if (authored.readOnly) this.readOnly = true;
    if (!this.autoComplete && attribute("autocomplete")) this.autoComplete = attribute("autocomplete");
    if (!this.inputMode && attribute("inputmode")) this.inputMode = attribute("inputmode");
    if (!this.enterKeyHint && attribute("enterkeyhint")) this.enterKeyHint = attribute("enterkeyhint");
    if (!this.pattern && attribute("pattern")) this.pattern = attribute("pattern");
    if (!this.minLength && Number(attribute("minlength")) > 0) this.minLength = Number(attribute("minlength"));
    if (!this.maxLength && Number(attribute("maxlength")) > 0) this.maxLength = Number(attribute("maxlength"));
    if (!this.min && attribute("min")) this.min = attribute("min");
    if (!this.max && attribute("max")) this.max = attribute("max");
    if (!this.step && attribute("step")) this.step = attribute("step");
    const hostValue = host.getAttribute("value");
    const typed = authored.value;
    if (typed || hostValue === null) this.value = typed;
    this.authoredDefaultValue = authored.hasAttribute("value") ? authored.defaultValue : hostValue ?? "";
    // Placing the element in the rendered field takes it out of the document
    // for an instant, which drops focus: remember it, with the selection.
    if (this.ownerDocument.activeElement === authored) {
      const selection: AuthoredInputSelection = { start: null, end: null, direction: "none" };
      try {
        selection.start = authored.selectionStart;
        selection.end = authored.selectionEnd;
        selection.direction = authored.selectionDirection ?? "none";
      } catch {
        // email and number inputs have no selection to read.
      }
      this.authoredSelection = selection;
    }
  }

  // Writes onto the authored native input what the template writes onto the
  // input it creates: listeners once, then the attributes, the constraint
  // flags and the value of this render.
  private syncAuthoredInput(): void {
    const input = this.authoredInput;
    const bindings = this.authoredBindings;
    if (!input || !bindings) return;
    if (this.inputElement !== input) {
      this.inputElement = input;
      input.addEventListener("pointerdown", this.handlePointerDown);
      input.addEventListener("focus", this.handleFocus);
      input.addEventListener("blur", this.handleBlur);
      input.addEventListener("beforeinput", this.handleBeforeInput as EventListener);
      input.addEventListener("paste", this.handlePaste as EventListener);
      input.addEventListener("input", this.handleInput);
      input.addEventListener("invalid", this.handleInvalid);
      input.addEventListener("keydown", this.handleKeyDown);
      if (input.defaultValue !== this.initialValue) input.defaultValue = this.initialValue;
    }
    for (const [name, value] of Object.entries(bindings.attributes)) {
      if (value === undefined) {
        if (input.hasAttribute(name)) input.removeAttribute(name);
      } else if (input.getAttribute(name) !== value) {
        input.setAttribute(name, value);
      }
    }
    if (input.disabled !== bindings.disabled) input.disabled = bindings.disabled;
    if (input.required !== bindings.required) input.required = bindings.required;
    if (input.readOnly !== bindings.readOnly) input.readOnly = bindings.readOnly;
    // As a property binding does: written when the Input's value changes,
    // never while it only repeats what the person typed.
    if (bindings.value !== this.authoredValue) {
      this.authoredValue = bindings.value;
      if (input.value !== bindings.value) input.value = bindings.value;
    }
    const selection = this.authoredSelection;
    if (selection) {
      this.authoredSelection = null;
      if (this.ownerDocument.activeElement !== input) {
        input.focus({ preventScroll: true });
        if (selection.start !== null && selection.end !== null) {
          try {
            input.setSelectionRange(selection.start, selection.end, selection.direction);
          } catch {
            // No selection API on this input type: focus alone is restored.
          }
        }
      }
    }
  }

  // The unnamed authored nodes are supporting content, apart from the
  // authored native input, which the control holds.
  private supportingNodes(): Node[] {
    const nodes = this.slotted();
    return this.authoredInput ? nodes.filter((node) => node !== this.authoredInput) : nodes;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncAuthoredInput();
    this.ariaReferences.sync(this.inputElement, this.renderedReferences);
    const form = this.inputElement?.form || null;
    if (form !== this.nativeForm) {
      this.nativeForm?.removeEventListener("reset", this.handleFormReset);
      this.nativeForm = form;
      this.nativeForm?.addEventListener("reset", this.handleFormReset);
    }
    if (this.hasNativeValidationAttempt) this.syncNativeValidation();
    this.syncCounter();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    watchSubmissions(this.ownerDocument);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.nativeForm?.removeEventListener("reset", this.handleFormReset);
    this.nativeForm = null;
    this.counterAnnouncer.release();
  }

  // counter: the state on the host, and the polite status once the person
  // has typed. The count itself is derived from currentValue in render().
  private syncCounter(): void {
    const limit = characterLimit(this.counterLimit);
    // A counter needs a limit and a field that can be typed in: without a
    // limit, or read-only, it draws nothing and stays quiet.
    if (!this.counter || limit <= 0 || this.readOnly) {
      this.syncHostAttributes({ "data-counter-state": undefined });
      this.counterAnnouncer.update("under", "");
      return;
    }
    const count = countCharacters(this.currentValue);
    const state = characterCounterState(count, limit);
    this.syncHostAttributes({ "data-counter-state": state === "under" ? undefined : state });
    if (this.counterTouched) this.counterAnnouncer.update(state, characterCounterLabel(this.counterLabel, count, limit, this.counterLanguage()));
  }

  private counterLanguage(): string | undefined {
    return this.host.closest("[lang]")?.getAttribute("lang") || undefined;
  }

  // A stable ref callback: Lit calls it again only when the input element changes.
  private inputRef = (element?: Element): void => {
    const input = element as HTMLInputElement | undefined;
    if (input && input !== this.inputElement) input.defaultValue = this.initialValue;
    this.inputElement = input ?? null;
  };

  private handleFormReset = (event: Event): void => {
    setTimeout(() => {
      if (event.defaultPrevented || !this.host.isConnected) return;
      this.hasUserEditedValue = false;
      this.hasNativeSubmissionAttempt = false;
      this.telephoneInputNotice = "";
      this.resetNativeValidation();
      this.currentValue = this.inputElement?.value ?? "";
      this.value = this.currentValue;
    }, 0);
  };

  private syncNativeValidation(input = this.inputElement): void {
    if (!input) return;
    if (!this.hasNativeSubmissionAttempt && !input.value && !input.validity.badInput) {
      this.resetNativeValidation();
      return;
    }
    const nativeValidity = readNativeValidity(input);
    const nativeInvalid = nativeValidity.invalid;
    // The Input's own words, in the page's language: the browser's message
    // follows the browser's language.
    const message = getInputValidationMessage(nativeValidity, this.normalizedType(), this.pattern, validationLanguage(this.host), input);
    this.nativeValidationLang = message.lang;
    if (this.nativeInvalid !== nativeInvalid) this.nativeInvalid = nativeInvalid;
    if (this.nativeValidationMessage !== message.text) this.nativeValidationMessage = message.text;
  }

  private resetNativeValidation(): void {
    this.hasNativeValidationAttempt = false;
    this.nativeInvalid = false;
    this.nativeValidationMessage = "";
    this.nativeValidationLang = "";
  }

  private telephoneNotice(): string {
    const notice = telephoneInputNotice(validationLanguage(this.host));
    this.telephoneNoticeLang = notice.lang;
    return notice.text;
  }

  private normalizedShape(): InputShape {
    return (INPUT_SHAPES as readonly string[]).includes(this.shape) ? this.shape : INPUT_DEFAULT_SHAPE;
  }

  private normalizedSize(): InputSize | undefined {
    if (this.size == null) return undefined;
    return (INPUT_SIZES as readonly string[]).includes(this.size) ? this.size : INPUT_DEFAULT_SIZE;
  }

  private normalizedType(): InputType {
    return (INPUT_TYPES as readonly string[]).includes(this.type) ? this.type : INPUT_DEFAULT_TYPE;
  }

  private normalizedIcon(): string {
    return this.icon.trim();
  }

  private normalizedEndMark(): InputEndMark {
    return (INPUT_END_MARKS as readonly string[]).includes(this.endMark) ? this.endMark : INPUT_DEFAULT_END_MARK;
  }

  private inputClasses(): string {
    const classes = ["input"];
    if (this.normalizedShape() === "round") classes.push("input--round");
    return classes.join(" ");
  }

  private labelClasses(showLabel = this.showLabel): string {
    const classes = ["input-label"];
    if (!showLabel) classes.push("input-label--visually-hidden");
    return classes.join(" ");
  }

  private renderEndMark(endMark: InputEndMark) {
    if (endMark === "shortcut") {
      return html`<span class="input-end-mark input-end-mark--shortcut" aria-hidden="true"><n-tag class="input-shortcut-tag" surface="filled" shape="rectangle">${this.shortcut}</n-tag></span>`;
    }

    if (endMark === "mic") {
      return html`<span class="input-end-mark input-end-mark--icon icon" aria-hidden="true">${this.endIcon}</span>`;
    }

    return nothing;
  }

  private setFocusModality(modality: InputFocusModality): void {
    if (this.focusModality !== modality) this.focusModality = modality;
  }

  private handlePointerDown = (): void => {
    this.setFocusModality("pointer");
  };

  private handleFocus = (): void => {
    this.setFocusModality(lastInputFocusModality);
  };

  private isDefaultTelephoneInput(input: EventTarget | null): input is HTMLInputElement {
    return input instanceof HTMLInputElement && this.normalizedType() === "tel" && !this.pattern;
  }

  private handleBeforeInput = (event: InputEvent): void => {
    const input = event.currentTarget;
    if (!this.isDefaultTelephoneInput(input) || this.disabled || this.readOnly) return;
    if (!event.inputType.startsWith("insert")) return;

    const insertedText = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
    if (!insertedText) return;

    const selectionStart = input.selectionStart ?? input.value.length;
    const selectionEnd = input.selectionEnd ?? selectionStart;
    if (isAllowedTelephoneEdit(input.value, selectionStart, selectionEnd, insertedText)) return;

    event.preventDefault();
    this.telephoneInputNotice = this.telephoneNotice();
  };

  private handlePaste = (event: ClipboardEvent): void => {
    const input = event.currentTarget;
    if (!this.isDefaultTelephoneInput(input) || this.disabled || this.readOnly) return;

    const pastedText = event.clipboardData?.getData("text/plain");
    if (pastedText == null || pastedText.length === 0) return;

    const selectionStart = input.selectionStart ?? input.value.length;
    const selectionEnd = input.selectionEnd ?? selectionStart;
    if (isAllowedTelephoneEdit(input.value, selectionStart, selectionEnd, pastedText)) return;

    event.preventDefault();
    this.telephoneInputNotice = this.telephoneNotice();
  };

  private handleBlur = (): void => {
    this.setFocusModality("none");
    this.normalizeUrlOnCommit();
    if (this.hasNativeSubmissionAttempt || this.hasUserEditedValue) {
      this.hasNativeValidationAttempt = true;
      this.syncNativeValidation();
    }
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (inputFocusNavigationKeys.has(event.key)) this.setFocusModality("keyboard");
    if (event.key !== "Enter" || event.isComposing) return;
    if (this.normalizedType() === "url") this.normalizeUrlOnCommit();
  };

  private normalizeUrlOnCommit(): void {
    const input = this.inputElement;
    if (!input || this.normalizedType() !== "url" || this.disabled || this.readOnly) return;

    const normalized = normalizeSchemeLessWebsiteAddress(input.value);
    if (normalized === input.value) return;

    input.value = normalized;
    this.currentValue = normalized;
    this.value = normalized;
    // Keep form libraries and consumer input listeners in sync with the
    // canonical value produced from the user's website-address entry.
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  };

  private handleInput = (event: Event): void => {
    const input = event.currentTarget;
    this.counterTouched = true;
    if (input instanceof HTMLInputElement) {
      this.currentValue = input.value;
      this.value = input.value;
      this.hasUserEditedValue = Boolean(input.value) || input.validity.badInput;
      if (!input.value && !input.validity.badInput) {
        this.telephoneInputNotice = "";
        if (this.hasNativeSubmissionAttempt) {
          this.hasNativeValidationAttempt = true;
          this.syncNativeValidation(input);
        } else {
          this.resetNativeValidation();
        }
        return;
      }
      if (this.isDefaultTelephoneInput(input)) {
        this.telephoneInputNotice = isAllowedTelephoneValue(input.value) ? "" : this.telephoneNotice();
      }
      if (this.isDefaultTelephoneInput(input) && input === document.activeElement) {
        // Telephone values may be incomplete while their owner is typing.
        // Blur and native form validation still check the full phone syntax.
        this.resetNativeValidation();
        return;
      }
      if (defersNativeValidation(this.normalizedType())) {
        // Email and URL drafts can be incomplete before focus leaves the field.
        this.resetNativeValidation();
        return;
      }
      this.hasNativeValidationAttempt = true;
      this.syncNativeValidation(input);
    }
  };

  private handleInvalid = (event: Event): void => {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    this.hasNativeSubmissionAttempt = true;
    this.hasNativeValidationAttempt = true;
    this.syncNativeValidation(input);
    // The component renders this message inline and keeps the form blocked by
    // native constraint validation without also opening a browser tooltip.
    // Cancelling the event also cancels the browser's move to the field, so
    // after a submission the first failing field takes the focus here.
    event.preventDefault();
    if (takesFocusAfterSubmission(input)) input.focus();
  };

  private handleClearPointerDown = (event: PointerEvent): void => {
    event.preventDefault();
  };

  private handleClear = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    const input = this.inputElement;
    if (!input || this.disabled || this.readOnly) return;

    input.value = "";
    this.currentValue = "";
    this.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    input.focus({ preventScroll: true });
    this.host.ownerDocument.defaultView?.requestAnimationFrame(() => {
      this.host.querySelector<HTMLInputElement>(".input")?.focus({ preventScroll: true });
    });
  };

  private handlePasswordTogglePointerDown = (event: PointerEvent): void => {
    event.preventDefault();
  };

  private handlePasswordToggle = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled) return;
    if (event.detail > 0) this.inputElement?.focus({ preventScroll: true });
    this.passwordVisible = !this.passwordVisible;
  };

  render() {
    const slots = resolveContentSlots(this.slots, INPUT_CONTENT_SLOTS);
    const showLabel = slots ? slots.includes("label") : this.showLabel;
    const isInvalid = this.invalid || this.nativeInvalid;
    const showLabelAside = this.hasLabelAside && (slots?.includes("label-aside") ?? true);
    const id = this.inputId || this.fallbackId;
    const supportingId = `${id}-supporting`;
    const descriptionId = `${id}-description`;
    const labelId = `${id}-label`;
    const isSuccess = this.success && !isInvalid && !this.disabled;
    // Content contract: description is the help, before the control.
    // supporting is the message after it: the validation message while
    // invalid, the confirmation while success, or the telephone notice.
    const description = contentText(this.description);
    const supporting = contentText(this.supporting);
    const showDescription = Boolean(description);
    const showSupporting = isInvalid || isSuccess || Boolean(this.telephoneInputNotice);
    const validationMessage = this.nativeInvalid && !this.invalid ? this.nativeValidationMessage : supporting;
    const supportingMessage = isInvalid ? validationMessage : this.telephoneInputNotice || supporting;
    // The Input's own words carry the language they are written in.
    const supportingLang = isInvalid
      ? this.nativeInvalid && !this.invalid ? this.nativeValidationLang : ""
      : this.telephoneInputNotice ? this.telephoneNoticeLang : "";
    const hasSupporting = showSupporting && (Boolean(supportingMessage) || this.hasSupportingSlot);
    const supportingRole = isInvalid ? "alert" : isSuccess || this.telephoneInputNotice ? "status" : undefined;
    // An omitted size writes no marker and no per size value: the roots read
    // --size-context, else 16, and the CSS branches paint the per size
    // typography and composition rows. Roles come from the fallback address.
    const size = this.normalizedSize();
    const contentComposition = showDescription && showLabel && (this.hasLabelSlot || Boolean(this.label.trim()))
      ? resolveTextCompositionSize(INPUT_SINGLE_CONTENT_SIZE, size ?? INPUT_DEFAULT_SIZE)
      : null;
    const compositionGap = size === undefined ? undefined : contentComposition?.gap;
    const labelCompositionSlot = contentComposition?.slots[0];
    const descriptionCompositionSlot = contentComposition?.slots[1];
    const icon = slots && !slots.includes("start-icon") ? "" : this.normalizedIcon();
    const type = this.normalizedType();
    const showPasswordToggle = type === "password" && (slots ? slots.includes("end-icon") : true);
    const endMark = slots
      ? slots.includes("end-shortcut") ? "shortcut" : slots.includes("end-icon") ? "mic" : "none"
      : showPasswordToggle ? "none" : this.normalizedEndMark();
    const hasIcon = Boolean(icon);
    const hasEndMark = endMark !== "none";
    const hasClearAction = this.clearable || type === "search";
    const showClear = hasClearAction && Boolean(this.currentValue) && !this.disabled && !this.readOnly;
    const showEndMark = hasEndMark && !showClear && !showPasswordToggle;
    const passwordName = this.label.trim() || "password";
    const passwordToggleLabel = `${this.passwordVisible ? "Hide" : "Show"} ${passwordName}`;
    // `.value` is a property binding, so typing is never clobbered; `?required`
    // toggles the real boolean attribute.
    // An authored native input stays the control: updated() writes these
    // onto it. Keep them in step with the template of the created input.
    this.authoredBindings = this.authoredInput
      ? {
          attributes: {
            class: this.inputClasses(),
            id,
            type: type === "password" && this.passwordVisible ? "text" : type,
            placeholder: this.placeholder,
            "data-invalid": isInvalid ? "" : undefined,
            "data-success": isSuccess ? "" : undefined,
            "data-disabled": this.disabled ? "" : undefined,
            "data-pointer-focus": this.focusModality === "pointer" ? "" : undefined,
            "data-keyboard-focus": this.focusModality === "keyboard" ? "" : undefined,
            "data-size": size,
            "data-border": this.border ? undefined : "false",
            "aria-invalid": isInvalid ? "true" : undefined,
            name: this.name || undefined,
            autocomplete: this.autoComplete || undefined,
            inputmode: this.inputMode || undefined,
            enterkeyhint: this.enterKeyHint || undefined,
            pattern: resolveInputPattern(type, this.pattern),
            minlength: this.minLength ? String(this.minLength) : undefined,
            maxlength: this.maxLength ? String(this.maxLength) : undefined,
            min: this.min || undefined,
            max: this.max || undefined,
            step: this.step || undefined,
          },
          disabled: this.disabled,
          required: this.required,
          readOnly: this.readOnly,
          value: this.currentValue,
        }
      : null;
    const input = this.authoredInput ?? html`<input class=${this.inputClasses()} id=${id} type=${type === "password" && this.passwordVisible ? "text" : type} .value=${this.currentValue} placeholder=${this.placeholder} ?disabled=${this.disabled} data-invalid=${ifDefined(isInvalid ? "" : undefined)} data-success=${ifDefined(isSuccess ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-pointer-focus=${ifDefined(this.focusModality === "pointer" ? "" : undefined)} data-keyboard-focus=${ifDefined(this.focusModality === "keyboard" ? "" : undefined)} data-size=${ifDefined(size)} data-border=${ifDefined(this.border ? undefined : "false")} aria-invalid=${ifDefined(isInvalid ? "true" : undefined)} name=${ifDefined(this.name || undefined)} ?required=${this.required} ?readonly=${this.readOnly} autocomplete=${ifDefined(this.autoComplete || undefined)} inputmode=${ifDefined(this.inputMode || undefined)} enterkeyhint=${ifDefined(this.enterKeyHint || undefined)} pattern=${ifDefined(resolveInputPattern(type, this.pattern))} minlength=${ifDefined(this.minLength || undefined)} maxlength=${ifDefined(this.maxLength || undefined)} min=${ifDefined(this.min || undefined)} max=${ifDefined(this.max || undefined)} step=${ifDefined(this.step || undefined)} ${ref(this.inputRef)} @pointerdown=${this.handlePointerDown} @focus=${this.handleFocus} @blur=${this.handleBlur} @beforeinput=${this.handleBeforeInput} @paste=${this.handlePaste} @input=${this.handleInput} @invalid=${this.handleInvalid} @keydown=${this.handleKeyDown}>`;
    const clearAction = hasClearAction
      ? html`<span class="input-clear-presence" data-clear-visible=${ifDefined(showClear ? "" : undefined)} ?inert=${!showClear} aria-hidden=${ifDefined(showClear ? undefined : "true")}><n-button class="input-clear" surface="transparent" shape="round" slots="icon-only" type="button" aria-label=${`Clear ${this.label}`} @pointerdown=${this.handleClearPointerDown} @click=${this.handleClear}><span class="button__icon" aria-hidden="true"><span class="icon">close</span></span></n-button></span>`
      : nothing;
    // The action Buttons read their mapped context from .input-actions; the
    // password Button keeps 14 beside a visible clear action.
    const actionSize = showClear ? "14" : undefined;
    const passwordToggle = showPasswordToggle
      ? html`<n-button class="input-password-toggle" surface="transparent" shape="round" size=${ifDefined(actionSize)} slots="icon-only" type="button" aria-label=${passwordToggleLabel} ?disabled=${this.disabled} @pointerdown=${this.handlePasswordTogglePointerDown} @click=${this.handlePasswordToggle}><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">${this.passwordVisible ? "visibility" : "visibility_off"}</span></span></n-button>`
      : nothing;
    // Each optional control child holds its own part, so the input and the
    // actions keep their elements while siblings come and go.
    const actions = hasClearAction || showPasswordToggle
      ? html`<span class="input-actions">${clearAction}${passwordToggle}</span>`
      : nothing;

    const control = hasIcon || hasEndMark || hasClearAction || showPasswordToggle
      ? html`<span class="input-control" data-size=${ifDefined(size)} data-icon=${ifDefined(hasIcon ? icon : undefined)} data-end-mark=${ifDefined(showEndMark ? endMark : undefined)} data-clear=${ifDefined(showClear ? "" : undefined)} data-password-toggle=${ifDefined(showPasswordToggle ? "" : undefined)} data-invalid=${ifDefined(isInvalid ? "" : undefined)} data-success=${ifDefined(isSuccess ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)}>${hasIcon ? html`<span class="input-icon icon" aria-hidden="true">${icon}</span>` : nothing}${input}${showEndMark ? this.renderEndMark(endMark) : nothing}${actions}</span>`
      : input;

    // The <label> wrapper also contains help, messages, and label-aside
    // actions. Name the input by its label text only; Field and consumer
    // references on the same attributes are preserved by the owned sync.
    // counter: drawn only against a limit (counterLimit, else maxLength). The
    // visible count is decoration for assistive technology, which reads the
    // sentence instead (the field's description) and hears the polite status
    // near or past the limit.
    const counterId = `${id}-counter`;
    const limit = characterLimit(this.counterLimit);
    const hasCounter = this.counter && limit > 0 && !this.readOnly;
    const characterCount = hasCounter ? countCharacters(this.currentValue) : 0;
    const counterState = hasCounter ? characterCounterState(characterCount, limit) : "under";
    const counterLanguage = hasCounter ? this.counterLanguage() : undefined;
    const counterNode = hasCounter
      ? html`<span class="input-counter" data-counter-state=${ifDefined(counterState === "under" ? undefined : counterState)}><span class="input-counter__count" aria-hidden="true">${characterCounterText(characterCount, limit, counterLanguage)}</span><span class="input-counter__label" id=${counterId}>${characterCounterLabel(this.counterLabel, characterCount, limit, counterLanguage)}</span><span class="input-counter__status" role="status" aria-live="polite">${this.counterAnnouncement}</span></span>`
      : nothing;
    this.renderedReferences = {
      "aria-labelledby": [labelId],
      "aria-describedby": [showDescription && descriptionId, hasSupporting && supportingId, hasCounter && counterId],
    };
    const labelText = html`<span class=${this.labelClasses(showLabel)} id=${labelId} data-composition-role=${ifDefined(contentComposition ? labelCompositionSlot?.role : undefined)} data-composition-slot=${ifDefined(contentComposition ? "composition-item-1" : undefined)} data-composition-foreground=${ifDefined(contentComposition ? labelCompositionSlot?.foreground : undefined)}>${this.hasLabelSlot ? this.slotted("label") : this.label}${this.required ? html`<span class="input-required" aria-hidden="true">*</span>` : nothing}</span>`;
    const labelNode = this.hasLabelAside
      ? html`<div class="input-label-row">${labelText}<span ?hidden=${!showLabelAside}>${this.slotted("label-aside")}</span></div>`
      : labelText;
    const labelContent = contentComposition
      ? html`<span class="typography-composition__line" data-composition-line="0" data-composition-gap-before="0" data-composition-inline-gap=${ifDefined(compositionGap)} data-composition-wrap-gap=${ifDefined(compositionGap)}>${labelNode}</span>`
      : labelNode;
    const descriptionNode = showDescription
      ? contentComposition && descriptionCompositionSlot
        ? html`<span class="typography-composition__line" data-composition-line="1" data-composition-gap-before=${ifDefined(compositionGap)} data-composition-inline-gap=${ifDefined(compositionGap)} data-composition-wrap-gap=${ifDefined(compositionGap)}><span class="input-description" id=${descriptionId} data-composition-role=${descriptionCompositionSlot.role} data-composition-slot="composition-item-2" data-composition-foreground=${ifDefined(descriptionCompositionSlot.foreground)}>${description}</span></span>`
        : html`<span class="input-description" id=${descriptionId}>${description}</span>`
      : nothing;
    const supportingNode = hasSupporting
      ? html`<span class="input-supporting" id=${supportingId} role=${ifDefined(supportingRole)} lang=${ifDefined(supportingMessage && supportingLang ? supportingLang : undefined)}>${supportingMessage || this.supportingNodes()}</span>`
      : showSupporting ? this.supportingNodes() : html`<span hidden>${this.supportingNodes()}</span>`;

    return html`<label class=${contentComposition ? "input-field typography-composition" : "input-field"} data-size=${ifDefined(size)} data-gap=${ifDefined(compositionGap)} data-composition-id=${ifDefined(size === undefined ? undefined : contentComposition?.id)} data-slots=${ifDefined(slots?.join(" "))} for=${id} data-label-hidden=${ifDefined(showLabel ? undefined : "")} data-counter=${ifDefined(hasCounter ? "" : undefined)}>${labelContent}${descriptionNode}${control}${supportingNode}${counterNode}</label>`;
  }
}
