import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { resolveContentSlots } from "../axes/content-slots";
import { hasOverlayRegionContent, overlayHead } from "../../capabilities/overlay/content";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import {
  createAnchoredOverlayController,
  type AnchoredOverlayController,
} from "../../capabilities/overlay/anchored-overlay";
import {
  type AnchorPlacement,
  type OverlayPositionStyle,
} from "../../capabilities/overlay/positioning";
import { installTextEdges, type ScrollEdgeHandle } from "../../capabilities/interaction/scroll-edge";

export type HoverCardSide = "top" | "right" | "bottom" | "left";
export type HoverCardAlign = "start" | "center" | "end";
export type HoverCardTriggerSurface = "link" | "outlined";
const HOVER_CARD_TRUNCATES = ["none", "ellipsis", "fade"] as const;
export type HoverCardTruncate = (typeof HOVER_CARD_TRUNCATES)[number];
// The heading truncate keeps to one line; the description keeps wrapping.
const HOVER_CARD_TRUNCATE_TEXT = ".hover-card__popup [data-composition-role=\"title\"]";
const HOVER_CARD_RADII = ["8", "12", "16", "20", "24"] as const;
export type HoverCardBorderRadius = (typeof HOVER_CARD_RADII)[number];
// The built-in card's parts, any combination. An empty selection keeps the blank default.
const HOVER_CARD_CONTENT_SLOTS = {
  values: ["image", "heading", "description", "tag"],
  defaults: ["heading", "description"],
} as const;
// The native control an interactive card returns focus to inside its trigger.
const TRIGGER_FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])";

// The default Preview row shows the card itself, like every other row.
const searchFilterPreviewWebComponentHtml =
  '<n-hover-card inline heading="Search filters" description="Matches every search term."></n-hover-card>';

const actionsPreviewHtml =
  '<n-hover-card inline heading="nanaOS team" description="Maintains the design system and its catalog."><n-button slot="actions" size="14" surface="outlined"><span class="button__label">View profile</span></n-button><n-button slot="actions" size="14" surface="filled"><span class="button__label">Follow</span></n-button></n-hover-card>';

const hoverCardRecipe = defineRecipe({
  name: "Hover Card",
  slug: "hover-card",
  reconciliation: {
    signals: ["hover-card", "hovercard", "preview-card", "profile-preview"],
  },
  tag: "n-hover-card",
  description: "Preview popup for links and compact references, opened on hover or focus.",
  version: "3.0.0",
  source: "src/components/hover-card/hover-card.recipe.ts",
  summary:
    "Supplemental hover or focus content with delayed opening and anchored positioning. The documented --hover-card-inline-size, --hover-card-padding, and --hover-card-offset runtime custom properties configure popup geometry without overriding component selectors.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System trigger links and popup surfaces; brand uses Brand links and surfaces. Focus and popup behavior are unchanged." },
    CONTAINER_STYLE_TRANSPARENT_PROP,
    { name: "label", type: "string", default: "Typography", description: "Visible trigger link text." },
    { name: "triggerSurface", type: ["link", "outlined"], default: "link", description: "Trigger treatment. link renders an anchor; outlined renders a native outlined button." },
    { name: "href", type: "string", default: "", description: "Trigger link destination. The built-in card goes there too when pressed." },
    { name: "slots", type: "string", default: "", description: "Space-separated parts of the built-in card: image, heading, description, tag, in any combination (description alone is a plain note). Blank keeps every part that has a payload: image and tag when set, heading and description always." },
    { name: "heading", type: "string", default: "", description: "Title of the card's overlay head (slots=heading). Empty draws no title, so a card holding only body content gets no head." },
    { name: "description", type: "string", default: "", description: "Description of the card's overlay head, dim1 under the title (slots=description)." },
    { name: "image", type: "string", default: "", description: "Picture payload for slots=image: for a link preview, the destination's Open Graph image (og:image) saved with the product. It draws above the heading in n-media at ratio 16-9 with cover. Authored slot=\"image\" content takes precedence." },
    { name: "imageAlt", attribute: "image-alt", type: "string", default: "", description: "Alt text for image. Empty marks the picture decorative, because the heading and description already name the destination." },
    { name: "tag", type: "string", default: "", description: "Short label payload for slots=tag, drawn under the description as a Tag: for a link preview, the destination's site name." },
    { name: "side", type: ["top", "right", "bottom", "left"], default: "bottom", description: "Preferred popup side." },
    { name: "align", type: ["start", "center", "end"], default: "center", description: "Alignment along the trigger edge." },
    { name: "open", type: "boolean", default: false, description: "Whether the popup is open." },
    { name: "borderRadius", attribute: "border-radius", type: [...HOVER_CARD_RADII], default: "16", description: "Popup corner radius from semantic border-radius tokens. 16 matches Popover, Dialog, and Drawer, so every overlay surface shares one corner. The trigger keeps its own shape." },
    { name: "inline", type: "boolean", default: false, description: "Draws only the card, in place and always visible: no trigger, no hover or focus opening and no overlay. For documentation and static previews that show what the card looks like; a page that links to something keeps the default." },
    { name: "interactive", type: "boolean", default: false, description: "The popup holds further choices, like a submenu opened from a row of an open overlay. Hover or a press opens it, focus alone does not; the trigger reports aria-expanded and aria-controls instead of aria-describedby; focus inside keeps it open; Escape closes only the card and returns focus to the trigger." },
    { name: "delay", type: "string", default: "600", description: "Delay before opening on hover or focus in milliseconds." },
    { name: "closeDelay", type: "string", default: "300", description: "Delay before closing after hover leaves in milliseconds." },
    { name: "truncate", typeName: "HoverCardTruncate", type: [...HOVER_CARD_TRUNCATES], default: "none", description: "How the heading ends when it is longer than the card. none wraps it. ellipsis keeps it to one line and cuts it with an ellipsis before it would wrap. fade keeps it to one line and fades its end out over --dimension-24 when it runs past the card. The description still wraps. The full heading stays in the text, so assistive technology reads all of it." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    triggerSurface: ["link", "outlined"],
    state: ["closed", "open"],
    side: ["top", "right", "bottom", "left"],
    align: ["start", "center", "end"],
    borderRadius: [...HOVER_CARD_RADII],
    truncate: [...HOVER_CARD_TRUNCATES],
  },
  contentSlots: HOVER_CARD_CONTENT_SLOTS,
  // The Playground trigger has no href, so it starts on the outlined button;
  // trigger-surface still offers and marks link, the default.
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT, triggerSurface: "outlined", heading: "Typography", description: "Supplemental details help readers decide whether to open the full reference." },
  defaults: {
    appearance: "neutral",
    surface: CONTAINER_STYLE_DEFAULT,
    label: "Typography",
    triggerSurface: "link",
    href: "",
    slots: "",
    heading: "",
    description: "",
    image: "",
    imageAlt: "",
    tag: "",
    side: "bottom",
    align: "center",
    borderRadius: "16",
    open: "false",
    inline: "false",
    truncate: "none",
  },
  slots: [
    {
      name: "trigger",
      description: "Optional custom focusable trigger replacing the built-in link or button. The hover card anchors to it and opens on hover or focus; an interactive card opens on hover or a press.",
      className: "",
      element: "a",
    },
    {
      name: "image",
      description: "Optional authored picture for slots=image, an img or picture. It replaces the image payload inside the same 16-9 cover frame.",
      className: "",
      element: "img",
    },
    {
      name: "default",
      description: "Body region under the head: what the person reads or, on an interactive card, sets (a list of choices). Image, heading, description and tag still draw above it when they carry copy.",
      className: "hover-card__body",
      element: "span",
    },
    {
      name: "actions",
      description: "Commands that finish the card, one n-button each, dismissive first and primary last. Drawn only on an interactive or inline card: a hover preview cannot take focus, so its actions would be out of keyboard reach.",
      className: "hover-card__actions",
      element: "n-button",
    },
  ],
  tokens: {},
  states: ["closed", "open", "hover", "focus-visible", "starting", "ending"],
  capabilities: {
    surface: { containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY },
    interaction: {
      nativeControl: "anchor",
      keyboard: ["Tab", "Escape", "Enter", "Space"],
      event: "hover-card-change",
      scrollEdge: { runtime: "interaction/scroll-edge", enabledBy: "truncate=fade: installTextEdges marks the heading when it runs past the card" },
      stateSync: ["data-popup-open", "data-open", "data-side", "data-align", "data-starting-style", "data-ending-style", "aria-describedby", "aria-expanded", "aria-controls"],
    },
    overlay: {
      positioning: {
        strategy: "fixed",
        anchor: "trigger",
        placement: "bottom-center",
        matchWidth: false,
        firstFrame: "measure-before-open",
      },
      dismiss: { escapeKey: true, outsidePress: true },
      modal: false,
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "overlay-presence" },
      exit: { hook: "presence-attr", semantic: "overlay-presence" },
      reducedMotion: "instant",
    },
  },
  accessibility: {
    ariaRequirements: [
      "Trigger defaults to an anchor and keeps its navigation href; outlined treatment renders a native button for non-navigation previews.",
      "A custom trigger remains author-owned and receives aria-describedby only while the preview is visible.",
      "When open, trigger aria-describedby points to the popup id.",
      "Popup content is supplemental; essential information must remain outside the hover card.",
      "inline renders no trigger and no overlay: the card is ordinary page content with no aria-describedby link, so it suits documentation and previews, never a link that needs its preview.",
      "interactive: the trigger reports aria-expanded, and aria-controls while open, instead of aria-describedby; focus alone never opens the card; closing with focus inside returns focus to the trigger.",
      "A built-in card whose trigger is a link carries one more link to the same destination, for the pointer only: tabindex=-1 and aria-hidden, with no text, so the tab order and the trigger's description name the destination once, through the trigger.",
    ],
    requiresFocusVisible: true,
    keyboard: {
      "trigger.Tab": "Focus opens the preview after delay (not when interactive).",
      "trigger.Escape": "Close the preview.",
      "interactive.Escape": "Inside the card or on its trigger, close only the card and return focus to the trigger; the overlay around it stays open.",
      "interactive.Tab": "Focus on the trigger does not open the card; focus inside keeps it open.",
      "interactive.Enter": "A press on the trigger opens the card at once; the built-in link trigger does not navigate.",
      "interactive.Space": "On a button trigger, a press opens the card at once.",
    },
  },
  packageTypes: ["HoverCardChangeDetail", "HoverCardSide", "HoverCardAlign", "HoverCardTriggerSurface", "HoverCardBorderRadius", "HoverCardTruncate"],
  constraints: [
    "appearance defaults to neutral. neutral uses System trigger links and popup surfaces; brand uses Brand links and surfaces. Focus and popup behavior are unchanged.",
    "Expose boolean state through presence attributes, not is-* classes.",
    "inline draws the popup surface alone, in flow and always visible, at the same width, padding, surface, radius and content as the open card. The catalog Preview shows every card this way; the Playground keeps the trigger so hover and focus can be tried.",
    "Hover Card is for supplemental previews only; never hide required form or task information inside it. The one exception is interactive: a card opened from a row of an open interactive overlay may hold further choices of that overlay, like a submenu (Composer More models).",
    "Hover Card and Popover share the anchored-overlay capability for geometry, collision correction, dismissal, and presence motion; their activation and accessibility contracts remain separate.",
    "While visible, the positioner (popover=\"manual\") is promoted to the native top layer, so a Hover Card inside a transformed or scrolling overlay such as a Popover panel anchors in viewport coordinates and is not clipped. It stays in place in the DOM, so events, focus order, outside-press containment, and inherited tokens are unchanged; z-index does not apply there.",
    "side is a preferred placement. The shared controller keeps it when space permits, flips to the opposite side when the preferred axis cannot fit, and shifts only along the alignment axis so the popup never covers its trigger.",
    "align (start | center | end) composes with side and defaults to center.",
    "A custom trigger replaces the built-in link or button through slot='trigger'; it must remain focusable so keyboard users can reveal the preview.",
    "The card fills the shared overlay content regions (Overlay Foundation, Content), top to bottom: media (image), head (heading, description, and tag as the shared g14/title:16/body:14:dim1 Text Composition, g14/title:16/body:14:dim1/tag:14 with a tag), body (default slot), actions (slot=\"actions\"). Regions sit --spacing-12 apart and the head adds --spacing-4 below itself, so head → body measures the 16 inset; actions sit --spacing-8 apart, aligned to the end.",
    "slots selects the parts of the built-in card, top to bottom: image (n-media at ratio 16-9, fit cover), heading, description, tag (a filled dim1 Tag). Any combination is allowed, description alone included; a part with no payload is not drawn, and an empty selection keeps the blank default. Commands go in slot=\"actions\", drawn only on an interactive or inline card: a hover preview cannot take focus, so an action inside it would be out of reach for keyboard and screen reader users.",
    "A link preview is slots=\"image heading description tag\": the destination's Open Graph image (og:image), title (og:title), description (og:description) and site name. Hover Card never fetches a page; the product reads og:image and saves the picture locally, falling back to a screenshot of the destination when the page has none or only a generic placeholder.",
    "The card goes where its trigger goes: when the trigger is a link (the built-in link with an href, or a custom a[href] trigger) and the card is the built-in one, pressing anywhere on the card follows the trigger's href, target and rel, and the heading underlines while the pointer is on the card. A real link, so a modified or middle press opens a new tab. An interactive card, a button trigger and authored default-slot content get no card link, because their content may hold choices of its own.",
    "truncate is none by default: the heading wraps. ellipsis keeps the heading to one line and ends it in an ellipsis instead of wrapping; fade keeps it to one line and, only when it runs past the card, fades its end out over --dimension-24 through the Scroll Edge text edge (installTextEdges). The same word, values and behaviour as List, Radio Group, Selection List and Breadcrumb truncate; any other value, the empty string of a bare truncate attribute included, reads as none. Only the heading: a description cut to one line says nothing, so it keeps wrapping. The popup width is fixed (--hover-card-inline-size, 320 by default), so the ellipsis or the fade lands at the card's inner edge, and the full heading stays in the text for assistive technology; forced colors removes the fade. A link preview whose destinations carry long titles (articles, posts) sets it.",
    "Hover Card inherits app motion scheme, speed, and preference through shared anchored-overlay presence.",
    "delay and closeDelay control activation intent, not animation speed; they remain independent of app motion settings.",
    "Popup width, padding, and the gap to the trigger are consumer-set through the documented --hover-card-inline-size, --hover-card-padding, and --hover-card-offset runtime custom properties on the host; their semantic fallbacks stay on the consuming CSS properties. border-radius maps to --border-radius-{8,12,16,20,24} on the popup and defaults to 16, the one overlay corner. Never override .hover-card__popup or .hover-card__positioner.",
    "The n-hover-card host and its root are inline, so a link trigger in running text wraps across lines like any link. A consumer that lays the host out as a block (a row trigger in a list) gets a full-width trigger; an inline card keeps an inline-block host.",
    "align, side and the other placement attributes never align the trigger's text: the host passes its parent's text-align on, because Chromium reads an align attribute on any element as a legacy text-align hint.",
    "Components reference semantic tokens only — never primitives, no synthetic spacing calc().",
  ],
  previewCss: `
    .preview-table:has(.hover-card) {
      overflow: visible;
    }

    .preview-table:has(.hover-card[data-inline]) .data-table__preview-items {
      align-items: center;
      justify-content: center;
    }

    [data-playground-id="hover-card-playground"] {
      overflow: visible;
    }

    [data-playground-id="hover-card-playground"] .playground__stage {
      min-block-size: var(--container-360);
      overflow: visible;
    }

    [data-playground-id="hover-card-playground"] [data-playground-stage] {
      place-items: center;
      inline-size: min(var(--container-full), var(--container-480));
      min-block-size: var(--container-240);
      overflow: visible;
    }

  `,
  events: [
    { name: "hover-card-change", detail: "{ open: boolean }", description: "Fires when the hover card shows or hides." },
  ],
  examples: [
    {
      id: "default",
      title: "Search filter preview",
      group: "Search",
      previewGroup: false,
      props: {},
      html: searchFilterPreviewWebComponentHtml,
      webComponentHtml: searchFilterPreviewWebComponentHtml,
    },
    {
      id: "custom-trigger",
      title: "Custom trigger",
      group: "Composition",
      previewGroup: false,
      props: {},
      html: '<n-hover-card side="bottom" align="start" heading="Release notes" description="A supplemental summary of the latest changes."><button slot="trigger" class="button button--outlined button--16" type="button"><span class="button__label">Release notes</span></button></n-hover-card>',
      webComponentHtml: '<n-hover-card side="bottom" align="start" heading="Release notes" description="A supplemental summary of the latest changes."><button slot="trigger" class="button button--outlined button--16" type="button"><span class="button__label">Release notes</span></button></n-hover-card>',
    },
    {
      id: "actions",
      title: "Actions",
      group: "Composition",
      props: { inline: "true", heading: "nanaOS team", description: "Maintains the design system and its catalog." },
      html: actionsPreviewHtml,
      webComponentHtml: actionsPreviewHtml,
    },
    // Preview rows show the card itself (inline), never a trigger to hover.
    {
      id: "content-heading", title: "heading", group: "Slots",
      props: {"inline": "true", "slots": "heading"},
      html: "<n-hover-card inline slots=\"heading\" heading=\"Typography\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline slots=\"heading\" heading=\"Typography\"></n-hover-card>",
    },
    {
      id: "content-description-only", title: "description", group: "Slots",
      props: {"inline": "true", "slots": "description"},
      html: "<n-hover-card inline slots=\"description\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline slots=\"description\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "content-description", title: "heading description", group: "Slots",
      props: {"inline": "true", "slots": "heading description"},
      html: "<n-hover-card inline slots=\"heading description\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline slots=\"heading description\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "content-tag", title: "heading description tag", group: "Slots",
      props: {"inline": "true", "slots": "heading description tag", "tag": "Foundations"},
      html: "<n-hover-card inline slots=\"heading description tag\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\" tag=\"Foundations\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline slots=\"heading description tag\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\" tag=\"Foundations\"></n-hover-card>",
    },
    {
      id: "content-link-preview", title: "image heading description tag (link preview)", group: "Slots",
      props: {"inline": "true", "slots": "image heading description tag", "image": "/assets/placeholders/media/object-blue-orb.webp", "tag": "nanacodesign.com"},
      html: "<n-hover-card inline slots=\"image heading description tag\" heading=\"nanaOS\" description=\"A design system agents can read: tokens, rules, recipes and contracts in one folder.\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\" tag=\"nanacodesign.com\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline slots=\"image heading description tag\" heading=\"nanaOS\" description=\"A design system agents can read: tokens, rules, recipes and contracts in one folder.\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\" tag=\"nanacodesign.com\"></n-hover-card>",
    },
    {
      id: "truncate-ellipsis", title: "ellipsis", group: "Truncate",
      props: {"inline": "true", "slots": "image heading", "image": "/assets/placeholders/media/object-blue-orb.webp", "truncate": "ellipsis"},
      html: "<n-hover-card inline truncate=\"ellipsis\" slots=\"image heading\" heading=\"nanaOS: tokens, rules, recipes and contracts agents can read\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline truncate=\"ellipsis\" slots=\"image heading\" heading=\"nanaOS: tokens, rules, recipes and contracts agents can read\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\"></n-hover-card>",
    },
    {
      id: "truncate-fade", title: "fade", group: "Truncate",
      props: {"inline": "true", "slots": "image heading", "image": "/assets/placeholders/media/object-blue-orb.webp", "truncate": "fade"},
      html: "<n-hover-card inline truncate=\"fade\" slots=\"image heading\" heading=\"nanaOS: tokens, rules, recipes and contracts agents can read\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline truncate=\"fade\" slots=\"image heading\" heading=\"nanaOS: tokens, rules, recipes and contracts agents can read\" image=\"/assets/placeholders/media/object-blue-orb.webp\" image-alt=\"\"></n-hover-card>",
    },
    {
      id: "surface-elevated", title: "elevated", group: "Surface",
      props: {"inline": "true", "surface": "elevated"},
      html: "<n-hover-card inline surface=\"elevated\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline surface=\"elevated\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "surface-outlined", title: "outlined", group: "Surface",
      props: {"inline": "true", "surface": "outlined"},
      html: "<n-hover-card inline surface=\"outlined\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline surface=\"outlined\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "surface-transparent", title: "transparent", group: "Surface",
      props: {"inline": "true", "surface": "transparent"},
      html: "<n-hover-card inline surface=\"transparent\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline surface=\"transparent\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "radius-8", title: "8", group: "Border radius",
      props: {"inline": "true", "borderRadius": "8"},
      html: "<n-hover-card inline border-radius=\"8\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline border-radius=\"8\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "radius-12", title: "12", group: "Border radius",
      props: {"inline": "true", "borderRadius": "12"},
      html: "<n-hover-card inline border-radius=\"12\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline border-radius=\"12\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "radius-16", title: "16", group: "Border radius",
      props: {"inline": "true", "borderRadius": "16"},
      html: "<n-hover-card inline border-radius=\"16\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline border-radius=\"16\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "radius-20", title: "20", group: "Border radius",
      props: {"inline": "true", "borderRadius": "20"},
      html: "<n-hover-card inline border-radius=\"20\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline border-radius=\"20\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
    {
      id: "radius-24", title: "24", group: "Border radius",
      props: {"inline": "true", "borderRadius": "24"},
      html: "<n-hover-card inline border-radius=\"24\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
      webComponentHtml: "<n-hover-card inline border-radius=\"24\" heading=\"Typography\" description=\"Supplemental details help readers decide whether to open the full reference.\"></n-hover-card>",
    },
  ],
});

export type HoverCardChangeDetail = {
  open: boolean;
};

let hoverCardIdCounter = 0;

export class NHoverCard extends NanaosElement {
  static readonly tag = "n-hover-card";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ attribute: "label" }) label = "Typography";
  @property({ attribute: "trigger-surface" }) triggerSurface: HoverCardTriggerSurface = "link";
  @property() href = "";
  @property({ reflect: true }) slots?: string;
  @property() heading = "";
  @property({ attribute: "description" }) description = "";
  @property() image = "";
  @property({ attribute: "image-alt" }) imageAlt = "";
  @property() tag = "";
  @property({ reflect: true }) side: HoverCardSide = "bottom";
  @property({ reflect: true }) align: HoverCardAlign = "center";
  @property({ attribute: "border-radius", reflect: true }) borderRadius?: HoverCardBorderRadius;
  @property({ type: Boolean, reflect: true }) inline = false;
  @property({ type: Boolean, reflect: true }) interactive = false;
  @property({ reflect: true }) truncate: HoverCardTruncate = "none";
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Number }) delay = 600;
  @property({ type: Number, attribute: "close-delay" }) closeDelay = 300;

  @state() private visible = false;
  @state() private positionStyle: OverlayPositionStyle = {};

  private popupId = `n-hover-card-${++hoverCardIdCounter}`;
  private overlay: AnchoredOverlayController | null = null;
  private textEdges: ScrollEdgeHandle | null = null;
  private triggerElement: HTMLElement | null = null;
  private customTrigger: HTMLElement | null = null;
  private customTriggerDescribedBy = "";
  // The author's own disclosure state, restored when the card stops being interactive.
  private customTriggerDisclosure: Record<"aria-expanded" | "aria-controls", string | null> = { "aria-expanded": null, "aria-controls": null };
  private hasCustomTrigger = false;
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  // A stable ref callback: switching between the button and link triggers
  // must not let the removed trigger's reset clear the new one.
  private setTriggerElement = (element?: Element): void => {
    this.triggerElement = (element as HTMLElement | undefined) ?? null;
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      this.visible = this.open;
      this.hasCustomTrigger = Boolean(this.host.querySelector('[slot="trigger"]'));
      this.overlay = createAnchoredOverlayController({
        host: this.host,
        getAnchor: () =>
          this.triggerElement ??
          this.host.querySelector<HTMLElement>('.hover-card__trigger, [slot="trigger"]'),
        getPositioner: () =>
          this.host.querySelector<HTMLElement>(".hover-card__positioner"),
        getPopup: () => this.host.querySelector<HTMLElement>(".hover-card__popup"),
        getPlacement: () => this.anchorPlacement(),
        getOpen: () => this.open,
        onVisibleChange: (visible) => {
          this.visible = visible;
          this.syncCustomTrigger();
        },
        onPositionChange: (style) => {
          this.positionStyle = style;
        },
        onDismiss: () => {
          this.clearTimers();
          this.setOpen(false);
        },
        dismiss: { escapeKey: true, outsidePress: true },
      });
      return;
    }
    if (changed.has("open")) this.openChanged();
    if (changed.has("side") || changed.has("align")) this.placementChanged();
  }

  // Every render runs afterRender first; the first render then connects, the
  // same order as the per-render and first-load hooks it replaces.
  protected override updated(changed: PropertyValues<this>): void {
    const firstRender = !this.rendered;
    super.updated(changed);
    this.captureCustomTrigger();
    this.overlay?.afterRender();
    if (firstRender) {
      this.captureCustomTrigger();
      this.overlay?.connect();
    }
    this.syncTextEdges();
  }

  // A host moved after its first render (a catalog row, a React reparent)
  // was disconnected on the way, so its overlay connects again.
  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.rendered) return;
    this.captureCustomTrigger();
    this.overlay?.connect();
    this.syncTextEdges();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.host.isConnected) return;
    this.clearTimers();
    this.overlay?.disconnect();
    this.releaseTextEdges();
    this.restoreCustomTrigger();
  }

  private normalizedTruncate(): HoverCardTruncate {
    return (HOVER_CARD_TRUNCATES as readonly string[]).includes(this.truncate) ? this.truncate : "none";
  }

  // truncate=fade marks the heading when it runs past the card, so its end fades.
  private syncTextEdges(): void {
    if (this.normalizedTruncate() === "fade") this.textEdges ??= installTextEdges(this.host, HOVER_CARD_TRUNCATE_TEXT);
    else this.releaseTextEdges();
  }

  private releaseTextEdges(): void {
    this.textEdges?.release();
    this.textEdges = null;
  }

  openChanged(): void {
    if (!this.open && this.interactive) this.returnFocus();
    this.syncCustomTrigger();
    this.overlay?.syncOpen();
  }

  placementChanged(): void {
    this.overlay?.syncPlacement();
  }

  private clearTimers(): void {
    if (this.openTimer) clearTimeout(this.openTimer);
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.openTimer = null;
    this.closeTimer = null;
  }

  private setOpen(next: boolean): void {
    if (this.open === next) return;
    if (next) this.overlay?.prepareOpen();
    this.open = next;
    this.emit<HoverCardChangeDetail>("hover-card-change", { open: next });
  }

  private scheduleOpen = (): void => {
    this.clearTimers();
    this.openTimer = setTimeout(() => this.setOpen(true), Math.max(0, this.delay));
  };

  private scheduleClose = (): void => {
    this.clearTimers();
    this.closeTimer = setTimeout(() => this.setOpen(false), Math.max(0, this.closeDelay));
  };

  private popupContains(node: EventTarget | null): boolean {
    const popup = this.host.querySelector(".hover-card__popup");
    return node instanceof Node && Boolean(popup?.contains(node));
  }

  /** The root stays :hover while the pointer rests on the top-layer popup, a DOM descendant. */
  private rootHovered(): boolean {
    return Boolean(this.host.querySelector(".hover-card")?.matches(":hover"));
  }

  /** Closing an interactive card with focus inside returns focus to its trigger. */
  private returnFocus(): void {
    if (!this.popupContains(this.host.ownerDocument.activeElement)) return;
    const trigger = this.triggerElement;
    const target = trigger?.matches(TRIGGER_FOCUSABLE) ? trigger : trigger?.querySelector<HTMLElement>(TRIGGER_FOCUSABLE);
    target?.focus();
  }

  // Focus alone never opens an interactive card; focus inside keeps it open.
  private handleFocusIn = (event: FocusEvent): void => {
    if (!this.interactive) this.scheduleOpen();
    else if (this.popupContains(event.target)) this.clearTimers();
  };

  private handleFocusOut = (event: FocusEvent): void => {
    if (this.interactive) {
      const next = event.relatedTarget;
      if ((next instanceof Node && this.host.contains(next)) || this.rootHovered()) return;
    }
    this.scheduleClose();
  };

  // Focus inside an interactive card pins it open until focus leaves.
  private handleMouseLeave = (): void => {
    if (this.interactive && this.popupContains(this.host.ownerDocument.activeElement)) return;
    this.scheduleClose();
  };

  // A press on an interactive card's trigger opens it at once; touch has no
  // hover. The built-in link trigger then discloses instead of navigating.
  private handleClick = (event: MouseEvent): void => {
    const trigger = this.triggerElement;
    if (!this.interactive || !trigger || !(event.target instanceof Node) || !trigger.contains(event.target)) return;
    if (trigger.matches(":disabled, [aria-disabled='true']")) return;
    if (!this.hasCustomTrigger && trigger instanceof HTMLAnchorElement) event.preventDefault();
    this.clearTimers();
    this.setOpen(true);
  };

  // The innermost overlay answers Escape first, so the overlay around it stays open.
  private handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.interactive || !this.open || event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    this.clearTimers();
    this.setOpen(false);
  };

  private normalizedAlign(): HoverCardAlign {
    return this.align === "start" || this.align === "end" ? this.align : "center";
  }

  private anchorPlacement(): AnchorPlacement {
    const side: HoverCardSide =
      this.side === "top" || this.side === "right" || this.side === "left"
        ? this.side
        : "bottom";
    return `${side}-${this.normalizedAlign()}`;
  }

  private captureCustomTrigger(): void {
    if (!this.hasCustomTrigger) return;
    const el = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    if (!el) return;
    if (this.customTrigger === el) {
      this.triggerElement = el;
      this.syncCustomTrigger();
      return;
    }

    this.restoreCustomTrigger();
    this.customTrigger = el;
    this.triggerElement = el;
    this.customTriggerDescribedBy = el.getAttribute("aria-describedby") ?? "";
    this.customTriggerDisclosure = { "aria-expanded": el.getAttribute("aria-expanded"), "aria-controls": el.getAttribute("aria-controls") };
    this.syncCustomTrigger();
  }

  private restoreDisclosure(el: HTMLElement): void {
    for (const [name, value] of Object.entries(this.customTriggerDisclosure)) {
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    }
  }

  private syncCustomTrigger(): void {
    const el = this.customTrigger;
    if (!el) return;

    const describedBy = new Set(
      this.customTriggerDescribedBy.split(/\s+/).filter(Boolean),
    );
    // An interactive card is disclosed, not a description of its trigger.
    if (this.visible && !this.interactive) describedBy.add(this.popupId);
    else describedBy.delete(this.popupId);

    const value = Array.from(describedBy).join(" ");
    if (value) el.setAttribute("aria-describedby", value);
    else el.removeAttribute("aria-describedby");
    if (this.interactive) {
      el.setAttribute("aria-expanded", String(this.open));
      if (this.open) el.setAttribute("aria-controls", this.popupId);
      else el.removeAttribute("aria-controls");
    } else {
      this.restoreDisclosure(el);
    }
    if (this.visible) el.setAttribute("data-popup-open", "");
    else el.removeAttribute("data-popup-open");
  }

  private restoreCustomTrigger(): void {
    const el = this.customTrigger;
    if (!el) return;
    if (this.customTriggerDescribedBy) {
      el.setAttribute("aria-describedby", this.customTriggerDescribedBy);
    } else {
      el.removeAttribute("aria-describedby");
    }
    el.removeAttribute("data-popup-open");
    this.restoreDisclosure(el);
    this.customTrigger = null;
  }

  // The overlay content regions, top to bottom: media, head, body, actions.
  private cardContent() {
    const selected = resolveContentSlots(this.slots, HOVER_CARD_CONTENT_SLOTS);
    const shows = (part: string, blank: boolean) => (selected ? selected.includes(part) : blank);
    const authoredImage = this.authoredSlot("image").some((node) => node.nodeType === 1);
    const showImage = shows("image", Boolean(this.image) || authoredImage) && (authoredImage || Boolean(this.image));
    const showTag = shows("tag", Boolean(this.tag)) && Boolean(this.tag);
    // A link preview: the picture in a 16-9 cover frame above the head.
    const picture = authoredImage ? this.slotted("image") : html`<img src=${this.image} alt=${this.imageAlt} loading="lazy" decoding="async">`;
    const media = showImage ? html`<n-media class="hover-card__media" ratio="16-9" fit="cover" border-radius="8">${picture}</n-media>` : nothing;
    const head = overlayHead({
      address: showTag ? "g14/title:16/body:14:dim1/tag:14" : "g14/title:16/body:14:dim1",
      heading: shows("heading", true) ? this.heading : "",
      description: shows("description", true) ? this.description : "",
      tag: showTag ? html`<n-tag surface="filled" emphasis="dim1" shape="round" size="14">${this.tag}</n-tag>` : undefined,
      elements: "phrasing",
      className: { head: "hover-card__head" },
    });
    const body = this.slotted();
    // Only a card that takes focus (interactive) or sits in the page (inline) can reach its actions.
    const actions = this.interactive || this.inline ? this.slotted("actions") : [];
    return html`${media}${head}${hasOverlayRegionContent(body) ? html`<span class="hover-card__body">${body}</span>` : body}${actions.length ? html`<span class="hover-card__actions">${actions}</span>` : nothing}`;
  }

  /** Whether authored default-slot nodes carry content (blank text does not). */
  private hasAuthoredContent(): boolean {
    return hasOverlayRegionContent(this.authoredSlot());
  }

  // The card goes where its link trigger goes. The trigger already names the
  // destination to keyboard and screen reader users, so this second link is
  // for the pointer alone: empty, out of the tab order and hidden.
  private cardLink() {
    if (this.interactive || this.hasAuthoredContent()) return nothing;
    const custom = this.hasCustomTrigger ? this.authoredSlot("trigger").find((node) => node instanceof Element) : undefined;
    if (this.hasCustomTrigger ? !(custom instanceof HTMLAnchorElement) : this.triggerSurface === "outlined") return nothing;
    const href = custom instanceof HTMLAnchorElement ? custom.getAttribute("href") : this.href;
    if (!href) return nothing;
    const target = custom?.getAttribute("target") ?? undefined;
    const rel = custom?.getAttribute("rel") ?? undefined;
    return html`<a class="hover-card__link" href=${href} target=${ifDefined(target)} rel=${ifDefined(rel)} tabindex="-1" aria-hidden="true"></a>`;
  }

  render() {
    const align = this.normalizedAlign();
    const appearance = this.appearance === "brand" ? "brand" : "neutral";
    if (this.inline) {
      const inlineSurface = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface) as Record<string, string | undefined>;
      return html`<span class="hover-card" data-inline data-appearance=${appearance} data-truncate=${this.normalizedTruncate()}><span class="hover-card__popup" data-container-surface=${ifDefined(inlineSurface["data-container-surface"])} data-surface=${ifDefined(inlineSurface["data-surface"])} data-radius=${HOVER_CARD_RADII.includes(this.borderRadius as HoverCardBorderRadius) ? this.borderRadius : "16"}>${this.cardContent()}</span></span>`;
    }
    const dataAlign = align !== "center" ? align : undefined;
    const dataOpen = this.visible ? "" : undefined;
    const ariaExpanded = this.interactive ? String(this.open) : undefined;
    const ariaControls = this.interactive && this.open ? this.popupId : undefined;
    const ariaDescribedBy = !this.interactive && this.visible ? this.popupId : undefined;
    const triggerSurface = this.triggerSurface === "outlined" ? "outlined" : "link";
    const triggerClassName =
      triggerSurface === "outlined"
        ? "hover-card__trigger button button--outlined button--16 button--round"
        : "hover-card__trigger";
    const triggerContent =
      triggerSurface === "outlined"
        ? html`<span class="button__label">${this.label}</span>`
        : this.label;
    const surface = containerStyleAttributes(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface) as Record<string, string | undefined>;
    const positionStyle = this.positionStyle;
    const trigger = this.hasCustomTrigger
      ? this.slotted("trigger")
      : triggerSurface === "outlined"
        ? html`<button class=${triggerClassName} data-appearance=${appearance} type="button" data-popup-open=${ifDefined(dataOpen)} aria-expanded=${ifDefined(ariaExpanded)} aria-controls=${ifDefined(ariaControls)} aria-describedby=${ifDefined(ariaDescribedBy)} ${ref(this.setTriggerElement)}>${triggerContent}</button>`
        : html`<a class=${triggerClassName} data-appearance=${appearance} href=${this.href || "#"} data-popup-open=${ifDefined(dataOpen)} aria-expanded=${ifDefined(ariaExpanded)} aria-controls=${ifDefined(ariaControls)} aria-describedby=${ifDefined(ariaDescribedBy)} ${ref(this.setTriggerElement)}>${triggerContent}</a>`;

    // The positioner declares popover from the first render, so it never has
    // an in-flow box: the shared controller promotes it to the top layer
    // while visible. An empty position style leaves no style attribute.
    return html`<span class="hover-card" data-appearance=${appearance} data-truncate=${this.normalizedTruncate()} data-side=${this.side} data-align=${ifDefined(dataAlign)} data-open=${ifDefined(dataOpen)} @mouseenter=${this.scheduleOpen} @mouseleave=${this.handleMouseLeave} @focusin=${this.handleFocusIn} @focusout=${this.handleFocusOut} @click=${this.handleClick} @keydown=${this.handleKeyDown}>${trigger}<span class="hover-card__positioner" popover="manual" data-open=${ifDefined(dataOpen)} data-side=${this.side} data-align=${ifDefined(dataAlign)} style=${Object.keys(positionStyle).length ? styleMap(positionStyle) : nothing}><span class="hover-card__popup" data-container-surface=${ifDefined(surface["data-container-surface"])} data-surface=${ifDefined(surface["data-surface"])} id=${this.popupId} data-radius=${HOVER_CARD_RADII.includes(this.borderRadius as HoverCardBorderRadius) ? this.borderRadius : "16"} data-open=${ifDefined(dataOpen)} data-side=${this.side} data-align=${ifDefined(dataAlign)}>${this.cardLink()}${this.cardContent()}</span></span></span>`;
  }
}
