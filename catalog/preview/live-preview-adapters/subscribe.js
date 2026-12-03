import { createStandardPatternLivePreviewAdapter } from "./pattern-adapter-base.js";

export function createLivePreviewAdapter(root, options = {}) {
  let submitHandler = null;

  return createStandardPatternLivePreviewAdapter(root, {
    patternId: "subscribe",
    title: "Subscribe",
    stageMaxWidth: "min(var(--container-480), var(--container-full))",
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
