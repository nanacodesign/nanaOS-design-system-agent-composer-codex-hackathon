// Protected System counterpart metadata. The engine measures these pairs
// through its existing contrast/compositing path; this module contains no
// color values or independent calculations.
//
// Brand paint is limited to feedback planes and opt-in tones, so
// protected System colors are measured where they can sit on that paint:
// keyboard focus, destructive text, and status marks on a Brand plane.
import { INTERACTION_ROLE_MAP, TONE_ROLE_MAP } from './recipes.js';

const PLANE_SYSTEM_ROLES = Object.freeze({ ...TONE_ROLE_MAP, ...INTERACTION_ROLE_MAP });
const planes = Object.keys(PLANE_SYSTEM_ROLES);
const OPT_IN_TONE_NOTE = 'Advisory: opt-in Brand tones are painted only where a product chooses them.';
const ui = { wcag: 3, apca: 30, wcagCriterion: '1.4.11', apcaPolicy: 'ui' };
const text = { wcag: 4.5, apca: 60, wcagCriterion: '1.4.3', apcaPolicy: 'body' };

export const PROTECTED_COLOR_PAIR_RULES = Object.freeze([
  { token: 'state-focus', consumer: 'Keyboard focus ring', state: 'focus-visible', planes, criteria: ui, required: true },
  { token: 'status-error', consumer: 'Destructive outlined and transparent Button text', state: 'rest', planes, criteria: text, required: true },
  ...['success', 'warning', 'error'].map((kind) => ({
    token: 'status-' + kind, consumer: 'Status ' + kind + ' mark', state: 'status', planes,
    criteria: ui, required: false,
    note: 'Advisory potential pairing. The criterion applies when the mark carries required information; a decorative icon beside equivalent text does not acquire a new contrast requirement.',
  })),
]);

export const PROTECTED_COLOR_ROLE_IDS = Object.freeze([...new Set(PROTECTED_COLOR_PAIR_RULES.map(({ token }) => token))]);

/** Return descriptions for the engine's shared pair evaluator. */
export function protectedColorPairs({ theme, systemValue, brandValue, hasSystemRole }) {
  const pairs = [];
  const unchecked = [];
  for (const rule of PROTECTED_COLOR_PAIR_RULES) {
    if (!hasSystemRole(rule.token)) {
      unchecked.push({ role: rule.token, consumer: rule.consumer, theme, reason: 'The supplied System source does not include this protected counterpart.' });
      continue;
    }
    for (const plane of rule.planes) {
      const systemBackground = PLANE_SYSTEM_ROLES[plane];
      if (!hasSystemRole(systemBackground)) {
        unchecked.push({ role: plane, consumer: rule.consumer, theme, reason: 'The supplied System source does not include the baseline background.' });
        continue;
      }
      pairs.push({
        role: plane,
        consumer: rule.consumer,
        theme,
        state: rule.state,
        foreground: systemValue(rule.token, theme),
        background: brandValue(plane, theme),
        criteria: rule.criteria,
        // Opt-in tones are product-placed paint, so their pairs are advisory.
        required: rule.required && !Object.hasOwn(TONE_ROLE_MAP, plane),
        category: 'protected-system',
        note: Object.hasOwn(TONE_ROLE_MAP, plane) ? OPT_IN_TONE_NOTE : rule.note,
        baseline: {
          foreground: systemValue(rule.token, theme),
          background: systemValue(systemBackground, theme),
        },
      });
    }
  }
  return { pairs, unchecked };
}
