// =============================================================================
// Toggle Button - Runtime behavior
//
// Keeps raw .toggle markup in sync when examples render outside <n-toggle>.
// Web Component instances own their state in toggle.recipe.ts.
// =============================================================================

const TOGGLE_SELECTOR = ".toggle";
const TOGGLE_SURFACE_CLASSES = [
  "toggle--outlined",
  "toggle--filled",
  "toggle--transparent",
];

let initialized = false;

function isDisabled(button) {
  return button.disabled || button.hasAttribute("data-disabled") || button.getAttribute("aria-disabled") === "true";
}

function isPressed(button) {
  return button.hasAttribute("data-pressed") || button.getAttribute("aria-pressed") === "true";
}

export function syncToggleButton(button, pressed = isPressed(button)) {
  button.setAttribute("aria-pressed", String(pressed));
  button.toggleAttribute("data-pressed", pressed);

  if (!button.hasAttribute("type")) {
    button.type = "button";
  }

  if (button.disabled) {
    button.setAttribute("data-disabled", "");
  } else if (button.hasAttribute("data-disabled")) {
    button.disabled = true;
  }

  if (!TOGGLE_SURFACE_CLASSES.some((surfaceClass) => button.classList.contains(surfaceClass))) {
    button.classList.add("toggle--filled");
  }

  return pressed;
}

export function setToggleButtonPressed(button, pressed, options = {}) {
  const previousPressed = isPressed(button);
  const nextPressed = Boolean(pressed);
  const shouldEmit = options.emit !== false;

  syncToggleButton(button, nextPressed);

  if (shouldEmit && previousPressed !== nextPressed) {
    button.dispatchEvent(new CustomEvent("toggle-change", {
      bubbles: true,
      detail: {
        pressed: nextPressed,
        previousPressed,
      },
    }));
  }

  return nextPressed;
}

function toggleButton(button) {
  setToggleButtonPressed(button, !isPressed(button));
}

function isComponentOwned(button) {
  return Boolean(button.closest("n-toggle, n-toggle-group"));
}

export function initToggleButtons(root = document) {
  root.querySelectorAll(TOGGLE_SELECTOR).forEach(button => {
    if (!isComponentOwned(button)) syncToggleButton(button);
  });

  if (root === document && !initialized) {
    initialized = true;

    document.addEventListener("click", (event) => {
      const button = event.target.closest?.(TOGGLE_SELECTOR);

      if (!button || isComponentOwned(button) || isDisabled(button) || button.dataset.toggleStatic === "true") {
        return;
      }

      toggleButton(button);
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initToggleButtons(), { once: true });
  } else {
    initToggleButtons();
  }
}
