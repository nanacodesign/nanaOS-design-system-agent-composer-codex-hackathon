// Delegation survives catalog shell replacement and subsequent SPA navigation.
// This is catalog demonstration behavior, not a consumer state controller.
document.addEventListener("click", (event) => {
  const button = event.target.closest?.("[data-surface-state-toggle]");
  if (!button || button.disabled || button.getAttribute("aria-disabled") === "true") return;
  button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
});
