import { html, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';
import { NanaosElement } from '../../capabilities/element/nanaos-element';
import { defineRecipe } from '../../capabilities/recipe';
import { createPromptInputEditor, normalizePromptParts, type PromptInputElement, type PromptPart, type PromptReference } from './prompt-input-editor';

const promptInputRecipe = defineRecipe({
  name: 'Prompt Input',
  slug: 'prompt-input',
  tag: 'n-prompt-input',
  reconciliation: { signals: ['prompt-input', 'prompt-editor', 'inline-reference', 'tokenized-input'] },
  description: 'Multiline prompt entry with real inline references and plain-text editing.',
  version: '1.0.0',
  source: 'src/components/prompt-input/prompt-input.recipe.ts',
  previewCustomElement: false,
  summary: 'A prompt document mixes editable text with atomic skill, app, plugin, and command references. Icons and semantic link ink distinguish selected references at their actual place in the sentence. Composer supplies discovery and request handling; this control owns editing, selection, clipboard, undo, and pending speech words.',
  props: [
    { name: 'size', type: ['14', '16', '18'], default: '16', description: 'Base body text size and field spacing.' },
    { name: 'label', type: 'string', default: 'Message', description: 'Accessible and optionally visible label.' },
    { name: 'showLabel', type: 'boolean', default: true, description: 'False keeps the label visually hidden and accessible.' },
    { name: 'placeholder', type: 'string', default: '', description: 'Hint shown only while the document is empty.' },
    { name: 'value', type: 'string', default: '', description: 'Plain-text representation of the document. Selected references display and serialize as their label only; @ and / are consumed on selection and remain only in reference metadata. A different value replaces the document with ordinary text; assigning the current value preserves reference identity.' },
    { name: 'parts', type: 'ReadonlyArray<{ type: "text"; text: string } | { type: "reference"; id: string; kind: "skill" | "app" | "plugin" | "command"; label: string; trigger: "@" | "/"; icon?: string; value?: string }> | string', default: [], playgroundControl: false, description: 'Ordered prompt document, supplied as an array property or JSON attribute. Reference identity and position survive document restoration; ordinary text is never parsed into a reference.' },
    { name: 'bare', type: 'boolean', default: false, description: 'Composition mode: the parent owns padding, boundary, focus ring, and minimum target.' },
    { name: 'readOnly', type: 'boolean', default: false, description: 'Keeps the document readable, selectable, and copyable while preventing edits.' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Prevents editing and removes the editor from sequential focus.' },
    { name: 'pending', type: 'string', default: '', description: 'Uncommitted words after the document. Pending text is read-only; clearing it restores the document, and commitPending() appends it while retaining references.' },
  ],
  variants: { size: ['14', '16', '18'] },
  defaults: { size: '16', label: 'Message', showLabel: 'true', placeholder: 'Type a message', value: '', bare: 'false', readOnly: 'false', disabled: 'false', pending: '' },
  slots: [],
  tokens: {},
  states: ['default', 'hover', 'focus-visible', 'disabled', 'read-only', 'pending'],
  sizeRelations: {
    axis: 'size', anchor: 'textTypography',
    relations: {
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "The default rectangular editor follows size 14/16/18 with radii 6/8/8. Bare composition stays at zero.",
      },
      textTypography: { kind: 'typography-style', family: 'body', progression: 'strict', values: { '14': 'body-14-style', '16': 'body-16-style', '18': 'body-18-style' } },
      contentGap: { kind: 'semantic-token', family: 'spacing', progression: 'strict', values: { '14': '--spacing-6', '16': '--spacing-8', '18': '--spacing-10' } },
    },
    invariants: { activationTarget: '--target-size-32' },
  },
  capabilities: {
    interaction: { nativeControl: 'contenteditable', focus: ['focus', 'focus-visible'], roles: ['textbox'], stateSync: ['aria-multiline', 'aria-readonly', 'aria-disabled', 'data-empty'], runtime: 'src/components/prompt-input/prompt-input-editor.ts' },
  },
  accessibility: {
    ariaRequirements: [
      'The stable contenteditable node has role=textbox, aria-multiline=true, and a visible or visually hidden label.',
      'References are atomic non-editable text spans. Their Material Symbols icons are decorative; their accessible names include kind and label.',
      'The document remains selectable and copyable while readOnly or pending. Disabled removes it from sequential focus.',
      'Bare composition requires the parent to provide the visible keyboard focus ring and minimum target.',
      'Paste accepts plain text only. Copy emits readable label-only text, never hidden application identifiers or executable markup.',
    ],
    minTargetSize: '{target-size.semantic.32}', requiresFocusVisible: true,
  },
  constraints: [
    'Prompt Input is the tokenized entry surface; Textarea remains native multiline plain text.',
    'The component never connects apps, grants permissions, runs commands, or resolves skill identifiers. The host owns discovery and execution.',
    'Each reference is stored at its document position. Text which happens to match a reference label remains ordinary text.',
    'Backspace and Delete remove references atomically. Undo and redo restore the document and reference identities together.',
    'The component owns its editable DOM. Consumers use value, parts, getInput(), insertReference(), and getParts(); never rewrite its innerHTML.',
    'Reference icons use the shared Material Symbols registry and semantic action-primary ink; no per-provider colors or new tokens are introduced.',
    'Use --prompt-input-min-block-size and --prompt-input-max-block-size for a composing layout height floor and ceiling.',
  ],
  previewCss: 'n-prompt-input, .prompt-input-field { inline-size: var(--container-320); max-inline-size: var(--container-full); }',
  examples: [
    { id: 'default', group: 'Prompt', title: 'Prompt', default: true, props: { label: 'Message', placeholder: 'Type a message' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label" id="prompt-label">Message</span><div class="prompt-input" role="textbox" aria-multiline="true" aria-labelledby="prompt-label" contenteditable="true" data-empty data-placeholder="Type a message"></div></div>', webComponentHtml: '<n-prompt-input label="Message" placeholder="Type a message"></n-prompt-input>' },
    { id: 'size-14', group: 'Prompt', title: 'size="14"', props: { size: '14', value: 'A compact prompt.' }, html: '<div class="prompt-input-field" data-size="14"><span class="prompt-input-label">Message</span><div class="prompt-input" role="textbox" aria-label="Message" aria-multiline="true" contenteditable="true">A compact prompt.</div></div>', webComponentHtml: '<n-prompt-input size="14" value="A compact prompt."></n-prompt-input>' },
    { id: 'size-18', group: 'Prompt', title: 'size="18"', props: { size: '18', value: 'A comfortable prompt.' }, html: '<div class="prompt-input-field" data-size="18"><span class="prompt-input-label">Message</span><div class="prompt-input" role="textbox" aria-label="Message" aria-multiline="true" contenteditable="true">A comfortable prompt.</div></div>', webComponentHtml: '<n-prompt-input size="18" value="A comfortable prompt."></n-prompt-input>' },
    { id: 'references', group: 'Prompt', title: 'Inline references', props: { parts: '[{"type":"text","text":"Review "},{"type":"reference","id":"audit","kind":"skill","label":"Audit","trigger":"/"},{"type":"text","text":" using "},{"type":"reference","id":"notion","kind":"app","label":"Notion","trigger":"@"}]' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label">Message</span><div class="prompt-input" data-prompt-parts="[{&quot;type&quot;:&quot;text&quot;,&quot;text&quot;:&quot;Review &quot;},{&quot;type&quot;:&quot;reference&quot;,&quot;id&quot;:&quot;audit&quot;,&quot;kind&quot;:&quot;skill&quot;,&quot;label&quot;:&quot;Audit&quot;,&quot;trigger&quot;:&quot;/&quot;},{&quot;type&quot;:&quot;text&quot;,&quot;text&quot;:&quot; using &quot;},{&quot;type&quot;:&quot;reference&quot;,&quot;id&quot;:&quot;notion&quot;,&quot;kind&quot;:&quot;app&quot;,&quot;label&quot;:&quot;Notion&quot;,&quot;trigger&quot;:&quot;@&quot;}]" role="textbox" aria-label="Message" aria-multiline="true" contenteditable="true">Review <span class="prompt-input__reference" contenteditable="false"><span class="prompt-input__reference-icon icon icon--symbol" aria-hidden="true">shape_line</span><span>Audit</span></span> using <span class="prompt-input__reference" contenteditable="false"><span class="prompt-input__reference-icon icon icon--symbol" aria-hidden="true">apps</span><span>Notion</span></span></div></div>', webComponentHtml: '<n-prompt-input parts=\'[{"type":"text","text":"Review "},{"type":"reference","id":"audit","kind":"skill","label":"Audit","trigger":"/"},{"type":"text","text":" using "},{"type":"reference","id":"notion","kind":"app","label":"Notion","trigger":"@"}]\'></n-prompt-input>' },
    { id: 'bare', group: 'Prompt', title: 'bare', props: { bare: 'true', value: 'The Composer owns this boundary.' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label">Message</span><div class="prompt-input" data-bare role="textbox" aria-label="Message" aria-multiline="true" contenteditable="true">The Composer owns this boundary.</div></div>', webComponentHtml: '<n-prompt-input bare value="The Composer owns this boundary."></n-prompt-input>' },
    { id: 'read-only', group: 'Prompt', title: 'readOnly', props: { readOnly: 'true', value: 'A preserved draft.' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label">Message</span><div class="prompt-input" role="textbox" aria-label="Message" aria-multiline="true" aria-readonly="true" tabindex="0">A preserved draft.</div></div>', webComponentHtml: '<n-prompt-input read-only value="A preserved draft."></n-prompt-input>' },
    { id: 'disabled', group: 'Prompt', title: 'disabled', props: { disabled: 'true', value: 'Editing is unavailable.' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label">Message</span><div class="prompt-input" data-disabled role="textbox" aria-label="Message" aria-multiline="true" aria-disabled="true">Editing is unavailable.</div></div>', webComponentHtml: '<n-prompt-input disabled value="Editing is unavailable."></n-prompt-input>' },
    { id: 'pending', group: 'Prompt', title: 'pending', props: { value: 'Review this', pending: ' with the design team' }, html: '<div class="prompt-input-field" data-size="16"><span class="prompt-input-label">Message</span><div class="prompt-input" role="textbox" aria-label="Message" aria-multiline="true" aria-readonly="true" tabindex="0">Review this<span class="prompt-input__pending"> with the design team</span></div></div>', webComponentHtml: '<n-prompt-input value="Review this" pending=" with the design team"></n-prompt-input>' },
  ],
});

let promptInputCount = 0;

export class NPromptInput extends NanaosElement {
  static readonly tag = 'n-prompt-input';

  @property({ reflect: true }) size: '14' | '16' | '18' = '16';
  @property() label = 'Message';
  @property({ type: Boolean, attribute: 'show-label' }) showLabel = true;
  @property() placeholder = '';
  @property() value = '';
  @property() parts: readonly PromptPart[] | string = [];
  @property({ type: Boolean, reflect: true }) bare = false;
  @property({ type: Boolean, attribute: 'read-only' }) readOnly = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property() pending = '';
  private promptId = `n-prompt-input-${++promptInputCount}`;
  private editable?: HTMLDivElement;
  private editor?: ReturnType<typeof createPromptInputEditor>;
  /** Last document the editor published; watchers skip props that only echo it. */
  private editorState?: { parts: readonly PromptPart[] | string; value: string };

  protected override firstUpdated(_changed: PropertyValues<this>): void { this.ensureEditor(); }
  protected override updated(changed: PropertyValues<this>): void { super.updated(changed); this.ensureEditor(); this.syncAvailability(); }
  override disconnectedCallback(): void { super.disconnectedCallback(); this.editor?.destroy(); this.editor = undefined; }
  override connectedCallback(): void { super.connectedCallback(); if (this.editable) this.ensureEditor(); }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) return;
    if (changed.has('value') && this.value !== this.editorState?.value) this.valueChanged(this.value);
    if (changed.has('parts') && this.parts !== this.editorState?.parts) this.partsChanged(this.parts);
    if (changed.has('pending')) this.pendingChanged(this.pending);
    if (changed.has('readOnly') || changed.has('disabled')) this.availabilityChanged();
  }

  private ensureEditor(): void {
    if (this.editor || !this.editable) return;
    const parts = normalizePromptParts(this.parts);
    this.editor = createPromptInputEditor(this.editable, {
      value: this.value, parts: parts.length ? parts : undefined,
      onChange: (next, value) => {
        this.editorState = { parts: next, value }; this.parts = next; this.value = value;
      },
    });
    this.editor.setPending(this.pending);
    this.syncAvailability();
  }
  private syncAvailability(): void {
    if (!this.editor) return;
    this.editor.input.readOnly = this.readOnly || Boolean(this.pending);
    this.editor.input.disabled = this.disabled;
  }
  private valueChanged(value: string): void { if (this.editor) this.editor.input.value = value; }
  private partsChanged(parts: readonly PromptPart[] | string): void { this.editor?.setParts(parts); }
  private pendingChanged(pending: string): void { this.editor?.setPending(pending); this.syncAvailability(); }
  private availabilityChanged(): void { this.syncAvailability(); }

  /** Stable editable facade for composing patterns; all offsets use serialized plain text. */
  async getInput(): Promise<PromptInputElement> { this.ensureEditor(); return this.editor!.input; }
  /** Return a defensive copy of the ordered document, including reference identity. */
  async getParts(): Promise<PromptPart[]> { this.ensureEditor(); return this.editor!.getParts(); }
  /** Replace a serialized range with one real reference; selection follows it. */
  async insertReference(item: Omit<PromptReference, 'type'> | PromptReference, start?: number, end?: number): Promise<void> { this.ensureEditor(); this.editor!.input.insertReference(item, start, end); }
  /** Commit pending words without replacing existing references. */
  async commitPending(): Promise<string> { this.ensureEditor(); const value = this.editor!.commitPending(); this.pending = ''; this.syncAvailability(); return value; }

  render() {
    return html`<div class="prompt-input-field" data-size=${this.size}><span id=${`${this.promptId}-label`} class=${`prompt-input-label${this.showLabel ? '' : ' prompt-input-label--visually-hidden'}`}>${this.label}</span><div id=${this.promptId} class="prompt-input" data-prompt-input="" role="textbox" aria-multiline="true" aria-labelledby=${`${this.promptId}-label`} data-placeholder=${this.placeholder} aria-placeholder=${ifDefined(this.placeholder || undefined)} data-bare=${ifDefined(this.bare ? '' : undefined)} data-disabled=${ifDefined(this.disabled ? '' : undefined)} data-pending=${ifDefined(this.pending ? '' : undefined)} spellcheck="true" ${ref((element?: Element) => { this.editable = element as HTMLDivElement | undefined; })}></div></div>`;
  }
}
