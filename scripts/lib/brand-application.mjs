import { BRAND_ROLE_IDS, BRAND_SEMANTIC_BASES, ROLE_RECIPES, TONE_ROLE_MAP, INTERACTION_ROLE_MAP, TAG_BACKGROUND_TONES, TEXT_MIN, LARGE_MIN, THEMES, LINK_TEXT_CONSUMERS, SWITCH_TRACK_CONSUMERS } from '../../packages/brand/recipes.js';

// System canvases Brand text and action fills are measured against.
const SYSTEM_SURFACES = Object.freeze(['background-default', 'background-dim1', 'background-dim2']);
const PLANE_ROLES = Object.freeze({ ...TONE_ROLE_MAP, ...INTERACTION_ROLE_MAP });
const freeze = (value) => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
};
const token = (role) => role.startsWith('--') ? role : '--' + role;
const isPlane = (role) => Object.hasOwn(PLANE_ROLES, role);
function propertiesFor(kind) {
  if (kind === 'text') return ['color', 'fill', 'stroke'];
  if (kind === 'tone' || kind === 'feedback') return ['background-color'];
  return ['background-color', 'border-color', 'fill', 'stroke'];
}
// The name a consumer reads. Components read --brand-color-* bindings or the
// scope-swapped System state token; products paint canonical tones directly.
function consumerToken(role) {
  if (Object.hasOwn(INTERACTION_ROLE_MAP, role)) return INTERACTION_ROLE_MAP[role];
  if (Object.hasOwn(TONE_ROLE_MAP, role)) return BRAND_SEMANTIC_BASES[role] + '-{brandCode}';
  return 'brand-color-' + role;
}

export const BRAND_APPLICATIONS = freeze(BRAND_ROLE_IDS.map((role) => {
  const recipe = ROLE_RECIPES[role];
  const kind = recipe.kind;
  return {
    id: role,
    role,
    token: consumerToken(role),
    kind,
    state: recipe.state,
    consumers: [...recipe.consumers],
    paint: {
      properties: propertiesFor(kind),
      mode: 'solid',
    },
    legalBackgrounds: kind === 'text' ? [...SYSTEM_SURFACES] : [],
    onColor: kind === 'solid'
      ? { token: 'foreground-inverse', required: true }
      : isPlane(role)
        ? { token: 'foreground-default', required: true }
        : { token: null, required: false },
    criteria: TEXT_MIN,
  };
}));

export const BRAND_SCOPE_METADATA = freeze({
  attribute: 'data-brand-color',
  values: ['brand', 'system'],
  note: 'brand selects Seed-derived actions and hover, pressed, and selected feedback; system selects System colors. Canvases and planes are always System.',
});

const applicationByRole = new Map(BRAND_APPLICATIONS.map((application) => [application.role, application]));
// Component-facing --brand-color-* bindings.
export const BRAND_BINDING_ROLE_IDS = Object.freeze(BRAND_ROLE_IDS.filter((role) => !isPlane(role)));
export const BRAND_ROLE_NAMES = Object.freeze([...BRAND_BINDING_ROLE_IDS.map((role) => '--brand-color-' + role), '--brand-color-tag-background']);

function roleMetadata(role) {
  const recipe = ROLE_RECIPES[role];
  const application = applicationByRole.get(role);
  const plane = isPlane(role);
  const contractKind = recipe.kind === 'text' ? 'ink' : plane ? recipe.kind : 'solid';
  const legalBackgrounds = application.legalBackgrounds.length ? application.legalBackgrounds : ['background-default'];
  return {
    '$description': recipe.purpose,
    '$extensions': {
      intent: recipe.kind,
      usage: [...recipe.consumers],
      constraints: [
        'semantic-only',
        ...(plane ? ['background-only', 'never-foreground'] : []),
        ...(recipe.kind === 'tone' ? ['opt-in-product-paint'] : []),
        ...(recipe.kind === 'text' ? ['foreground-only'] : []),
      ],
      accessibility: {
        algorithm: 'APCA',
        reference: 'WCAG21',
        checkedThemes: [...THEMES],
        legalBackgrounds: legalBackgrounds.map(token),
        note: 'The report lists the actual foreground, composited background, state, measured values, and criterion for each checked combination.',
      },
      paint: {
        kind: contractKind,
        properties: application.paint.properties,
        mode: application.paint.mode,
        state: application.state,
        interaction: ['hover', 'pressed', 'selected'].includes(recipe.state) ? 'identity-state' : 'identity',
        legalBackgrounds: legalBackgrounds.map(token),
        onColor: {
          token: application.onColor.token ? token(application.onColor.token) : null,
          required: application.onColor.required,
          composed: false,
        },
        measuredTier: {
          name: 'body',
          apca: application.criteria.apca,
          wcag: application.criteria.wcag,
        },
        ...(recipe.kind === 'solid' && role.startsWith('primary') ? { edgeTier: { name: 'ui', apca: LARGE_MIN.apca, wcag: LARGE_MIN.wcag } } : {}),
      },
    },
  };
}

const TAG_BACKGROUND_METADATA = {
  '$description': 'Brand Tag fill binding: the resting primary. Neutral boundaries restate the System Tag fill, the dim2 rung in both themes.',
  '$extensions': {
    intent: 'tone',
    usage: ['Filled Tag with appearance="brand"'],
    constraints: ['semantic-only', 'background-only', 'never-foreground'],
    accessibility: {
      algorithm: 'APCA',
      reference: 'WCAG21',
      checkedThemes: [...THEMES],
      legalBackgrounds: SYSTEM_SURFACES.map(token),
      note: 'Tag text keeps System foreground-default, dim1, dim2, and dim3; those pairs are measured on the ' + TAG_BACKGROUND_TONES.light + ' (Light) and ' + TAG_BACKGROUND_TONES.dark + ' (Dark) tones.',
    },
    paint: {
      kind: 'tone',
      properties: ['background-color'],
      mode: 'solid',
      state: 'default',
      interaction: 'identity',
      legalBackgrounds: SYSTEM_SURFACES.map(token),
      onColor: { token: '--foreground-default', required: true, composed: false },
      measuredTier: { name: 'body', apca: TEXT_MIN.apca, wcag: TEXT_MIN.wcag },
    },
  },
};

export const BRAND_METADATA = freeze({
  ...Object.fromEntries(BRAND_ROLE_IDS.map((role) => [role, roleMetadata(role)])),
  'tag-background': TAG_BACKGROUND_METADATA,
});

export function brandApplicationPairs({ themes = THEMES } = {}) {
  const pairs = [];
  const add = ({ id, theme, role, consumer, state, foreground, background, kind, criteria, base }) => {
    pairs.push({
      id,
      theme,
      role,
      consumer,
      state,
      kind,
      foreground: token(foreground),
      background: token(background),
      ...(base ? { base: token(base) } : {}),
      criteria: { wcag: criteria.wcag, apca: criteria.apca },
      wcagFloor: criteria.wcag,
      apcaFloor: criteria.apca,
    });
  };
  const planeToken = (role) => consumerToken(role);
  for (const theme of themes) {
    for (const [role, recipe] of Object.entries(ROLE_RECIPES)) {
      if (role.startsWith('primary')) {
        add({ id: theme + ':' + role + ':inverse-text', theme, role, consumer: recipe.consumers.join(', '), state: recipe.state, foreground: 'foreground-inverse', background: 'brand-color-' + role, kind: 'action', criteria: TEXT_MIN });
        add({ id: theme + ':' + role + ':system-thumb', theme, role, consumer: SWITCH_TRACK_CONSUMERS.join(', '), state: recipe.state, foreground: 'background-thumb', background: 'brand-color-' + role, kind: 'switch-track', criteria: LARGE_MIN });
        if (role === 'primary') {
          for (const background of ['hover-background', 'active-background']) {
            add({ id: theme + ':primary:ink-on-' + background, theme, role, consumer: 'Button outlined/transparent and unselected Chip label', state: ROLE_RECIPES[background].state, foreground: 'brand-color-primary', background: planeToken(background), kind: 'text-on-interaction', criteria: TEXT_MIN });
          }
          for (const surface of [...SYSTEM_SURFACES, ...Object.keys(TONE_ROLE_MAP)]) {
            add({ id: theme + ':primary:link-text:' + surface, theme, role, consumer: LINK_TEXT_CONSUMERS.join(', '), state: recipe.state, foreground: 'brand-color-primary', background: isPlane(surface) ? planeToken(surface) : surface, kind: 'text', criteria: TEXT_MIN });
          }
        }
        for (const surface of SYSTEM_SURFACES) {
          add({ id: theme + ':' + role + ':edge:' + surface, theme, role, consumer: recipe.consumers.join(', '), state: recipe.state, foreground: 'brand-color-' + role, background: surface, kind: 'edge', criteria: LARGE_MIN });
        }
      } else if (Object.hasOwn(INTERACTION_ROLE_MAP, role)) {
        for (const foreground of ['foreground-default', 'brand-color-ink']) {
          add({ id: theme + ':' + role + ':' + foreground, theme, role, consumer: recipe.consumers.join(', '), state: recipe.state, foreground, background: planeToken(role), kind: 'text-on-interaction', criteria: TEXT_MIN });
        }
      } else if (Object.hasOwn(TONE_ROLE_MAP, role)) {
        for (const foreground of ['foreground-default', 'foreground-dim1', 'foreground-dim3']) {
          add({ id: theme + ':' + foreground + ':' + role, theme, role, consumer: 'System ' + foreground, state: recipe.state, foreground, background: planeToken(role), kind: 'system-text-on-brand-tone', criteria: TEXT_MIN });
        }
      } else if (role === 'ink') {
        for (const surface of [...SYSTEM_SURFACES, ...Object.keys(TONE_ROLE_MAP)]) {
          add({ id: theme + ':' + role + ':' + surface, theme, role, consumer: recipe.consumers.join(', '), state: recipe.state, foreground: 'brand-color-' + role, background: isPlane(surface) ? planeToken(surface) : surface, kind: 'text', criteria: TEXT_MIN });
        }
      }
    }
  }
  return pairs;
}

export const BRAND_APPLICATION_PAIR_IDS = Object.freeze(brandApplicationPairs().map(({ id }) => id));
