// Worksheet pattern runtime. Shared by the pattern preview, the catalog
// Playground, and the detached Live Preview, so every behavior is delegated
// from the document and keyed off public anatomy rather than a mounted root.
// The Playground and Live Preview replace the worksheet markup on every change;
// delegation keeps the behavior alive without re-binding.
//
// The pattern owns one behavior: the Daily Review mood scale is a single-select
// ARIA radiogroup of sentiment buttons. Row movement stays in
// interaction/reorder-handle, and editable cells keep native form behavior.

const MOOD_GROUP = ".worksheet-mood";
const MOOD_OPTION = '.worksheet-mood [role="radio"]';
const UNAVAILABLE = ':disabled, [disabled], [data-disabled], [aria-disabled="true"]';

const optionsOf = (group) =>
  [...group.querySelectorAll('[role="radio"]')].filter((option) => !option.matches(UNAVAILABLE));

// Roving tabindex: the checked option (or the first available one) is the
// group's single Tab stop.
function syncMoodTabStops(group) {
  const options = optionsOf(group);
  const checked = options.find((option) => option.getAttribute("aria-checked") === "true");
  options.forEach((option) => {
    option.tabIndex = option === (checked ?? options[0]) ? 0 : -1;
  });
}

function selectMood(button) {
  const group = button.closest(MOOD_GROUP);
  if (!group) return;
  group.querySelectorAll('[role="radio"]').forEach((option) => {
    option.setAttribute("aria-checked", String(option === button));
  });
  syncMoodTabStops(group);
  button.focus();
  group.dispatchEvent(new CustomEvent("worksheet-mood-change", {
    bubbles: true,
    detail: { value: button.dataset.mood ?? "" },
  }));
}

function onClick(event) {
  const button = event.target.closest?.(MOOD_OPTION);
  if (!button || button.matches(UNAVAILABLE)) return;
  selectMood(button);
}

function onKeyDown(event) {
  const current = event.target.closest?.(MOOD_OPTION);
  if (!current) return;
  const options = optionsOf(current.closest(MOOD_GROUP));
  const index = options.indexOf(current);
  if (index < 0) return;
  let next = index;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % options.length;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = options.length - 1;
  else return;
  event.preventDefault();
  selectMood(options[next]);
}

function syncAllMoodTabStops(root = document) {
  root.querySelectorAll?.(MOOD_GROUP).forEach(syncMoodTabStops);
}

export function mountWorksheetBehavior(root) {
  const onLocalClick = event => { if (root.nodeType === 9 && event.target.closest?.('n-worksheet')) return; onClick(event); };
  const onLocalKeyDown = event => { if (root.nodeType === 9 && event.target.closest?.('n-worksheet')) return; onKeyDown(event); };
  root.addEventListener('click', onLocalClick);
  root.addEventListener('keydown', onLocalKeyDown);
  syncAllMoodTabStops(root);
  const observer = new MutationObserver(() => syncAllMoodTabStops(root));
  observer.observe(root, { childList: true, subtree: true });
  return { destroy() { root.removeEventListener('click', onLocalClick); root.removeEventListener('keydown', onLocalKeyDown); observer.disconnect(); } };
}
