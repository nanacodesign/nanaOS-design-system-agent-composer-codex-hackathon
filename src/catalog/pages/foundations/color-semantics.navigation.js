// Keep the exact theme mapping in the current history entry before leaving it.
// The catalog router restores this anchor's scroll position and focus on Back.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element
    ? event.target.closest(".color-semantic-table__primitive[id]")
    : null;
  if (!link || (link.target && link.target !== "_self")) return;
  const url = new URL(window.location.href);
  url.hash = link.id;
  window.history.replaceState(window.history.state, "", url);
}, { capture: true });
