import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { OwnedAriaReferences, contentText, type AriaReferenceMap } from "../../capabilities/interaction/owned-aria-references";
import { characterCounterLabel, characterCounterState, characterCounterText, characterLimit, countCharacters, createCharacterCounterAnnouncer } from "../../capabilities/interaction/character-count";
import { createIncrementalTextMotion } from "../../capabilities/motion/transitions/reactive.mjs";

const textareaRecipe = defineRecipe({
  name: "Textarea",
  slug: "textarea",
  reconciliation: {
    signals: ["textarea", "text-area", "multiline-input"],
  },
  tag: "n-textarea",
  description: "Multi-line text entry control with a label, help and a validation message.",
  version: "1.7.0",
  source: "src/components/textarea/textarea.recipe.ts",
  summary:
    "Multiline field with optional auto-growth, resize control, validation status, and pending text for words that are not yet part of the value. Hover and focus emphasize the control boundary. The label keeps a steady color whether the control supplies it or Field supplies it.",
  props: [
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size; padding and feedback spacing grow with the selected size. The default visible label block-to-control gap stays 14. An omitted size follows the nearest size context, else 16." },
    { name: "label", type: "string", default: "Label", description: "Visible label." },
    { name: "showLabel", type: "boolean", default: true, description: "Shows the label visibly. False keeps the label text visually hidden for accessibility." },
    { name: "description", type: "string", default: "", description: "Optional help that describes the textarea. Rendered below the label and before the control, and connected as the accessible description, never the accessible name. Blank or whitespace-only values render nothing." },
    { name: "supporting", type: "string", default: "", description: "Validation message after the control while invalid, rendered after description. Outside that state it renders nothing. Use description for help." },
    { name: "placeholder", type: "string", default: "", description: "Native textarea placeholder text." },
    { name: "value", type: "string", default: "", description: "Initial textarea value." },
    { name: "pending", type: "string", default: "", description: "Text shown after the committed value that is not part of it yet, such as the words of a running speech session. While non-empty the control is read-only and the native textarea carries value + pending so it grows and scrolls as one text; a mirror layer anchored to the control paints the value in foreground-default and the pending text in foreground-dim3 italic at the body weight while the native text stays transparent with its caret kept. Clearing pending restores the committed value; commitPending() folds the pending text into the value." },
    { name: "name", type: "string", default: "", description: "Native textarea name, forwarded to the inner native textarea so the field participates in form submission (FormData) and reset." },
    { name: "required", type: "boolean", default: false, description: "Marks the field required for native constraint validation. Forwarded to the inner native textarea; no ElementInternals needed because the textarea is a light-DOM form descendant." },
    { name: "readOnly", type: "boolean", default: false, description: "Makes the native textarea read-only while retaining readable value, focus, selection/copy, and form submission. It paints state-readonly-background (background-dim1 in Light, background-dim2 in Dark) and the text keeps foreground-default. Nothing invites typing: no caret, no placeholder, no resize handle, no counter, the arrow pointer, and the resting edge through hover and pointer focus. It stays a Tab stop with its keyboard ring, so the value can be reached, read and copied." },
    { name: "maxLength", attribute: "maxlength", type: "number", default: 0, description: "Native maxlength limit, forwarded to the inner native textarea; 0 leaves the field unlimited. The counter never reads it; its limit is counterLimit. The HTML attribute is maxlength." },
    { name: "counter", type: "boolean", default: false, systemIndex: true, description: "Draws a character counter after the field, at its end: the count and its limit, counterLimit, after a slash. Without counterLimit, or while the field is read-only and nothing can be typed, the counter draws nothing; maxLength is never its limit. Characters are counted as a person counts them, one per grapheme cluster, so an emoji is one. In the last tenth of the limit the counter reads as near (status-warning ink) and past it as over (status-error ink); the state is also on the host as data-counter-state (near or over). The visible count is hidden from assistive technology, which gets counterLabel instead: as part of the field's description on focus, and from a polite status once typing rests near or past the limit." },
    { name: "counterLimit", attribute: "counter-limit", type: "number", default: 0, systemIndex: true, description: "Advisory limit the counter measures against, in characters as a person counts them. The text may pass it: nothing is blocked, the counter reads as over and the product decides what that means (a post over a platform's limit can still be edited and saved as a draft). 0, the default, draws no counter. maxLength is a separate hard limit the counter never reads: it stops typing and cuts a paste off, counting UTF-16 units. The HTML attribute is counter-limit." },
    { name: "counterLabel", attribute: "counter-label", type: "string", default: "{count} of {limit} characters", systemIndex: true, description: "Wording of the count for assistive technology; {count} and {limit} are replaced, written in the number format of the nearest lang. The HTML attribute is counter-label." },
    { name: "rows", type: ["1", "2"], default: "2", description: "Starting-height axis in text rows before content growth. Renders data-rows; the native rows attribute stays as the fallback where field-sizing: content is unsupported. For a fixed visible height, pin --textarea-min-block-size / --textarea-max-block-size instead." },
    { name: "resizeHandle", type: ["vertical", "none"], default: "vertical", description: "Resize-handle axis — the native corner affordance users drag to resize the field (UA \"resizing mechanism\", ::-webkit-resizer). vertical keeps it; none removes it for fixed compositions. Values mirror the CSS resize property. Renders data-resize-handle only for none; auto-grow via field-sizing stays on either way." },
    { name: "bare", type: "boolean", default: false, description: "Strips border, padding, and the local focus ring for embedded composition inside a pattern container that owns the surface, focus ring, and minimum target size." },
    { name: "textareaId", type: "string", default: "", description: "Optional id for the inner native textarea. The HTML attribute is textarea-id." },
    { name: "invalid", type: "boolean", default: false, description: "Marks the textarea invalid." },
    { name: "disabled", type: "boolean", default: false, description: "Disables the textarea." },
  ],
  sizeRelations: {
  "axis": "size",
  "anchor": "textTypography",
  "relations": {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "The default rectangular control follows size 14/16/18 with radii 6/8/8. Bare composition stays at zero.",
      },
    "textTypography": {
      "kind": "typography-style",
      "family": "body",
      "progression": "strict",
      "values": {
        "14": "body-14-style",
        "16": "body-16-style",
        "18": "body-18-style"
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
    }
  },
  "invariants": {
    "activationTarget": "--target-size-32"
  },
  context: {
    participates: true,
    fallback: "16",
    governs: "the textarea: label, description, control text, padding, corners and starting height, and supporting text",
    markers: ['.textarea-field[data-size="{size}"]'],
  },
},
  variants: { size: ["14", "16", "18"],
    rows: ["1", "2"],
    resizeHandle: ["vertical", "none"],
  },
  playgroundReadOnlyValue: "Shipped on 12 November.",
  defaults: { size: "16",
    label: "Label",
    showLabel: "true",
    description: "",
    supporting: "",
    placeholder: "",
    value: "",
    rows: "2",
    resizeHandle: "vertical",
  },
  slots: [
    {
      name: "label",
      description: "Optional rich label content that replaces the plain label text. Falls back to the label prop when empty.",
      className: "textarea-label",
      element: "span",
    },
    {
      name: "label-aside",
      description: "Optional inline control rendered beside the label in the label row (e.g. a character-counter or help link). The textarea is named by aria-labelledby pointing at the label text, so the aside is excluded from the accessible name.",
      className: "textarea-label-row",
      element: "div",
    },
    {
      name: "default",
      description: "Optional rich validation message, shown after the control while invalid and the supporting prop is blank; accepts arbitrary nodes.",
      className: "textarea-supporting",
      element: "span",
    },
  ],
  tokens: {},
  states: ["default", "hover", "focus-visible", "disabled", "invalid", "read-only", "pending"],
  capabilities: {
    interaction: {
      nativeControl: "textarea",
      focus: ["focus", "focus-visible"],
      validation: ["aria-invalid", "data-invalid"],
      stateSync: ["data-invalid", "data-disabled", "data-pending", "aria-invalid", "aria-describedby"],
    },
    motion: { reducedMotion: "instant" },
  },
  accessibility: {
    ariaRequirements: [
      "Actual focus emphasizes the control boundary independently of focus-visible. Label color stays --foreground-default in every usable state; disabled label colors and explicit validation boundaries keep their existing priority. External Field labels retain their Field association.",
      "Native textarea is associated with a label; showLabel=true renders it visibly by default.",
      "When showLabel=false, label text remains visually hidden so the control does not rely on placeholder alone.",
      "required: the label ends in an aria-hidden * (Field's marker); the native required attribute carries the semantics, so the name never includes the mark.",
      "Use aria-invalid when validation fails.",
      "The textarea is named by its own label text through aria-labelledby, so description, supporting text, and label-aside actions never join the accessible name.",
      "counter: the visible count is aria-hidden; the textarea's aria-describedby names a visually hidden sentence (counterLabel) that always holds the current count, and a polite status repeats that sentence only after typing has rested for a second while the count is in the last tenth of the limit or past it. A field that loads near its limit says nothing until the person types.",
      "Description and the validation message are connected with aria-describedby in that order. The control adds and removes only its own references and preserves Field or consumer references.",
      "Textarea remains vertically resizable unless resizeHandle=none, disabled, read-only, or bare; auto-grow via field-sizing stays on in every mode so content never becomes unreachable.",
      "Bare textareas must sit inside a container that renders the keyboard focus ring (e.g. :has(.textarea:focus-visible) behind the focus-source gate) and keeps the pointer target at least 32px.",
      "Pending text is presentation only: the mirror layer is aria-hidden and the native textarea remains the sole accessible textbox, carrying the pending words while read-only. The host announces what it commits; pending changes are never announced.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
  },
  constraints: [
    "counter is opt-in and drawn by the component (src/capabilities/interaction/character-count.ts): the count and its limit after a slash, after the field at its end, on the line of the supporting message when there is one. Its limit is counterLimit alone; without it, or while the field is read-only, nothing is drawn. It counts grapheme clusters through Intl.Segmenter (code points where that is missing), so an emoji, a flag or a letter with combining marks is one character. counterLimit is advisory: the text may pass it and the counter reads as over; maxLength stays the browser's hard limit, counted in UTF-16 units, and is never the counter's limit. near is the last tenth of the limit, the limit included (status-warning ink); over is past it (status-error ink); the host carries data-counter-state=near|over for the product. The counter never marks the field invalid: validation stays the product's. The numbers carry the state too, so ink is never the only signal.",
    "Enabled textareas paint the Surface field candidate at rest, hover, focus, and validation states (read-only paints state-readonly-background): background-default in Light, one rung (4 L) over the composing rung in Dark. Bare composition stays transparent; disabled retains its semantic background.",
    "The default visible label or label-and-description block sits spacing-14 above the control at size 14/16/18. Label-to-description spacing keeps 10/12/14 and supporting feedback keeps its separate 6/8/10 cadence. Explicit data-gap layouts retain their authored spacing.",
    "Textarea is for multi-line plain text. Rich text and tokenized entry stay separate surfaces.",
    "Invalid is a validation status, not an interaction state.",
    "Content contract: label names the textarea; optional description is help. Blank description renders no node, spacing, or reference. supporting is the validation message after the control while invalid, after the description; outside that state it renders nothing.",
    "Use existing semantic background, foreground, border, focus, disabled, and status tokens.",
    "resizeHandle is an axis: vertical keeps the native corner resize handle; none removes it. Horizontal resize stays off so field-sizing grows only the block axis.",
    "field-sizing: content is a progressive enhancement; browsers without support fall back to the rows attribute and fixed sizing.",
    "rows is a starting-height axis (1 | 2), not a growth limit. Growth comes from field-sizing: content; any growth ceiling belongs to the composing layout.",
    "rows=1 floors at the 32px minimum target size (target-size rule); the rows=2 default floors at --container-64 (≈ two lines plus padding).",
    "Fixed or capped visible height is consumer-set through the --textarea-min-block-size / --textarea-max-block-size custom properties (defaults: the rows floor and none). Set both equal for a fixed N-row field that scrolls; set only the max to cap auto-grow. Set them on the host as custom properties — never override .textarea directly.",
    "Enabled textareas always share the parent surface. bare is composition-only: the composing pattern container also owns padding, focus ring, and minimum target size. bare turns off the resize handle because auto-grow remains the resize affordance.",
    "resizeHandle=none is the sanctioned opt-out: use it in disabled state, bare mode, or where the surrounding product layout owns the field height or provides another resize affordance. Auto-grow remains the fallback affordance in all of them.",
    "The 320px preview width frame is catalog-only documentation, not a Textarea API. The component stays fluid (width: 100%) and the parent container owns the inline size in product layouts.",
    "pending is uncommitted text after the value. The native textarea carries value + pending while pending is set, so growth, scrolling, selection, and the accessible text stay native; the anchored mirror only re-colors that text, foreground-default for the value and foreground-dim3 italic at the body weight for the pending words. Without CSS anchor positioning the native text stays visible and the pending words read as normal text. The shared incremental text motion reveals only changed words and settles instantly under reduced motion.",
  ],
  previewCss:
    "\nn-textarea,\nlabel.textarea-field {\n  /*\n    Preview-only width frame. Do not copy as part of the Textarea API.\n\n    The component stays fluid with width: 100% and follows the parent\n    container in product layouts. The catalog playground centers and\n    shrink-wraps its stage, so without this frame field-sizing: content\n    would let the intrinsic text width drive horizontal jitter while typing.\n    The pin must be a definite length: a percentage (min(100%, ...)) is\n    cyclic inside the shrink-wrapped stage and collapses back to content\n    width. max-inline-size keeps it responsive on narrow viewports.\n  */\n  inline-size: var(--container-320);\n  max-inline-size: var(--container-full);\n}\n\n/*\n  Preview-only bare host. Bare is composition-only: the composing container\n  owns surface, padding, and the keyboard focus ring (focus-source rule), so\n  the demo wraps bare in a minimal such container instead of showing it raw.\n  Mirrors the Composer pattern container; not a Textarea API.\n*/\n.textarea-bare-host {\n  display: grid;\n  inline-size: var(--container-320);\n  max-inline-size: var(--container-full);\n  padding: var(--spacing-12);\n  border: var(--border-width-1) solid var(--border-a20);\n  border-radius: var(--border-radius-16);\n  background: var(--background-default);\n  transition: border-color var(--emphasis-500);\n}\n\n.textarea-bare-host > n-textarea,\n.textarea-bare-host > label.textarea-field {\n  inline-size: var(--container-full);\n}\n\n.textarea-bare-host:focus-within {\n  border-color: var(--border-a60);\n}\n\n:where(html[data-focus-source=\"pointer\"]) .textarea-bare-host:focus-within {\n  border-color: var(--border-a40);\n}\n\n:where(html:not([data-focus-source=\"pointer\"])) .textarea-bare-host:has(.textarea:focus-visible) {\n  outline: var(--focus-ring-width) var(--focus-ring-style) var(--focus-ring-color);\n  outline-offset: var(--focus-ring-offset-2);\n}\n",
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Textarea",
      props: { label: "Message", placeholder: "Type your message here." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Message</span><textarea class=\"textarea\" data-rows=\"2\" placeholder=\"Type your message here.\" rows=\"2\"></textarea></label>",
      webComponentHtml: "<n-textarea label=\"Message\" placeholder=\"Type your message here.\"></n-textarea>",
    },
    {
      id: "with-value",
      title: "With value",
      group: "Textarea",
      props: { label: "Bio", value: "Design systems should make the right thing easy." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Bio</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\">Design systems should make the right thing easy.</textarea></label>",
      webComponentHtml: "<n-textarea label=\"Bio\" value=\"Design systems should make the right thing easy.\"></n-textarea>",
    },
    {
      id: "description",
      title: "Label and description",
      previewLabel: "description",
      group: "Textarea",
      props: { label: "About you", description: "Shown on your public profile." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\" id=\"textarea-description-label\">About you</span><span class=\"textarea-description\" id=\"textarea-description-description\">Shown on your public profile.</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" aria-labelledby=\"textarea-description-label\" aria-describedby=\"textarea-description-description\"></textarea></label>",
      webComponentHtml: "<n-textarea label=\"About you\" description=\"Shown on your public profile.\"></n-textarea>",
    },
    {
      id: "rows-1",
      title: "Rows 1",
      previewLabel: "rows=1",
      group: "Rows",
      props: { label: "Quick reply", rows: "1", placeholder: "Reply…" },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Quick reply</span><textarea class=\"textarea\" data-rows=\"1\" rows=\"1\" placeholder=\"Reply…\"></textarea></label>",
      webComponentHtml: "<n-textarea label=\"Quick reply\" rows=\"1\" placeholder=\"Reply…\"></n-textarea>",
    },
    {
      id: "rows-2",
      title: "Rows 2",
      previewLabel: "*rows=2",
      group: "Rows",
      props: { label: "Message", rows: "2", placeholder: "Type your message here." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Message</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" placeholder=\"Type your message here.\"></textarea></label>",
      webComponentHtml: "<n-textarea label=\"Message\" rows=\"2\" placeholder=\"Type your message here.\"></n-textarea>",
    },
    {
      id: "counter",
      title: "Character counter",
      previewLabel: "counter counter-limit=60",
      group: "Counter",
      previewCustomElement: true,
      props: { counter: "true", counterLimit: "60", label: "Post" },
      html: "<label class=\"textarea-field\" for=\"textarea-counter\" data-counter><span class=\"textarea-label\" id=\"textarea-counter-label\">Post</span><span class=\"textarea-description\" id=\"textarea-counter-description\">The channel takes 60 characters. A draft may run over.</span><textarea class=\"textarea\" id=\"textarea-counter\" rows=\"2\" data-rows=\"2\" aria-labelledby=\"textarea-counter-label\" aria-describedby=\"textarea-counter-description textarea-counter-count\">Shipping the color tokens guide today. Read it here 🎉</textarea><span class=\"textarea-counter\"><span class=\"textarea-counter__count\" aria-hidden=\"true\">53/60</span><span class=\"textarea-counter__label\" id=\"textarea-counter-count\">53 of 60 characters</span><span class=\"textarea-counter__status\" role=\"status\" aria-live=\"polite\"></span></span></label>",
      webComponentHtml: "<n-textarea label=\"Post\" description=\"The channel takes 60 characters. A draft may run over.\" counter counter-limit=\"60\" value=\"Shipping the color tokens guide today. Read it here 🎉\"></n-textarea>",
    },
    {
      id: "label-aside",
      title: "Label aside",
      previewLabel: "slot=label-aside",
      group: "Textarea",
      props: { label: "Notes", placeholder: "Jot something down…" },
      html: "<label class=\"textarea-field\"><div class=\"textarea-label-row\"><span class=\"textarea-label\" id=\"textarea-label-aside-label\">Notes</span><n-button surface=\"transparent\" size=\"14\"><span class=\"button__label\">Formatting help</span></n-button></div><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" placeholder=\"Jot something down…\" aria-labelledby=\"textarea-label-aside-label\"></textarea></label>",
      webComponentHtml: "<n-textarea label=\"Notes\" placeholder=\"Jot something down…\"><n-button slot=\"label-aside\" surface=\"transparent\" size=\"14\"><span class=\"button__label\">Formatting help</span></n-button></n-textarea>",
    },
    {
      id: "fixed-height",
      title: "Fixed height",
      previewLabel: "--textarea-min/max-block-size",
      group: "Height",
      props: { label: "Notes", value: "A fixed-height notes field: --textarea-min-block-size and --textarea-max-block-size are pinned to the same value, so the field stays one height and scrolls past it instead of auto-growing." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Notes</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" style=\"--textarea-min-block-size: var(--container-160); --textarea-max-block-size: var(--container-160)\">A fixed-height notes field: --textarea-min-block-size and --textarea-max-block-size are pinned to the same value, so the field stays one height and scrolls past it instead of auto-growing.</textarea></label>",
      webComponentHtml: "<n-textarea label=\"Notes\" style=\"--textarea-min-block-size: var(--container-160); --textarea-max-block-size: var(--container-160)\" value=\"A fixed-height notes field: --textarea-min-block-size and --textarea-max-block-size are pinned to the same value, so the field stays one height and scrolls past it instead of auto-growing.\"></n-textarea>",
    },
    {
      id: "resize-handle-vertical",
      title: "Resize handle vertical",
      previewLabel: "*resize-handle=vertical",
      group: "Resize handle",
      props: { label: "Notes", resizeHandle: "vertical", value: "Drag the corner handle to grow this field." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Notes</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\">Drag the corner handle to grow this field.</textarea></label>",
      webComponentHtml: "<n-textarea label=\"Notes\" resize-handle=\"vertical\" value=\"Drag the corner handle to grow this field.\"></n-textarea>",
    },
    {
      id: "resize-handle-none",
      title: "Resize handle none",
      previewLabel: "resize-handle=none",
      group: "Resize handle",
      props: { label: "Notes", resizeHandle: "none", value: "No resize handle; auto-grow still fits the content." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Notes</span><textarea class=\"textarea\" data-rows=\"2\" data-resize-handle=\"none\" rows=\"2\">No resize handle; auto-grow still fits the content.</textarea></label>",
      webComponentHtml: "<n-textarea label=\"Notes\" resize-handle=\"none\" value=\"No resize handle; auto-grow still fits the content.\"></n-textarea>",
    },
    {
      id: "bare",
      title: "Bare",
      previewLabel: "bare=true",
      group: "Bare",
      props: { label: "Prompt", showLabel: "false", bare: "true", rows: "1", placeholder: "Message nanaOS…" },
      html: "<div class=\"textarea-bare-host\"><label class=\"textarea-field\" data-label-hidden><span class=\"textarea-label textarea-label--visually-hidden\">Prompt</span><textarea class=\"textarea\" data-bare data-rows=\"1\" rows=\"1\" placeholder=\"Message nanaOS…\"></textarea></label></div>",
      webComponentHtml: "<div class=\"textarea-bare-host\"><n-textarea label=\"Prompt\" show-label=\"false\" bare rows=\"1\" placeholder=\"Message nanaOS…\"></n-textarea></div>",
    },
    {
      id: "invalid",
      title: "Invalid",
      previewLabel: "status=invalid",
      group: "Status",
      props: { label: "Reason", invalid: "true", supporting: "Reason is required." },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\" id=\"textarea-invalid-label\">Reason</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" aria-invalid=\"true\" data-invalid aria-labelledby=\"textarea-invalid-label\" aria-describedby=\"textarea-invalid-example\"></textarea><span class=\"textarea-supporting\" id=\"textarea-invalid-example\" role=\"alert\">Reason is required.</span></label>",
      webComponentHtml: "<n-textarea label=\"Reason\" invalid supporting=\"Reason is required.\"></n-textarea>",
    },
    {
      id: "disabled",
      title: "Disabled",
      previewLabel: "state=disabled",
      group: "State",
      props: { label: "Archived note", value: "Locked by policy.", disabled: "true" },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Archived note</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" disabled data-disabled>Locked by policy.</textarea></label>",
      webComponentHtml: "<n-textarea label=\"Archived note\" value=\"Locked by policy.\" disabled></n-textarea>",
    },
    {
      id: "pending",
      title: "Pending text",
      previewLabel: "pending",
      group: "Pending",
      props: { label: "Message", value: "Let me check the calendar", pending: " and get back to you this afternoon" },
      html: "<label class=\"textarea-field\"><span class=\"textarea-label\">Message</span><textarea class=\"textarea\" data-rows=\"2\" rows=\"2\" readonly data-pending>Let me check the calendar and get back to you this afternoon</textarea><span class=\"textarea-mirror\" aria-hidden=\"true\"><span class=\"textarea-mirror__text\">Let me check the calendar<span class=\"textarea-pending\"> and get back to you this afternoon</span></span></span></label>",
      webComponentHtml: "<n-textarea label=\"Message\" value=\"Let me check the calendar\" pending=\" and get back to you this afternoon\"></n-textarea>",
    },
    {
      id: "focus-label-owners", title: "Focus follows the input · click or Tab", group: "Interaction", props: {}, previewCustomElement: true,
      html: '<div class="field-group"><n-textarea label="Message" placeholder="Click or Tab here"></n-textarea><n-field label="Additional notes"><n-textarea label="" show-label="false" placeholder="Then move here"></n-textarea></n-field></div>',
      webComponentHtml: '<div class="field-group"><n-textarea label="Message" placeholder="Click or Tab here"></n-textarea><n-field label="Additional notes"><n-textarea label="" show-label="false" placeholder="Then move here"></n-textarea></n-field></div>',
    },
  ],
});

let textareaIdCounter = 0;

export class NTextarea extends NanaosElement {
  static readonly tag = "n-textarea";

  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: "14" | "16" | "18";

  @property() label = "Label";
  @property({ type: Boolean, attribute: "show-label" }) showLabel = true;
  @property() description = "";
  @property() supporting = "";
  @property() placeholder = "";
  @property() value = "";
  // Uncommitted text after the value. Mutable so commitPending
  // can fold it into the value from inside the control.
  @property()
  get pending(): string {
    return this.pendingText;
  }
  set pending(next: string) {
    const previous = this.pendingText;
    this.pendingText = next;
    if (next !== previous) this.pendingChanged();
  }
  @property() name = "";
  @property({ type: Boolean }) required = false;
  @property({ type: Boolean, attribute: "read-only" }) readOnly = false;
  @property({ type: Number, attribute: "maxlength" }) maxLength = 0;
  @property({ type: Boolean, reflect: true }) counter = false;
  @property({ type: Number, attribute: "counter-limit" }) counterLimit = 0;
  @property({ attribute: "counter-label" }) counterLabel = "{count} of {limit} characters";
  @property({ reflect: true }) rows = "2";
  @property({ reflect: true, attribute: "resize-handle" }) resizeHandle = "vertical";
  @property({ type: Boolean, reflect: true }) bare = false;
  @property({ attribute: "textarea-id" }) textareaId = "";
  @property({ type: Boolean, reflect: true }) invalid = false;
  @property({ type: Boolean, reflect: true }) disabled = false;

  private pendingText = "";
  private fallbackId = `n-textarea-${++textareaIdCounter}`;
  // Slotted label content — see NInput for the rationale (rich node label via
  // [slot="label"]; inline control beside the label via [slot="label-aside"],
  // kept out of the accessible name through aria-labelledby).
  private hasLabelSlot = false;
  private hasLabelAside = false;
  private textareaElement: HTMLTextAreaElement | null = null;
  private ariaReferences = new OwnedAriaReferences();
  private renderedReferences: AriaReferenceMap = {};
  private mirrorElement: HTMLElement | null = null;
  private mirrorTarget: HTMLElement | null = null;
  private textMotion?: ReturnType<typeof createIncrementalTextMotion>;
  private scrollTarget: HTMLTextAreaElement | null = null;
  // The committed native value while pending text is shown after it.
  private committed = "";
  private appliedPending = "";
  // The value the field was rendered with: a native form reset returns to it.
  private initialValue = "";
  private nativeForm: HTMLFormElement | null = null;
  // counter: characters in the native text (the value and any pending words),
  // and what the polite status last said. The status speaks only after the
  // person has typed, so a field that loads near its limit stays quiet.
  @state() private characterCount = 0;
  @state() private counterAnnouncement = "";
  private counterTouched = false;
  private counterAnnouncer = createCharacterCounterAnnouncer((text) => {
    this.counterAnnouncement = text;
  });

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      this.hasLabelSlot = Boolean(this.host.querySelector('[slot="label"]'));
      this.hasLabelAside = Boolean(this.host.querySelector('[slot="label-aside"]'));
      this.initialValue = this.value;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.ariaReferences.sync(this.textareaElement, this.renderedReferences);
    this.syncPending();
    this.syncCounter();
    const form = this.textareaElement?.form || null;
    if (form !== this.nativeForm) {
      this.nativeForm?.removeEventListener("reset", this.handleFormReset);
      this.nativeForm = form;
      this.nativeForm?.addEventListener("reset", this.handleFormReset);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.scrollTarget?.removeEventListener("scroll", this.syncMirrorScroll);
    this.scrollTarget = null;
    this.textMotion?.release();
    this.textMotion = undefined;
    this.mirrorTarget = null;
    this.nativeForm?.removeEventListener("reset", this.handleFormReset);
    this.nativeForm = null;
    this.counterAnnouncer.release();
  }

  // counter: the native text is the one text (typing, a new value, pending
  // words, a form reset), so the count is read from it after every render and
  // on every native input.
  private syncCounter(): void {
    const limit = characterLimit(this.counterLimit);
    // A counter needs a limit and a field that can be typed in: without a
    // limit, or read-only, it draws nothing and stays quiet.
    if (!this.counter || limit <= 0 || this.readOnly) {
      this.syncHostAttributes({ "data-counter-state": undefined });
      this.counterAnnouncer.update("under", "");
      return;
    }
    const count = countCharacters(this.textareaElement?.value ?? "");
    if (count !== this.characterCount) this.characterCount = count;
    const state = characterCounterState(count, limit);
    this.syncHostAttributes({ "data-counter-state": state === "under" ? undefined : state });
    if (this.counterTouched) this.counterAnnouncer.update(state, characterCounterLabel(this.counterLabel, count, limit, this.counterLanguage()));
  }

  private counterLanguage(): string | undefined {
    return this.host.closest("[lang]")?.getAttribute("lang") || undefined;
  }

  private handleCounterInput = (): void => {
    if (!this.counter) return;
    this.counterTouched = true;
    this.syncCounter();
  };

  // A stable ref callback: Lit calls it again only when the textarea element changes.
  private textareaRef = (element?: Element): void => {
    const textarea = element as HTMLTextAreaElement | undefined;
    if (textarea && textarea !== this.textareaElement) textarea.defaultValue = this.initialValue;
    this.textareaElement = textarea ?? null;
  };

  // After the native reset, unless a listener cancelled it: the textarea holds
  // its default again, so the host value and any pending text follow it.
  private handleFormReset = (event: Event): void => {
    setTimeout(() => {
      if (event.defaultPrevented || !this.host.isConnected) return;
      const native = this.textareaElement;
      if (!native) return;
      // The reset value is the committed text before pending clears: clearing
      // pending re-syncs the native text from committed at once.
      this.committed = native.value;
      this.appliedPending = "";
      this.pending = "";
      this.value = native.value;
      this.syncCounter();
    }, 0);
  };

  // The native text follows a pending change at once, before the next render,
  // so a host reading or committing right after setting it sees one text.
  pendingChanged(): void {
    this.syncPending();
  }

  /** Fold the pending text into the value and clear it. Resolves the native value. */
  async commitPending(): Promise<string> {
    this.syncPending();
    const native = this.textareaElement;
    if (this.pending) {
      this.committed = `${this.committed}${this.pending}`;
      this.appliedPending = "";
      this.pending = "";
      if (native) native.value = this.committed;
    }
    return native?.value ?? this.committed;
  }

  // Pending text keeps the native textarea as the one text: it carries
  // value + pending so growth, scrolling, selection, and the accessible text
  // stay native, and the anchored mirror only re-colors it. The mirror text
  // follows the native scroll offset by translation rather than by scrolling
  // the mirror, because a textarea and a block count their bottom padding
  // differently in scrollHeight. Runtime geometry only; no replacement spacing
  // or typography is written here.
  private syncPending(): void {
    const native = this.textareaElement;
    if (!native) return;
    if (this.scrollTarget !== native) {
      this.scrollTarget?.removeEventListener("scroll", this.syncMirrorScroll);
      this.scrollTarget = native;
      native.addEventListener("scroll", this.syncMirrorScroll, { passive: true });
    }
    const pending = this.pending || "";
    if (pending !== this.appliedPending) {
      if (!this.appliedPending) this.committed = native.value;
      const line = Number.parseFloat(getComputedStyle(native).lineHeight) || 0;
      const following = native.scrollHeight - native.clientHeight - native.scrollTop <= line;
      native.value = pending ? `${this.committed}${pending}` : this.committed;
      if (pending && following) native.scrollTop = native.scrollHeight;
      this.appliedPending = pending;
    }
    const mirror = this.mirrorElement?.isConnected ? this.mirrorElement : null;
    const fresh = mirror !== this.mirrorTarget;
    if (fresh) {
      this.textMotion?.release();
      this.mirrorTarget = mirror;
      this.textMotion = mirror ? createIncrementalTextMotion(mirror) : undefined;
    }
    if (!mirror) return;
    // The committed text appears at once; only later pending words animate in.
    this.textMotion?.update([{ text: this.committed }, { text: pending, className: "textarea-pending" }], { animate: !fresh });
    this.syncMirrorScroll();
  }

  private syncMirrorScroll = (): void => {
    const native = this.textareaElement;
    const mirror = this.mirrorElement;
    if (!native || !mirror) return;
    const translate = native.scrollTop ? `0 ${-native.scrollTop}px` : "";
    if (mirror.style.translate !== translate) mirror.style.translate = translate;
  };

  private rowsValue(): "1" | "2" {
    return this.rows === "1" ? "1" : "2";
  }

  private resizeHandleValue(): "vertical" | "none" {
    return this.resizeHandle === "none" ? "none" : "vertical";
  }

  render() {
    const id = this.textareaId || this.fallbackId;
    const supportingId = `${id}-supporting`;
    const descriptionId = `${id}-description`;
    const labelId = `${id}-label`;
    // Content contract: description is the help, before the control.
    // supporting is the validation message after it while invalid.
    const description = contentText(this.description);
    const supporting = contentText(this.supporting);
    const hasSupporting = Boolean(supporting) && this.invalid;
    const labelClasses = ["textarea-label"];
    if (!this.showLabel) labelClasses.push("textarea-label--visually-hidden");
    // The <label> wrapper also contains help and label-aside actions. Name the
    // textarea by its label text only and keep other owners' references.
    // counter: drawn only against a limit (counterLimit, else maxLength). The
    // visible count is decoration for assistive technology, which reads the
    // sentence instead (the field's description) and hears the polite status
    // near or past the limit.
    const counterId = `${id}-counter`;
    const limit = characterLimit(this.counterLimit);
    const hasCounter = this.counter && limit > 0 && !this.readOnly;
    const counterState = hasCounter ? characterCounterState(this.characterCount, limit) : "under";
    const counterLanguage = hasCounter ? this.counterLanguage() : undefined;
    this.renderedReferences = {
      "aria-labelledby": [labelId],
      "aria-describedby": [description && descriptionId, hasSupporting && supportingId, hasCounter && counterId],
    };
    const counter = hasCounter
      ? html`<span class="textarea-counter" data-counter-state=${ifDefined(counterState === "under" ? undefined : counterState)}><span class="textarea-counter__count" aria-hidden="true">${characterCounterText(this.characterCount, limit, counterLanguage)}</span><span class="textarea-counter__label" id=${counterId}>${characterCounterLabel(this.counterLabel, this.characterCount, limit, counterLanguage)}</span><span class="textarea-counter__status" role="status" aria-live="polite">${this.counterAnnouncement}</span></span>`
      : nothing;

    const labelText = html`<span class=${labelClasses.join(" ")} id=${labelId}>${this.hasLabelSlot ? this.slotted("label") : this.label}${this.required ? html`<span class="textarea-required" aria-hidden="true">*</span>` : nothing}</span>`;
    const labelNode = this.hasLabelAside
      ? html`<div class="textarea-label-row">${labelText}${this.slotted("label-aside")}</div>`
      : labelText;
    // `required` is a real boolean DOM property on <textarea>; it is present
    // only while true. Pending words are not editable until they are
    // committed or cleared.
    const control = html`<textarea class="textarea" id=${id} rows=${this.rowsValue()} data-rows=${this.rowsValue()} data-resize-handle=${ifDefined(this.resizeHandleValue() === "none" ? "none" : undefined)} data-bare=${ifDefined(this.bare ? "" : undefined)} placeholder=${this.placeholder} .value=${this.value} ?disabled=${this.disabled} name=${ifDefined(this.name || undefined)} ?required=${this.required} ?readonly=${this.readOnly || Boolean(this.pending)} data-readonly=${ifDefined(this.readOnly ? "" : undefined)} maxlength=${ifDefined(this.maxLength || undefined)} data-invalid=${ifDefined(this.invalid ? "" : undefined)} data-disabled=${ifDefined(this.disabled ? "" : undefined)} data-pending=${ifDefined(this.pending ? "" : undefined)} aria-invalid=${ifDefined(this.invalid ? "true" : undefined)} ${ref(this.textareaRef)} @input=${this.handleCounterInput}></textarea>`;
    const mirror = this.pending
      ? html`<span class="textarea-mirror" aria-hidden="true" data-bare=${ifDefined(this.bare ? "" : undefined)}><span class="textarea-mirror__text" ${ref((element) => {
        this.mirrorElement = (element as HTMLElement | undefined) ?? null;
      })}></span></span>`
      : nothing;

    // The default slot is read on every render, placed or not: the authored
    // message shows only while invalid and the supporting text is blank.
    const authoredMessage = this.slotted();
    // An omitted size writes no marker: the field reads --size-context, else 16.
    const size = this.size == null ? undefined : this.size === "14" || this.size === "18" ? this.size : "16";
    return html`<label class="textarea-field" data-size=${ifDefined(size)} for=${id} data-label-hidden=${ifDefined(this.showLabel ? undefined : "")} data-counter=${ifDefined(hasCounter ? "" : undefined)}>${labelNode}${description ? html`<span class="textarea-description" id=${descriptionId}>${description}</span>` : nothing}${control}${mirror}${hasSupporting ? html`<span class="textarea-supporting" id=${supportingId} role=${ifDefined(this.invalid ? "alert" : undefined)}>${supporting}</span>` : this.invalid ? authoredMessage : nothing}${counter}</label>`;
  }
}
