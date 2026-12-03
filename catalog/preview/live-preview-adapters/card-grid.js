import { createLivePreviewAdapter as createContentLayoutAdapter } from "./content-layout.js";

// Card Grid's producer owns the cards and gap. Content Layout owns the outer
// lane, and the shared adapter owns revision ordering, themes, and cleanup.
export function createLivePreviewAdapter(root, options = {}) {
  const adapter = createContentLayoutAdapter(root, {
    ...options,
    title: options.title || "Card Grid — Live Preview | nanaOS",
  });
  const applySnapshot = (snapshot = {}) => {
    if (typeof snapshot.markup !== "string" || !snapshot.markup.includes("<n-card-grid")) {
      return { applied: false, reason: "missing-card-grid" };
    }
    const result = adapter.applySnapshot({
      ...snapshot,
      values: {
        ...snapshot.values,
        size: snapshot.values?.compositionLayout || "1200",
      },
    });
    if (result.applied) {
      const mountRoot = root?.nodeType === 9 ? root.body : root;
      // Inset inside the canvas rung, not around it, so no base body paint
      // frames the Surface ladder.
      const canvas = mountRoot?.querySelector?.("[data-content-layout-live-document]");
      if (canvas?.style) {
        canvas.style.boxSizing = "border-box";
        canvas.style.padding = "var(--spacing-40)";
      }
    }
    return result;
  };
  return {
    applySnapshot,
    dispose: () => adapter.dispose(),
    get revision() { return adapter.revision; },
    get snapshot() { return adapter.snapshot; },
  };
}
