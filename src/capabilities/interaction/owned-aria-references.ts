/**
 * Owned ARIA ID-reference tokens.
 *
 * A control writes its own label and description IDs to its accessible node
 * and later removes only those IDs. References that Field, a group, or the
 * consumer add to the same attribute are retained in their existing order, so a
 * rerender, description removal, or node swap never drops or duplicates
 * another owner's reference.
 *
 * Reading order is deterministic whichever owner writes last:
 * - `aria-labelledby`: other owners' references (a Field question) precede the
 *   control's own name, matching the visual order question → option.
 * - every other attribute (`aria-describedby`): the control's own help precedes
 *   Field or consumer help.
 * FieldControlAssociation mirrors this order from its side.
 */
export type AriaReference = string | false | null | undefined;
export type AriaReferenceMap = Record<string, readonly AriaReference[]>;

/** Attributes whose owned tokens follow other owners' tokens. */
const TRAILING_OWNED = new Set(["aria-labelledby"]);

export class OwnedAriaReferences {
  private element: Element | null = null;
  private owned = new Map<string, string[]>();

  sync(element: Element | null, references: AriaReferenceMap): void {
    if (element !== this.element) {
      this.release();
      this.element = element;
    }
    if (!element) return;
    for (const [name, ids] of Object.entries(references)) {
      const next = [...new Set(ids.filter((id): id is string => Boolean(id)))];
      const previous = this.owned.get(name) ?? [];
      const current = element.getAttribute(name)?.split(/\s+/).filter(Boolean) ?? [];
      const foreign = current.filter((token) => !previous.includes(token) && !next.includes(token));
      write(element, name, TRAILING_OWNED.has(name) ? [...foreign, ...next] : [...next, ...foreign]);
      this.owned.set(name, next);
    }
  }

  release(): void {
    const element = this.element;
    if (element) {
      for (const [name, previous] of this.owned) {
        const current = element.getAttribute(name)?.split(/\s+/).filter(Boolean) ?? [];
        write(element, name, current.filter((token) => !previous.includes(token)));
      }
    }
    this.owned.clear();
    this.element = null;
  }
}

function write(element: Element, name: string, tokens: string[]): void {
  const value = tokens.join(" ");
  if (value) {
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  } else if (element.hasAttribute(name)) {
    element.removeAttribute(name);
  }
}

/** Blank and whitespace-only content renders no node, spacing, or reference. */
export function contentText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
