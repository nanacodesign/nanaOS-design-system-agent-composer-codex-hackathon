// =============================================================================
// Brand Machine role recipes.
//
// This is the authored role inventory used by the engine, contract metadata,
// catalog, and diagnostics. Keep role IDs stable: customizations target these
// IDs and light/dark themes, never generated CSS variable names.
// =============================================================================

export const THEMES = Object.freeze(["light", "dark"]);

// One existing System Semantic owns each Brand Semantic, and each role owns one
// Brand Semantic.
export const BRAND_SEMANTIC_BASES = Object.freeze({
  primary: 'action-primary',
  'primary-hover': 'action-primary-hover',
  'primary-pressed': 'action-primary-active',
  ink: 'foreground-default',
  'tone-dim1': 'background-dim1',
  'tone-dim2': 'background-dim2',
  'tone-dim3': 'background-dim3',
  'tone-dim4': 'background-dim4',
  'hover-background': 'state-hover-background',
  'active-background': 'state-active-background',
  'selected-background': 'state-selected-background',
});
export const BRAND_ROLE_IDS = Object.freeze(Object.keys(BRAND_SEMANTIC_BASES));
export function brandSemanticToken(role, brandCode) {
  const base = BRAND_SEMANTIC_BASES[role];
  if (!base || !brandCode) throw new Error('Brand Semantic requires an existing System role and brandCode.');
  return '--' + base + '-' + brandCode;
}
export function brandSemanticInfo(token) {
  const name = token.replace(/^--/, '');
  const bases = Object.entries(BRAND_SEMANTIC_BASES);
  if (bases.some(([, systemToken]) => systemToken === name)) return null;
  for (const [role, systemToken] of bases) {
    if (!name.startsWith(systemToken + '-')) continue;
    const brandCode = name.slice(systemToken.length + 1);
    if (/^[a-z][a-z0-9]*$/.test(brandCode)) return { role, systemToken, brandCode };
  }
  return null;
}
export const TEXT_MIN = Object.freeze({ wcag: 4.5, apca: 60 });
export const LARGE_MIN = Object.freeze({ wcag: 3, apca: 30 });

// Opt-in Brand tones. Products paint these canonical tokens
// explicitly; no scope, Surface ladder, or adapter applies them.
export const TONE_ROLE_MAP = Object.freeze({
  "tone-dim1": "background-dim1",
  "tone-dim2": "background-dim2",
  "tone-dim3": "background-dim3",
  "tone-dim4": "background-dim4",
});

// Brand feedback swaps these System state tokens inside Brand scopes.
export const INTERACTION_ROLE_MAP = Object.freeze({
  'hover-background': 'state-hover-background',
  'active-background': 'state-active-background',
  'selected-background': 'state-selected-background',
});

// Light Brand feedback reuses the tone ladder: hover dim1, selected
// dim2, pressed dim3, so feedback and tones share Primitives. Hover is the
// lightest cue because pointer motion reveals it; a current item stays visible
// one step stronger; pressed is the strongest cue resting labels read on.
export const INTERACTION_PLANE_TONES = Object.freeze({
  'hover-background': 'tone-dim1',
  'selected-background': 'tone-dim2',
  'active-background': 'tone-dim3',
});

// Dark Brand feedback reads the lightness of the System state plane it replaces
// (hover L32, selected L28 by default), so a Brand scope keeps the neutral UI's
// step order instead of the tone steps, which painted hover darker than the
// System hover it replaced. Pressed does not follow the System
// pressed plane (dim7, L48 on the 4 L Dark ladder): above L38 every
// example Seed's resting primary must rise past L84 to keep its label at Lc 60,
// which pushes hover into the L85 fill ceiling and collapses hover and pressed
// into one color. It reads dim4 (L36), the deepest rung under that limit, so
// the Brand press stays the strongest of its three planes. Tones keep their
// System steps.
export const DARK_FEEDBACK_LIGHTNESS_ROLES = Object.freeze({
  'hover-background': 'state-hover-background',
  'selected-background': 'state-selected-background',
  'active-background': 'background-dim4',
});

// The Brand Tag binding paints the resting primary. Neutral
// boundaries restate the System Tag fill from these tones, dim2 in both themes
//, and Brand Tag text pairs are measured on them.
export const TAG_BACKGROUND_TONES = Object.freeze({ light: 'tone-dim2', dark: 'tone-dim2' });

const both = (value) => ({ light: value, dark: value });
const themePair = (light, dark = light) => ({ light, dark });
/**
 * Fraction of the Seed's gamut utilization retained by every opaque Brand
 * plane, tones and feedback alike. Light planes sit on the sRGB
 * boundary for a fully saturated Seed, so no gray is mixed in; Dark keeps 60%
 * so deep planes stay colored without turning into saturated burgundy.
 */
export const PLANE_CHROMA_STRENGTH = Object.freeze({ light: 1, dark: 0.6 });

/**
 * Fraction of the Seed's gamut utilization retained by the hover, selected, and
 * pressed feedback planes. Light shares the tone strength so Light feedback keeps
 * sharing the tone Primitives. Dark feedback sits on the System state lightness
 * and keeps 25%, a faint Seed tint over the neutral plane, because the full tone
 * strength there read as a separate color from the resting primary.
 */
export const FEEDBACK_CHROMA_STRENGTH = Object.freeze({ light: 1, dark: 0.25 });
const planeTarget = (system) => both({ system });

// The primary family carries two more measured pairs on its own paint: links
// in resting primary text on System canvases, and the System thumb on the
// checked Switch track (rest, hover and pressed).
export const LINK_TEXT_CONSUMERS = Object.freeze(["Button link", "Empty", "Hover Card", "Content Layout", "Footer"]);
export const SWITCH_TRACK_CONSUMERS = Object.freeze(["Switch on track"]);

/** Canonical semantic recipe and consumer inventory. */
export const ROLE_RECIPES = Object.freeze({
  primary: {
    label: "Primary",
    purpose: "The normalized Seed as the shared resting color for primary fills, link foregrounds and the checked Switch track; consumer contrast is measured separately.",
    consumers: ["Button primary and link", "Chip brand selected fill", "Tabs brand selected fill and text", "Checkbox checked", "Radio selected", "Switch on track", "Slider indicator and knob", "Calendar selected day", "Empty", "Hover Card", "Content Layout", "Footer", "Feature Card title point line", "Badge primary icon or dot", "Table of Contents border marker", "Progress brand indicator (non-text)", "Catalog outlined Button border and label", "Callout brand note border, icon, and heading"],
    kind: "solid",
    state: "rest",
    target: both({ seed: true, system: "action-primary" }),
    chroma: "seed",
    group: "primary-action",
    contrast: "inverse-text",
  },
  "primary-hover": {
    label: "Primary hover",
    purpose: "Slightly brighter primary fill with Seed hue and relative saturation, painted on hovered primary fills. Text links and outlined labels keep resting primary on hover.",
    consumers: ["Button filled hover", "Chip selected hover", "Switch on track", "Slider indicator", "Calendar selected day"],
    kind: "solid",
    state: "hover",
    target: themePair({ system: "action-primary-hover", relativeTo: "action-primary", brightenBy: 4 }, { system: "action-primary-hover", relativeTo: "action-primary", brightenBy: 7 }),
    chroma: "seed",
    group: "primary-action",
    contrast: "inverse-text",
  },
  "primary-pressed": {
    label: "Primary pressed",
    purpose: "A readable filled pressed state between resting and hover brightness.",
    consumers: ["Button filled pressed", "Chip selected pressed", "Switch on track", "Slider indicator", "Calendar selected day"],
    kind: "solid",
    state: "pressed",
    target: themePair({ system: "action-primary-active", relativeTo: "action-primary", brightenBy: 2 }, { system: "action-primary-active", relativeTo: "action-primary", brightenBy: 3 }),
    chroma: "seed",
    group: "primary-action",
    contrast: "inverse-text",
  },
  ink: {
    label: "Ink",
    purpose: "Brand labels and icons using Seed chroma and hue; lightness is selected against declared contrast pairs.",
    consumers: ["Search Dialog mark and result action", "Badge text and number", "Table of Contents current and hover text", "Header and Footer hover icons", "Pagination brand current page", "Accordion brand trigger feedback", "List brand row feedback"],
    kind: "text",
    state: "default",
    target: both({ system: "foreground-default" }),
    chroma: "seed",
    contrast: "brand-text",
  },
  "tone-dim1": {
    label: "Tone dim1",
    purpose: "Opt-in opaque Brand tone at background-dim1 lightness with the Seed hue. Light retains the Seed's gamut fraction; Dark uses 60% of it. Products paint it explicitly; no scope applies it.",
    consumers: ["Product-owned Brand panels"],
    kind: "tone",
    state: "muted",
    target: planeTarget("background-dim1"),
    chroma: "seed",
  },
  "tone-dim2": {
    label: "Tone dim2",
    purpose: "Opt-in opaque Brand tone at background-dim2 lightness with the Seed hue, retaining the Seed's gamut fraction in Light and 60% in Dark.",
    consumers: ["Product-owned Brand panels", "Brand Tag fill (Light)"],
    kind: "tone",
    state: "emphasis",
    target: planeTarget("background-dim2"),
    chroma: "seed",
  },
  "tone-dim3": {
    label: "Tone dim3",
    purpose: "Opaque Brand tone at background-dim3 lightness with the Seed hue, retaining the Seed's gamut fraction in Light and 60% in Dark. Light pressed feedback shares it.",
    consumers: ["Product-owned Brand panels", "Brand pressed feedback (Light)"],
    kind: "tone",
    state: "strong",
    target: planeTarget("background-dim3"),
    chroma: "seed",
  },
  "tone-dim4": {
    label: "Tone dim4",
    purpose: "Opt-in opaque Brand tone at background-dim4 lightness with the Seed hue, retaining the Seed's gamut fraction in Light and 60% in Dark.",
    consumers: ["Product-owned Brand panels", "Brand Tag fill (Dark)"],
    kind: "tone",
    state: "strong",
    target: planeTarget("background-dim4"),
    chroma: "seed",
  },
  "hover-background": {
    label: "Hover background",
    purpose: "An opaque hover plane with the Seed hue: Light at dim1 (L98) sharing the tone recipe; Dark at the System hover lightness (L32) with 25% of the Seed's gamut fraction.",
    consumers: ["Accordion, List, Table of Contents, Pagination, and menu hover in Brand scopes"],
    kind: "feedback",
    state: "hover",
    target: planeTarget("state-hover-background"),
    chroma: "seed",
  },
  "active-background": {
    label: "Active background",
    purpose: "An opaque pressed plane with the Seed hue: Light at dim3 (L94) sharing the tone recipe; Dark at dim4 (L36), the deepest rung under the fill ceiling found, with 25% of the Seed's gamut fraction, the strongest feedback step.",
    consumers: ["Accordion, List, Pagination, and menu pressed state in Brand scopes"],
    kind: "feedback",
    state: "pressed",
    target: planeTarget("state-active-background"),
    chroma: "seed",
  },
  "selected-background": {
    label: "Selected background",
    purpose: "An opaque selected or current plane with the Seed hue: Light at dim2 (L96) sharing the tone recipe; Dark at the System selected lightness (L28) with 25% of the Seed's gamut fraction.",
    consumers: ["Pagination current page, Sidebar, Select, Combobox, Dropdown Menu, and Table selection in Brand scopes"],
    kind: "feedback",
    state: "selected",
    target: planeTarget("state-selected-background"),
    chroma: "seed",
  },
});

export const TONE_TEXT_ROLES = Object.freeze(["foreground-default", "foreground-dim1", "foreground-dim2", "foreground-dim3"]);
