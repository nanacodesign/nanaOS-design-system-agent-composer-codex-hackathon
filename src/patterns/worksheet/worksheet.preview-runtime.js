import { mountWorksheetBehavior } from './worksheet.mjs';
let controller;
export function initWorksheetBehavior() {
  if (!controller && typeof document !== 'undefined') controller = mountWorksheetBehavior(document);
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWorksheetBehavior, { once: true });
  else initWorksheetBehavior();
}
