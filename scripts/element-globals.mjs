// Injected into every element bundle by scripts/build-elements.mjs. Lit's
// ReactiveElement extends HTMLElement while its module loads, which throws
// wherever a consumer imports an element module outside a browser (React
// server rendering, a Worker). In a browser this is the real HTMLElement;
// elsewhere a bare class nobody renders with. `document` is left alone: the
// recipe runtimes already guard it with `typeof document`.
export const HTMLElement = globalThis.HTMLElement ?? class HTMLElement {};
