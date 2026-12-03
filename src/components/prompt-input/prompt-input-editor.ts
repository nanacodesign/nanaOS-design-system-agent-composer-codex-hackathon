/** A prompt document keeps real references distinct from ordinary typed text. */
export type PromptReference = {
  type: 'reference';
  id: string;
  kind: 'skill' | 'app' | 'plugin' | 'command';
  label: string;
  trigger: '@' | '/';
  icon?: string;
  value?: string;
};
export type PromptPart = { type: 'text'; text: string } | PromptReference;
export interface PromptInputElement extends HTMLDivElement {
  value: string;
  parts: PromptPart[];
  readOnly: boolean;
  disabled: boolean;
  selectionStart: number;
  selectionEnd: number;
  setSelectionRange(start: number, end: number, direction?: string): void;
  setRangeText(text: string, start?: number, end?: number, mode?: string): void;
  insertReference(reference: Omit<PromptReference, 'type'> | PromptReference, start?: number, end?: number): void;
  getParts(): PromptPart[];
}

const referenceKinds = new Set(['skill', 'app', 'plugin', 'command']);
const icons = { skill: 'shape_line', app: 'apps', plugin: 'extension', command: 'terminal' };
const clone = (parts: readonly PromptPart[]) => parts.map(part => ({ ...part }));
export const promptPartText = (part: PromptPart) => part.type === 'text' ? part.text : part.label;
export const promptValue = (parts: readonly PromptPart[]) => parts.map(promptPartText).join('');

/** JSON attributes and JavaScript properties share one safe document shape. */
export function normalizePromptParts(input: unknown): PromptPart[] {
  if (typeof input === 'string') { try { input = JSON.parse(input); } catch { input = []; } }
  if (!Array.isArray(input)) return [];
  const result: PromptPart[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'text' && typeof item.text === 'string') {
      // Editing engines use NBSP to keep an inserted space beside an atomic
      // node visible. It is still an ordinary typed space in a prompt value.
      const text = item.text.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
      const previous = result[result.length - 1];
      if (previous?.type === 'text') previous.text += text;
      else if (text) result.push({ type: 'text', text });
    } else if (item.type === 'reference' && typeof item.id === 'string' && typeof item.label === 'string' && referenceKinds.has(item.kind)) {
      result.push({ type: 'reference', id: item.id, kind: item.kind, label: item.label.replace(/[\r\n]/g, ' '),
        trigger: item.trigger === '/' ? '/' : '@',
        ...(typeof item.icon === 'string' && /^[a-z][a-z0-9_]*$/.test(item.icon) ? { icon: item.icon } : {}),
        ...(typeof item.value === 'string' ? { value: item.value } : {}),
      });
    }
  }
  return result;
}

type Snapshot = { parts: PromptPart[]; start: number; end: number };
type Run = { node: Node; start: number; end: number; part: PromptPart };

/**
 * Owns only the editable node's children. The element must keep that node stable and
 * leave its children empty in the virtual tree. Ordinary typing stays native;
 * document transactions supply atomic tokens, safe clipboard and shared undo.
 */
export function createPromptInputEditor(element: HTMLDivElement, options: {
  value?: string;
  parts?: unknown;
  onChange?: (parts: PromptPart[], value: string) => void;
} = {}) {
  const input = element as PromptInputElement;
  const document = input.ownerDocument;
  const window = document.defaultView!;
  const abort = new window.AbortController();
  const references = new WeakMap<Node, PromptReference>();
  let committed = options.parts == null ? normalizePromptParts([{ type: 'text', text: options.value ?? '' }]) : normalizePromptParts(options.parts);
  let pending = '';
  let readOnly = false;
  let disabled = false;
  let composing = false;
  let compositionBefore: Snapshot | null = null;
  let before: Snapshot | null = null;
  let dispatching = false;
  let lastSelection = { start: 0, end: 0 };
  const undo: Snapshot[] = [];
  const redo: Snapshot[] = [];

  const runs = (): Run[] => {
    const list: Run[] = [];
    let offset = 0;
    const append = (node: Node, part: PromptPart) => {
      const end = offset + promptPartText(part).length;
      list.push({ node, start: offset, end, part }); offset = end;
    };
    const visit = (node: Node) => {
      const reference = references.get(node);
      if (reference) { append(node, { ...reference }); return; }
      if (node.nodeType === 3) { if (node.textContent) append(node, { type: 'text', text: node.textContent }); return; }
      if (node.nodeType !== 1) return;
      const child = node as HTMLElement;
      if (child.hasAttribute('data-prompt-tail')) return;
      if (child.tagName === 'BR') {
        if (input.childNodes.length !== 1) append(node, { type: 'text', text: '\n' });
        return;
      }
      if (/^(DIV|P)$/.test(child.tagName) && offset && !promptPartText(list[list.length - 1].part).endsWith('\n')) append(child, { type: 'text', text: '\n' });
      for (const descendant of Array.from(node.childNodes)) visit(descendant);
    };
    for (const child of Array.from(input.childNodes)) visit(child);
    return list;
  };
  const getParts = () => normalizePromptParts(runs().map(run => run.part));
  const value = () => promptValue(getParts());
  const nodeSize = (node: Node): number => {
    const reference = references.get(node);
    if (reference) return promptPartText(reference).length;
    if (node.nodeType === 3) return node.textContent?.length ?? 0;
    if ((node as HTMLElement).hasAttribute?.('data-prompt-tail')) return 0;
    if ((node as HTMLElement).tagName === 'BR') return input.childNodes.length === 1 ? 0 : 1;
    return Array.from(node.childNodes).reduce((total, child) => total + nodeSize(child), 0);
  };
  const pointOffset = (node: Node, offset: number) => {
    let current: Node | null = node;
    while (current && current !== input) {
      if (references.has(current)) {
        const run = runs().find(entry => entry.node === current);
        return run ? run.start + (offset ? run.end - run.start : 0) : 0;
      }
      current = current.parentNode;
    }
    let result = node.nodeType === 3 ? offset : Array.from(node.childNodes).slice(0, offset).reduce((total, child) => total + nodeSize(child), 0);
    current = node;
    while (current && current !== input) {
      for (let sibling = current.previousSibling; sibling; sibling = sibling.previousSibling) result += nodeSize(sibling);
      current = current.parentNode;
    }
    return result;
  };
  const selection = () => {
    const selected = document.getSelection();
    if (selected?.anchorNode && selected.focusNode && input.contains(selected.anchorNode) && input.contains(selected.focusNode)) {
      const anchor = pointOffset(selected.anchorNode, selected.anchorOffset);
      const focus = pointOffset(selected.focusNode, selected.focusOffset);
      lastSelection = { start: Math.min(anchor, focus), end: Math.max(anchor, focus) };
    }
    return { ...lastSelection };
  };
  const domPoint = (offset: number): { node: Node; offset: number } => {
    const list = runs();
    for (const run of list) {
      if (offset > run.end) continue;
      if (run.node.nodeType === 3) return { node: run.node, offset: Math.max(0, offset - run.start) };
      const parent = run.node.parentNode ?? input;
      const index = Array.from(parent.childNodes).indexOf(run.node as ChildNode);
      return { node: parent, offset: index + (offset > run.start ? 1 : 0) };
    }
    return { node: input, offset: input.childNodes.length - (input.lastChild instanceof window.HTMLElement && input.lastChild.hasAttribute('data-prompt-tail') ? 1 : 0) };
  };
  const setSelectionRange = (start: number, end: number = start, direction = 'none') => {
    const length = value().length;
    start = Math.max(0, Math.min(Number(start) || 0, length));
    end = Math.max(start, Math.min(Number(end) || 0, length));
    lastSelection = { start, end };
    const from = domPoint(start); const to = domPoint(end);
    const selected = document.getSelection();
    if (!selected) return;
    try {
      const range = document.createRange(); range.setStart(from.node, from.offset); range.setEnd(to.node, to.offset);
      selected.removeAllRanges(); selected.addRange(range);
      if (direction === 'backward' && selected.setBaseAndExtent) selected.setBaseAndExtent(to.node, to.offset, from.node, from.offset);
    } catch { /* A composing host may have been disconnected. */ }
  };
  const snapshot = (): Snapshot => ({ parts: getParts(), ...selection() });
  const render = (parts: readonly PromptPart[], selected?: { start: number; end: number }) => {
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (part.type === 'text') fragment.append(document.createTextNode(part.text));
      else {
        const token = document.createElement('span');
        token.className = 'prompt-input__reference'; token.contentEditable = 'false';
        token.dataset.promptReference = part.id; token.dataset.kind = part.kind;
        token.setAttribute('aria-label', `${part.kind}: ${part.label}`);
        const icon = document.createElement('span');
        icon.className = 'prompt-input__reference-icon icon icon--symbol';
        icon.setAttribute('aria-hidden', 'true'); icon.textContent = part.icon || icons[part.kind];
        const label = document.createElement('span'); label.className = 'prompt-input__reference-label'; label.textContent = part.label;
        token.append(icon, label); references.set(token, { ...part }); fragment.append(token);
      }
    }
    if (pending) {
      const words = document.createElement('span'); words.className = 'prompt-input__pending'; words.textContent = pending; fragment.append(words);
    }
    if ((promptValue(parts) + pending).endsWith('\n')) {
      const tail = document.createElement('br'); tail.dataset.promptTail = ''; fragment.append(tail);
    }
    input.replaceChildren(fragment);
    input.toggleAttribute('data-empty', !promptValue(parts) && !pending);
    if (selected) setSelectionRange(selected.start, selected.end);
  };
  const notify = () => options.onChange?.(clone(committed), promptValue(committed));
  const announceInput = (inputType = 'insertText', data: string | null = null) => {
    notify(); dispatching = true;
    input.dispatchEvent(new window.InputEvent('input', { bubbles: true, composed: true, inputType, data }));
    dispatching = false;
  };
  const remember = (previous: Snapshot) => { undo.push(previous); if (undo.length > 100) undo.shift(); redo.length = 0; };
  const replace = (inserted: readonly PromptPart[], start: number, end: number, mode = 'end', inputType = 'insertText') => {
    if (readOnly || disabled) return;
    const previous = snapshot();
    const total = promptValue(previous.parts).length;
    start = Math.max(0, Math.min(start, total)); end = Math.max(start, Math.min(end, total));
    let position = 0;
    for (const part of previous.parts) {
      const next = position + promptPartText(part).length;
      if (part.type === 'reference') { if (start > position && start < next) start = position; if (end > position && end < next) end = next; }
      position = next;
    }
    const left: PromptPart[] = []; const right: PromptPart[] = []; position = 0;
    for (const part of previous.parts) {
      const text = promptPartText(part); const next = position + text.length;
      if (next <= start) left.push(part);
      else if (position < start && part.type === 'text') left.push({ type: 'text', text: text.slice(0, start - position) });
      if (position >= end) right.push(part);
      else if (next > end && part.type === 'text') right.push({ type: 'text', text: text.slice(end - position) });
      position = next;
    }
    committed = normalizePromptParts([...left, ...inserted, ...right]);
    const after = start + promptValue(inserted).length;
    const selected = mode === 'select' ? { start, end: after } : mode === 'start' ? { start, end: start } : { start: after, end: after };
    remember(previous); render(committed, selected); announceInput(inputType, promptValue(inserted));
  };
  const setParts = (parts: unknown) => {
    const normalized = normalizePromptParts(parts);
    if (JSON.stringify(normalized) === JSON.stringify(committed) && !pending) return;
    committed = normalized; pending = ''; undo.length = 0; redo.length = 0;
    render(committed); lastSelection = { start: promptValue(committed).length, end: promptValue(committed).length }; notify();
  };
  const restore = (from: Snapshot[], to: Snapshot[], inputType: string) => {
    if (readOnly || disabled || !from.length) return;
    to.push(snapshot()); const next = from.pop()!; committed = clone(next.parts);
    render(committed, next); announceInput(inputType);
  };
  const availability = () => { input.contentEditable = String(!readOnly && !disabled); input.setAttribute('aria-readonly', String(readOnly)); input.setAttribute('aria-disabled', String(disabled)); input.tabIndex = disabled ? -1 : 0; };
  const deleteReference = (backward: boolean) => {
    const selected = selection();
    const token = runs().find(run => run.part.type === 'reference' && (selected.start !== selected.end ? run.start < selected.end && run.end > selected.start : backward ? run.end === selected.start : run.start === selected.end));
    if (!token) return false;
    replace([], Math.min(selected.start, token.start), Math.max(selected.end, token.end), 'end', backward ? 'deleteContentBackward' : 'deleteContentForward');
    return true;
  };
  Object.defineProperties(input, {
    value: { configurable: true, get: value, set: (text: unknown) => { if (String(text ?? '') !== value()) setParts([{ type: 'text', text: String(text ?? '') }]); } },
    parts: { configurable: true, get: getParts, set: setParts },
    readOnly: { configurable: true, get: () => readOnly, set: (next: boolean) => { readOnly = Boolean(next); availability(); } },
    disabled: { configurable: true, get: () => disabled, set: (next: boolean) => { disabled = Boolean(next); availability(); } },
    selectionStart: { configurable: true, get: () => selection().start, set: (next: number) => setSelectionRange(next, Math.max(next, selection().end)) },
    selectionEnd: { configurable: true, get: () => selection().end, set: (next: number) => setSelectionRange(Math.min(next, selection().start), next) },
  });
  input.setSelectionRange = setSelectionRange;
  input.setRangeText = (text, start = selection().start, end = selection().end, mode = 'preserve') => replace([{ type: 'text', text }], start, end, mode);
  input.getParts = getParts;
  input.insertReference = (item, start = selection().start, end = selection().end) => {
    const parts = normalizePromptParts([{ ...item, type: 'reference' }]);
    if (parts.length) replace(parts, start, end, 'end', 'insertReplacementText');
  };
  const on = (name: string, listener: EventListener) => input.addEventListener(name, listener, { signal: abort.signal });
  on('beforeinput', event => {
    const change = event as InputEvent;
    if (readOnly || disabled) { event.preventDefault(); return; }
    if (change.inputType === 'historyUndo' || change.inputType === 'historyRedo') { event.preventDefault(); restore(change.inputType === 'historyUndo' ? undo : redo, change.inputType === 'historyUndo' ? redo : undo, change.inputType); return; }
    if (composing || change.isComposing) return;
    if ((change.inputType === 'deleteContentBackward' || change.inputType === 'deleteContentForward') && deleteReference(change.inputType === 'deleteContentBackward')) { event.preventDefault(); return; }
    if (change.inputType === 'insertParagraph' || change.inputType === 'insertLineBreak') { event.preventDefault(); replace([{ type: 'text', text: '\n' }], selection().start, selection().end, 'end', change.inputType); return; }
    if (change.inputType.startsWith('format')) { event.preventDefault(); return; }
    before = snapshot();
  });
  on('input', event => {
    if (dispatching) return;
    committed = getParts(); input.toggleAttribute('data-empty', !promptValue(committed));
    if (!composing && !(event as InputEvent).isComposing && before) { remember(before); before = null; }
    notify();
  });
  on('compositionstart', () => { composing = true; compositionBefore = snapshot(); before = null; });
  on('compositionend', () => { composing = false; committed = getParts(); if (compositionBefore) remember(compositionBefore); compositionBefore = null; notify(); });
  on('keydown', event => {
    const key = event as KeyboardEvent;
    if (composing || key.isComposing || key.keyCode === 229 || readOnly || disabled) return;
    if ((key.metaKey || key.ctrlKey) && !key.altKey && (key.key.toLowerCase() === 'z' || key.key.toLowerCase() === 'y')) {
      event.preventDefault(); const forward = key.shiftKey || key.key.toLowerCase() === 'y'; restore(forward ? redo : undo, forward ? undo : redo, forward ? 'historyRedo' : 'historyUndo'); return;
    }
    if (key.key !== 'Backspace' && key.key !== 'Delete') return;
    if (deleteReference(key.key === 'Backspace')) event.preventDefault();
  });
  on('paste', event => {
    const paste = event as ClipboardEvent;
    if (!paste.clipboardData || readOnly || disabled || paste.clipboardData.files.length) return;
    event.preventDefault(); replace([{ type: 'text', text: paste.clipboardData.getData('text/plain') }], selection().start, selection().end, 'end', 'insertFromPaste');
  });
  for (const name of ['copy', 'cut']) on(name, event => {
    const clipboard = event as ClipboardEvent; const selected = selection();
    if (!clipboard.clipboardData || selected.start === selected.end) return;
    clipboard.clipboardData.setData('text/plain', value().slice(selected.start, selected.end)); event.preventDefault();
    if (name === 'cut') replace([], selected.start, selected.end, 'end', 'deleteByCut');
  });
  on('drop', event => {
    const drop = event as DragEvent;
    if (!drop.dataTransfer || drop.dataTransfer.files.length) return;
    event.preventDefault(); replace([{ type: 'text', text: drop.dataTransfer.getData('text/plain') }], selection().start, selection().end, 'end', 'insertFromDrop');
  });
  on('blur', () => { before = null; });
  render(committed); availability(); notify();
  return {
    input,
    getParts,
    setParts,
    setPending(text: string) {
      const next = String(text ?? ''); if (pending === next) return;
      const selected = selection(); pending = next; render(committed, selected);
    },
    commitPending() {
      if (pending) { committed = normalizePromptParts([...committed, { type: 'text', text: pending }]); pending = ''; render(committed); notify(); }
      return promptValue(committed);
    },
    destroy() { abort.abort(); },
  };
}
