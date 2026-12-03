/** An authored element whose visible region belongs to its immediate owner. */
export type ContentSlotElement = {
  element: HTMLElement;
  slot: string;
};

/**
 * Select optional authored regions without changing consumer visibility or
 * removing nodes, listeners, state, and content. Callers own candidate discovery
 * so this controller never crosses a nested component or Text Composition.
 */
export function createContentSlotVisibility() {
  const hidden = new Set<HTMLElement>();

  return {
    update(candidates: readonly ContentSlotElement[], selected: readonly string[] | null): void {
      const excluded = new Set(candidates
        .filter(({ slot }) => selected !== null && !selected.includes(slot))
        .map(({ element }) => element));
      for (const element of hidden) {
        if (!excluded.has(element)) {
          element.removeAttribute("data-content-slot-hidden");
          hidden.delete(element);
        }
      }
      for (const element of excluded) {
        if (!element.hasAttribute("data-content-slot-hidden")) element.setAttribute("data-content-slot-hidden", "");
        hidden.add(element);
      }
    },

    restore(): void {
      for (const element of hidden) element.removeAttribute("data-content-slot-hidden");
      hidden.clear();
    },
  };
}
