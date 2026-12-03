import {
  createTextCompositionRecordFromAddress,
  renderTextCompositionMarkup,
} from '../../../src/patterns/text-composition/text-composition.mjs';
import { resolveTextCompositionSize } from '../../../src/capabilities/text-composition-size.mjs';

// The catalog input keeps the size-16 baseline. Resolve from it on each render
// so changing List size never compounds a previous size change.
// The same returned markup feeds the stage, Code, and Prompt for AI.
export function renderListPlaygroundLabels(playground, html, value, targetSize = '16') {
  const baselineAddress = String(value ?? '').trim();
  const input = playground.querySelector('[data-prop="labelComposition"]');
  const error = playground.querySelector('#list-label-composition-error');
  let record;
  let message = '';
  try {
    if (baselineAddress) {
      const composition = resolveTextCompositionSize({
        address: baselineAddress,
        baseSize: '16',
        overflow: 'clamp',
      }, targetSize);
      record = createTextCompositionRecordFromAddress(composition.id);
    }
  } catch (cause) {
    message = `Invalid Text Composition address. ${cause.message}`;
  }
  input?.setAttribute('aria-invalid', String(Boolean(message)));
  if (error) {
    error.hidden = !message;
    error.textContent = message;
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  for (const label of template.content.querySelectorAll('[data-list-label-copy]')) {
    const rowCopy = JSON.parse(label.getAttribute('data-list-label-copy'));
    label.removeAttribute('data-list-label-copy');
    if (!record) continue;
    const copy = Object.fromEntries(record.slots.map((slot) => [
      slot.contentKey,
      record.slots.length === 1 && slot.kind === "typography"
        ? label.textContent
        : rowCopy[slot.role] ?? rowCopy.title ?? label.textContent,
    ]));
    const composition = document.createElement('template');
    composition.innerHTML = renderTextCompositionMarkup(record, { copy });
    composition.content.firstElementChild.classList.add('list__item-label');
    composition.content.firstElementChild.setAttribute('data-content-slot', 'label');
    label.replaceWith(composition.content);
  }
  if (record?.slots.some((slot) => slot.scale)) {
    const container = document.createElement('div');
    container.setAttribute('data-type-container', 'display');
    container.append(template.content);
    return container.outerHTML;
  }
  return template.innerHTML;
}
