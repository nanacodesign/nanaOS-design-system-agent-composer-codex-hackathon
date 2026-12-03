// Component bundles (n-search, n-filter, n-selection-list, n-composer) and
// source Pattern modules may contain distinct copies of this module. The root
// carries its active disposer under a global symbol, so the latest mount from
// any copy owns the Search.
const ACTIVE_MOUNT = Symbol.for("nanaos.search.mount.v1");
let nextFieldId = 0;
const noop = () => {};

async function registerSearchComponents(root) {
  const registry = root.ownerDocument?.defaultView?.customElements;
  if (!registry) return;
  const imports = [];
  if (!registry.get("n-input")) imports.push(import("../../../packages/web-components/n-input.js"));
  if (!registry.get("n-button")) imports.push(import("../../../packages/web-components/n-button.js"));
  const modules = await Promise.all(imports);
  modules.forEach(module => module.defineCustomElement());
}

function escapeAttribute(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

/** Render the public Input and Button composition for one inline Search. */
export function renderSearch(options = {}) {
  const expandable = options.expandable === true;
  const border = options.border !== false;
  // An omitted size writes no marker: the Input and the Search Button carry no
  // size and read the nearest size context, else their own 16.
  const size = options.size == null || options.size === "" ? undefined : ["14", "16", "18"].includes(String(options.size)) ? String(options.size) : "16";
  const label = escapeAttribute(options.label ?? "Search");
  const placeholder = escapeAttribute(options.placeholder ?? "Search");
  const value = escapeAttribute(options.value ?? "");
  const shape = expandable || options.shape !== "rectangle" ? "round" : "rectangle";
  const selectedSlots = options.slots == null
    ? "start-icon"
    : Array.isArray(options.slots) ? options.slots.join(" ") : String(options.slots);
  const slots = escapeAttribute(selectedSlots.trim() || "none");
  const description = options.description ? ` description="${escapeAttribute(options.description)}"` : "";
  const supporting = options.supporting ? ` supporting="${escapeAttribute(options.supporting)}"` : "";
  const disabled = options.disabled === true ? " disabled" : "";
  const invalid = options.invalid === true ? " invalid" : "";
  const success = options.success === true ? " success" : "";
  const open = !expandable || Boolean(options.value);
  return `<div class="search-pattern" data-search-pattern${expandable ? " data-expandable" : ""}${border ? "" : ' data-border="false"'}${size ? ` data-size="${size}"` : ""} role="search" aria-label="${label}"${open ? " data-open" : ""}>
  <n-button class="search-pattern__trigger" data-search-trigger surface="transparent" shape="round" slots="icon-only" icon="search" type="button" aria-label="${label}"${open ? ' inert aria-hidden="true"' : ""}></n-button>
  <div class="search-pattern__field" data-search-field${open ? "" : ' inert aria-hidden="true"'}>
    <n-input type="search" clearable${border ? "" : ' border="false"'} shape="${shape}" slots="${slots}" icon="search" label="${label}" show-label="false" placeholder="${placeholder}" value="${value}"${description}${supporting}${disabled}${invalid}${success}></n-input>
  </div>
</div>`;
}

function restoreAttribute(element, name, value) {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/**
 * Mount one authored inline Search. Importing this module has no DOM side
 * effects. Register the public Input and Button hosts before mounting.
 */
export function mountSearch(root, options = {}) {
  if (!root?.querySelector) return noop;
  const wasMountedOpen = Boolean(root[ACTIVE_MOUNT]) && root.hasAttribute("data-open");
  root[ACTIVE_MOUNT]?.();

  const field = root.querySelector("[data-search-field]");
  const inputHost = field?.querySelector('n-input[type="search"]');
  const trigger = root.querySelector("n-button[data-search-trigger]");
  const ownerDocument = root.ownerDocument;
  const ownerWindow = ownerDocument?.defaultView;
  if (!field || !inputHost || !ownerDocument || !ownerWindow) return noop;

  const expandable = (options.expandable ?? root.hasAttribute("data-expandable")) === true;
  const border = options.border ?? (root.getAttribute("data-border") !== "false");
  const inputBorder = typeof inputHost.border === "boolean" ? inputHost.border : inputHost.getAttribute("border") !== "false";
  if (expandable && !trigger) return noop;
  const snapshot = new Map();
  const remember = (element, names) => {
    if (!element || snapshot.has(element)) return;
    snapshot.set(element, new Map(names.map(name => [name, element.getAttribute(name)])));
  };
  remember(root, ["data-expandable", "data-border", "data-open"]);
  remember(field, ["id", "inert", "aria-hidden"]);
  remember(inputHost, ["shape", "border"]);
  remember(trigger, ["inert", "aria-hidden", "aria-expanded", "aria-controls"]);
  // Every module copy counts from one; skip ids another copy already assigned.
  if (!field.id) {
    let id;
    do id = `nanaos-search-field-${++nextFieldId}`; while (ownerDocument.getElementById(id));
    field.id = id;
  }
  root.toggleAttribute("data-expandable", expandable);
  if (border) root.removeAttribute("data-border");
  else root.setAttribute("data-border", "false");
  inputHost.setAttribute("border", String(border));
  if (expandable) inputHost.setAttribute("shape", "round");

  let disposed = false;
  let pendingFocus = false;
  let focusFrame = null;
  let open = !expandable || wasMountedOpen || root.hasAttribute("data-open");
  const input = () => inputHost.querySelector("input");
  const query = () => input()?.value ?? inputHost.value ?? inputHost.getAttribute("value") ?? "";
  const triggerControl = () => trigger?.querySelector("button") ?? trigger;
  // The field takes focus where it opened, and the browser may bring it into
  // view: on a phone that is what lifts it above the on-screen keyboard, and
  // preventScroll left it under the keyboard. A field already in view does
  // not move the page.
  const focusInput = () => {
    const control = input();
    if (!control) return false;
    control.focus();
    return ownerDocument.activeElement === control;
  };
  const sync = () => {
    if (disposed) return;
    if (query()) open = true;
    root.toggleAttribute("data-open", open);
    field.toggleAttribute("inert", !open);
    field.setAttribute("aria-hidden", String(!open));
    if (trigger) {
      trigger.toggleAttribute("inert", open);
      trigger.setAttribute("aria-hidden", String(open));
      trigger.setAttribute("aria-expanded", String(open));
      trigger.setAttribute("aria-controls", field.id);
      const control = triggerControl();
      if (control !== trigger) {
        remember(control, ["aria-expanded", "aria-controls"]);
        control.setAttribute("aria-expanded", String(open));
        control.setAttribute("aria-controls", field.id);
      }
    }
    if (pendingFocus && open && focusInput()) pendingFocus = false;
  };
  const setOpen = (value, focus = false) => {
    open = !expandable || value;
    pendingFocus = focus && open;
    sync();
    // A visibility transition starts at its hidden endpoint. Keep the entry
    // handoff pending until its first visible frame instead of treating the
    // trigger's inert-induced focusout as an empty external blur.
    if (pendingFocus) focusFrame = ownerWindow.requestAnimationFrame(() => {
      focusFrame = null;
      sync();
    });
  };
  const notice = root.querySelector("[data-search-notice]") ?? root.appendChild(ownerDocument.createElement("span"));
  notice.setAttribute("data-search-notice", "");
  notice.setAttribute("role", "status");
  notice.className = "typography-body-14";
  const handleOpen = () => {
    if (inputHost.disabled || inputHost.hasAttribute("disabled")) {
      notice.textContent = "Search is unavailable here.";
      return;
    }
    notice.textContent = "";
    setOpen(true, true);
  };
  const handleInput = () => {
    if (query()) open = true;
    sync();
  };
  const handleKeydown = event => {
    if (!expandable || event.key !== "Escape" || event.isComposing || !field.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (query()) {
      // Input owns its value and clear affordance. Escape writes the public
      // value, then sends the same single native event its clear Button sends.
      inputHost.value = "";
      const control = input();
      if (control) {
        control.value = "";
        control.dispatchEvent(new ownerWindow.Event("input", { bubbles: true, composed: true }));
      }
      pendingFocus = true;
      sync();
      ownerWindow.requestAnimationFrame(() => {
        if (!disposed && open) focusInput();
      });
    } else {
      setOpen(false);
      triggerControl()?.focus?.({ preventScroll: true });
    }
  };
  const handleFocusout = () => {
    ownerWindow.queueMicrotask(() => {
      if (disposed || pendingFocus || !expandable || query() || root.contains(ownerDocument.activeElement)) return;
      setOpen(false);
    });
  };
  trigger?.addEventListener("click", handleOpen);
  root.addEventListener("input", handleInput);
  root.addEventListener("keydown", handleKeydown);
  root.addEventListener("focusout", handleFocusout);
  // Late component upgrades and Input rerenders preserve one field and one
  // focus handoff; there are no document listeners or polling timers.
  const observer = new ownerWindow.MutationObserver(sync);
  observer.observe(root, { childList: true, subtree: true });
  sync();
  // The renderer supplies these hosts; mounting owns their supported,
  // selective registration so adoption does not depend on another app view.
  registerSearchComponents(root).then(sync).catch(error => {
    if (!disposed) ownerWindow.console.error("nanaOS Search component registration failed.", error);
  });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (focusFrame !== null) ownerWindow.cancelAnimationFrame(focusFrame);
    observer.disconnect();
    trigger?.removeEventListener("click", handleOpen);
    root.removeEventListener("input", handleInput);
    root.removeEventListener("keydown", handleKeydown);
    root.removeEventListener("focusout", handleFocusout);
    for (const [element, attributes] of snapshot) {
      for (const [name, value] of attributes) restoreAttribute(element, name, value);
    }
    // Removing a boolean attribute sets its property to false, even
    // when the authored default was true. Restore the effective value too.
    if ("border" in inputHost) inputHost.border = inputBorder;
    if (root[ACTIVE_MOUNT] === dispose) delete root[ACTIVE_MOUNT];
  };
  root[ACTIVE_MOUNT] = dispose;
  return dispose;
}
