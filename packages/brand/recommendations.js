import { canonicalFamilyColor, deriveBrandTheme, deriveBrandTone, formatOklch } from './index.js';

function checkUsesTarget(check, target) {
  if (check.theme !== target.theme) return false;
  const visit = (value) => {
    if (!value || typeof value !== 'object') return false;
    if (value.role === target.role || value.roles?.some?.((role) => role === target.role)) return true;
    return Object.values(value).some((child) => typeof child === 'object' && visit(child));
  };
  return visit(check);
}

/**
 * Propose an explicit edit using the same complete engine result as Preview.
 * This is an on-demand search, never part of ordinary derivation. It changes
 * only the selected role/theme bindings and keeps all other authored edits.
 * Restoring generated colors is a different action: it removes bindings.
 */
export async function recommendBrandColor(theme, targets, { signal } = {}) {
  if (!theme?.config || !theme?.semantic || !theme?.report) throw new TypeError('Expected an effective Brand theme.');
  if (!Array.isArray(targets) || !targets.length) return null;
  const selected = targets.map(({ role, theme: scheme }) => {
    if (!theme.semantic[role]?.[scheme]) throw new TypeError('Unknown color target ' + role + '/' + scheme + '.');
    return { role, theme: scheme };
  });
  const keys = new Set(selected.map(({ role, theme: scheme }) => role + ':' + scheme));
  if (keys.size !== selected.length) throw new TypeError('Color targets must be unique.');
  const customizations = (theme.config.customizations ?? []).map((entry) => ({
    ...entry, targets: entry.targets.filter(({ role, theme: scheme }) => !keys.has(role + ':' + scheme)),
  })).filter((entry) => entry.targets.length);
  let id = 'contrast-recommendation';
  while (customizations.some((entry) => entry.id === id)) id += '-next';
  const base = theme.semantic[selected[0].role][selected[0].theme];
  const standard = theme.report.contrastStandard ?? 'apca';
  const isContrastCheck = (check) => Number.isFinite(check.criteria?.[standard]) && check.criteria[standard] > 0;
  const existingStateConcerns = new Set(theme.report.checks.filter((check) =>
    check.required !== false && !isContrastCheck(check) && !check.passed).map((check) => check.id));
  const seen = new Set();
  let trials = 0;
  const tryColor = async (value, explanation) => {
    signal?.throwIfAborted();
    // Propose exactly the color the C-free edit will store.
    const color = formatOklch(canonicalFamilyColor(value, theme.seed.requested));
    if (seen.has(color)) return null;
    seen.add(color);
    const result = deriveBrandTheme({
      ...theme.config,
      customizations: [...customizations, { id, targets: selected, color }],
    }, {
      system: theme._system,
      systemPrimitiveRefs: theme._systemPrimitiveRefs,
      systemPrimitiveColors: theme._systemPrimitiveColors,
    });
    const checks = result.report.checks.filter((check) => check.required !== false && selected.some((target) => checkUsesTarget(check, target)));
    trials += 1;
    const contrastChecks = checks.filter(isContrastCheck);
    // Generated states may already coincide when no brighter readable state
    // exists. Requiring one role edit to repair that whole family deadlocks
    // sequential corrections. Preserve existing concerns, but never introduce
    // a new one or waive any measured contrast criterion.
    const remainingStateConcerns = checks.filter((check) => !isContrastCheck(check) && !check.passed);
    if (contrastChecks.length && contrastChecks.every((check) => check.passed)
      && remainingStateConcerns.every((check) => existingStateConcerns.has(check.id))) return {
      color, targets: selected, basedOnRevision: theme.revision,
      checkedCombinations: contrastChecks.length,
      explanation: explanation + (remainingStateConcerns.length ? ' Existing non-contrast state concerns remain.' : ''),
    };
    // Let a browser paint and allow cancellation during a difficult shared edit.
    if (trials % 8 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    return null;
  };

  const unchanged = await tryColor(base, 'The current color meets the declared contrast checks for these targets.');
  if (unchanged) return unchanged;
  for (const alpha of [...new Set([base.alpha ?? 1, 1])]) {
    for (let distance = 0; distance <= 100; distance += 1) {
      for (const L of distance ? [base.L - distance, base.L + distance] : [base.L]) {
        if (L < 0 || L > 100) continue;
        const candidate = await tryColor({ ...deriveBrandTone(theme.seed.requested, L), alpha },
          alpha === (base.alpha ?? 1)
            ? 'Adjusts lightness while keeping the Seed hue and current opacity, with chroma fitted to sRGB. Other customizations are unchanged.'
            : 'Uses an opaque color with adjusted lightness, the Seed hue, and chroma fitted to sRGB. Other customizations are unchanged.');
        if (candidate) return candidate;
      }
    }
  }
  return null;
}
