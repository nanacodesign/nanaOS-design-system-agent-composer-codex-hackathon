// =============================================================================
// Variant notes — info tooltips on playground control legends.
//
// Every playground fieldset that drives a system variant gets an info button
// next to its legend; hovering or focusing it shows that variant's note from
// catalog/data/variant-notes.json. A Field's label and a Field Set's legend
// take the note through their own public API: the note becomes the host's
// description with descriptionPlacement="tooltip", so it is also the control's
// or the group's description for assistive technology. Only a label no Field
// owns (a lone Checkbox or Switch) gets the same info Button and Tooltip
// assembled here, with Field's shared field-description-tooltip classes. Component-specific behavior can opt into the
// same affordance with data-playground-info when it is not a public variant.
// Variant notes are authored once in src/catalog/variant-notes.json and reach
// this surface through catalog/data/variant-notes.json, so a new variant lights
// up here as soon as its note is written.
//
// Resolution is deliberately strict: a control belongs to a variant only when
// its name resolves to that variant AND every option it offers is part of the
// variant's value pool. That keeps a lookalike name (a demo-only `childCount`
// vs. the `count` variant) from borrowing an unrelated note. Controls that
// cannot be resolved automatically declare their axis with
// `data-variant-note="<variant-key>"` on the fieldset.
// =============================================================================

const DATA_URL = new URL('../../data/variant-notes.json', import.meta.url);
const CONTROLS_SELECTOR = '[data-playground-controls]';
const SLOT_LEGEND_SELECTOR = '.configuration__legend[slot="legend"]';
const LEGEND_SELECTOR = `${SLOT_LEGEND_SELECTOR}, fieldset > legend.field-legend, n-field .field__label, n-checkbox .checkbox-label, n-switch .switch-label`;
const NOTE_SELECTOR = '.field-description-tooltip';

let variantsPromise = null;

/** The text a reader gets from a label: hidden nodes, aria-hidden marks, and
 *  notes are skipped. */
function readLabelText(element) {
  if (!element) return '';
  const collect = (node) => [...node.childNodes].map((child) => {
    if (child.nodeType === 3) return child.data;
    if (child.nodeType !== 1 || child.matches(`[hidden], [aria-hidden="true"], ${NOTE_SELECTOR}`)) return '';
    return collect(child);
  }).join('');
  return collect(element).replace(/\s+/g, ' ').trim();
}

/** A legend's name. A Field names itself with its label attribute, which its
 *  label element renders beside any slotted label. */
function readLegendName(legend) {
  const field = legend.matches('.field__label') ? legend.closest('n-field') : null;
  return field?.getAttribute('label')?.trim() || readLabelText(legend);
}

function readControlLabel(control, fallback) {
  return readLabelText(control.closest('label')) || fallback;
}

/** Options of a Toggle Group or Select from its `options` JSON or `items`. */
function readChoiceItems(control) {
  const structured = control.getAttribute('options');
  if (structured) {
    try {
      const options = JSON.parse(structured);
      if (Array.isArray(options)) {
        return options.map((option) => ({
          value: String(option?.value ?? option?.label ?? ''),
          label: String(option?.label ?? option?.value ?? ''),
        }));
      }
    } catch {
      // Fall back to the items string.
    }
  }
  return String(control.getAttribute('items') || '')
    .split('|')
    .filter(Boolean)
    .map((entry) => {
      const [label, value = label] = entry.split(':');
      return { value, label };
    });
}

function loadVariants() {
  if (!variantsPromise) {
    variantsPromise = fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`Variant note request failed: ${response.status}`);
        return response.json();
      })
      .then((payload) => payload?.variants ?? {})
      .catch(() => ({}));
  }
  return variantsPromise;
}

function variantKey(value) {
  return String(value ?? '')
    .trim()
    .replace(/^variant:/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
}

/** The control name and the option values a fieldset offers. Configuration
 *  choices (Toggle Group, Select) carry the name as data-prop; radio controls
 *  carry it on the input. */
function readControl(fieldset) {
  const choice = fieldset.querySelector('n-toggle-group[data-prop], n-select[data-prop]');
  if (choice) {
    const items = readChoiceItems(choice).filter((item) => item.value !== '');
    return {
      name: choice.dataset.prop || '',
      values: items.map((item) => item.value),
      labels: items.map((item) => item.label || item.value),
    };
  }

  const radios = [...fieldset.querySelectorAll('input[type="radio"]')];
  if (radios.length > 0) {
    return {
      name: radios[0].name || '',
      values: radios.map((radio) => radio.value).filter((value) => value !== ''),
      labels: radios
        .map((radio) => readControlLabel(radio, radio.value))
        .filter((value) => value !== ''),
    };
  }

  const select = fieldset.querySelector('select[data-prop]');
  if (select) {
    return {
      name: select.dataset.prop || '',
      values: [...select.options].map((option) => option.value).filter((value) => value !== ''),
      labels: [...select.options]
        .map((option) => option.textContent?.trim() || option.value)
        .filter((value) => value !== ''),
    };
  }

  return null;
}

function resolveVariantKey(fieldset, variants) {
  const declared = fieldset.dataset.variantNote;
  if (declared !== undefined) {
    const key = variantKey(declared);
    return key && variants[key] ? key : '';
  }

  const control = readControl(fieldset);
  if (!control || control.values.length === 0) return '';

  const fits = (key) => {
    const variant = variants[key];
    if (!variant) return false;
    const pool = new Set(variant.values.map(String));
    return control.values.every((value) => pool.has(String(value)));
  };

  // `groupSize` and `childSize` drive the same `size` axis, so peel leading
  // segments until a variant fits. The value check above is what makes peeling
  // safe — a partial name match with foreign values is rejected.
  let segments = variantKey(control.name).split('-').filter(Boolean);
  while (segments.length > 0) {
    const key = segments.join('-');
    if (fits(key)) return key;
    segments = segments.slice(1);
  }
  return '';
}

/** Keep only the bullets that describe values offered by this control. Shared
 *  axes can collect values from several components, but a playground tooltip
 *  should not explain choices the reader cannot make there.
 *  Numeric values share one concise source/unit bullet instead of repeating the
 *  complete number list; show that bullet only when this control offers numbers. */
function noteForControl(fieldset, variant) {
  const control = readControl(fieldset);
  if (!control) return variant.note;

  // Explicit mappings often rewrite values as CSS classes; their visible labels
  // still carry the public variant values readers see beside the controls.
  const noteValues = fieldset.dataset.variantNote !== undefined ? control.labels : control.values;
  const offered = new Set(noteValues.map((value) => String(value).toLowerCase()));
  const hasNumericValue = noteValues.some((value) => /^-?\d+(?:\.\d+)?$/.test(String(value)));

  return String(variant.note)
    .split(/\r?\n/)
    .filter((line) => {
      const bullet = line.match(/^•\s+([^:]+):/);
      if (!bullet) return true;
      const label = bullet[1].trim();
      if (label === 'Numeric values') return hasNumericValue;
      return offered.has(label.toLowerCase());
    })
    .join('\n');
}

// Tooltip runs at its recipe defaults — solid, round, size 16, no delay.
// The catalog does not get its own tooltip look; the note becomes a Content
// Blocks Bulleted list in the default slot. Only `side` is configured, and it
// is positional, not decorative: top keeps the note off the row's own control
// (a right-side note covered Checkboxes beside the label). Tooltip shifts the
// popup inside the panel's overflow clip and flips below when top lacks room.
//
// The trigger is a transparent, icon-only Button at size 14, small enough to
// sit inline in dense chrome.
export function createVariantNoteTooltip(key, note, side = 'top') {
  const tooltip = document.createElement('n-tooltip');
  tooltip.className = 'field-description-tooltip';
  tooltip.setAttribute('side', side);

  const list = document.createElement('ul');
  list.className = 'compact-bulleted-list field-description-tooltip__list';
  note
    .split(/\r?\n/)
    .map((line) => line.replace(/^•\s*/, '').trim())
    .filter(Boolean)
    .forEach((text) => {
      const item = document.createElement('li');
      const content = document.createElement('span');
      content.className = 'content-block__text';
      content.textContent = text;
      item.append(content);
      list.append(item);
    });

  const trigger = document.createElement('n-button');
  trigger.slot = 'trigger';
  trigger.className = 'field-description-tooltip__trigger';
  trigger.setAttribute('surface', 'transparent');
  trigger.setAttribute('size', '14');
  trigger.setAttribute('slots', 'icon-only');
  trigger.setAttribute('icon', 'info');
  trigger.setAttribute('aria-label', `${key} — ${note}`);
  tooltip.append(list, trigger);

  return tooltip;
}

function decorate(legend, variants) {
  if (legend.dataset.variantNoteMounted === 'true') return;
  // A host that already shows its description in a Tooltip answers itself.
  const owner = noteHost(legend);
  if (owner?.descriptionPlacement === 'tooltip' && String(owner.description ?? '').trim()) {
    legend.dataset.variantNoteMounted = 'true';
    return;
  }
  // Slot content belongs to the consumer and survives Field Set hydration.
  // Metadata stays on its owning host, not the component's generated fieldset.
  const fieldset = legend.matches(SLOT_LEGEND_SELECTOR)
    ? legend.closest('n-field-set')
    : legend.closest('n-field') || legend.parentElement;
  if (!fieldset) return;

  // An authored note already answers this legend. The shared variant note would
  // sit beside it as a second info button on the same control, so the specific
  // note wins and the legend counts as decorated.
  if (legend.querySelector(NOTE_SELECTOR)) {
    legend.dataset.variantNoteMounted = 'true';
    return;
  }

  const customNote = fieldset.dataset.playgroundInfo?.trim();
  if (customNote) {
    const key = readLegendName(legend) || 'More information';
    legend.dataset.variantNoteMounted = 'true';
    legend.dataset.variantNoteKey = variantKey(key);
    mountNote(legend, key, customNote);
    return;
  }

  // A section titles a group of Fields that each answer their own variant; it
  // never borrows the note of its first control.
  if (fieldset.matches('n-field-set[kind="section"]')) {
    legend.dataset.variantNoteMounted = 'true';
    return;
  }

  const key = resolveVariantKey(fieldset, variants);
  const variant = key ? variants[key] : null;
  if (!variant?.note) return;
  const note = noteForControl(fieldset, variant);
  if (!note) return;

  legend.dataset.variantNoteMounted = 'true';
  legend.dataset.variantNoteKey = key;
  mountNote(legend, key, note);
}

/** The Field or Field Set whose label or legend this is, when it has one. */
function noteHost(legend) {
  if (legend.matches('.field__label')) return legend.closest('n-field');
  if (legend.matches(`${SLOT_LEGEND_SELECTOR}, fieldset > legend.field-legend`)) return legend.closest('n-field-set');
  return null;
}

/** A Field or Field Set with no description of its own takes the note as its
 *  description, shown in its Tooltip (descriptionPlacement="tooltip"). Any
 *  other label, or a host that already has a description, gets the Tooltip
 *  assembled here. */
function mountNote(legend, key, note, side = 'top') {
  const host = noteHost(legend);
  const hasDescription = host && (String(host.description ?? '').trim()
    || host.querySelector(':scope > [slot="description"]'));
  if (host && !hasDescription) {
    host.description = note;
    host.descriptionPlacement = 'tooltip';
    return;
  }
  legend.append(createVariantNoteTooltip(key, note, side));
}

// Field, Checkbox, and Switch render their labels when they hydrate, which can
// finish after the page is ready. Mount again as each such host renders.
const HYDRATING_HOSTS = 'n-field, n-checkbox, n-switch';

export function mountVariantNotes(root = document) {
  const scope = root instanceof Element || root instanceof Document ? root : document;
  const controls = [...scope.querySelectorAll(CONTROLS_SELECTOR)];
  mountLegends(controls);
  for (const host of controls.flatMap((group) => [...group.querySelectorAll(HYDRATING_HOSTS)])) {
    if (host.querySelector(LEGEND_SELECTOR)) continue;
    void customElements.whenDefined(host.localName)
      .then(() => host.updateComplete)
      .then(() => mountLegends(controls));
  }
}

function mountLegends(controls) {
  const legends = controls
    .flatMap((group) => [...group.querySelectorAll(LEGEND_SELECTOR)])
    .filter((legend) => !legend.querySelector(SLOT_LEGEND_SELECTOR))
    .filter((legend) => {
      if (!legend.matches('.checkbox-label, .switch-label')) return true;
      // A Checkbox or Switch inside a labelled Field is named by that label,
      // which owns the note. The authored label slot exists before Field
      // renders .field__label, so either one settles it.
      return !legend.closest('n-field')?.querySelector('.field__label, [slot="label"]');
    })
    .filter((legend) => legend.dataset.variantNoteMounted !== 'true');
  if (legends.length === 0) return;

  void loadVariants().then((variants) => {
    for (const legend of legends) decorate(legend, variants);
  });
}
