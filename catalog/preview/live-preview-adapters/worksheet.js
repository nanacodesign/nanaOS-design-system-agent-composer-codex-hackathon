import { createStandardPatternLivePreviewAdapter } from "./pattern-adapter-base.js";
// The detached window only loads the Web Components bundle. Worksheet rows need
// the shared reorder runtime and the Daily Review mood scale needs the pattern
// runtime; both delegate from the document, so they survive every snapshot.
import "../../../src/capabilities/interaction/reorder-handle/reorder-handle.js";
import "../../../src/patterns/worksheet/worksheet.preview-runtime.js";

export function createLivePreviewAdapter(root, options = {}) {
  let submitHandler = null;

  return createStandardPatternLivePreviewAdapter(root, {
    patternId: "worksheet",
    title: "Worksheet",
    stageMaxWidth: "min(var(--container-1200), var(--container-full))",
    mount: (container) => {
      submitHandler = (event) => {
        event.preventDefault();
      };
      container.addEventListener("submit", submitHandler);
    },
    unmount: (container) => {
      if (submitHandler) {
        container.removeEventListener("submit", submitHandler);
        submitHandler = null;
      }
    },
    ...options,
  });
}

export default { createLivePreviewAdapter };
