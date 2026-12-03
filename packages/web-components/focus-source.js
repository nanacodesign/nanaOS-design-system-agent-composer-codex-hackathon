// AUTO-GENERATED from src/capabilities/interaction/focus-source.js. Do not edit by hand.
// =============================================================================
// Focus-source capability — keyboard-only focus ring
//
// Browsers promote ANY focus on a text-entry control (input, textarea,
// contenteditable) to :focus-visible, so a plain mouse click into a textarea
// draws the focus ring. nanaOS scopes the ring to real keyboard interaction
// instead: this runtime tracks the active input modality on
// <html data-focus-source="key|pointer"> and rules/_focus-visible.rules.scss
// gates every ring on that attribute.
//
// Modality heuristic:
//   - pointerdown anywhere            → "pointer"
//   - Tab                             → "key" (always)
//   - other navigation keys           → "key", except while editing text,
//     where arrows/Enter/Space move the caret rather than focus.
//   - plain typing and app shortcuts (Cmd/Ctrl/Alt combos) never change
//     modality, so clicking into a field and typing stays ringless.
//
// No-JS fallback: the attribute never appears, the :where() gate in the rule
// matches, and :focus-visible behaves exactly like the platform default.
// Plain ESM with no types on purpose — the recipe build copies this file
// verbatim into packages/web-components/focus-source.js for elements.js.
// =============================================================================

const NAVIGATION_KEYS = new Set([
  "Tab",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Enter",
  " ",
  "Escape",
]);

const TEXT_ENTRY_INPUT_TYPES = new Set([
  "text",
  "search",
  "url",
  "tel",
  "email",
  "password",
  "number",
  "date",
  "datetime-local",
  "month",
  "week",
  "time",
]);

const isTextEntry = (target) => {
  if (!(target instanceof Element)) return false;
  const control = target.closest("input, textarea, [contenteditable]");
  if (!control) return false;
  if (control.tagName === "TEXTAREA") return true;
  if (control.tagName === "INPUT") return TEXT_ENTRY_INPUT_TYPES.has(control.type);
  // Text is typed where its editing host holds focus. A part of the text an
  // engine focuses for keys of its own, such as a to-do item's box, is a
  // control, not the place text is typed.
  if (control !== target) return false;
  return control.getAttribute("contenteditable") !== "false";
};

// The text-entry element a navigation key was just pressed in. The key
// usually moves the caret; when it moves focus out of the text instead (an
// editor focuses a to-do item's box, a menu's search field hands focus to its
// first row), the person moved focus with the keyboard.
let keyInText = null;
let keyInTextReset = 0;

const setFocusSource = (source) => {
  const html = document.documentElement;
  if (html.dataset.focusSource !== source) html.dataset.focusSource = source;
};

let initialized = false;

export function initFocusSource() {
  if (initialized) return;
  initialized = true;

  document.addEventListener(
    "pointerdown",
    () => setFocusSource("pointer"),
    { capture: true, passive: true },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      // Alt F10 moves focus from the text to an editor's toolbar (the Rich
      // Text Editor's code bar): focus navigation, not a shortcut.
      if (event.altKey && event.key === "F10" && !event.metaKey && !event.ctrlKey) {
        setFocusSource("key");
        return;
      }
      // App shortcuts (Cmd/Ctrl/Alt combos) are not focus navigation.
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!NAVIGATION_KEYS.has(event.key)) return;
      // Inside a text-entry control only Tab moves focus; arrows, Enter,
      // and Space edit text or move the caret, unless focus moves with them
      // (focusin below). The key's own handlers, and the updates they start,
      // run before the next task.
      if (event.key !== "Tab" && isTextEntry(event.target)) {
        keyInText = event.target;
        clearTimeout(keyInTextReset);
        keyInTextReset = setTimeout(() => { keyInText = null; }, 0);
        return;
      }
      setFocusSource("key");
    },
    { capture: true },
  );

  document.addEventListener(
    "focusin",
    (event) => {
      if (!keyInText || event.target === keyInText || isTextEntry(event.target)) return;
      setFocusSource("key");
    },
    { capture: true },
  );
}

export function autoInitFocusSource() {
  if (typeof document === "undefined") return;
  initFocusSource();
}

autoInitFocusSource();
