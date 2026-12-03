import assert from 'node:assert/strict';
import test from 'node:test';
import { BRAND_SEEDS, brandSeed, deriveBrandTheme, formatOklch, parseColor } from '../index.js';
import { buildBrandSeeds, describeSeed } from '../../../scripts/build-brand-seeds.mjs';

test('every listed seed passes the strict APCA report in both themes and both gamuts', () => {
  assert.ok(BRAND_SEEDS.length >= 6);
  for (const entry of BRAND_SEEDS) {
    const { report } = deriveBrandTheme({ seed: entry.seed, exportPolicy: 'strict', themes: ['light', 'dark'] });
    assert.equal(report.exportStatus, 'ready', entry.id);
    assert.equal(report.errors.length, 0, entry.id);
    assert.equal(report.warnings.length, 0, entry.id);
    assert.deepEqual(report.scope.themes, ['light', 'dark'], entry.id);
    assert.deepEqual(report.scope.gamuts, ['srgb', 'p3'], entry.id);
    // A required pair may fail only where the System fails by itself.
    const brandFailures = report.checks.filter((check) => check.required && !check.passed && check.cause !== 'system-baseline-failure');
    assert.deepEqual(brandFailures.map((check) => check.id), [], entry.id);
  }
});

test('the published record is what the engine reports now', () => {
  for (const entry of BRAND_SEEDS) {
    assert.equal(entry.seed, formatOklch(parseColor(entry.seed)), `${entry.id} is canonical OKLCH`);
    const { hex, checks, wcag } = describeSeed(entry.seed);
    assert.deepEqual({ hex: entry.hex, checks: entry.checks, wcag: entry.wcag }, { hex, checks, wcag }, entry.id);
  }
});

test('the list is the generator output, with unique ids', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(BRAND_SEEDS)), buildBrandSeeds());
  assert.equal(new Set(BRAND_SEEDS.map((entry) => entry.id)).size, BRAND_SEEDS.length);
  assert.equal(brandSeed('blue')?.label, 'Blue');
  assert.equal(brandSeed('missing'), undefined);
});

test('a seed that is too light for a resting fill is not ready', () => {
  const { report } = deriveBrandTheme({ seed: 'oklch(90% 0.15 100)', exportPolicy: 'strict', themes: ['light', 'dark'] });
  assert.equal(report.exportStatus, 'strict-blocked');
});
