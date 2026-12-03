/** Visible content selection, separate from native content insertion slots. */
export type ContentSlotRules = {
  values: readonly string[];
  defaults: readonly string[];
  required?: readonly string[];
  exclusive?: readonly (readonly string[])[];
  /** Complete compositions that cannot be combined with any other value. */
  standalone?: readonly string[];
  singleWhenLabelHidden?: boolean;
  /** Controls such as Input exist even when no optional content is shown. */
  allowEmpty?: boolean;
};

/**
 * Capture author-owned light DOM before the first render, before slot
 * projection moves the authored nodes into the rendered tree.
 */
export function snapshotAuthoredChildNodes(host: HTMLElement): Node[] {
  const NodeType = host.ownerDocument?.defaultView?.Node;
  const getter = NodeType && host instanceof NodeType
    ? Object.getOwnPropertyDescriptor(NodeType.prototype, "childNodes")?.get
    : undefined;
  return Array.from(getter ? getter.call(host) as NodeListOf<ChildNode> : host.childNodes);
}

/** Returns null for a blank or missing selection; each component decides what null shows. */
export function resolveContentSlots(
  value: string | undefined,
  rules: ContentSlotRules,
): string[] | null {
  if (value == null || !value.trim()) return null;
  if (value.trim() === "none" && rules.allowEmpty) return [];
  const incoming = value.trim().split(/[\s,]+/);
  const unsupported = incoming.filter((slot) => !rules.values.includes(slot));
  if (unsupported.length) {
    throw new RangeError(`Unsupported content slots: ${unsupported.join(", ")}. Expected ${rules.values.join(", ")}.`);
  }
  const selected = new Set(incoming);
  for (const slot of rules.standalone ?? []) {
    if (selected.has(slot) && selected.size > 1) {
      throw new RangeError(`Content slot "${slot}" must be used alone.`);
    }
  }
  for (const group of rules.exclusive ?? []) {
    const winner = incoming.filter((slot) => group.includes(slot)).pop();
    if (winner) for (const slot of group) if (slot !== winner) selected.delete(slot);
  }
  for (const slot of rules.required ?? []) selected.add(slot);
  if (rules.singleWhenLabelHidden && !selected.has("label") && selected.size > 1) {
    const winner = incoming.filter((slot) => selected.has(slot)).pop();
    selected.clear();
    if (winner) selected.add(winner);
  }
  return rules.values.filter((slot) => selected.has(slot));
}
