import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parseTextCompositionAddress,
  formatTextCompositionAddress,
  createTextCompositionRecordFromAddress,
  normalizeTextComposition,
  renderTextCompositionMarkup,
  renderTextCompositionPrompt,
} from '../src/patterns/text-composition/text-composition.mjs';

const checkboxRecord = (props = {}) => {
  const record = createTextCompositionRecordFromAddress('g20/checkbox:16/body:16:dim3');
  record.slots[0].props = props;
  record.copy.checkbox = 'Receive updates';
  return record;
};

test('checkbox addresses round-trip at every supported size and preserve mixed rows', () => {
  for (const size of ['14', '16', '18']) {
    const id = `g20/headline:24/body:16:dim3/checkbox:${size}+button:16`;
    assert.equal(parseTextCompositionAddress(formatTextCompositionAddress(id)).id, id);
    const markup = renderTextCompositionMarkup(id);
    assert.equal((markup.match(/<n-checkbox\b/g) ?? []).length, 1);
    assert.match(markup, new RegExp(`<n-checkbox[^>]+size="${size}"`));
    assert.match(markup, /<n-button\b/);
  }
  assert.throws(() => parseTextCompositionAddress('g20/checkbox:20'), /size/);
  assert.throws(() => parseTextCompositionAddress('g20/checkbox:16:dim3'), /address/);
});

test('checkbox copy names the actual component and metadata retains its slot', () => {
  const record = checkboxRecord({ name: 'newsletter-consent', value: 'updates', required: true });
  const normalized = normalizeTextComposition(record);
  const markup = renderTextCompositionMarkup(record, { copy: { checkbox: 'Agree to newsletter' } });
  assert.match(markup, /class="typography-composition__checkbox" data-composition-role="checkbox" data-composition-slot="checkbox"/);
  assert.match(markup, /<n-checkbox[^>]+name="newsletter-consent"[^>]+value="updates"[^>]+label="Agree to newsletter" required><\/n-checkbox>/);
  assert.doesNotMatch(markup, /<input\b| checked\b/);
  assert.equal(normalized.slots[0].component, 'checkbox');
  assert.equal(normalized.metadata.slotSignature, 'checkbox-16/body-16-dim3');
  assert.deepEqual(normalized.metadata.utilities, ['typography-body-16']);
  assert.match(renderTextCompositionPrompt(record), /Checkbox \(neutral, 16, name="newsletter-consent"/);
});

test('checkbox attributes escape content and preserve explicit state', () => {
  const dangerous = '"<&\'>';
  const markup = renderTextCompositionMarkup(checkboxRecord({
    appearance: 'brand',
    name: dangerous,
    value: dangerous,
    label: dangerous,
    description: dangerous,
    checked: true,
    required: true,
    disabled: true,
    invalid: true,
  }));
  for (const attribute of ['name', 'value', 'label', 'description']) {
    assert.ok(markup.includes(`${attribute}="&quot;&lt;&amp;&#39;&gt;"`), `${attribute} is escaped`);
  }
  assert.match(markup, /appearance="brand"/);
  assert.match(markup, / required checked disabled invalid><\/n-checkbox>/);
});

test('checkbox props reject unsupported keys, sizes, appearances and boolean values', () => {
  assert.throws(() => renderTextCompositionMarkup(checkboxRecord({ onClick: 'run()' })), /onClick is not supported/);
  assert.throws(() => renderTextCompositionMarkup(checkboxRecord({ appearance: 'system' })), /appearance/);
  assert.throws(() => renderTextCompositionMarkup(checkboxRecord({ size: '14' })), /must match/);
  assert.throws(() => renderTextCompositionMarkup(checkboxRecord({ required: 'sometimes' })), /boolean/);
});

test('checkbox foreground persists through record serialization and reports its shared ink', () => {
  const record = JSON.parse(JSON.stringify(checkboxRecord({ textForeground: 'dim3' })));
  const normalized = normalizeTextComposition(record);
  const markup = renderTextCompositionMarkup(record);
  assert.equal(normalized.slots[0].props.textForeground, 'dim3');
  assert.deepEqual(normalized.metadata.foregrounds, ['--foreground-dim3']);
  assert.deepEqual(normalized.metadata.tokens.foregrounds, ['--foreground-dim3']);
  assert.match(markup, /class="typography-composition__checkbox"[^>]+data-composition-foreground="dim3"/);
  assert.match(renderTextCompositionPrompt(record), /Checkbox \([^\n]+foreground-dim3/);
  assert.equal(normalizeTextComposition(checkboxRecord()).slots[0].props.textForeground, 'default');
});

test('checkbox foreground only accepts semantic values and rejects attribute injection', () => {
  for (const textForeground of ['red', '--foreground-dim3', 'dim3" onclick="run()']) {
    assert.throws(() => renderTextCompositionMarkup(checkboxRecord({ textForeground })), /foreground/);
  }
});

test('hidden checkbox slots leave no control and reset the first visible row gap', () => {
  const record = checkboxRecord();
  const options = { hiddenSlots: ['checkbox'] };
  const markup = renderTextCompositionMarkup(record, options);
  assert.doesNotMatch(markup, /<n-checkbox\b|data-composition-role="checkbox"/);
  assert.match(markup, /data-composition-line="1" data-composition-gap-before="0"/);
  assert.doesNotMatch(renderTextCompositionPrompt(record, options), /Item \d+ — Checkbox/);
  assert.throws(() => renderTextCompositionMarkup(record, { hiddenSlots: ['missing'] }), /unknown slot/);
});
