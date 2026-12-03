// Shared catalog placement, independent of the component or pattern API.
// Select fixture canvases, never a subject's internal or hidden main landmark.
// Surface, Page Transition and Header keep their intentional full-viewport
// fixtures: Header's is a simulated page whose sticky header sits at the top.
const CANVAS_SELECTOR = [
  ':scope > main',
  ':scope > .pattern-live-preview-mount > main',
  ':scope > .form-live-preview-mount > main',
  ':scope > .footer-live-preview',
  ':scope > .info-grid-live-preview',
  ':scope > .toc-live-preview',
  ':scope > .text-composition-live-preview',
].join(', ');

export function mountLivePreviewLayout(root) {
  const view = root.ownerDocument.defaultView;
  let canvas = null;
  let pending = 0;
  let disposed = false;

  const schedule = () => {
    if (!disposed && !pending) pending = view.requestAnimationFrame(update);
  };
  const resizeObserver = new view.ResizeObserver(schedule);
  const update = () => {
    pending = 0;
    const next = root.querySelector(CANVAS_SELECTOR);
    if (next !== canvas) {
      if (canvas) {
        resizeObserver.unobserve(canvas);
        canvas.removeAttribute('data-catalog-preview-canvas');
        canvas.removeAttribute('data-catalog-preview-overflow');
      }
      canvas = next;
      if (canvas) {
        canvas.setAttribute('data-catalog-preview-canvas', '');
        resizeObserver.observe(canvas);
      }
    }
    if (!canvas) return;

    // Measure without the conditional inset. Otherwise its own padding can
    // keep a now-short specimen in overflow after a configuration change.
    canvas.removeAttribute('data-catalog-preview-overflow');
    const height = Math.max(canvas.scrollHeight, canvas.getBoundingClientRect().height);
    if (height > view.innerHeight + 1) {
      canvas.setAttribute('data-catalog-preview-overflow', '');
    }
  };

  const mutations = new view.MutationObserver(schedule);
  mutations.observe(root, { childList: true, subtree: true, characterData: true });
  view.addEventListener('resize', schedule);
  schedule();

  return () => {
    disposed = true;
    view.cancelAnimationFrame(pending);
    mutations.disconnect();
    resizeObserver.disconnect();
    view.removeEventListener('resize', schedule);
    canvas?.removeAttribute('data-catalog-preview-canvas');
    canvas?.removeAttribute('data-catalog-preview-overflow');
  };
}
