// No-script proof for catalog pages. A mount holds the static markup once, in
// a <template>; this module shows it in frames whose documents hold only
// nanaos.css and that markup, so what a frame draws is what a server page
// draws before and without the Design System's scripts.
//
//   <div data-no-script-frames data-title="Gallery, shared row" data-block-size="400">
//     <template>…static markup…</template>
//     <pre><code data-no-script-code></code></pre>   (optional: the same markup, to copy)
//   </div>
//
// data-template     "#id" of another mount's <template>, to show it again.
// data-themes       "light dark" (default): one frame per theme, side by side.
// data-columns      "1" puts each frame on its own line, at the section's width.
// data-block-size   a frame height step of .no-script-frame (catalog.scss).
// data-inline-size  a frame width step, to show a narrow container.
// data-padding      "0" for a page frame that reaches the frame's edges.

const THEME_NAMES = { light: "Light", dark: "Dark" };

const escapeAttribute = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// A srcdoc document resolves links against the catalog page. The base keeps
// #id links inside the frame, as on the server's own page, so the stylesheet
// and every root-relative asset take an absolute address.
export function noScriptDocument(markup, { theme = "light", title = "Without script", padding = "24" } = {}) {
  const origin = new URL(document.baseURI).origin;
  const stylesheet = new URL("../../generated/dist/nanaos.css", document.baseURI).href;
  const body = markup.replace(/\b(src|poster|href)="\/(?!\/)/g, `$1="${origin}/`);
  const bodyStyle = padding === "0" ? "body{margin:0}" : `body{margin:0;padding:var(--spacing-${padding})}`;
  return `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><base href="about:srcdoc"><title>${escapeAttribute(title)}</title><link rel="stylesheet" href="${stylesheet}"><style>${bodyStyle}</style></head><body>${body}</body></html>`;
}

export function mountNoScriptFrames(root = document) {
  for (const mount of root.querySelectorAll("[data-no-script-frames]")) {
    if (mount.querySelector(":scope > .no-script-frames")) continue;
    // data-template="#id" shows another mount's markup again, at another size.
    const template = mount.dataset.template ? root.querySelector(mount.dataset.template) : mount.querySelector(":scope > template");
    if (!template) continue;
    const markup = template.innerHTML.trim();
    const title = mount.dataset.title || "Without script";
    const frames = document.createElement("div");
    frames.className = "no-script-frames";
    if (mount.dataset.columns) frames.dataset.columns = mount.dataset.columns;
    for (const theme of (mount.dataset.themes || "light dark").split(/\s+/).filter(Boolean)) {
      const frame = document.createElement("iframe");
      frame.className = "no-script-frame";
      if (mount.dataset.blockSize) frame.dataset.blockSize = mount.dataset.blockSize;
      if (mount.dataset.inlineSize) frame.dataset.inlineSize = mount.dataset.inlineSize;
      frame.dataset.theme = theme;
      frame.title = `${title}, without script, ${THEME_NAMES[theme] ?? theme}`;
      frame.srcdoc = noScriptDocument(markup, { theme, title: frame.title, padding: mount.dataset.padding || "24" });
      frames.append(frame);
    }
    mount.prepend(frames);
    const code = mount.querySelector("[data-no-script-code]");
    if (code && !code.textContent) code.textContent = markup;
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => mountNoScriptFrames(), { once: true });
  else mountNoScriptFrames();
}
