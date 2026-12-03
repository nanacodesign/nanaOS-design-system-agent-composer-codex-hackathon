import { createStandardPatternLivePreviewAdapter } from "./pattern-adapter-base.js";
import { mountSearchDialog } from "../../../src/patterns/search-dialog/search-dialog.mjs";

export function createLivePreviewAdapter(root, options = {}) {
  let disposeDialog = null;
  let dialog = null;

  return createStandardPatternLivePreviewAdapter(root, {
    patternId: "search-dialog",
    title: "Search Dialog",
    stageMaxWidth: "min(var(--container-720), var(--container-full))",
    mount: (container) => {
      const dialogRoot = container.querySelector("[data-search-dialog-root]") || container;
      // Stage snapshots carry the adopting n-search-dialog, which mounts its own
      // root from the element bundle; mounting it here too binds it twice.
      if (dialogRoot.closest("n-search-dialog") || dialogRoot.querySelector("n-search-dialog")) return;
      // Capture the Dialog before it portals to <body>, where replacing the
      // content would leave it behind.
      dialog = dialogRoot.querySelector("n-dialog.search-dialog");
      const disposer = mountSearchDialog(dialogRoot);
      if (typeof disposer === "function") {
        disposeDialog = disposer;
      }
    },
    unmount: (container) => {
      if (typeof disposeDialog === "function") {
        disposeDialog();
        disposeDialog = null;
      }
      // The snapshot's Dialog has portaled out of the content: remove it with
      // the snapshot so its id resolves to the next one.
      if (dialog && !container?.contains(dialog)) dialog.remove();
      dialog = null;
    },
    ...options,
  });
}

export default { createLivePreviewAdapter };
