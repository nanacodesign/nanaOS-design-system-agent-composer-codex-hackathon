import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import {
  CONTAINER_STYLE_FILLED_CAPABILITY,
  CONTAINER_STYLE_FILLED_VALUES,
  containerStyleAttributes,
} from "../../capabilities/surface/container-style";

const CARD_HOVER_EFFECTS = ["border", "shadow", "media-zoom"] as const;
const CARD_SIZES = ["14", "16", "18"] as const;
const CARD_RADII = ["0", "4", "8", "12", "16", "24", "32"] as const;
const CARD_MEDIA_PLACEMENTS = [
  "top",
  "top-inner",
  "top-separate",
  "bottom",
  "bottom-inner",
  "bottom-separate",
  "inline-start",
  "inline-start-inner",
  "inline-start-separate",
  "inline-end",
  "inline-end-inner",
  "inline-end-separate",
] as const;
const CARD_MEDIA_RATIOS = ["16-9", "3-2", "1-1"] as const;
const CARD_MEDIA_BORDERS = ["none", "auto"] as const;
const CARD_MEDIA_SIZES = ["auto", "match-content"] as const;
const CARD_ACTION_PLACEMENTS = ["none", "top", "footer", "both"] as const;
const CARD_ACTION_PRESETS = ["icon", "button", "button-pair", "menu"] as const;
const CARD_MEDIA_TONES = ["color", "grayscale"] as const;
const CARD_MEDIA_PLAYBACKS = ["none", "hover"] as const;
const CARD_CLICK_AREAS = ["action", "card"] as const;
const CARD_SELECT_PLACEMENTS = ["top-start", "bottom-end"] as const;
const CARD_SELECT_VISIBILITIES = ["visible", "auto-hide"] as const;
const CARD_TRUNCATES = ["none", "ellipsis"] as const;
const CARD_INLINE_MEDIA_PLACEMENTS = [
  "inline-start",
  "inline-start-inner",
  "inline-start-separate",
  "inline-end",
  "inline-end-inner",
  "inline-end-separate",
] as const;

type CardSurface = (typeof CONTAINER_STYLE_FILLED_VALUES)[number];
type CardSize = (typeof CARD_SIZES)[number];
type CardRadius = (typeof CARD_RADII)[number];
type CardMediaPlacement = (typeof CARD_MEDIA_PLACEMENTS)[number];
type CardMediaRatio = (typeof CARD_MEDIA_RATIOS)[number];
type CardMediaBorder = (typeof CARD_MEDIA_BORDERS)[number];
type CardMediaSize = (typeof CARD_MEDIA_SIZES)[number];
type CardActionPlacement = (typeof CARD_ACTION_PLACEMENTS)[number];
type CardActionPreset = (typeof CARD_ACTION_PRESETS)[number];
type CardMediaTone = (typeof CARD_MEDIA_TONES)[number];
type CardMediaPlayback = (typeof CARD_MEDIA_PLAYBACKS)[number];
type CardClickArea = (typeof CARD_CLICK_AREAS)[number];
type CardSelectPlacement = (typeof CARD_SELECT_PLACEMENTS)[number];
type CardSelectVisibility = (typeof CARD_SELECT_VISIBILITIES)[number];
type CardTruncate = (typeof CARD_TRUNCATES)[number];

// Clicks on these stay with the control (or open popup) they land on; a
// card-wide click only forwards from the card's passive regions.
const CARD_NESTED_CONTROL_SELECTOR =
  'a[href], button, input, select, textarea, label, summary, details, dialog, [popover], [contenteditable]:not([contenteditable="false"]), video[controls], audio[controls], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="option"], [role="tab"], [role="dialog"], [tabindex]:not([tabindex="-1"])';
// The touch fallback plays a preview once most of the card is on screen.
const CARD_MEDIA_PLAYBACK_VISIBLE_SHARE = 0.6;
// A touch held this long on a selectable card selects it: the hold Reorder
// Handle and Tree use. A held touch that drifts further is a scroll.
// Behaviour, not paint: no token describes them.
const CARD_TOUCH_HOLD_MS = 400;
const CARD_TOUCH_SLOP = 8;

function isInlineMediaPlacement(value: CardMediaPlacement): boolean {
  return (CARD_INLINE_MEDIA_PLACEMENTS as readonly string[]).includes(value);
}

const CARD_MEDIA_SAMPLE_IMAGE =
  '<img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">';
const CARD_PREVIEW_ACTION_BUTTONS =
  '<div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Details</span></n-button><n-button size="14" surface="filled"><span class="button__label">Select</span></n-button></div>';
const CARD_PREVIEW_INLINE_START_ACTION_CONTENT =
  '<div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Compact decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair</span></span></div>' +
  CARD_PREVIEW_ACTION_BUTTONS +
  "</div>";
const CARD_PREVIEW_INLINE_START_INNER_ACTION_CONTENT =
  '<div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start inner actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Inset choices.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair</span></span></div>' +
  CARD_PREVIEW_ACTION_BUTTONS +
  "</div>";
const CARD_PREVIEW_INLINE_END_ACTION_CONTENT =
  '<div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Decisions lead media.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair</span></span></div>' +
  CARD_PREVIEW_ACTION_BUTTONS +
  "</div>";
const CARD_PREVIEW_INLINE_END_INNER_ACTION_CONTENT =
  '<div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end inner actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Inset trailing choices.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair</span></span></div>' +
  CARD_PREVIEW_ACTION_BUTTONS +
  "</div>";
const CARD_PREVIEW_INLINE_START_ACTION_HTML =
  '<n-card surface="outlined" media-placement="inline-start" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_MEDIA_SAMPLE_IMAGE +
  CARD_PREVIEW_INLINE_START_ACTION_CONTENT +
  "</n-card>";
const CARD_PREVIEW_INLINE_START_ACTION_WEB_COMPONENT_HTML =
  '<n-card surface="outlined" media-placement="inline-start" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_MEDIA_SAMPLE_IMAGE +
  CARD_PREVIEW_INLINE_START_ACTION_CONTENT +
  "</n-card>";
const CARD_PREVIEW_INLINE_START_INNER_ACTION_HTML =
  '<n-card surface="outlined" media-placement="inline-start-inner" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_MEDIA_SAMPLE_IMAGE +
  CARD_PREVIEW_INLINE_START_INNER_ACTION_CONTENT +
  "</n-card>";
const CARD_PREVIEW_INLINE_START_INNER_ACTION_WEB_COMPONENT_HTML =
  '<n-card surface="outlined" media-placement="inline-start-inner" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_MEDIA_SAMPLE_IMAGE +
  CARD_PREVIEW_INLINE_START_INNER_ACTION_CONTENT +
  "</n-card>";
const CARD_PREVIEW_INLINE_END_ACTION_HTML =
  '<n-card surface="outlined" media-placement="inline-end" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_PREVIEW_INLINE_END_ACTION_CONTENT +
  CARD_MEDIA_SAMPLE_IMAGE +
  "</n-card>";
const CARD_PREVIEW_INLINE_END_ACTION_WEB_COMPONENT_HTML =
  '<n-card surface="outlined" media-placement="inline-end" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_PREVIEW_INLINE_END_ACTION_CONTENT +
  CARD_MEDIA_SAMPLE_IMAGE +
  "</n-card>";
const CARD_PREVIEW_INLINE_END_INNER_ACTION_HTML =
  '<n-card surface="outlined" media-placement="inline-end-inner" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_PREVIEW_INLINE_END_INNER_ACTION_CONTENT +
  CARD_MEDIA_SAMPLE_IMAGE +
  "</n-card>";
const CARD_PREVIEW_INLINE_END_INNER_ACTION_WEB_COMPONENT_HTML =
  '<n-card surface="outlined" media-placement="inline-end-inner" media-ratio="1-1" media-border="auto" media-size="match-content">' +
  CARD_PREVIEW_INLINE_END_INNER_ACTION_CONTENT +
  CARD_MEDIA_SAMPLE_IMAGE +
  "</n-card>";
const CARD_SURFACE_NESTING_CARDS =
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 1</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>' +
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 2</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>' +
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 3</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>' +
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 4</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>' +
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 5</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>' +
  '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 6</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></article>';
const CARD_SURFACE_NESTING_WC_CARDS =
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 1</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>' +
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 2</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>' +
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 3</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>' +
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 4</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>' +
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 5</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>' +
  '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Card 6</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">One rung above the group.</span></div></n-card>';

const CARD_SURFACE_NESTING_PREVIEW_CSS = `
.card-surface-nesting-demo {
  display: grid;
  grid-template-columns: repeat(3, minmax(var(--track-140), 1fr));
  gap: var(--spacing-16);
  box-sizing: border-box;
  inline-size: min(var(--container-full), var(--container-720));
  padding: var(--spacing-16);
  /* No background here by design: the wrapper carries data-surface, so the
     surface-elevation rule paints it — the group at depth 1 and the
     six sibling cards one rung apart at depth 2 (dark: 20 -> 22; light: dim1
     wrapper under white cards). The keyline keeps the group edge readable in
     dark, where depth 1 lands on the page plane. */
  border: var(--border-width-1) solid var(--border-a20);
  border-radius: var(--border-radius-12);
}

.card-surface-nesting-demo > :is(.card, n-card),
.card-surface-nesting-demo > n-card > .card {
  inline-size: var(--container-full);
}
`;

const CARD_PREVIEW_VIDEO_SOURCE =
  'src="/assets/placeholders/media/objects-loop.mp4" poster="/assets/placeholders/media/objects-loop-poster.jpg"';
// The preview is decorative: the card text names the subject.
const CARD_PREVIEW_VIDEO_MEDIA =
  `<video class="card__media" ${CARD_PREVIEW_VIDEO_SOURCE} muted loop playsinline preload="none" aria-hidden="true"></video>`;

// Recipe metadata is read statically, so example copy is joined from these
// literal pieces rather than built by helper functions.
const CARD_PREVIEW_TITLE =
  '<div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">';
const CARD_PREVIEW_BODY =
  '</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">';
const CARD_PREVIEW_TAG =
  '</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">';
const CARD_PREVIEW_END = "</span></span></div>";

// The marked Open is the keyboard stop; clicking elsewhere on the card reaches
// it too, and it opens the subject in a Dialog the consumer owns.
const CARD_PREVIEW_OPEN_START =
  `<div class="card__footer"><n-button data-card-primary-action aria-haspopup="dialog" size="14" surface="filled" onclick="document.getElementById('`;
const CARD_PREVIEW_OPEN_END =
  `').open=true"><span class="button__label">Open</span></n-button></div>`;

// One sentence of content for the Border radius rows, so only the corner differs.
const CARD_PREVIEW_RADIUS_CONTENT =
  '<div class="card__content"><h3 class="card__title">A framed card</h3><p class="card__description">The outer corner follows border-radius.</p></div>';

const CARD_PREVIEW_VIDEO_CARD_HTML =
  '<n-card surface="outlined" hover-effects="shadow" media-placement="top" media-ratio="16-9" media-border="auto" media-tone="grayscale" media-playback="hover" click-area="card" action-placement="footer" action-preset="button">' +
  CARD_PREVIEW_VIDEO_MEDIA +
  `${CARD_PREVIEW_TITLE}Objects in motion${CARD_PREVIEW_BODY}Grey at rest. Hover to play in colour, click to open.${CARD_PREVIEW_TAG}Video${CARD_PREVIEW_END}` +
  `${CARD_PREVIEW_OPEN_START}card-video-card-dialog${CARD_PREVIEW_OPEN_END}` +
  "</n-card>" +
  `<n-dialog id="card-video-card-dialog" heading="Objects in motion" size="600"><n-media><video ${CARD_PREVIEW_VIDEO_SOURCE} controls playsinline preload="metadata"></video></n-media></n-dialog>`;

const cardRecipe = defineRecipe({
  name: "Card",
  slug: "card",
  reconciliation: {
    signals: ["card", "tile", "panel-card"],
  },
  tag: "n-card",
  description:
    "Composable surface for content and actions about a single subject.",
  version: "6.0.0",
  source: "src/components/card/card.recipe.ts",
  summary:
    "Presentational Card surface with Container style's filled set (outlined, elevated, filled, filled-hairline), numeric size, media placement/ratio/size, and nested action layout. Only the root .card surface is required; every child content region is optional. Text stacks use nanaOS Text Compositions, and nested buttons, links, and form controls retain their own semantics and behavior. Card always renders an article and owns no navigation, selection, or availability policy. Parent patterns and consumer compositions own those interactions. hoverEffects combines border, shadow, and media-zoom feedback for a card a person acts on: clickArea=\"card\" with its primary action marked, or an interactive action composition; a link never wraps the Card. mediaTone grays media at rest and restores colour while the card is hovered, focused, or playing; mediaPlayback plays a muted video preview on hover; clickArea=\"card\" forwards a pointer click anywhere on the card to its marked primary action, which stays the keyboard stop. The dragged prop only paints movement feedback supplied by a parent collection.",
  props: [
    {
      name: "hoverEffects",
      type: "string",
      default: "shadow media-zoom",
      description: "Space-separated visual effects for a Card with clickArea=\"card\" or marked interactive: border, shadow, media-zoom. Defaults to shadow media-zoom. In Dark, shadow also raises the surface one Surface level. Combine any effects; an empty string disables them. Static cards retain their own behavior; interactive compositions must provide a native action for keyboard access.",
    },
    {
      name: "surface",
      attribute: "surface",
      type: [...CONTAINER_STYLE_FILLED_VALUES],
      default: "filled-hairline",
      description: "Card surface, Container style's filled set. filled-hairline is the default and draws the a10 hairline with no shadow, and in Dark paints the floating rung, as elevated does; outlined draws the a20 border; elevated adds the a10 hairline and the floating shadow; filled paints the same Surface background as outlined with a transparent border of the same width and no shadow. A separate media placement draws no frame, so the surface does not apply there.",
    },
    {
      name: "borderRadius",
      attribute: "border-radius",
      type: [...CARD_RADII],
      default: "16",
      description: "Outer card corner radius in pixels. Omitted uses 16 at every size, the block radius Code, Media, and Callout use, so a Card matches the blocks around it. An explicit value overrides it. Inside a Content Layout that sets a border-radius, the layout's value is painted. Inner media follow the painted radius: it minus half the card's padding, stepped down to a radius token and never below 0 (the shape nested radius rule).",
    },
    { name: "size", type: ["14", "16", "18"], default: "16", description: "Base text size in pixels. Padding, internal spacing, and related anatomy follow the selected size. An omitted size follows the nearest size context, else 16." },
    {
      name: "mediaPlacement",
      type: [
        "top",
        "top-inner",
        "top-separate",
        "bottom",
        "bottom-inner",
        "bottom-separate",
        "inline-start",
        "inline-start-inner",
        "inline-start-separate",
        "inline-end",
        "inline-end-inner",
        "inline-end-separate",
      ],
      default: "top",
      description:
        "Placement contract for .card__media. top and bottom are full-bleed; top-inner and bottom-inner inset media within the card gutter with rounded corners. Inline-start and inline-end media sit flush to the card edge in a reserved media rail; inline-start-inner and inline-end-inner keep media inside the card gutter. The separate placements (top-separate, bottom-separate, inline-start-separate, inline-end-separate) draw no frame: the media and the copy are two parts one card space apart, the media takes the card radius on every corner, and the surface does not apply.",
    },
    {
      name: "mediaRatio",
      type: ["16-9", "3-2", "1-1"],
      default: "16-9",
      description:
        "Media ratio for .card__media. Geometry comes from the global media frame capability in src/capabilities/media/_frame.scss: 16-9 uses --media-frame-ratio-16-9, 3-2 uses --media-frame-ratio-3-2, and 1-1 uses --media-frame-ratio-1-1. Inline media placements normalize to 1-1.",
    },
    {
      name: "mediaBorder",
      type: ["none", "auto"],
      default: "none",
      description:
        "Optional media boundary. none leaves .card__media unbordered; auto draws only the edge that separates flush media from card content, or all edges for inner and separate media placements.",
    },
    {
      name: "mediaSize",
      type: ["auto", "match-content"],
      default: "auto",
      description:
        "Inline media sizing strategy. auto uses the size media rail; match-content measures the rendered content/action block and exposes that size through --card-media-size.",
    },
    {
      name: "mediaTone",
      type: [...CARD_MEDIA_TONES],
      default: "color",
      description:
        "Colour of .card__media at rest. color keeps it as authored; grayscale grays it (--interaction-media-rest-grayscale) and restores colour while the card is hovered, focused within, or playing a preview, so a grid of media reads as one set.",
    },
    {
      name: "mediaPlayback",
      type: [...CARD_MEDIA_PLAYBACKS],
      default: "none",
      description:
        "Video behavior for a video in .card__media. none leaves playback to the consumer; hover plays it muted while the card is hovered or focused, or while most of it is in view where the pointer cannot hover, then pauses and rewinds. It never plays under reduced motion. Use preload=\"none\" with a poster so nothing downloads before the first play.",
    },
    {
      name: "clickArea",
      type: [...CARD_CLICK_AREAS],
      default: "action",
      description:
        "Pointer target of the card's primary action. action keeps clicks on nested actions only; card forwards a click anywhere else on the card to the nested link or Button marked data-card-primary-action, and enables the interactive hover feedback. The marked action stays the single keyboard stop and accessible name, and its keyboard ring is drawn on the card's edge; other controls, text selections, and disabled cards keep their own behavior.",
    },
    {
      name: "actionPlacement",
      type: ["none", "top", "footer", "both"],
      default: "none",
      description:
        "Where nested action components are placed: top action, footer action row, both, or none.",
    },
    {
      name: "actionPreset",
      type: ["icon", "button", "button-pair", "menu"],
      default: "icon",
      description:
        "Action content preset used by documentation and preview tooling.",
    },
    {
      name: "interactive",
      type: "boolean",
      default: false,
      description: "Enables hover and press feedback for a consumer-owned action Card that has no single primary action for clickArea=\"card\". Visual feedback only: provide a native Button for keyboard activation and own the pointer action in the composition. Card remains a non-focusable article. aria-disabled or inert on the host suppresses feedback; the consumer owns availability.",
    },
    {
      name: "dragged",
      type: "boolean",
      default: false,
      description:
        "Dragged visual state. Parent sortable or kanban patterns own drag mechanics, reorder state, and accessible move actions.",
    },
    {
      name: "selected",
      type: "boolean",
      default: false,
      description:
        "Draws the card selected: a persistent primary border on a framed card, or round the picture of a separate placement, which has no frame. A checked Checkbox in the select slot draws the same on its own, so set selected when the pattern selects the card another way, such as a Radio in its copy.",
    },
    {
      name: "selectPlacement",
      attribute: "select-placement",
      type: [...CARD_SELECT_PLACEMENTS],
      default: "top-start",
      systemIndex: true,
      description:
        "The corner of the picture the select slot stands in: top-start, as a file grid shows it, or bottom-end, as a photo grid shows it. Without a picture it is that corner of the card.",
    },
    {
      name: "selectVisibility",
      attribute: "select-visibility",
      type: [...CARD_SELECT_VISIBILITIES],
      default: "visible",
      systemIndex: true,
      description:
        "When the select slot shows. visible keeps it in view. auto-hide shows it while the pointer is over the card, while it has keyboard focus and while it is checked; where nothing can hover it stays hidden, and a touch held on the card presses it instead. A parent pattern sets visible on every card once something is selected.",
    },
    {
      name: "truncate",
      type: [...CARD_TRUNCATES],
      default: "none",
      systemIndex: true,
      description:
        "How the copy's lines end when they are longer than the card. none wraps them. ellipsis keeps every line of the copy (a Text Composition's title, body and tag roles, and .card__title, .card__description and .card__body) to one line and cuts it with an ellipsis before it would wrap; a tag row stays on one line, its last Tag shrinks and ends in an ellipsis, and what still does not fit is clipped at the row's end. The same word, values and behaviour as Hover Card, List and Radio truncate, without fade. The full text stays in the DOM, so assistive technology reads all of it.",
    },
    {
      name: "mediaLoading",
      attribute: "media-loading",
      type: "boolean",
      default: false,
      description:
        "The picture's file is still uploading. Set, .card__media rests grey and still, whatever the pointer does, a 24 Spinner turns on a round plate at its centre (the plate File Upload gives the Spinner on an uploading tile, one size up), and the card is aria-busy; the card's words say how far it is (such as Uploading · 56%). When the browser cannot draw the file yet (an HEIC photo outside Safari, an upload seen from another device, a page reloaded mid-upload), the picture's place holds <n-skeleton class=\"card__media\" shape=\"inherit\" animated=\"false\">, a still placeholder that takes the place's size and corners. The HTML attribute is media-loading.",
    },
    {
      name: "mediaLoadingLabel",
      attribute: "media-loading-label",
      type: "string",
      default: "Loading",
      description: "Accessible name of the Spinner over a picture still uploading, such as Uploading launch-film.mp4; the Spinner's status says it. The HTML attribute is media-loading-label.",
    },
  ],
  sizeRelations: {
    "axis": "size",
    "anchor": "textTypography",
    "relations": {
      "textTypography": {
        "kind": "typography-style",
        "family": "body",
        "progression": "strict",
        "values": {
          "14": "body-14-style",
          "16": "body-16-style",
          "18": "body-18-style"
        }
      },
      "inlinePadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      },
      "contentGap": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-6",
          "16": "--spacing-8",
          "18": "--spacing-10"
        }
      },
      "blockPadding": {
        "kind": "semantic-token",
        "family": "spacing",
        "progression": "strict",
        "values": {
          "14": "--spacing-12",
          "16": "--spacing-16",
          "18": "--spacing-20"
        }
      }
    },
    "invariants": {
      "activationTarget": "--target-size-32"
    },
    context: {
      participates: true,
      fallback: "16",
      governs: "the card: outer and media insets, action and leading tracks, row rhythm, and copy type",
      markers: ['.card[data-size="{size}"]'],
    },
  },
  variants: {
    hoverEffects: [...CARD_HOVER_EFFECTS],
    surface: [...CONTAINER_STYLE_FILLED_VALUES],
    size: ["14", "16", "18"],
    borderRadius: [...CARD_RADII],
    mediaPlacement: [
      "top",
      "top-inner",
      "top-separate",
      "bottom",
      "bottom-inner",
      "bottom-separate",
      "inline-start",
      "inline-start-inner",
      "inline-start-separate",
      "inline-end",
      "inline-end-inner",
      "inline-end-separate",
    ],
    mediaRatio: ["16-9", "3-2", "1-1"],
    mediaBorder: ["none", "auto"],
    mediaSize: ["auto", "match-content"],
    mediaTone: [...CARD_MEDIA_TONES],
    mediaPlayback: [...CARD_MEDIA_PLAYBACKS],
    clickArea: [...CARD_CLICK_AREAS],
    selectPlacement: [...CARD_SELECT_PLACEMENTS],
    selectVisibility: [...CARD_SELECT_VISIBILITIES],
    truncate: [...CARD_TRUNCATES],
    actionPlacement: ["none", "top", "footer", "both"],
    actionPreset: ["icon", "button", "button-pair", "menu"],
  },
  defaults: {
    hoverEffects: "shadow media-zoom",
    interactive: false,
    surface: "filled-hairline",
    size: "16",
    borderRadius: "16",
    mediaPlacement: "top",
    mediaRatio: "16-9",
    mediaBorder: "none",
    mediaSize: "auto",
    mediaTone: "color",
    mediaPlayback: "none",
    clickArea: "action",
    selected: false,
    selectPlacement: "top-start",
    selectVisibility: "visible",
    truncate: "none",
    mediaLoading: false,
    mediaLoadingLabel: "Loading",
    actionPlacement: "none",
    actionPreset: "icon",
  },
  playgroundSlots: {
    values: ["leading", "media", "select", "media-tag", "content", "top-action", "footer"],
    defaults: ["media", "content"],
    allowEmpty: true,
  },
  slots: [
    {
      name: "default",
      description:
        "Card content. Compose the slot with nanaOS Typography Text Compositions and components directly. Use g16/title:16/body:14/tag:14 for title/body/tag stacks, g16/title:16/body:14 for a product's name and one sentence before its n-price, g16/title:16/label:12/title:20 when a title/label/value stack is needed, and n-button, n-icon, n-avatar, or n-avatar-group for nested controls and visuals. Card-owned classes are only layout hooks for regions such as .card__leading, .card__media, .card__action, .card__footer.",
      className: "card__content",
      element: "div",
      textComposition: ["g16/title:16/body:14/tag:14", "g16/title:16/body:14", "g16/title:16/label:12/title:20"],
    },
    {
      name: "select",
      description:
        "The card's selection control: one n-checkbox with floating, show-label=false and click-area=control, named for what it selects; its shape is rectangle or round. The card stands it over the picture at selectPlacement and shows it by selectVisibility. The consumer owns its checked state and hears checkbox-change.",
      className: "card__select",
      element: "div",
    },
    {
      name: "media-tag",
      description:
        "One n-tag over the picture's bottom start corner, such as a video's length (0:08): passive metadata that says what the picture is, read with the card's text. The card stands it in the layer over the picture, apart from the select slot's corners; it takes no pointer. The card paints it as a light plate in both themes: --background-default under --foreground-default in Light, --background-inverse under --foreground-inverse in Dark; the Tag's surface, appearance and emphasis do not repaint it.",
      className: "card__media-tag",
      element: "div",
    },
  ],
  externalSource: {
    name: "Android Card reference",
    url: "https://github.com/material-components/material-components-android/blob/master/docs/components/Card.md",
    importedConcepts: [
      "elevated, filled, filled-hairline, and outlined surface variants",
      "container surface, media placement, and nested component composition",
      "dragged visual state",
      "theme-owned color, typography, shape, and shadow customization",
    ],
  },
  tokens: {},
  states: ["default", "hover", "active", "focus-visible", "dragged"],
  capabilities: {
    surface: {
      containerStyle: CONTAINER_STYLE_FILLED_CAPABILITY,
    },
    motion: { reducedMotion: "instant" },
    media: {
      source: "src/capabilities/media/_frame.scss",
      frameRatios: {
        "16-9": "ratio-16-9",
        "3-2": "ratio-3-2",
        "1-1": "ratio-1-1",
      },
      propertyTokens: [
        "--media-frame-ratio-16-9",
        "--media-frame-ratio-3-2",
        "--media-frame-ratio-1-1",
      ],
      selectors: [
        ".media-frame",
        ".media-frame--ratio-16-9",
        ".media-frame--ratio-3-2",
        ".media-frame--ratio-1-1",
        ".media-frame--comfort-tone",
        ".media-frame--ambient-tone",
        '.media-frame[data-ratio="16-9"]',
        '.media-frame[data-ratio="3-2"]',
        '.media-frame[data-ratio="1-1"]',
        '.media-frame[data-tone="comfort"]',
        '.media-frame[data-tone="ambient"]',
      ],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Card renders a non-focusable article. Links, buttons, and selection controls in a composition own their native semantics, focus, keyboard behavior, and availability.",
      "A link never wraps a Card: the article inside a link leaves the link without an accessible name. A card with one destination puts the link on its title, marks it data-card-primary-action and sets clickArea=\"card\".",
      "interactive enables visual hover and press feedback without making the article a button. The composition must supply a native Button for keyboard access and own pointer activation; do not wrap nested controls in a link or button.",
      "clickArea=\"card\" keeps the article non-focusable: the nested link or Button marked data-card-primary-action is the one keyboard stop and carries the accessible name, and while it has keyboard focus the card's edge draws the ring and the action draws none (WCAG 2.4.7, 2.4.11). A pointer click elsewhere on the card is forwarded to it; clicks on other nested controls, text selections, and aria-disabled, data-disabled, or inert cards are not.",
      "mediaPlayback=\"hover\" videos are decorative previews: keep them muted and give them aria-hidden=\"true\" when the card text already names the subject, and put essential information in text. Playback never starts under prefers-reduced-motion.",
      "The select slot holds a Checkbox named for what it selects; it keeps its checkbox role, its 32px target and its keyboard. With selectVisibility auto-hide it stays in the tab order and shows on keyboard focus. Where nothing can hover, a touch held 400ms on the card presses it. A card whose Checkbox is checked, or whose selected is set, draws the selected state: a primary border on a framed surface, or round the picture of a separate placement. One choice among cards is a Radio Group in the parent pattern.",
      "mediaLoading is a picture still arriving: the card is aria-busy, the Spinner over the picture is a status named by mediaLoadingLabel, the grey picture keeps its alternative text, and the card's words name the file and how far it is. A Skeleton standing in the picture's place is aria-hidden.",
      "Dragged cards need a parent collection that owns drop targets, order state, keyboard move controls, single-pointer alternatives, and live announcements; Card only paints the supplied dragged state.",
      "When using .card__action, ensure the nested action has its own accessible label.",
    ],
    requiresFocusVisible: false,
    keyboard: {},
  },
  constraints: [
    "Use as a single framed surface, not nested card stacks.",
    "A product card is a Card composition, never a Feature Card: the picture as .card__media with its width, height and alternative text, the name and one sentence as a Text Composition (g16/title:16/body:14) followed by a Price with display inside .card__content, and the product's own buy form in .card__footer: a form with method and action and one submit Button. The card itself is not a link, because a form cannot sit inside one; link the name to the product's page when it has one. The name's heading rank is the consumer's, and an omitted Price takes the Card's size. The form posts natively, so the card works with no script.",
    "Only .card is required; child content regions are optional and should be included only when the content needs them.",
    "Outer .card owns the framing grid. Full-bleed top and bottom media remove outer block padding; direct Typography Text Compositions, .card__content, and footer/action regions own their own size padding. top-inner and bottom-inner retain the size gutter on every outer edge, take the card radius minus half that gutter (the shape nested radius rule), and preserve the selected media ratio. Place media before or after content in document order to match the placement.",
    "Default visual treatment is filled-hairline: the a10 hairline and no shadow, on the Surface background, which in Dark is the floating rung. The imported reference defaults to outlined, which stays a value.",
    "A separate media placement is the unframed card: a picture with its copy beside, below or above it, as in a media shelf or a file grid. The card paints no edge, fill or shadow whatever its surface; the media takes the card radius on every corner and mediaBorder=\"auto\" on every edge; the copy, the leading and the footer stand one card space from the media, the gap every placement keeps. Under or over a stacked separate media (top-separate, bottom-separate) they start where the picture's corner ends, in from its edge by the radius, and a top action's drawn mark ends the same distance in from the other edge, on the copy's first line. Border and shadow hover effects have no frame to draw on, so media-zoom is its only hover feedback.",
    "hoverEffects is a space-separated set of border, shadow, and media-zoom; default shadow media-zoom. A Card with clickArea=\"card\" and a marked primary action, or an n-card interactive action composition, drives feedback; a link never wraps a Card. Empty disables these three effects, never keyboard focus. Hover requires a hover-capable pointer. In Dark, shadow also paints the next brighter Surface level; Light keeps the resting level, and authored backgrounds still win. Active deepens the edge and releases shadow, lift, and zoom. Media zoom crops inside the original media bounds and is disabled by reduced motion. Card geometry and text size stay fixed.",
    "Every Card paints its own title and description, whatever foreground the Text Composition gave them: the title rests on --foreground-dim1 and the description on --foreground-dim3, and while the Card is hovered they lift to --foreground-default and --foreground-dim2, so its words stand out under the pointer and the title still leads. It covers the Text Composition standing in the Card or in .card__content, and .card__title / .card__description; a List, a Table or another component inside keeps its own colors. hoverEffects does not change it: an empty set keeps the text lift. A touch pointer has no hover, so the text stays at rest.",
    "surface follows the shared Container style capability, its filled set: every value paints the Surface background and keeps a 1px border, so switching surface never moves content. The parent-supplied dragged treatment uses existing nanaOS semantic tokens directly without adding pure alias CSS custom properties.",
    "Card adopts Surface levels by default. Its neutral host counts once before and after rendering; the rendered data-surface root paints that rung. Light is front-anchored and Dark is back-anchored. No explicit theme is required: the OS or nearest data-theme chooses the scheme. Use data-surface-levels=\"off\" on Card or an ancestor for opaque baseline paint; nearest auto restores levels without rebasing depth. State and intentional exception paints remain available. Keep ordinary containers automatic; the numeric pins data-surface=\"1\" to \"8\" fix one Light rung for an intentional leaf adjustment and leave Dark automatic. Uniform mixed-depth containers can share an off scope.",
    "Size 14, 16, or 18 anchors the base text and coordinates padding, internal spacing, and related anatomy. An omitted size follows the nearest size context, else 16.",
    "Media placement and action placement describe layout regions. They do not create content; consumers still decide which composed components to render.",
    "Media borders are opt-in through mediaBorder=\"auto\" / data-media-border=\"auto\". Card owns which edge is bordered; the media frame capability owns only shared media geometry tokens.",
    "Inline-start and inline-end media are edge-aligned by default. All inline media placements reserve at least the media rail inline size, normalize media ratio to 1-1, and do not collapse when copy is short. Inline media and the content beside them center on each other, so a taller content block keeps the media square and inside the card padding. Use mediaSize=\"match-content\" only when inline media should become a square matched to the rendered content/action block. Use inline-start-inner or inline-end-inner when the media should stay inside the card gutter with the nested inner radius. Inline placements take no .card__leading: the leading belongs to a card with no media or a top or bottom media.",
    "Card owns presentation. Compose navigation with a native link on the title marked data-card-primary-action (clickArea=\"card\" makes the whole card its target), actions with Button, and selection with a Checkbox in the select slot or a Radio in the copy; the card places the select slot, shows it and draws the selected state. Parent patterns own the selection: its state, ranges, sweeps and select all. clickArea=\"card\" only widens the pointer target of the marked primary action; what that action opens stays with the consumer.",
    "mediaTone and mediaPlayback act on .card__media and any video inside it. Grayscale composes with the Dark comfort filter and transitions with Motion intents; playback marks the playing card with data-media-playing, which also restores its colour.",
    "Do not use dragged without an application-level keyboard, single-pointer, and screen reader move affordance.",
    "Card does not own reorder mechanics; use a parent sortable, kanban, or ordering pattern for drag/drop and keyboard movement.",
    "Content-based layout tweaks use .card-scoped :has() selectors only; they are progressive enhancement for padding and header alignment.",
    "Card owns no fixed inline-size, block-size, max-inline-size, or max-block-size. Consumers size a single card by placing it in a parent layout, applying a consumer-owned host class, or setting the host/container dimensions.",
    "The reference widths used in the catalog are preview-only documentation, not a Card component API.",
  ],
  previewCss:
    '\n.card-preview-cell {\n  /*\n    Preview-only width frame for the reference layout.\n\n    Do not copy this wrapper as part of the Card API. The Card component stays\n    fluid with inline-size: 100% and intentionally does not set width, height,\n    max-width, or max-height. Product code owns those values at the layout\n    boundary: a grid cell, a sidebar slot, a dialog body, or a consumer class\n    such as .profile-card { inline-size: var(--container-360); }.\n\n    This frame exists only so the catalog can show documented reference widths\n    without clipping content or teaching consumers that Card should carry\n    intrinsic page sizing.\n  */\n  inline-size: min(var(--container-full), var(--dimension-360));\n  display: grid;\n  gap: var(--spacing-12);\n}\n\n.card-preview-cell--wide {\n  inline-size: min(var(--container-full), var(--container-520));\n}\n\n.card-preview-cell > :is(.card, n-card),\n.card-preview-cell > n-card > .card {\n  inline-size: var(--container-full);\n}\n\n.preview-table[data-preview="media-placement"] .data-table--preview > tbody > tr:has(.card[data-media-placement^="inline"]) .data-table__preview-items {\n  padding-block-start: var(--spacing-16);\n  padding-block-end: var(--spacing-16);\n}\n\n.card-drag-demo {\n  position: relative;\n  display: grid;\n  gap: var(--spacing-8);\n  inline-size: min(var(--container-full), var(--container-520));\n}\n\n.card-drag-demo__items {\n  display: grid;\n  gap: var(--spacing-8);\n}\n\n.card-drag-demo__item.card {\n  grid-template-columns:\n    var(--spacing-8)\n    var(--dimension-24)\n    var(--spacing-8)\n    minmax(var(--dimension-0), 1fr)\n    var(--spacing-16);\n  grid-template-areas: ". drag . text .";\n  /* Size rule: sortable demo cards carry no data-size attribute, so their\n     padding must match the Card default size (16). Do not drop this to 12 —\n     12 is the opt-in [data-size="12"] modifier, not the default. */\n  padding-block: var(--spacing-16);\n  transition:\n    border-color var(--enter-200),\n    background-color var(--enter-200),\n    box-shadow var(--enter-200),\n    transform var(--enter-200);\n}\n\n.card-drag-demo__item.card > .card__drag-handle {\n  position: relative;\n  grid-area: drag;\n  grid-column: 2;\n  grid-row: 1;\n  align-self: start;\n  justify-self: start;\n  inset-block-start: var(--spacing-negative-4);\n  inline-size: var(--dimension-24);\n  block-size: var(--dimension-24);\n  min-inline-size: var(--dimension-24);\n  min-block-size: var(--dimension-24);\n}\n\n.card-drag-demo__item.card > .typography-composition {\n  grid-area: text;\n  grid-column: 4;\n  grid-row: 1;\n  min-inline-size: var(--dimension-0);\n  align-self: start;\n}\n\n.card-drag-demo__item[draggable="true"] {\n  cursor: grab;\n}\n\n.card-drag-demo__item[draggable="true"]:active {\n  cursor: grabbing;\n}\n\n.card-drag-demo__item[data-drop-target] {\n  border-color: var(--border-a80);\n  background: var(--state-active-background);\n}\n\n.card-drag-demo__item[data-dragged] {\n  transform: translateY(var(--spacing-negative-1));\n}\n\n.card-drag-demo__status {\n  position: absolute;\n  inline-size: var(--dimension-1);\n  block-size: var(--dimension-1);\n  margin: var(--spacing-0);\n  overflow: hidden;\n  clip-path: inset(50%);\n  white-space: nowrap;\n}\n\n.card-supported-token-list {\n  grid-template-columns: minmax(var(--track-160), max-content) minmax(0, 1fr);\n}\n  ' +
      CARD_SURFACE_NESTING_PREVIEW_CSS +
      `

/* Parent movement composition owns keyboard focus on its movable list items. */
:where(html:not([data-focus-source="pointer"])) .card-drag-demo__item:focus-visible {
  outline: var(--focus-ring-width) var(--focus-ring-style) var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset-2);
}

[data-playground-id="card-playground"] [data-playground-stage] {
  inline-size: min(var(--container-full), var(--dimension-360));
}

[data-playground-id="card-playground"] [data-playground-stage] > n-card,
[data-playground-id="card-playground"] [data-playground-stage] > n-card > .card {
  inline-size: var(--container-full);
}
`,
  previewGroupOrder: [
    "Surfaces",
    "Border radius",
    "Hover effects",
    "State",
    "Size",
    "Media placement",
    "Media ratio",
    "Media tone",
    "Media playback",
    "Click area",
    "Select slot",
    "Upload",
    "Action placement",
    "Action preset",
    "Parent-owned movement",
    "Content patterns",
  ],
  events: [],
  examples: [
    {
      "id": "hover-none",
      "title": "No effects",
      "previewLabel": "empty",
      "group": "Hover effects",
      "props": {
        "hoverEffects": ""
      },
      "html": "<n-card hover-effects=\"\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>No effects</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>",
      "webComponentHtml": "<n-card hover-effects=\"\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>No effects</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>"
    },
    {
      "id": "hover-border",
      "title": "border",
      "previewLabel": "border",
      "group": "Hover effects",
      "props": {
        "hoverEffects": "border"
      },
      "html": "<n-card hover-effects=\"border\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>border</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>",
      "webComponentHtml": "<n-card hover-effects=\"border\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>border</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>"
    },
    {
      "id": "hover-shadow",
      "title": "shadow",
      "previewLabel": "shadow",
      "group": "Hover effects",
      "props": {
        "hoverEffects": "shadow"
      },
      "html": "<n-card hover-effects=\"shadow\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>shadow</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>",
      "webComponentHtml": "<n-card hover-effects=\"shadow\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>shadow</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>"
    },
    {
      "id": "hover-media-zoom",
      "title": "media-zoom",
      "previewLabel": "media-zoom",
      "group": "Hover effects",
      "props": {
        "hoverEffects": "media-zoom"
      },
      "html": "<n-card hover-effects=\"media-zoom\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>media-zoom</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>",
      "webComponentHtml": "<n-card hover-effects=\"media-zoom\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>media-zoom</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>"
    },
    {
      "id": "hover-border-shadow-media-zoom",
      "title": "border shadow media-zoom",
      "previewLabel": "border shadow media-zoom",
      "group": "Hover effects",
      "props": {
        "hoverEffects": "border shadow media-zoom"
      },
      "html": "<n-card hover-effects=\"border shadow media-zoom\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>border shadow media-zoom</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>",
      "webComponentHtml": "<n-card hover-effects=\"border shadow media-zoom\" click-area=\"card\"><img class=\"card__media\" src=\"/assets/placeholders/media/object-blue-orb.webp\" alt=\"\"><div class=\"card__content\"><h3 class=\"card__title\"><a href=\"#card-playground\" data-card-primary-action>border shadow media-zoom</a></h3><p class=\"card__description\">Hover, hold to press, or focus its title link.</p></div></n-card>"
    },
    {
      id: "border-radius-0",
      title: "0",
      previewLabel: "border-radius=0",
      group: "Border radius",
      props: { borderRadius: "0" },
      html: '<n-card border-radius="0">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="0">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-4",
      title: "4",
      previewLabel: "border-radius=4",
      group: "Border radius",
      props: { borderRadius: "4" },
      html: '<n-card border-radius="4">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="4">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-8",
      title: "8",
      previewLabel: "border-radius=8",
      group: "Border radius",
      props: { borderRadius: "8" },
      html: '<n-card border-radius="8">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="8">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-12",
      title: "12",
      previewLabel: "border-radius=12",
      group: "Border radius",
      props: { borderRadius: "12" },
      html: '<n-card border-radius="12">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="12">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-16",
      title: "16",
      previewLabel: "border-radius=16",
      group: "Border radius",
      props: { borderRadius: "16" },
      html: '<n-card border-radius="16">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="16">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-24",
      title: "24",
      previewLabel: "border-radius=24",
      group: "Border radius",
      props: { borderRadius: "24" },
      html: '<n-card border-radius="24">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="24">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      id: "border-radius-32",
      title: "32",
      previewLabel: "border-radius=32",
      group: "Border radius",
      props: { borderRadius: "32" },
      html: '<n-card border-radius="32">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
      webComponentHtml: '<n-card border-radius="32">' + CARD_PREVIEW_RADIUS_CONTENT + "</n-card>",
    },
    {
      "id": "size-14",
      "title": "Size 14",
      "previewLabel": "size=14",
      "group": "Sizes",
      "props": {
        "size": "14"
      },
      "html": "<n-card size=\"14\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>",
      "webComponentHtml": "<n-card size=\"14\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>"
    },
    {
      "id": "size-16",
      "title": "Size 16",
      "previewLabel": "size=16",
      "group": "Sizes",
      "props": {
        "size": "16"
      },
      "html": "<n-card size=\"16\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>",
      "webComponentHtml": "<n-card size=\"16\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>"
    },
    {
      "id": "size-18",
      "title": "Size 18",
      "previewLabel": "size=18",
      "group": "Sizes",
      "props": {
        "size": "18"
      },
      "html": "<n-card size=\"18\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>",
      "webComponentHtml": "<n-card size=\"18\"><div class=\"card__content\"><h3 class=\"card__title\">A balanced card</h3><p class=\"card__description\">Text and spacing grow together.</p></div></n-card>"
    },
    {
      id: "default",
      title: "Default",
      previewLabel: "filled-hairline",
      group: "Surfaces",
      props: {
        surface: "filled-hairline",
        size: "16",
      },
      html: '<article data-surface class="card" data-container-surface="filled-hairline" data-size="16"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Header title</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Start with only the content the card needs. Compose nested UI directly.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Subhead</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="filled-hairline" size="16"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Header title</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Start with only the content the card needs. Compose nested UI directly.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Subhead</span></span></div></n-card>',
    },
    {
      id: "filled",
      title: "filled",
      group: "Surfaces",
      props: {
        surface: "filled",
      },
      html: '<article data-surface class="card" data-container-surface="filled" data-size="16"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Filled card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use filled cards for grouped content that should stay quieter than elevated or outlined surfaces.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Low emphasis</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="filled"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Filled card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use filled cards for grouped content that should stay quieter than elevated or outlined surfaces.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Low emphasis</span></span></div></n-card>',
    },
    {
      id: "outlined",
      title: "outlined",
      group: "Surfaces",
      props: {
        surface: "outlined",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-size="16"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Outlined card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Draw the stronger a20 edge when the card needs a clear outline without a shadow.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Clear edge</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Outlined card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Draw the stronger a20 edge when the card needs a clear outline without a shadow.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Clear edge</span></span></div></n-card>',
    },
    {
      id: "elevated",
      title: "elevated",
      group: "Surfaces",
      props: {
        surface: "elevated",
      },
      html: '<article data-surface class="card" data-container-surface="elevated" data-size="16"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Elevated card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">The shared floating shadow provides more separation than filled cards while remaining lower emphasis than a modal surface.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Raised surface</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="elevated"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Elevated card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">The shared floating shadow provides more separation than filled cards while remaining lower emphasis than a modal surface.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Raised surface</span></span></div></n-card>',
    },
    {
      id: "surface-nesting",
      title: "nesting",
      previewLabel: "data-surface 3×2",
      group: "Surfaces",
      props: {
        surface: "outlined",
      },
      html:
        '<div class="card-surface-nesting-demo" data-surface>' +
        CARD_SURFACE_NESTING_CARDS +
        "</div>",
      webComponentHtml:
        '<div class="card-surface-nesting-demo" data-surface>' +
        CARD_SURFACE_NESTING_WC_CARDS +
        "</div>",
    },
    {
      id: "dragged",
      title: "dragged",
      group: "State",
      props: {
        surface: "filled",
        dragged: "true",
      },
      html: '<article data-surface class="card" data-container-surface="filled" data-dragged><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Dragged card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Pair this visual state with accessible move actions in the application.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">App-owned behavior</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="filled" dragged><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Dragged card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Pair this visual state with accessible move actions in the application.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">App-owned behavior</span></span></div></n-card>',
    },
    {
      id: "media-top",
      title: "top",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="16-9" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Media appears before content in document order.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Media appears before content in document order.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div></n-card>',
    },
    {
      id: "media-top-inner",
      title: "top-inner",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "top-inner",
        mediaRatio: "16-9",
        mediaBorder: "auto",
      },
      html: '<n-card surface="outlined" media-placement="top-inner" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Rounded media sits inside the card gutter, above the content.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div></n-card>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top-inner" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Rounded media sits inside the card gutter, above the content.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div></n-card>',
    },
    {
      id: "media-top-separate",
      title: "top-separate",
      group: "Media placement",
      props: {
        mediaPlacement: "top-separate",
        mediaRatio: "1-1",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top-separate" data-media-ratio="1-1"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The picture and the copy stand apart, with no frame round them.</span></div></article>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="1-1"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The picture and the copy stand apart, with no frame round them.</span></div></n-card>',
    },
    {
      id: "media-bottom",
      title: "bottom",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "bottom",
        mediaRatio: "16-9",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="bottom" data-media-ratio="16-9" data-media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Keep DOM order aligned with the visual order.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="bottom" media-ratio="16-9" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Keep DOM order aligned with the visual order.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
    },
    {
      id: "media-bottom-inner",
      title: "bottom-inner",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "bottom-inner",
        mediaRatio: "16-9",
        mediaBorder: "auto",
      },
      html: '<n-card surface="outlined" media-placement="bottom-inner" media-ratio="16-9" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Rounded media sits inside the card gutter, below the content.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="bottom-inner" media-ratio="16-9" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Rounded media sits inside the card gutter, below the content.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16:9 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
    },
    {
      id: "media-bottom-separate",
      title: "bottom-separate",
      group: "Media placement",
      props: {
        mediaPlacement: "bottom-separate",
        mediaRatio: "16-9",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="bottom-separate" data-media-ratio="16-9"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The copy stands above the picture, with no frame round them.</span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>',
      webComponentHtml:
        '<n-card media-placement="bottom-separate" media-ratio="16-9"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Bottom separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The copy stands above the picture, with no frame round them.</span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
    },
    {
      id: "media-inline-start",
      title: "inline-start",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "inline-start",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html:
        '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-start" data-media-ratio="1-1" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for compact object previews.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div></article>' +
        CARD_PREVIEW_INLINE_START_ACTION_HTML,
      webComponentHtml:
        '<n-card surface="outlined" media-placement="inline-start" media-ratio="1-1" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for compact object previews.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div></n-card>' +
        CARD_PREVIEW_INLINE_START_ACTION_WEB_COMPONENT_HTML,
    },
    {
      id: "media-inline-start-inner",
      title: "inline-start-inner",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "inline-start-inner",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html:
        '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-start-inner" data-media-ratio="1-1" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when media should stay inside the card gutter.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div></article>' +
        CARD_PREVIEW_INLINE_START_INNER_ACTION_HTML,
      webComponentHtml:
        '<n-card surface="outlined" media-placement="inline-start-inner" media-ratio="1-1" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when media should stay inside the card gutter.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div></n-card>' +
        CARD_PREVIEW_INLINE_START_INNER_ACTION_WEB_COMPONENT_HTML,
    },
    {
      id: "media-inline-start-separate",
      title: "inline-start-separate",
      group: "Media placement",
      props: {
        mediaPlacement: "inline-start-separate",
        mediaRatio: "1-1",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-start-separate" data-media-ratio="1-1"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The picture leads the copy, with no frame round them.</span></div></article>',
      webComponentHtml:
        '<n-card media-placement="inline-start-separate" media-ratio="1-1"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline start separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The picture leads the copy, with no frame round them.</span></div></n-card>',
    },
    {
      id: "media-inline-end",
      title: "inline-end",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "inline-end",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html:
        '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-end" data-media-ratio="1-1" data-media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when the text lead should remain first.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>' +
        CARD_PREVIEW_INLINE_END_ACTION_HTML,
      webComponentHtml:
        '<n-card surface="outlined" media-placement="inline-end" media-ratio="1-1" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when the text lead should remain first.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>' +
        CARD_PREVIEW_INLINE_END_ACTION_WEB_COMPONENT_HTML,
    },
    {
      id: "media-inline-end-inner",
      title: "inline-end-inner",
      group: "Media placement",
      props: {
        surface: "outlined",
        mediaPlacement: "inline-end-inner",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html:
        '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-end-inner" data-media-ratio="1-1" data-media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when inset media should follow the copy.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>' +
        CARD_PREVIEW_INLINE_END_INNER_ACTION_HTML,
      webComponentHtml:
        '<n-card surface="outlined" media-placement="inline-end-inner" media-ratio="1-1" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end inner media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when inset media should follow the copy.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1:1 ratio</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>' +
        CARD_PREVIEW_INLINE_END_INNER_ACTION_WEB_COMPONENT_HTML,
    },
    {
      id: "media-inline-end-separate",
      title: "inline-end-separate",
      group: "Media placement",
      props: {
        mediaPlacement: "inline-end-separate",
        mediaRatio: "1-1",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="inline-end-separate" data-media-ratio="1-1"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The copy leads and the picture follows, with no frame.</span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>',
      webComponentHtml:
        '<n-card media-placement="inline-end-separate" media-ratio="1-1"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Inline end separate media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">The copy leads and the picture follows, with no frame.</span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
    },
    {
      id: "media-ratio-16-9",
      title: "16:9",
      group: "Media ratio",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="16-9" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">16:9 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Landscape frame for visual-led cards.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16-9</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">16:9 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Landscape frame for visual-led cards.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">16-9</span></span></div></n-card>',
    },
    {
      id: "media-ratio-3-2",
      title: "3:2",
      group: "Media ratio",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "3-2",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="3-2" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">3:2 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Moderate frame when media and copy need similar weight.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">3-2</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="3-2" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">3:2 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Moderate frame when media and copy need similar weight.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">3-2</span></span></div></n-card>',
    },
    {
      id: "media-ratio-1-1",
      title: "1:1",
      group: "Media ratio",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="1-1" data-media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">1:1 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Equal-sided frame for object and product cards.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1-1</span></span></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="1-1" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">1:1 media</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Equal-sided frame for object and product cards.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">1-1</span></span></div></n-card>',
    },
    {
      id: "media-tone-color",
      title: "color",
      group: "Media tone",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        mediaTone: "color",
      },
      html:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Colour${CARD_PREVIEW_BODY}Media keeps its own colours.${CARD_PREVIEW_TAG}color${CARD_PREVIEW_END}` +
        "</n-card>",
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Colour${CARD_PREVIEW_BODY}Media keeps its own colours.${CARD_PREVIEW_TAG}color${CARD_PREVIEW_END}` +
        "</n-card>",
    },
    {
      id: "media-tone-grayscale",
      title: "grayscale",
      group: "Media tone",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        mediaTone: "grayscale",
      },
      html:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" media-tone="grayscale"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Grayscale${CARD_PREVIEW_BODY}Grey at rest; hover or focus brings the colour back.${CARD_PREVIEW_TAG}grayscale${CARD_PREVIEW_END}` +
        "</n-card>",
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" media-tone="grayscale"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Grayscale${CARD_PREVIEW_BODY}Grey at rest; hover or focus brings the colour back.${CARD_PREVIEW_TAG}grayscale${CARD_PREVIEW_END}` +
        "</n-card>",
    },
    {
      id: "media-playback-hover",
      title: "hover",
      group: "Media playback",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        mediaPlayback: "hover",
      },
      html:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" media-playback="hover">' +
        CARD_PREVIEW_VIDEO_MEDIA +
        `${CARD_PREVIEW_TITLE}Hover to play${CARD_PREVIEW_BODY}The muted loop plays while hovered or focused and rewinds when you leave.${CARD_PREVIEW_TAG}hover${CARD_PREVIEW_END}` +
        "</n-card>",
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" media-playback="hover">' +
        CARD_PREVIEW_VIDEO_MEDIA +
        `${CARD_PREVIEW_TITLE}Hover to play${CARD_PREVIEW_BODY}The muted loop plays while hovered or focused and rewinds when you leave.${CARD_PREVIEW_TAG}hover${CARD_PREVIEW_END}` +
        "</n-card>",
    },
    {
      id: "click-area-card",
      title: "card",
      group: "Click area",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        clickArea: "card",
        actionPlacement: "footer",
        actionPreset: "button",
      },
      html:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" click-area="card" action-placement="footer" action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Click anywhere${CARD_PREVIEW_BODY}The card forwards the click to its Open button.${CARD_PREVIEW_TAG}card${CARD_PREVIEW_END}` +
        `${CARD_PREVIEW_OPEN_START}card-click-area-dialog${CARD_PREVIEW_OPEN_END}` +
        '</n-card><n-dialog id="card-click-area-dialog" heading="Click anywhere" size="600"><n-media><img src="/assets/placeholders/media/object-blue-orb.webp" alt="Blue glass orb"></n-media></n-dialog>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" click-area="card" action-placement="footer" action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">' +
        `${CARD_PREVIEW_TITLE}Click anywhere${CARD_PREVIEW_BODY}The card forwards the click to its Open button.${CARD_PREVIEW_TAG}card${CARD_PREVIEW_END}` +
        `${CARD_PREVIEW_OPEN_START}card-click-area-dialog${CARD_PREVIEW_OPEN_END}` +
        '</n-card><n-dialog id="card-click-area-dialog" heading="Click anywhere" size="600"><n-media><img src="/assets/placeholders/media/object-blue-orb.webp" alt="Blue glass orb"></n-media></n-dialog>',
    },
    {
      id: "action-top",
      title: "top",
      group: "Action placement",
      props: {
        surface: "outlined",
        actionPlacement: "top",
        actionPreset: "icon",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="top" data-action-preset="icon"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for compact overflow or one quiet utility.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Icon preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="top" action-preset="icon"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for compact overflow or one quiet utility.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Icon preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></n-card>',
    },
    {
      id: "action-footer",
      title: "footer",
      group: "Action placement",
      props: {
        surface: "outlined",
        actionPlacement: "footer",
        actionPreset: "button-pair",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="footer" data-action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Footer actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Footer actions are best for explicit decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair preset</span></span></div><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Cancel</span></n-button><n-button size="14" surface="filled"><span class="button__label">Save</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="footer" action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Footer actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Footer actions are best for explicit decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair preset</span></span></div><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Cancel</span></n-button><n-button size="14" surface="filled"><span class="button__label">Save</span></n-button></div></n-card>',
    },
    {
      id: "action-both",
      title: "both",
      group: "Action placement",
      props: {
        surface: "outlined",
        actionPlacement: "both",
        actionPreset: "menu",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="both" data-action-preset="menu"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top and footer</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use both only when the top affordance is utility-level.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Menu plus decision</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Continue</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="both" action-preset="menu"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Top and footer</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use both only when the top affordance is utility-level.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Menu plus decision</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Continue</span></n-button></div></n-card>',
    },
    {
      id: "with-action",
      title: "With actions",
      group: "Action placement",
      props: {
        surface: "outlined",
        actionPlacement: "both",
        actionPreset: "button-pair",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="both" data-action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Team review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Three files are ready for design review.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Design handoff</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Dismiss</span></n-button><n-button size="14" surface="filled"><span class="button__label">Review</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="both" action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Team review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Three files are ready for design review.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Design handoff</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Dismiss</span></n-button><n-button size="14" surface="filled"><span class="button__label">Review</span></n-button></div></n-card>',
    },
    {
      id: "action-preset-icon",
      title: "icon",
      group: "Action preset",
      props: {
        surface: "outlined",
        actionPlacement: "top",
        actionPreset: "icon",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="top" data-action-preset="icon"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Icon action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for one compact utility affordance.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Icon preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="top" action-preset="icon"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Icon action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for one compact utility affordance.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Icon preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></n-card>',
    },
    {
      id: "action-preset-button",
      title: "button",
      group: "Action preset",
      props: {
        surface: "outlined",
        actionPlacement: "footer",
        actionPreset: "button",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="footer" data-action-preset="button"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Button action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for one explicit call to action.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button preset</span></span></div><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Open</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="footer" action-preset="button"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Button action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for one explicit call to action.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button preset</span></span></div><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Open</span></n-button></div></n-card>',
    },
    {
      id: "action-preset-button-pair",
      title: "button-pair",
      group: "Action preset",
      props: {
        surface: "outlined",
        actionPlacement: "footer",
        actionPreset: "button-pair",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="footer" data-action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Button pair actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for secondary and primary decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair preset</span></span></div><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Cancel</span></n-button><n-button size="14" surface="filled"><span class="button__label">Save</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="footer" action-preset="button-pair"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Button pair actions</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for secondary and primary decisions.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Button pair preset</span></span></div><div class="card__footer"><n-button size="14" surface="outlined"><span class="button__label">Cancel</span></n-button><n-button size="14" surface="filled"><span class="button__label">Save</span></n-button></div></n-card>',
    },
    {
      id: "action-preset-menu",
      title: "menu",
      group: "Action preset",
      props: {
        surface: "outlined",
        actionPlacement: "top",
        actionPreset: "menu",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-action-placement="top" data-action-preset="menu"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Menu action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for overflow utilities.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Menu preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></article>',
      webComponentHtml:
        '<n-card surface="outlined" action-placement="top" action-preset="menu"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Menu action</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use for overflow utilities.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Menu preset</span></span></div><n-button class="card__action" size="14" surface="transparent" shape="round" aria-label="Open menu" slots="icon-only" icon="more_vert"></n-button></n-card>',
    },
    {
      id: "sortable-list",
      title: "sortable-list",
      group: "Parent-owned movement",
      props: {
        surface: "outlined",
        dragged: "true",
      },
      html: '<div class="card-drag-demo" data-card-sortable-list>\n  <div class="card-drag-demo__items" role="list" aria-label="Sortable cards">\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="research" aria-posinset="1" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">1. Research brief</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Drag with the pointer.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Discovery</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="prototype" aria-posinset="2" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">2. Prototype pass</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">The parent list owns order, drop targets, and announcements.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Interaction</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="handoff" aria-posinset="3" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">3. Handoff notes</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Dragged visual state is temporary and applied by the list.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Delivery</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="review" aria-posinset="4" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">4. Design review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Reorder to set review priority.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Review</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="qa" aria-posinset="5" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">5. QA pass</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Keyboard moves announce the new position.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Quality</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="release" aria-posinset="6" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">6. Release prep</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Drop targets highlight as you drag.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Release</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="retro" aria-posinset="7" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">7. Retrospective</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Order persists in the list, not the card.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Retro</span></span></div>\n    </article>\n  </div>\n  <p class="card-drag-demo__status" aria-live="polite" data-card-sortable-status></p>\n</div>',
      webComponentHtml:
        '<div class="card-drag-demo" data-card-sortable-list>\n  <div class="card-drag-demo__items" role="list" aria-label="Sortable cards">\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="research" aria-posinset="1" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">1. Research brief</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Drag with the pointer.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Discovery</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="prototype" aria-posinset="2" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">2. Prototype pass</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">The parent list owns order, drop targets, and announcements.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Interaction</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="handoff" aria-posinset="3" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">3. Handoff notes</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Dragged visual state is temporary and applied by the list.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Delivery</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="review" aria-posinset="4" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">4. Design review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Reorder to set review priority.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Review</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="qa" aria-posinset="5" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">5. QA pass</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Keyboard moves announce the new position.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Quality</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="release" aria-posinset="6" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">6. Release prep</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Drop targets highlight as you drag.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Release</span></span></div>\n    </article>\n    <article data-surface class="card card-drag-demo__item" data-container-surface="outlined" role="listitem" tabindex="0" draggable="true" data-card-sortable-item data-card-id="retro" aria-posinset="7" aria-setsize="7">\n      <n-icon class="card__drag-handle" size="24" icon="drag_indicator"></n-icon>\n      <div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">7. Retrospective</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Order persists in the list, not the card.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Retro</span></span></div>\n    </article>\n  </div>\n  <p class="card-drag-demo__status" aria-live="polite" data-card-sortable-status></p>\n</div>',
    },
    {
      id: "list-card",
      title: "list-card",
      group: "Content patterns",
      props: {
        surface: "outlined",
      },
      html: '<article data-surface class="card" data-container-surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Release checklist</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Contracts regenerated, visual QA, and docs handoff.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">List card</span></span></div><div class="card__list"><div class="card__row"><span>Contracts regenerated</span><span class="tag">Done</span></div><div class="card__row"><span>Visual QA</span><span class="tag">Ready</span></div><div class="card__row"><span>Docs handoff</span><span class="tag">Next</span></div></div></article>',
      webComponentHtml:
        '<n-card surface="outlined"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Release checklist</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Contracts regenerated, visual QA, and docs handoff.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">List card</span></span></div><div class="card__list"><div class="card__row"><span>Contracts regenerated</span><span class="tag">Done</span></div><div class="card__row"><span>Visual QA</span><span class="tag">Ready</span></div><div class="card__row"><span>Docs handoff</span><span class="tag">Next</span></div></div></n-card>',
    },
    {
      id: "media-card",
      title: "media-card",
      group: "Content patterns",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        actionPlacement: "footer",
        actionPreset: "button",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="16-9" data-media-border="auto" data-action-placement="footer" data-action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Media card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when the image is the primary way to recognize the subject.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Visual lead with one action</span></span></div><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Open</span></n-button></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="16-9" media-border="auto" action-placement="footer" action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Media card</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Use when the image is the primary way to recognize the subject.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">Visual lead with one action</span></span></div><div class="card__footer"><n-button size="14" surface="filled"><span class="button__label">Open</span></n-button></div></n-card>',
    },
    {
      id: "video-card",
      title: "video-card",
      group: "Content patterns",
      props: {
        surface: "outlined",
        hoverEffects: "shadow",
        mediaPlacement: "top",
        mediaRatio: "16-9",
        mediaBorder: "auto",
        mediaTone: "grayscale",
        mediaPlayback: "hover",
        clickArea: "card",
        actionPlacement: "footer",
        actionPreset: "button",
      },
      html: CARD_PREVIEW_VIDEO_CARD_HTML,
      webComponentHtml: CARD_PREVIEW_VIDEO_CARD_HTML,
    },
    {
      id: "event-card",
      title: "event-card",
      group: "Content patterns",
      props: {
        surface: "filled",
        size: "16",
        mediaPlacement: "inline-end",
        mediaRatio: "1-1",
        mediaBorder: "auto",
      },
      html: '<article data-surface class="card" data-container-surface="filled" data-size="16" data-media-placement="inline-end" data-media-ratio="1-1" data-media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Media placement review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Design System, CSS Layers and Accessibility</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">6:00 PM</span><span class="tag">Component Catalog</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></article>',
      webComponentHtml:
        '<n-card surface="filled" size="16" media-placement="inline-end" media-ratio="1-1" media-border="auto"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">Media placement review</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Design System, CSS Layers and Accessibility</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><span class="tag">6:00 PM</span><span class="tag">Component Catalog</span></span></div><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""></n-card>',
    },
    {
      id: "product-card",
      title: "product-card",
      group: "Content patterns",
      props: {
        surface: "outlined",
        mediaPlacement: "top",
        mediaRatio: "1-1",
        mediaBorder: "auto",
        actionPlacement: "footer",
        actionPreset: "button",
      },
      html: '<article data-surface class="card" data-container-surface="outlined" data-media-placement="top" data-media-ratio="1-1" data-media-border="auto" data-action-placement="footer" data-action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="Luminous cobalt-blue orb against a pale blue background." width="1774" height="887"><div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14"><h3 class="typography-title-16" data-composition-role="title" data-composition-slot="title">Blue orb</h3><p class="typography-body-14" data-composition-role="body" data-composition-slot="body">A glass paperweight, blown by hand in small batches.</p></div><div class="price" data-display><data class="price__amount" value="148.00">$148.00</data></div></div><div class="card__footer"><form method="post" action="#buy"><input type="hidden" name="product" value="blue-orb"><button class="button button--filled button--14 button--round" type="submit"><span class="button__label">Buy now</span></button></form></div></article>',
      webComponentHtml:
        '<n-card surface="outlined" media-placement="top" media-ratio="1-1" media-border="auto" action-placement="footer" action-preset="button"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="Luminous cobalt-blue orb against a pale blue background." width="1774" height="887"><div class="card__content"><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14"><h3 class="typography-title-16" data-composition-role="title" data-composition-slot="title">Blue orb</h3><p class="typography-body-14" data-composition-role="body" data-composition-slot="body">A glass paperweight, blown by hand in small batches.</p></div><n-price display amount="148" currency="USD" locale="en-US"></n-price></div><div class="card__footer"><form method="post" action="#buy"><input type="hidden" name="product" value="blue-orb"><n-button type="submit" size="14" label="Buy now"></n-button></form></div></n-card>',
    },
    {
      id: "selection-auto-hide",
      title: "auto-hide",
      group: "Select slot",
      props: { mediaPlacement: "top-separate", selectVisibility: "auto-hide" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" select-visibility="auto-hide"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><n-checkbox slot="select" floating label="Select blue-orb.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">blue-orb.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 84 KB</span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" select-visibility="auto-hide"><img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt=""><n-checkbox slot="select" floating label="Select blue-orb.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">blue-orb.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 84 KB</span></div></n-card>',
    },
    {
      id: "selection-selected",
      title: "top-start, checked",
      group: "Select slot",
      props: { mediaPlacement: "top-separate", selectPlacement: "top-start" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects=""><img class="card__media" src="/assets/placeholders/media/object-coffee-cup.webp" alt=""><n-checkbox slot="select" floating checked label="Select coffee-cup.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">coffee-cup.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 61 KB</span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects=""><img class="card__media" src="/assets/placeholders/media/object-coffee-cup.webp" alt=""><n-checkbox slot="select" floating checked label="Select coffee-cup.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">coffee-cup.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 61 KB</span></div></n-card>',
    },
    {
      id: "selection-check",
      title: "bottom-end, round, checked",
      group: "Select slot",
      props: { mediaPlacement: "top-separate", selectPlacement: "bottom-end" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" select-placement="bottom-end"><img class="card__media" src="/assets/placeholders/media/object-pink-tulip.webp" alt=""><n-checkbox slot="select" floating shape="round" checked label="Select pink-tulip.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">pink-tulip.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 66 KB</span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" select-placement="bottom-end"><img class="card__media" src="/assets/placeholders/media/object-pink-tulip.webp" alt=""><n-checkbox slot="select" floating shape="round" checked label="Select pink-tulip.webp" show-label="false" click-area="control"></n-checkbox><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">pink-tulip.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">WEBP · 66 KB</span></div></n-card>',
    },
    {
      id: "media-tag",
      title: "media-tag, a video's length",
      group: "Media tag",
      props: { mediaPlacement: "top-separate", mediaPlayback: "hover" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" media-playback="hover"><video class="card__media" src="/assets/placeholders/media/objects-loop.mp4" poster="/assets/placeholders/media/objects-loop-poster.jpg" muted loop playsinline preload="none" aria-hidden="true"></video><n-tag slot="media-tag" size="14">0:08</n-tag><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">objects-loop.mp4</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">MP4 · 153 KB</span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" media-playback="hover"><video class="card__media" src="/assets/placeholders/media/objects-loop.mp4" poster="/assets/placeholders/media/objects-loop-poster.jpg" muted loop playsinline preload="none" aria-hidden="true"></video><n-tag slot="media-tag" size="14">0:08</n-tag><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">objects-loop.mp4</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">MP4 · 153 KB</span></div></n-card>',
    },
    {
      id: "truncate-none",
      title: "truncate=none",
      group: "Truncate",
      props: { mediaPlacement: "top-separate", truncate: "none" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects=""><img class="card__media" src="/assets/placeholders/media/object-purple-whale.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">A purple toy whale photographed for the spring catalogue</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Shot on a lilac sweep with one soft light from the left and a bounce card on the right.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Product photography</n-tag><n-tag size="14">Spring catalogue</n-tag><n-tag size="14">Studio</n-tag></span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects=""><img class="card__media" src="/assets/placeholders/media/object-purple-whale.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">A purple toy whale photographed for the spring catalogue</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Shot on a lilac sweep with one soft light from the left and a bounce card on the right.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Product photography</n-tag><n-tag size="14">Spring catalogue</n-tag><n-tag size="14">Studio</n-tag></span></div></n-card>',
    },
    {
      id: "truncate-ellipsis",
      title: "truncate=ellipsis",
      group: "Truncate",
      props: { mediaPlacement: "top-separate", truncate: "ellipsis" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" truncate="ellipsis"><img class="card__media" src="/assets/placeholders/media/object-purple-whale.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">A purple toy whale photographed for the spring catalogue</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Shot on a lilac sweep with one soft light from the left and a bounce card on the right.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Product photography</n-tag><n-tag size="14">Spring catalogue</n-tag><n-tag size="14">Studio</n-tag></span></div></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" truncate="ellipsis"><img class="card__media" src="/assets/placeholders/media/object-purple-whale.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14/tag:14"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">A purple toy whale photographed for the spring catalogue</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body">Shot on a lilac sweep with one soft light from the left and a bounce card on the right.</span><span class="typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag-row"><n-tag size="14">Product photography</n-tag><n-tag size="14">Spring catalogue</n-tag><n-tag size="14">Studio</n-tag></span></div></n-card>',
    },
    {
      id: "upload",
      title: "media-loading",
      group: "Upload",
      props: { mediaPlacement: "top-separate", actionPlacement: "top", mediaLoading: "true" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" action-placement="top" media-loading media-loading-label="Uploading mango.webp"><img class="card__media" src="/assets/placeholders/media/object-mango.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">mango.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Uploading · 56%</span></div><n-button class="card__action" surface="transparent" slots="icon-only" icon="close" label="Cancel upload of mango.webp"></n-button></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" action-placement="top" media-loading media-loading-label="Uploading mango.webp"><img class="card__media" src="/assets/placeholders/media/object-mango.webp" alt=""><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">mango.webp</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Uploading · 56%</span></div><n-button class="card__action" surface="transparent" slots="icon-only" icon="close" label="Cancel upload of mango.webp"></n-button></n-card>',
    },
    {
      id: "upload-skeleton",
      title: "media-loading, no preview",
      group: "Upload",
      props: { mediaPlacement: "top-separate", actionPlacement: "top", mediaLoading: "true" },
      html: '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" action-placement="top" media-loading media-loading-label="Uploading IMG_0412.heic"><n-skeleton class="card__media" shape="inherit" animated="false"></n-skeleton><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">IMG_0412.heic</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Uploading · 56%</span></div><n-button class="card__action" surface="transparent" slots="icon-only" icon="close" label="Cancel upload of IMG_0412.heic"></n-button></n-card>',
      webComponentHtml:
        '<n-card media-placement="top-separate" media-ratio="3-2" hover-effects="" action-placement="top" media-loading media-loading-label="Uploading IMG_0412.heic"><n-skeleton class="card__media" shape="inherit" animated="false"></n-skeleton><div class="typography-composition" data-gap="16" data-composition-id="g16/title:16/body:14:dim3"><strong class="typography-title-16" data-composition-role="title" data-composition-slot="title">IMG_0412.heic</strong><span class="typography-body-14" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim3">Uploading · 56%</span></div><n-button class="card__action" surface="transparent" slots="icon-only" icon="close" label="Cancel upload of IMG_0412.heic"></n-button></n-card>',
    }
  ],
});

export class NCard extends NanaosElement {
  static readonly tag = "n-card";

  @property({ reflect: true }) surface: CardSurface = "filled-hairline";
  @property({ attribute: "hover-effects", reflect: true }) hoverEffects = "shadow media-zoom";
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: CardSize;
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: CardRadius;
  @property({ attribute: "media-placement", reflect: true })
  mediaPlacement: CardMediaPlacement = "top";
  @property({ attribute: "media-ratio", reflect: true })
  mediaRatio: CardMediaRatio = "16-9";
  @property({ attribute: "media-border", reflect: true })
  mediaBorder: CardMediaBorder = "none";
  @property({ attribute: "media-size", reflect: true })
  mediaSize: CardMediaSize = "auto";
  @property({ attribute: "media-tone", reflect: true })
  mediaTone: CardMediaTone = "color";
  @property({ attribute: "media-playback", reflect: true })
  mediaPlayback: CardMediaPlayback = "none";
  @property({ attribute: "click-area", reflect: true })
  clickArea: CardClickArea = "action";
  @property({ attribute: "action-placement", reflect: true })
  actionPlacement: CardActionPlacement = "none";
  @property({ attribute: "action-preset", reflect: true })
  actionPreset: CardActionPreset = "icon";
  @property({ type: Boolean, reflect: true }) interactive = false;
  @property({ type: Boolean, reflect: true }) dragged = false;
  @property({ type: Boolean, reflect: true }) selected = false;
  @property({ attribute: "select-placement", reflect: true })
  selectPlacement: CardSelectPlacement = "top-start";
  @property({ attribute: "select-visibility", reflect: true })
  selectVisibility: CardSelectVisibility = "visible";
  @property({ reflect: true }) truncate: CardTruncate = "none";
  /** The picture's file is still uploading: it rests grey under a Spinner. */
  @property({ attribute: "media-loading", type: Boolean, reflect: true }) mediaLoading = false;
  @property({ attribute: "media-loading-label" }) mediaLoadingLabel = "Loading";

  private mediaSizeObserver?: ResizeObserver;
  private mediaSizeFrame = 0;
  private releaseMediaPlayback?: () => void;
  // A held touch on a selectable card, and the click its release would send.
  private hold?: { timer: number; pointerId: number; x: number; y: number };
  private heldClick = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.swallowHeldClick, true);
    this.addEventListener("click", this.forwardCardClick);
    this.addEventListener("pointerdown", this.startHold);
    this.addEventListener("contextmenu", this.blockHeldMenu);
    // A moved card re-renders nothing, so it resumes its preview and the
    // measuring of its matched media size here: a parent that adopts its
    // children (Card Grid, a Table cell) disconnects the card once, which
    // stops both.
    if (this.hasUpdated) {
      this.syncMediaPlayback();
      this.syncMatchedMediaSize();
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (this.hasUpdated && (changed.has("mediaSize") || changed.has("mediaPlacement") || changed.has("actionPlacement"))) {
      this.handleMediaSizeInputChange();
    }
  }

  // First load and every update re-measure the matched media size.
  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncMatchedMediaSize();
    if (!this.releaseMediaPlayback || changed.has("mediaPlayback")) this.syncMediaPlayback();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.disconnectMatchedMediaSize();
    this.removeEventListener("click", this.swallowHeldClick, true);
    this.removeEventListener("click", this.forwardCardClick);
    this.removeEventListener("pointerdown", this.startHold);
    this.removeEventListener("contextmenu", this.blockHeldMenu);
    this.endHold();
    this.releaseMediaPlayback?.();
    this.releaseMediaPlayback = undefined;
  }

  // clickArea="card": a click on a passive region of the card re-dispatches on
  // the marked primary action, so the consumer handles one native click for
  // both keyboard and pointer. The forwarded click bubbles back through the
  // host with the action as its target and stops here.
  private readonly forwardCardClick = (event: MouseEvent): void => {
    if (this.normalizedClickArea() !== "card" || event.defaultPrevented || event.button !== 0) return;
    if (this.matches('[aria-disabled="true"], [data-disabled], [inert]')) return;
    const target = event.target instanceof Element ? event.target : null;
    const action = this.primaryAction();
    if (!target || !action || action.contains(target)) return;
    const control = target.closest(CARD_NESTED_CONTROL_SELECTOR);
    if (control && this.contains(control)) return;
    // The selection control's plate is the control's, not a press on the card.
    if (target.closest(".card__select")) return;
    const selection = this.ownerDocument.getSelection();
    if (selection && !selection.isCollapsed && this.contains(selection.anchorNode)) return;
    if (action.matches(':disabled, [aria-disabled="true"]')) return;
    // Focus lands where a keyboard user would be, so an overlay the action
    // opens hands focus back to it on close.
    action.focus({ preventScroll: true });
    const { altKey, ctrlKey, metaKey, shiftKey } = event;
    action.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: event.view, altKey, ctrlKey, metaKey, shiftKey }));
  };

  // ── The select slot ────────────────────────────────────────────────────────
  // The control the consumer put in the select slot, while it can be pressed.
  private selectControl(): HTMLInputElement | HTMLButtonElement | null {
    return this.querySelector<HTMLInputElement | HTMLButtonElement>(".card__select :is(input, button):not(:disabled)");
  }

  // Where nothing hovers, a touch held on the card presses its select control,
  // which then says its own change. A held touch that moves is a scroll; the
  // click and the menu its release would bring are not presses.
  private readonly startHold = (event: PointerEvent): void => {
    this.heldClick = false;
    const control = event.pointerType === "touch" ? this.selectControl() : null;
    if (!control || this.selected || (control instanceof HTMLInputElement && control.checked)) return;
    if (event.target instanceof Element && event.target.closest(".card__select")) return;
    this.endHold();
    const timer = window.setTimeout(() => {
      this.endHold();
      // The press comes first: the click it sends is the control's own, and
      // only the click the finger's release sends is swallowed.
      this.selectControl()?.click();
      this.heldClick = true;
    }, CARD_TOUCH_HOLD_MS);
    this.hold = { timer, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    window.addEventListener("pointermove", this.moveHold, true);
    window.addEventListener("pointerup", this.cancelHold, true);
    window.addEventListener("pointercancel", this.cancelHold, true);
  };

  private readonly moveHold = (event: PointerEvent): void => {
    const hold = this.hold;
    if (!hold || event.pointerId !== hold.pointerId) return;
    if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > CARD_TOUCH_SLOP) this.endHold();
  };

  private readonly cancelHold = (event: PointerEvent): void => {
    if (this.hold && event.pointerId === this.hold.pointerId) this.endHold();
  };

  private endHold(): void {
    if (this.hold) window.clearTimeout(this.hold.timer);
    this.hold = undefined;
    window.removeEventListener("pointermove", this.moveHold, true);
    window.removeEventListener("pointerup", this.cancelHold, true);
    window.removeEventListener("pointercancel", this.cancelHold, true);
  }

  private readonly swallowHeldClick = (event: MouseEvent): void => {
    if (!this.heldClick) return;
    this.heldClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  private readonly blockHeldMenu = (event: Event): void => {
    if (this.hold || this.heldClick) event.preventDefault();
  };

  // The marked element may be the native control or a host wrapping one.
  private primaryAction(): HTMLElement | null {
    const marked = this.querySelector("[data-card-primary-action]");
    if (!(marked instanceof HTMLElement)) return null;
    if (marked.matches("a[href], button")) return marked;
    const native = marked.querySelector("a[href], button");
    return native instanceof HTMLElement ? native : marked;
  }

  private mediaVideos(): HTMLVideoElement[] {
    return Array.from(this.querySelectorAll("video.card__media, .card__media video"))
      .filter((video): video is HTMLVideoElement => video instanceof HTMLVideoElement);
  }

  // mediaPlayback="hover": the preview plays while a hover-capable pointer is
  // over the card or focus is inside it, and while most of the card is in view
  // where nothing can hover. Leaving pauses and rewinds, so every hover starts
  // from the top. Reduced motion is read at play time, so it applies at once.
  private syncMediaPlayback(): void {
    this.releaseMediaPlayback?.();
    this.releaseMediaPlayback = undefined;
    if (this.normalizedMediaPlayback() !== "hover" || typeof window === "undefined" || typeof matchMedia !== "function") return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const setPlaying = (playing: boolean) => this.renderedCard()?.toggleAttribute("data-media-playing", playing);
    const play = () => {
      const videos = this.mediaVideos();
      if (reducedMotion.matches || videos.length === 0) return;
      setPlaying(true);
      for (const video of videos) {
        video.muted = true;
        video.playsInline = true;
        void video.play().catch(() => {});
      }
    };
    const stop = () => {
      setPlaying(false);
      for (const video of this.mediaVideos()) {
        video.pause();
        if (video.currentTime) video.currentTime = 0;
      }
    };
    // Focus inside the host (its primary action, a nested control) plays it.
    const blur = (event: FocusEvent) => {
      if (!this.contains(event.relatedTarget as Node | null)) stop();
    };

    if (matchMedia("(hover: hover)").matches) {
      this.addEventListener("pointerenter", play);
      this.addEventListener("pointerleave", stop);
      this.addEventListener("focusin", play);
      this.addEventListener("focusout", blur);
      this.releaseMediaPlayback = () => {
        this.removeEventListener("pointerenter", play);
        this.removeEventListener("pointerleave", stop);
        this.removeEventListener("focusin", play);
        this.removeEventListener("focusout", blur);
        stop();
      };
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? play() : stop()),
      { threshold: CARD_MEDIA_PLAYBACK_VISIBLE_SHARE },
    );
    observer.observe(this);
    this.releaseMediaPlayback = () => {
      observer.disconnect();
      stop();
    };
  }

  handleMediaSizeInputChange(): void {
    this.syncMatchedMediaSize();
  }


  private normalizedSize(): CardSize | undefined {
    if (this.size == null) return undefined;
    return CARD_SIZES.includes(this.size)
      ? this.size
      : (cardRecipe.defaults.size as CardSize);
  }

  private normalizedRadius(): CardRadius | undefined {
    const radius = this.borderRadius;
    return CARD_RADII.includes(radius as CardRadius)
      ? radius as CardRadius
      : undefined;
  }

  private normalizedMediaPlacement(): CardMediaPlacement {
    return CARD_MEDIA_PLACEMENTS.includes(this.mediaPlacement)
      ? this.mediaPlacement
      : (cardRecipe.defaults.mediaPlacement as CardMediaPlacement);
  }

  private normalizedMediaRatio(
    mediaPlacement = this.normalizedMediaPlacement()
  ): CardMediaRatio {
    if (isInlineMediaPlacement(mediaPlacement)) return "1-1";
    return CARD_MEDIA_RATIOS.includes(this.mediaRatio)
      ? this.mediaRatio
      : (cardRecipe.defaults.mediaRatio as CardMediaRatio);
  }

  private normalizedMediaBorder(): CardMediaBorder {
    return CARD_MEDIA_BORDERS.includes(this.mediaBorder)
      ? this.mediaBorder
      : (cardRecipe.defaults.mediaBorder as CardMediaBorder);
  }

  private normalizedMediaSize(): CardMediaSize {
    return CARD_MEDIA_SIZES.includes(this.mediaSize)
      ? this.mediaSize
      : (cardRecipe.defaults.mediaSize as CardMediaSize);
  }

  private normalizedMediaTone(): CardMediaTone {
    return CARD_MEDIA_TONES.includes(this.mediaTone)
      ? this.mediaTone
      : (cardRecipe.defaults.mediaTone as CardMediaTone);
  }

  private normalizedMediaPlayback(): CardMediaPlayback {
    return CARD_MEDIA_PLAYBACKS.includes(this.mediaPlayback)
      ? this.mediaPlayback
      : (cardRecipe.defaults.mediaPlayback as CardMediaPlayback);
  }

  private normalizedClickArea(): CardClickArea {
    return CARD_CLICK_AREAS.includes(this.clickArea)
      ? this.clickArea
      : (cardRecipe.defaults.clickArea as CardClickArea);
  }

  private normalizedSelectPlacement(): CardSelectPlacement {
    return CARD_SELECT_PLACEMENTS.includes(this.selectPlacement)
      ? this.selectPlacement
      : (cardRecipe.defaults.selectPlacement as CardSelectPlacement);
  }

  private normalizedSelectVisibility(): CardSelectVisibility {
    return CARD_SELECT_VISIBILITIES.includes(this.selectVisibility)
      ? this.selectVisibility
      : (cardRecipe.defaults.selectVisibility as CardSelectVisibility);
  }

  private normalizedTruncate(): CardTruncate {
    return CARD_TRUNCATES.includes(this.truncate)
      ? this.truncate
      : (cardRecipe.defaults.truncate as CardTruncate);
  }

  private normalizedActionPlacement(): CardActionPlacement {
    return CARD_ACTION_PLACEMENTS.includes(this.actionPlacement)
      ? this.actionPlacement
      : (cardRecipe.defaults.actionPlacement as CardActionPlacement);
  }

  private normalizedActionPreset(): CardActionPreset {
    return CARD_ACTION_PRESETS.includes(this.actionPreset)
      ? this.actionPreset
      : (cardRecipe.defaults.actionPreset as CardActionPreset);
  }

  private stateAttrs(): Record<string, string> {
    const mediaPlacement = this.normalizedMediaPlacement();
    // Every value of the filled set is painted, so the root always carries
    // the Surface marker and its resting background auto-levels with nesting
    // depth through the Surface rule.
    const container = containerStyleAttributes(CONTAINER_STYLE_FILLED_VALUES, this.surface, "filled-hairline");
    const attrs: Record<string, string> = {
      "data-container-surface": container["data-container-surface"],
      "data-surface": container["data-surface"] ?? "",
      "data-hover-effects": CARD_HOVER_EFFECTS.filter((effect) => String(this.hoverEffects ?? "shadow media-zoom").split(/\s+/).includes(effect)).join(" "),
      "data-media-placement": mediaPlacement,
      "data-media-ratio": this.normalizedMediaRatio(mediaPlacement),
      "data-media-border": this.normalizedMediaBorder(),
      "data-media-size": this.normalizedMediaSize(),
      "data-media-tone": this.normalizedMediaTone(),
      "data-media-playback": this.normalizedMediaPlayback(),
      "data-click-area": this.normalizedClickArea(),
      "data-action-placement": this.normalizedActionPlacement(),
      "data-action-preset": this.normalizedActionPreset(),
      "data-truncate": this.normalizedTruncate(),
    };

    // An omitted size writes no marker: the card reads --size-context, else 16.
    const size = this.normalizedSize();
    if (size !== undefined) attrs["data-size"] = size;
    const radius = this.normalizedRadius();
    if (radius !== undefined) attrs["data-radius"] = radius;
    // Not data-interactive: that global hook paints native press backgrounds on
    // activation targets, and this article is visual feedback only. A card-wide
    // click area is an action composition, so it takes the same feedback.
    if (this.interactive || attrs["data-click-area"] === "card") attrs["data-action-feedback"] = "";
    if (this.dragged) attrs["data-dragged"] = "";
    if (this.selected) attrs["data-selected"] = "";
    if (this.mediaLoading) attrs["data-media-loading"] = "";
    return attrs;
  }

  private shouldMatchMediaSize(): boolean {
    return (
      this.normalizedMediaSize() === "match-content" &&
      isInlineMediaPlacement(this.normalizedMediaPlacement())
    );
  }

  private renderedCard(): HTMLElement | null {
    const card = this.host.querySelector(":scope > .card");
    return card instanceof HTMLElement ? card : null;
  }

  private matchedMediaSizeTargets(card: HTMLElement): HTMLElement[] {
    return Array.from(card.children).filter((child): child is HTMLElement => {
      if (!(child instanceof HTMLElement)) return false;
      // The media layer stands over the picture and measures as the picture.
      return !child.classList.contains("card__media") && !child.classList.contains("card__media-layer");
    });
  }

  private syncMatchedMediaSize(): void {
    if (!this.shouldMatchMediaSize()) {
      this.disconnectMatchedMediaSize();
      return;
    }

    const card = this.renderedCard();
    const media = card?.querySelector(":scope > .card__media");
    if (!(card instanceof HTMLElement) || !(media instanceof HTMLElement)) {
      this.mediaSizeObserver?.disconnect();
      this.mediaSizeObserver = undefined;
      this.host.style.removeProperty("--card-media-size");
      return;
    }

    this.mediaSizeObserver?.disconnect();
    this.mediaSizeObserver = undefined;

    const targets = this.matchedMediaSizeTargets(card);
    if (typeof ResizeObserver !== "undefined" && targets.length > 0) {
      this.mediaSizeObserver = new ResizeObserver(() => {
        this.scheduleMatchedMediaSizeUpdate();
      });
      targets.forEach((target) => this.mediaSizeObserver?.observe(target));
    }

    this.scheduleMatchedMediaSizeUpdate();
  }

  private disconnectMatchedMediaSize(): void {
    if (this.mediaSizeFrame) {
      cancelAnimationFrame(this.mediaSizeFrame);
      this.mediaSizeFrame = 0;
    }
    this.mediaSizeObserver?.disconnect();
    this.mediaSizeObserver = undefined;
    this.host.style.removeProperty("--card-media-size");
  }

  private scheduleMatchedMediaSizeUpdate(): void {
    if (this.mediaSizeFrame) return;
    this.mediaSizeFrame = requestAnimationFrame(() => {
      this.mediaSizeFrame = 0;
      this.updateMatchedMediaSize();
    });
  }

  private updateMatchedMediaSize(): void {
    if (!this.shouldMatchMediaSize()) {
      this.host.style.removeProperty("--card-media-size");
      return;
    }

    const card = this.renderedCard();
    const media = card?.querySelector(":scope > .card__media");
    if (!(card instanceof HTMLElement) || !(media instanceof HTMLElement)) {
      this.host.style.removeProperty("--card-media-size");
      return;
    }

    const rects = this.matchedMediaSizeTargets(card)
      .map((target) => target.getBoundingClientRect())
      .filter((rect) => rect.width > 0 || rect.height > 0);

    if (rects.length === 0) {
      this.host.style.removeProperty("--card-media-size");
      return;
    }

    const top = Math.min(...rects.map((rect) => rect.top));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));
    const mediaSize = Math.max(0, Math.ceil(bottom - top));
    const nextValue = mediaSize > 0 ? `${mediaSize}px` : "";

    if (!nextValue) {
      this.host.style.removeProperty("--card-media-size");
      return;
    }

    if (this.host.style.getPropertyValue("--card-media-size") !== nextValue) {
      this.host.style.setProperty("--card-media-size", nextValue);
    }
  }

  // The layer over the picture: the select slot, the media tag, the Spinner
  // of a file still arriving, and the selected outline of a separate
  // placement.
  private renderMediaLayer(select: Node[], mediaTag: Node[], separate: boolean) {
    // A card with none of the four keeps no layer.
    if (!select.length && !mediaTag.length && !this.mediaLoading && !(this.selected && separate)) return nothing;
    const slot = select.length ? html`<div class="card__select">${select}</div>` : nothing;
    const tag = mediaTag.length ? html`<div class="card__media-tag">${mediaTag}</div>` : nothing;
    const spinner = this.mediaLoading ? html`<span class="card__media-spinner"><n-spinner size="24" label=${this.mediaLoadingLabel || "Loading"}></n-spinner></span>` : nothing;
    return html`<div class="card__media-layer">${slot}${tag}${spinner}</div>`;
  }

  render() {
    const attrs = this.stateAttrs();
    const select = this.slotted("select");
    const mediaTag = this.slotted("media-tag");
    return html`<article class="card" data-container-surface=${attrs["data-container-surface"]} data-surface=${attrs["data-surface"]} data-surface-part="" data-hover-effects=${attrs["data-hover-effects"]} data-size=${ifDefined(attrs["data-size"])} data-media-placement=${attrs["data-media-placement"]} data-media-ratio=${attrs["data-media-ratio"]} data-media-border=${attrs["data-media-border"]} data-media-size=${attrs["data-media-size"]} data-media-tone=${attrs["data-media-tone"]} data-media-playback=${attrs["data-media-playback"]} data-click-area=${attrs["data-click-area"]} data-action-placement=${attrs["data-action-placement"]} data-action-preset=${attrs["data-action-preset"]} data-truncate=${attrs["data-truncate"]} data-radius=${ifDefined(attrs["data-radius"])} data-action-feedback=${ifDefined(attrs["data-action-feedback"])} data-dragged=${ifDefined(attrs["data-dragged"])} data-selected=${ifDefined(attrs["data-selected"])} data-select-placement=${ifDefined(select.length ? this.normalizedSelectPlacement() : undefined)} data-select-visibility=${ifDefined(select.length ? this.normalizedSelectVisibility() : undefined)} data-media-loading=${ifDefined(attrs["data-media-loading"])} aria-busy=${ifDefined(attrs["data-media-loading"] === undefined ? undefined : "true")}>${this.slotted()}${this.renderMediaLayer(select, mediaTag, attrs["data-media-placement"].endsWith("-separate"))}</article>`;
  }
}
