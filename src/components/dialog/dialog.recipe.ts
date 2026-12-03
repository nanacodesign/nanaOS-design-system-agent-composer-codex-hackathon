import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { CONTAINER_STYLE_TRANSPARENT_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_TRANSPARENT_PROP, CONTAINER_STYLE_TRANSPARENT_CAPABILITY, resolveContainerStyle, type ContainerStyle } from "../../capabilities/surface/container-style";
import { installPortal, raiseOverlay, type PortalHandle } from "../../capabilities/overlay/portal";
import { observePortalPlace, type PortalPlace } from "../../capabilities/overlay/portal-place";
import { PORTAL_ANCHOR, type PortaledElement } from "../../capabilities/overlay/portal-anchor";
import {
  firstFocusInSource,
  getFocusable,
  holdKeyboard,
  installFocusTrap,
  isKeyboardEntry,
  moveInitialFocus,
  restoreFinalFocus,
  type FocusTrapHandle,
  type InitialFocusTarget,
  type KeyboardHold,
} from "../../capabilities/overlay/focus-trap";
import { installDismiss, type DismissHandle, type DismissReason } from "../../capabilities/overlay/dismiss";
import { installBackDismiss, type BackDismissHandle } from "../../capabilities/overlay/back-dismiss";
import { lockBodyScroll, type ScrollLockHandle } from "../../capabilities/overlay/scroll-lock";
import { overlayHead } from "../../capabilities/overlay/content";
import { getTransitionDurationMs } from "../../capabilities/motion/presence-style";
import { observeReducedMotion } from "../../capabilities/motion/reduced-motion";

export type DialogSize = "320" | "480" | "600" | "fluid-60" | "fluid-80" | "fluid-90" | "fullscreen";
export type DialogHeight = "auto" | "fluid-80" | "fluid-90";
export type DialogPlacement = "center" | "top";
export type DialogClosePlacement = "header" | "corner";
export type DialogBackdropBlur = "0" | "2" | "4" | "8" | "16";
export type DialogBackdropScrim = "32" | "40" | "64" | "80";
export type DialogScroll = "popup" | "body" | "viewport";
export type DialogRoleMode = "dialog" | "alertdialog";
export type DialogInitialFocus = "first-tabbable" | "popup" | "close";
export type DialogRadius = "0" | "16" | "32" | "64";

const DIALOG_SIZES = ["320", "480", "600", "fluid-60", "fluid-80", "fluid-90", "fullscreen"] as const;
const DIALOG_PLACEMENTS = ["center", "top"] as const;
const DIALOG_BACKDROP_BLURS = ["0", "2", "4", "8", "16"] as const;
const DIALOG_BACKDROP_SCRIMS = ["32", "40", "64", "80"] as const;
const DIALOG_SCROLLS = ["popup", "body", "viewport"] as const;
const DIALOG_ROLE_MODES = ["dialog", "alertdialog"] as const;
const DIALOG_INITIAL_FOCUS = ["first-tabbable", "popup", "close"] as const;
const DIALOG_RADII = ["0", "16", "32", "64"] as const;
const INITIAL_FOCUS_DELAY_MS = 50;
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const REGION_OBSERVER_OPTIONS: MutationObserverInit = {
  childList: true,
  characterData: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["hidden"],
};

// A region shows when it holds a visible element or non-whitespace text.
// Formatting whitespace does not count.
function hasVisibleRegionContent(region: Element): boolean {
  return Array.from(region.childNodes).some((node) => {
    if (node.nodeType === ELEMENT_NODE) return !(node as Element).hasAttribute("hidden");
    if (node.nodeType === TEXT_NODE) return (node.textContent ?? "").trim().length > 0;
    return false;
  });
}

function isOneOf<T extends readonly string[]>(values: T, value: string): value is T[number] {
  return (values as readonly string[]).includes(value);
}

// Open before its script: the open markup a server writes (the open host
// holding the Dialog's own class markup), shown in frames whose documents hold
// only nanaos.css, then once more waiting for its script (defer-hydration);
// the catalog page's Run the script releases it (page-scripts.mjs). The build
// reads these top-level const string literals statically.
const DIALOG_OPEN_MARKUP = "<n-dialog open heading=\"New access key\" description=\"Copy this key now. It is shown once.\" dismiss-on-outside-press=\"false\"><div class=\"dialog-viewport\" data-open data-size=\"480\"><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" data-container-surface=\"elevated\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"new-key-title\" aria-describedby=\"new-key-desc\" tabindex=\"-1\" data-open data-modal data-size=\"480\" data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"new-key-title\" data-composition-role=\"title\" data-composition-slot=\"title\">New access key</h2><p class=\"dialog-description\" id=\"new-key-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">Copy this key now. It is shown once.</p></div><a class=\"dialog-close\" href=\"#keys\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></a></header><div class=\"dialog-body\"><n-code label=\"New access key\" copy-label=\"Copy key\" copied-label=\"Key copied\">ak_live_2f9c7d41e8b05a63c1d47f3a</n-code></div><footer class=\"dialog-actions\"></footer></div></div></n-dialog>";
const DIALOG_BEFORE_SCRIPT = "<div class=\"no-script-frames\"><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Dialog open before its script, Light\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Dialog open before its script, Light&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Access keys&lt;/h1&gt;&lt;p&gt;The keys that act for your account.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Create key&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-dialog open heading=&quot;New access key&quot; description=&quot;Copy this key now. It is shown once.&quot; dismiss-on-outside-press=&quot;false&quot;&gt;&lt;div class=&quot;dialog-viewport&quot; data-open data-size=&quot;480&quot;&gt;&lt;div class=&quot;dialog-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;dialog-popup&quot; data-container-surface=&quot;elevated&quot; role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;new-key-title&quot; aria-describedby=&quot;new-key-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;480&quot; data-border-radius=&quot;16&quot;&gt;&lt;header class=&quot;dialog-header&quot;&gt;&lt;div class=&quot;dialog-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;dialog-title&quot; id=&quot;new-key-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;New access key&lt;/h2&gt;&lt;p class=&quot;dialog-description&quot; id=&quot;new-key-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;Copy this key now. It is shown once.&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;dialog-close&quot; href=&quot;#keys&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;dialog-body&quot;&gt;&lt;n-code label=&quot;New access key&quot; copy-label=&quot;Copy key&quot; copied-label=&quot;Key copied&quot;&gt;ak_live_2f9c7d41e8b05a63c1d47f3a&lt;/n-code&gt;&lt;/div&gt;&lt;footer class=&quot;dialog-actions&quot;&gt;&lt;/footer&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-dialog&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Dialog open before its script, Dark\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;dark&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Dialog open before its script, Dark&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Access keys&lt;/h1&gt;&lt;p&gt;The keys that act for your account.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Create key&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-dialog open heading=&quot;New access key&quot; description=&quot;Copy this key now. It is shown once.&quot; dismiss-on-outside-press=&quot;false&quot;&gt;&lt;div class=&quot;dialog-viewport&quot; data-open data-size=&quot;480&quot;&gt;&lt;div class=&quot;dialog-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;dialog-popup&quot; data-container-surface=&quot;elevated&quot; role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;new-key-title&quot; aria-describedby=&quot;new-key-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;480&quot; data-border-radius=&quot;16&quot;&gt;&lt;header class=&quot;dialog-header&quot;&gt;&lt;div class=&quot;dialog-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;dialog-title&quot; id=&quot;new-key-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;New access key&lt;/h2&gt;&lt;p class=&quot;dialog-description&quot; id=&quot;new-key-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;Copy this key now. It is shown once.&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;dialog-close&quot; href=&quot;#keys&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;dialog-body&quot;&gt;&lt;n-code label=&quot;New access key&quot; copy-label=&quot;Copy key&quot; copied-label=&quot;Key copied&quot;&gt;ak_live_2f9c7d41e8b05a63c1d47f3a&lt;/n-code&gt;&lt;/div&gt;&lt;footer class=&quot;dialog-actions&quot;&gt;&lt;/footer&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-dialog&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe></div><div class=\"dialog-before-script\" data-dialog-demo=\"before-script\"><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Dialog open, waiting for its script\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Dialog open, waiting for its script&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;script&gt;document.documentElement.dataset.theme = parent.document.documentElement.dataset.theme || &quot;light&quot;;&lt;/script&gt;&lt;script type=&quot;module&quot;&gt;import &quot;../../packages/web-components/elements.js&quot;;&lt;/script&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Access keys&lt;/h1&gt;&lt;p&gt;The keys that act for your account.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Create key&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-dialog open heading=&quot;New access key&quot; description=&quot;Copy this key now. It is shown once.&quot; dismiss-on-outside-press=&quot;false&quot; defer-hydration&gt;&lt;div class=&quot;dialog-viewport&quot; data-open data-size=&quot;480&quot;&gt;&lt;div class=&quot;dialog-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;dialog-popup&quot; data-container-surface=&quot;elevated&quot; role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;new-key-title&quot; aria-describedby=&quot;new-key-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;480&quot; data-border-radius=&quot;16&quot;&gt;&lt;header class=&quot;dialog-header&quot;&gt;&lt;div class=&quot;dialog-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;dialog-title&quot; id=&quot;new-key-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;New access key&lt;/h2&gt;&lt;p class=&quot;dialog-description&quot; id=&quot;new-key-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;Copy this key now. It is shown once.&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;dialog-close&quot; href=&quot;#keys&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;dialog-body&quot;&gt;&lt;n-code label=&quot;New access key&quot; copy-label=&quot;Copy key&quot; copied-label=&quot;Key copied&quot;&gt;ak_live_2f9c7d41e8b05a63c1d47f3a&lt;/n-code&gt;&lt;/div&gt;&lt;footer class=&quot;dialog-actions&quot;&gt;&lt;/footer&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-dialog&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe><n-button surface=\"outlined\" size=\"14\" label=\"Run the script\" data-dialog-demo-upgrade></n-button></div>";

const dialogRecipe = defineRecipe({
  name: "Dialog",
  slug: "dialog",
  reconciliation: {
    signals: ["dialog", "modal", "popup-window", "confirm-box"],
  },
  tag: "n-dialog",
  description:
    "Modal surface that lifts important decisions, confirmations, and rich edits above the page. Portal-mounted, focus-trapped, scroll-locked, dismissable via escape or outside press.",
  version: "3.1.0",
  source: "src/components/dialog/dialog.recipe.ts",
  summary:
    "Modal or alert dialog with focus management, dismissal, and scroll locking.",
  props: [
    CONTAINER_STYLE_TRANSPARENT_PROP,
    {
      name: "open",
      type: "boolean",
      default: false,
      description: "Whether the dialog is shown. Reflected to attribute.",
    },
    {
      name: "heading",
      type: "string",
      default: "Dialog title",
      description: "Heading text rendered inside .dialog-title.",
    },
    {
      name: "description",
      type: "string",
      default: "",
      description: "Optional description text rendered as .dialog-description inside the header, after the title, spanning the full header width. Omit to skip the description paragraph.",
    },
    {
      name: "modal",
      type: "boolean",
      default: true,
      description: "When true, the dialog traps focus, locks body scroll, and sets aria-modal='true'.",
    },
    {
      name: "dismissOnOutsidePress",
      type: "boolean",
      default: true,
      description: "Whether pressing outside the popup closes the dialog.",
    },
    {
      name: "dismissOnEscape",
      type: "boolean",
      default: true,
      description: "Whether the Escape key closes the dialog.",
    },
    {
      name: "dismissOnBack",
      type: "boolean",
      default: false,
      description: "Close on the browser's Back. Opening pushes one history entry at the same address, so Back closes the dialog and the reader stays on the page, scrolled where they were; any other close takes the entry off again. Set it on a dialog a reader takes for a page, such as a fullscreen or fluid size on a phone.",
    },
    {
      name: "closeLabel",
      type: "string",
      default: "Close",
      description: "Accessible label for the close button.",
    },
    {
      name: "size",
      type: ["320", "480", "600", "fluid-60", "fluid-80", "fluid-90", "fullscreen"],
      default: "480",
      description:
        "Popup size contract. Numeric values set width from layout semantics; fluid-60 targets 60% of the viewport width while preserving the compact minimum and caps height at 60% of the dynamic viewport; fluid-80 targets 80% width and caps height at 80% of the dynamic viewport; fluid-90 targets 90% width and caps height at 90% of the dynamic viewport; fullscreen fills the viewport. Fluid heights fit content up to their cap.",
    },
    {
      name: "height",
      type: ["auto", "fluid-80", "fluid-90"],
      default: "auto",
      description: "Popup height. auto fits content; fluid-80 and fluid-90 request 80% and 90% of the dynamic viewport with an independently scrolling body. Every value remains bounded by the size's maximum height and available viewport space, so fluid-90 reaches 90% only with a numeric size or size fluid-90.",
    },
    {
      name: "placement",
      type: ["center", "top"],
      default: "center",
      description: "Popup placement inside the viewport. top supports command/search-style dialog patterns.",
    },
    {
      name: "glass",
      type: "boolean",
      default: false,
      description:
        "Paint the popup as a translucent panel that blurs and lets the scrimmed page read through. Absent keeps an opaque sheet: --background-default in Light and --background-dim1 in Dark, so the backdrop scrim never tints dialog content.",
    },
    {
      name: "backdropBlur",
      type: ["0", "2", "4", "8", "16"],
      default: "4",
      description: "Backdrop blur radius in px, from the --blur-* scale. 0 opts out of the blur for a flat dim; 4 is the default page veil.",
    },
    {
      name: "backdropScrim",
      type: ["32", "40", "64", "80"],
      default: "40",
      description: "Backdrop scrim dim as a percentage alpha, from the --background-scrim-a* levels. 32 is the softest veil, 40 the default, 64 is strong, and 80 is the strongest separation.",
    },
    {
      name: "scroll",
      type: ["popup", "body", "viewport"],
      default: "popup",
      description: "Scroll container for long dialog content.",
    },
    {
      name: "roleMode",
      type: ["dialog", "alertdialog"],
      default: "dialog",
      description: "ARIA role for the popup. Use alertdialog for urgent or destructive confirmation flows.",
    },
    {
      name: "showHeading",
      type: "boolean",
      default: true,
      description: "Whether the dialog title is visually displayed. Hidden titles remain available to assistive technologies.",
    },
    {
      name: "closePlacement",
      type: ["header", "corner"],
      default: "header",
      description:
        "Where the close button sits when it is all the header holds (show-heading=\"false\", no header-before). header keeps it on its own header row above the body. corner pins it to the popup's top-end corner on the same glyph track, so the body starts on the inset and its first line shares the close's row; the element on that line takes data-dialog-close-line to keep the close's space clear. The pinned close stays put while the body scrolls under it (height fluid-80 or fluid-90, scroll=body) and wears the sheet. A visible heading or header-before keeps the close in the header either way.",
    },
    {
      name: "showClose",
      type: "boolean",
      default: true,
      description:
        "Whether the header renders the icon close button. One dismissal per dialog: keep the X for dismissable surfaces whose footer has no Cancel, Close, or Done action (read-and-dismiss content, forms the user can abandon, media), and set show-close=\"false\" when the footer carries a dismissive action. role-mode=\"alertdialog\" never renders the X; Escape and the footer's Cancel remain.",
    },
    {
      name: "initialFocus",
      type: ["first-tabbable", "popup", "close"],
      default: "first-tabbable",
      description: "Focus target used after the dialog opens. first-tabbable skips the close button when the popup holds another tabbable element; close focuses the close button and falls back to first-tabbable when none is rendered.",
    },
    {
      name: "borderRadius",
      type: ["0", "16", "32", "64"],
      default: "16",
      description: "Popup border-radius in semantic radius scale steps. Fullscreen dialogs keep radius 0.",
    },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_TRANSPARENT_VALUES],
    size: ["320", "480", "600", "fluid-60", "fluid-80", "fluid-90", "fullscreen"],
    height: ["auto", "fluid-80", "fluid-90"],
    placement: ["center", "top"],
    closePlacement: ["header", "corner"],
    backdropBlur: ["0", "2", "4", "8", "16"],
    backdropScrim: ["32", "40", "64", "80"],
    scroll: ["popup", "body", "viewport"],
    roleMode: ["dialog", "alertdialog"],
    initialFocus: ["first-tabbable", "popup", "close"],
    borderRadius: ["0", "16", "32", "64"],
  },
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT },
  defaults: {
    surface: CONTAINER_STYLE_DEFAULT,
    open: "false",
    heading: "Dialog title",
    modal: "true",
    size: "480",
    height: "auto",
    placement: "center",
    glass: "false",
    backdropBlur: "4",
    backdropScrim: "40",
    scroll: "popup",
    roleMode: "dialog",
    showHeading: "true",
    showClose: "true",
    closePlacement: "header",
    initialFocus: "first-tabbable",
    borderRadius: "16",
    dismissOnBack: "false",
  },
  slots: [
    {
      name: "header-before",
      description: "Projected into the header's first row as a centered flex row with a --spacing-12 gap. The close button centers on this row, and the title moves full-width below it. Toggle hidden on a node to drop it from the row.",
      className: "",
      element: "slot",
    },
    {
      name: "default",
      description: "Body content rendered inside .dialog-body.",
      className: "dialog-body",
      element: "div",
    },
    {
      name: "actions",
      description: "Action buttons rendered inside .dialog-actions. Use Button component classes for each button.",
      className: "dialog-actions",
      element: "footer",
    },
  ],
  // DialogSize "fluid-60": the "60" suffix comes from the percentage target.
  tokens: {
    "popup-background-glass": "color-mix(in oklab, var(--background-default) 82%, transparent)",
    "popup-border-color": "color-mix(in oklab, var(--border-a40) 70%, transparent)",
    "popup-width-320": "min(var(--container-full), var(--container-320))",
    "popup-width": "min(var(--container-full), var(--container-480))",
    "popup-width-600": "min(var(--container-full), var(--container-600))",
    "popup-width-fluid-60": "min(var(--container-full), max(var(--container-320), 60vw))",
    "popup-width-fluid-80": "min(var(--container-full), 80vw)",
    "popup-width-fluid-90": "min(var(--container-full), 90vw)",
    "popup-max-height-fluid-60": "min(var(--container-full), 60dvh)",
    "popup-max-height-fluid-80": "min(var(--container-full), var(--dialog-popup-height-fluid-80))",
    "popup-max-height-fluid-90": "min(var(--container-full), var(--dialog-popup-height-fluid-90))",
    "popup-height-fluid-80": "80dvh",
    "popup-height-fluid-90": "90dvh",
    "motion-scale-start": "0.96",
  },
  states: ["closed", "open", "closing", "modal", "non-modal", "focus-visible", "disabled", "alertdialog"],
  capabilities: {
    surface: { containerStyle: CONTAINER_STYLE_TRANSPARENT_CAPABILITY },
    interaction: {
      nativeControl: "button",
      roles: ["dialog", "alertdialog"],
      keyboard: ["Escape", "Tab", "Shift+Tab", "Enter", "Space"],
      event: "dialog-change",
      stateSync: [
        "data-open",
        "data-closing",
        "data-modal",
        "data-disabled",
        "data-size",
        "data-placement",
        "data-close-placement",
        "data-glass",
        "data-backdrop-blur",
        "data-backdrop-scrim",
        "data-scroll",
        "data-role-mode",
        "data-border-radius",
        "aria-expanded",
        "aria-modal",
      ],
    },
    overlay: {
      portal: "body",
      focusTrap: true,
      initialFocus: "first-tabbable",
      returnFocus: true,
      dismiss: {
        escapeKey: true,
        outsidePress: true,
        back: true,
      },
      scrollLock: true,
      modal: true,
    },
    motion: {
      enter: { hook: "@starting-style", semantic: "enter-150" },
      exit: { hook: "presence-attr", semantic: "exit-150" },
      reducedMotion: "instant",
    },
  },
  previewCss: `
.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .dialog-viewport {
  position: relative;
  inset: auto;
  z-index: auto;
  inline-size: min(var(--container-full), var(--container-520));
  min-block-size: var(--container-240);
  padding: var(--spacing-24);
  overflow: hidden;
  border-radius: var(--border-radius-8);
  isolation: isolate;
  background: var(--background-default);
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .dialog-viewport::before {
  content: "";
  position: absolute;
  inset: var(--spacing-0);
  z-index: 0;
  pointer-events: none;
  background:
    repeating-linear-gradient(
      90deg,
      transparent var(--spacing-0) var(--spacing-12),
      var(--border-a20) var(--spacing-12) var(--spacing-16)
    ),
    repeating-linear-gradient(
      0deg,
      transparent var(--spacing-0) var(--spacing-12),
      var(--border-a20) var(--spacing-12) var(--spacing-16)
    ),
    linear-gradient(135deg, var(--background-dim1), var(--background-dim4));
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .dialog-viewport > .dialog-backdrop {
  position: absolute;
  z-index: 1;
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .dialog-viewport > .dialog-popup {
  z-index: 2;
}

.dialog-before-script {
  display: grid;
  gap: var(--spacing-12);
  justify-items: start;
  inline-size: var(--container-full);
}

  `,
  previewGroupNotes: {
    "Before its script":
      "The frames hold only nanaos.css and the open markup a server writes: the open n-dialog holding the Dialog's own class markup. n-dialog is never defined there, yet the Dialog draws open at its size and its scrim takes every press on the page behind. The close is a link: on a server page its address is the same page without the open markup. Below them the same markup waits for its script (defer-hydration); Run the script adopts it in place, with no second copy and no entry motion. Focus stays on Run the script: the frame does not have the focus, so the Dialog moves none. Tab into the frame, or press in it, and focus goes into the Dialog, which closes on Escape or its close button.",
  },
  accessibility: {
    ariaRequirements: [
      "Popup carries role='dialog' or role='alertdialog' and aria-modal mirroring the modal prop ('true' when modal).",
      "Popup is associated with its title via aria-labelledby and (when present) its description via aria-describedby.",
      "When show-heading='false', the heading remains in the accessibility tree and continues to label the popup.",
      "Close button, rendered only when show-close is true and role-mode is dialog, is a native <button> with an explicit aria-label.",
      "Backdrop is aria-hidden='true' and does not receive focus.",
      "When open, focus moves to the first tabbable element inside the popup other than the close button; the close button receives initial focus only when it is the only tabbable element or initial-focus='close'. On close, focus returns to the previously focused element while the dialog still holds focus or focus is lost to the page; focus another overlay took meanwhile stays there.",
      "On a touch screen, when that first focus is a text field, the tap that opens the dialog raises the keyboard: iOS opens it only for a focus made inside the tap, so a stand-in field takes focus then and hands the keyboard to the field when the dialog moves its initial focus.",
      "Tab and Shift+Tab cycle focus inside the popup while open and modal.",
      "While a modal Dialog shows (and not held back because its place is not rendered), everything outside it is inert (WCAG 2.2 2.4.3 Focus Order, 1.3.2 Meaningful Sequence, 4.1.2 Name, Role, Value): the page behind, a lower modal and anything added beside it while it shows cannot be focused, pressed or reached by assistive technology. Not inert: the Dialog's own host, popup and scrim, an overlay opened from inside it, and a document-level announcement layer (a live region at the body, or a host whose own child is one, as Toast's region), which keeps announcing. Closing or being held back gives every element back exactly the inert it had; an inert an author set stays. A non-modal Dialog makes nothing inert, and a server page that writes the open markup has no inert page behind it until the script takes the Dialog over.",
      "Overlays stack in the order they open, and a Dialog that opens is drawn above every overlay already open. One Escape closes only the topmost: an overlay opened from inside the Dialog (Select, Combobox, the Date Picker's Popover, Dropdown Menu, Popover, a shown Tooltip, another Dialog or a Drawer) closes first and the Dialog stays, with focus back on the control that opened it; the next Escape closes the Dialog. A press inside an overlay above the Dialog is never an outside press for it.",
      "An open Dialog whose place is not rendered (an ancestor is display: none) is held back and takes no focus; one held back while it shows gives focus back as a close does, with no dialog-change.",
      "An open Dialog adopted from a server's open markup has the role, the name, aria-modal, the initial focus, the trap and the dismissals of one opened from the property. The page load has no opener, so when it closes focus returns to the document.",
      "In a framed document the person is not in (its window is a frame and the document does not have the focus), the Dialog moves no focus (WCAG 2.2 3.2.1 On Focus, 3.2.2 On Input, 2.4.3 Focus Order, 2.1.2 No Keyboard Trap): opening makes no initial focus call and the page that embeds the frame keeps the keyboard, while the popup shows with its role, name, aria-modal, scroll lock and trap. When the person enters the document (Tab into the frame, or a press in it), a modal Dialog keeps focus where the browser placed it inside the popup, or else follows initial-focus, and on close returns it to where they entered; a non-modal Dialog leaves it where the browser put it. With the rest of the document inert, Tab lands on the popup's first control and Shift+Tab on its last, and closing puts the focus on the document's first or last tabbable, so one Shift+Tab or one Tab leaves the frame the way the person came in (a single control counts as coming in with Tab; a press records nothing). Closing, or being held back, makes no focus call while the document does not have the focus. A top-level page is unchanged, also while its window is inactive.",
      "Without script the open markup is drawn only: focus does not move into it and is not trapped, Escape and the scrim do nothing, the page behind still takes the keyboard and scrolls, and nothing returns focus. The server page gives it a close that works without script: a link (a.dialog-close with its aria-label, or an action) to the same page without the open markup, or a form whose submission reloads it.",
    ],
    minTargetSize: "{target-size.semantic.44}",
    requiresFocusVisible: true,
    keyboard: {
      "popup.Escape": "Close the dialog (when dismiss-on-escape is enabled).",
      "popup.Tab": "Move focus to the next tabbable element inside the popup (wraps when modal).",
      "popup.Shift+Tab": "Move focus to the previous tabbable element inside the popup (wraps when modal).",
      "close.Enter": "Close the dialog.",
      "close.Space": "Close the dialog.",
    },
    roleModeGuidance: [
      "Use role-mode='dialog' for ordinary modal decisions, settings, editing flows, and other non-urgent interruptions.",
      "Use role-mode='alertdialog' only when the dialog interrupts the user for an urgent or destructive decision that needs immediate attention.",
      "role-mode changes the popup role exposed to assistive technologies. It does not change layout, color, motion, or severity styling by itself.",
      "Pair alertdialog with clear consequence copy, a safe escape path, deliberate initial focus, and visual severity patterns when the product flow needs them.",
    ],
    roleModeExample: "destructive",
  },
  semantics: {
    popup: {
      element: "div",
      requiredAttributes: ["role='dialog|alertdialog'", "aria-modal", "aria-labelledby", "tabindex='-1'"],
    },
    backdrop: {
      element: "div",
      requiredAttributes: ["aria-hidden='true'"],
    },
    close: {
      element: "button",
      requiredAttributes: ["type", "aria-label"],
      activation: ["Enter", "Space"],
      disabledPattern: "disabled + aria-disabled='true'",
    },
  },
  packageTypes: [
    "DialogSize",
    "DialogPlacement",
    "DialogBackdropBlur",
    "DialogBackdropScrim",
    "DialogScroll",
    "DialogRoleMode",
    "DialogInitialFocus",
    "DialogRadius",
    "DialogReason",
    "DialogChangeDetail",
  ],
  constraints: [
    "Express state through presence attributes: data-open, data-closing, data-modal, and data-disabled. Do not use is-open or is-closed class names.",
    "The Web Component portals its host element to <body> on connect so the popup escapes ancestor stacking contexts. Static class-based markup is responsible for its own mount location.",
    "The portaled host follows the element that held it: when that element leaves the document (a Repeater, a Media Library or a page removed), the host returns there and closes down, open or not, giving back focus, the scroll lock and its listeners; moving that element within the document changes nothing, and putting it back portals the host again, open if it was open.",
    "An open Dialog shows only while the place that holds it is rendered: the place is where the host sits before it portals to body, and it is not rendered while an ancestor is display: none (hidden, or a stylesheet rule such as a template's data-state). Meanwhile the Dialog is held back: no popup, no scrim, no focus move, no trap, no scroll lock, no Escape or outside press; open keeps its value and no dialog-change fires. When the place is rendered again the Dialog opens as it would from the property; when it stops being rendered while the Dialog shows, the Dialog leaves at once with no exit motion and gives back focus, the scroll lock, the trap and its listeners. visibility: hidden and content-visibility do not count. It holds for every open Dialog: one opened by the property or the attribute, one a host renders inside itself, and adopted open markup. A Dialog declared inside a container that is hidden while it should show (the content of a closed menu) does not show: declare it outside that container.",
    "Focus trap, escape-key dismissal, outside-press dismissal, and body scroll lock are wired through the overlay capability helpers in src/capabilities/overlay/.",
    "Close button glyph uses the Material Symbols 'close' ligature via the .icon class. No inline SVG.",
    "Dialog inherits app motion scheme, duration, and preference. Popup content uses the 150 enter and exit intents; the backdrop and the viewport exit keep the 300 intents for their larger visual area. CSS transition timing owns exit presence lifetime.",
    "A Dialog has no motion prop: the app root's motion policy owns the timing. A fullscreen Dialog fades without the scale, because a popup that scaled in would move whatever morphs into it, such as a Lightbox's media.",
    "backdropBlur and backdropScrim are independent token axes wired through the overlay backdrop capability: blur maps to --blur-{0,2,4,8,16}, scrim to --background-scrim-a{32,40,64,80}. Defaults are blur 4 and scrim 40.",
    "glass is a presence modifier on the popup, independent of the backdrop axes. Without it the popup paints an opaque sheet: --background-default in Light and --background-dim1 in Dark. glass paints --background-a80 (the base background at 80%) and blurs behind the panel, which lets the scrim tint the popup — opt in only when the dialog should read as a floating layer. surface=\"transparent\" suppresses the glass paint.",
    "borderRadius maps to --border-radius-{0,16,32,64}. The default is 16, and fullscreen dialogs always resolve to radius 0.",
    "size=\"fluid-60\" caps popup height at 60dvh, size=\"fluid-80\" at 80dvh and size=\"fluid-90\" at 90dvh. Each also respects available viewport space. height=\"auto\" keeps shorter content at its natural height; explicit height remains subject to the size cap, so height=\"fluid-90\" (90dvh) reaches 90% only with size fluid-90 or a numeric size such as 480, whose cap is the available viewport space. Long content follows the scroll prop.",
    "Components reference semantic tokens only — never primitives, no calc() spacing aliases.",
    "DOM order inside .dialog-popup is header.dialog-header, div.dialog-body, footer.dialog-actions. The header holds, in order, header-before content, div.dialog-heading.typography-composition (the g14/title:16/body:14:dim1 Text Composition: h2.dialog-title, then p.dialog-description only when description is non-empty, 14px apart), and button.dialog-close.",
    "The popup insets content by --spacing-24 on every side and lays out the spacious overlay content regions (Overlay Foundation, Content). A fullscreen popup on a window at or under the 600 breakpoint insets --spacing-16, the inset a floating popup keeps from the window edge. Header, body, and actions sit --spacing-32 apart, a step past the inset, so each reads as its own section. The body is a grid whose items sit --spacing-16 apart, so it reads as one group, and a Form pattern inside it takes that --spacing-16 gap instead of its page gap; running text with links belongs in one <p>. A .dialog-body or .dialog-actions with no visible element and no non-whitespace text is display:none (the Web Component flags it with data-empty; static markup relies on :empty), so it adds no gap. A header that holds only the visually hidden title generates no box, so content starts on the inset.",
    "The header is a single grid: one minmax(0, 1fr) column, plus a --dimension-24 track when the close button renders, with a --spacing-16 column gap. Children auto-place in column 1, so hidden header-before nodes occupy no row. Each visible header-before node is a centered flex row with a --spacing-12 gap. The .dialog-heading composition (title-16 title, body-14 dim1 description 14px below) takes column 1 beside the close button; with show-heading=\"false\" the description alone centers on the close button, and a heading holding only the visually hidden title generates no box.",
    "The close button sits in the 24px track of row 1, its 24px glyph's inline end on the content inset and its 44px target centered on the row. Beside a heading it centers on the title's line, as the Sidebar toggle centers on its heading: the title is trimmed to its ink, a title with a description lends the header its two rows (subgrid, 14 apart), and the out-of-flow button never sizes the row. With a visible header-before node the close button centers on that row and the .dialog-heading composition spans the full width 32px below it, so the lockup reads as its own group apart from the title group.",
    "One dismissal per dialog: the X serves dismissable surfaces whose footer has no Cancel, Close, or Done action. When the footer carries a dismissive action, set show-close=\"false\". Order footer actions dismissive or secondary first and primary last.",
    "role-mode=\"alertdialog\" never renders the close button, regardless of show-close. Escape (when enabled) and the footer's Cancel remain the dismissal paths.",
    "initial-focus=\"first-tabbable\" skips .dialog-close when another tabbable element exists in the popup, because the X dismisses rather than serves the dialog's purpose; it still receives focus when it is the only tabbable element.",
    "Open before its script: a server writes an open Dialog as the open host holding the Dialog's own class markup, the open markup: div.dialog-viewport with data-open and data-size (and data-placement or data-scroll when set), div.dialog-backdrop with data-open and aria-hidden, and div.dialog-popup with data-container-surface, its role, aria-modal, aria-labelledby, tabindex -1, data-open, data-modal, data-size and data-border-radius, holding the header, div.dialog-body and footer.dialog-actions. With the stylesheet alone, before n-dialog is defined or while it waits through defer-hydration, it draws the open Dialog at every size, placement and backdrop axis, and its scrim covers the page and takes every press there. Anything else the host holds stays hidden. Write the props on the host too: they say what the element renders.",
    "When the element renders it adopts the open markup: the header-before nodes, the body's nodes and the actions become its slots, moved in place (a field keeps what was typed), and the markup leaves in the same task, so nothing is drawn twice. While its place is rendered it renders open without its entry motion and from then on is the open Dialog the property opens: focus moves in and is trapped, the page scroll is locked, Escape and its own close button close it, and dialog-change fires. The authored close is replaced by the element's own; a link among the actions stays a link.",
    "Without script the open markup is drawn only: focus does not move into it and is not trapped, Escape and the scrim do nothing, the page behind still scrolls and takes the keyboard, and there is no opener to return focus to. A server page therefore closes it without script: write the close as a link to the same page without the open markup (a.dialog-close with an aria-label, which takes the close button's look), or put a link or a form whose submission reloads the page among the actions.",
  ],
  events: [
    { name: "dialog-change", detail: "{ open: boolean; reason: string }", description: "Fires when the dialog opens or closes. A dismissal by the person (the close button, an outside press, Escape) fires it before the dialog closes: call preventDefault() to keep it open, for example while a form inside has unsaved edits, then tell the person why and offer a way to discard. Back cannot be refused." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Dialog",
      props: { heading: "Save changes?", description: "Your edits will be discarded if you leave without saving.", showClose: "false" },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"default-title\" aria-describedby=\"default-desc\" tabindex=\"-1\" data-open data-modal data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"default-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Save changes?</h2><p class=\"dialog-description\" id=\"default-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">Your edits will be discarded if you leave without saving.</p></div></header><div class=\"dialog-body\">Choose how you want to continue. You can save your work and stay, or discard the changes and return to the previous view.</div><footer class=\"dialog-actions\"><button class=\"button button--transparent button--14\" type=\"button\"><span class=\"button__label\">Discard</span></button><button class=\"button button--filled button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">Save</span></button></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-default').open=true\"><span class=\"button__label\">Open Dialog</span></n-button><n-dialog id=\"demo-default\" heading=\"Save changes?\" description=\"Your edits will be discarded if you leave without saving.\" show-close=\"false\">Choose how you want to continue. You can save your work and stay, or discard the changes and return to the previous view.<n-button slot=\"actions\" size=\"14\" surface=\"transparent\" onclick=\"document.getElementById('demo-default').open=false\"><span class=\"button__label\">Discard</span></n-button><n-button slot=\"actions\" size=\"14\" onclick=\"document.getElementById('demo-default').open=false\"><span class=\"button__label\">Save</span></n-button></n-dialog>",
    },
    {
      id: "compact",
      title: "Heading-only",
      group: "Dialog",
      props: {
        heading: "Profile updated",
        size: "320",
        placement: "top",
        backdropBlur: "0",
        showClose: "false",
      },
      html: "<div class=\"dialog-viewport\" data-open data-placement=\"top\"><div class=\"dialog-backdrop\" data-open data-backdrop-blur=\"0\" aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"compact-title\" tabindex=\"-1\" data-open data-modal data-size=\"320\" data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"compact-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Profile updated</h2></div></header><div class=\"dialog-body\"></div><footer class=\"dialog-actions\"><button class=\"button button--filled button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">Got it</span></button></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-compact').open=true\"><span class=\"button__label\">Show Confirmation</span></n-button><n-dialog id=\"demo-compact\" heading=\"Profile updated\" size=\"320\" placement=\"top\" backdrop-blur=\"0\" show-close=\"false\"><n-button slot=\"actions\" size=\"14\" onclick=\"document.getElementById('demo-compact').open=false\"><span class=\"button__label\">Got it</span></n-button></n-dialog>",
    },
    {
      id: "destructive",
      title: "Destructive",
      group: "Dialog",
      props: {
        heading: "Delete project?",
        description: "This action permanently removes the project and all of its files. It cannot be undone.",
        roleMode: "alertdialog",
        backdropScrim: "64",
        showClose: "false",
      },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open data-backdrop-scrim=\"64\" aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"alertdialog\" aria-modal=\"true\" aria-labelledby=\"destructive-title\" aria-describedby=\"destructive-desc\" tabindex=\"-1\" data-open data-modal data-role-mode=\"alertdialog\" data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"destructive-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Delete project?</h2><p class=\"dialog-description\" id=\"destructive-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">This action permanently removes the project and all of its files. It cannot be undone.</p></div></header><div class=\"dialog-body\"></div><footer class=\"dialog-actions\"><button class=\"button button--transparent button--14\" type=\"button\"><span class=\"button__label\">Cancel</span></button><button class=\"button button--filled button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">Delete</span></button></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-destructive').open=true\"><span class=\"button__label\">Delete Project</span></n-button><n-dialog id=\"demo-destructive\" heading=\"Delete project?\" description=\"This action permanently removes the project and all of its files. It cannot be undone.\" role-mode=\"alertdialog\" backdrop-scrim=\"64\" show-close=\"false\"><n-button slot=\"actions\" size=\"14\" surface=\"transparent\" onclick=\"document.getElementById('demo-destructive').open=false\"><span class=\"button__label\">Cancel</span></n-button><n-button slot=\"actions\" size=\"14\" onclick=\"document.getElementById('demo-destructive').open=false\"><span class=\"button__label\">Delete</span></n-button></n-dialog>",
    },
    {
      id: "glass",
      title: "True",
      group: "Glass",
      props: { heading: "Glass surface", glass: "true" },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"glass-title\" tabindex=\"-1\" data-open data-modal data-size=\"320\" data-glass data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"glass-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Glass surface</h2></div><button class=\"dialog-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"dialog-body\">The translucent panel blurs what sits behind it. The backdrop scrim tints the surface by design, so reserve it for short, high-contrast content.</div><footer class=\"dialog-actions\"></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-glass').open=true\"><span class=\"button__label\">Glass Surface</span></n-button><n-dialog id=\"demo-glass\" heading=\"Glass surface\" size=\"320\" glass>The translucent panel blurs what sits behind it. The backdrop scrim tints the surface by design, so reserve it for short, high-contrast content.</n-dialog>",
    },
    {
      id: "icon-close",
      title: "Icon",
      group: "Close",
      props: { heading: "Keyboard shortcuts", description: "Use these keys anywhere in the editor." },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"icon-close-title\" aria-describedby=\"icon-close-desc\" tabindex=\"-1\" data-open data-modal data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"icon-close-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Keyboard shortcuts</h2><p class=\"dialog-description\" id=\"icon-close-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">Use these keys anywhere in the editor.</p></div><button class=\"dialog-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"dialog-body\">Press Command K to search, Command S to save, and Escape to close any panel. The close button is this dialog's only dismissal because it has no actions.</div><footer class=\"dialog-actions\"></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-icon-close').open=true\"><span class=\"button__label\">Show Shortcuts</span></n-button><n-dialog id=\"demo-icon-close\" heading=\"Keyboard shortcuts\" description=\"Use these keys anywhere in the editor.\">Press Command K to search, Command S to save, and Escape to close any panel. The close button is this dialog's only dismissal because it has no actions.</n-dialog>",
    },
    {
      id: "lockup",
      title: "Brand mark",
      group: "Header",
      props: { heading: "Connect provider", description: "Paste a key from your provider account." },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"lockup-title\" aria-describedby=\"lockup-desc\" tabindex=\"-1\" data-open data-modal data-border-radius=\"16\"><header class=\"dialog-header\"><span slot=\"header-before\" class=\"icon icon--32\" aria-hidden=\"true\">hub</span><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"lockup-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Connect provider</h2><p class=\"dialog-description\" id=\"lockup-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">Paste a key from your provider account.</p></div><button class=\"dialog-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"dialog-body\">The key stays in this browser and is sent only to the provider you connect.</div><footer class=\"dialog-actions\"><button class=\"button button--filled button--14 button--rectangle\" type=\"button\"><span class=\"button__label\">Connect</span></button></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-lockup').open=true\"><span class=\"button__label\">Connect Provider</span></n-button><n-dialog id=\"demo-lockup\" heading=\"Connect provider\" description=\"Paste a key from your provider account.\"><n-icon slot=\"header-before\" icon=\"hub\" size=\"32\"></n-icon>The key stays in this browser and is sent only to the provider you connect.<n-button slot=\"actions\" size=\"14\" onclick=\"document.getElementById('demo-lockup').open=false\"><span class=\"button__label\">Connect</span></n-button></n-dialog>",
    },
    {
      id: "dismiss-on-back",
      title: "True",
      group: "Dismiss On Back",
      props: { heading: "Back closes me", description: "Press the browser's Back.", dismissOnBack: "true" },
      html: "<div class=\"dialog-viewport\" data-open><div class=\"dialog-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"dialog-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"dismiss-on-back-title\" aria-describedby=\"dismiss-on-back-desc\" tabindex=\"-1\" data-open data-modal data-border-radius=\"16\"><header class=\"dialog-header\"><div class=\"dialog-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"dialog-title\" id=\"dismiss-on-back-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Back closes me</h2><p class=\"dialog-description\" id=\"dismiss-on-back-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">Press the browser's Back.</p></div><button class=\"dialog-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"dialog-body\">The dialog closes and this page stays where it was. The close button and Escape take the history entry off again, so the next Back leaves the page.</div><footer class=\"dialog-actions\"></footer></div></div>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-dismiss-on-back').open=true\"><span class=\"button__label\">Open, then press Back</span></n-button><n-dialog id=\"demo-dismiss-on-back\" heading=\"Back closes me\" description=\"Press the browser's Back.\" dismiss-on-back>The dialog closes and this page stays where it was. The close button and Escape take the history entry off again, so the next Back leaves the page.</n-dialog>",
    },
    {
      id: "open-before-script",
      title: "Open before its script",
      previewLabel: "not defined, then adopted",
      group: "Before its script",
      props: { heading: "New access key", description: "Copy this key now. It is shown once.", dismissOnOutsidePress: "false" },
      html: DIALOG_OPEN_MARKUP,
      webComponentHtml: DIALOG_BEFORE_SCRIPT,
    },
  ],
});

export type DialogReason = "trigger" | DismissReason | "close-button" | "imperative" | "back";

export type DialogChangeDetail = {
  open: boolean;
  reason: DialogReason;
};

export class NDialog extends NanaosElement {
  static readonly tag = "n-dialog";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ type: Boolean, reflect: true }) open = false;
  @property() heading = "Dialog title";
  @property({ attribute: "description" }) description = "";
  @property({ type: Boolean, reflect: true }) modal = true;
  @property({ type: Boolean, attribute: "dismiss-on-outside-press" }) dismissOnOutsidePress = true;
  @property({ type: Boolean, attribute: "dismiss-on-escape" }) dismissOnEscape = true;
  @property({ type: Boolean, attribute: "dismiss-on-back" }) dismissOnBack = false;
  @property({ attribute: "close-label" }) closeLabel = "Close";
  @property() size: DialogSize = "480";
  @property() height: DialogHeight = "auto";
  @property() placement: DialogPlacement = "center";
  @property({ attribute: "close-placement" }) closePlacement: DialogClosePlacement = "header";
  @property({ type: Boolean }) glass = false;
  @property({ attribute: "backdrop-blur" }) backdropBlur: DialogBackdropBlur = "4";
  @property({ attribute: "backdrop-scrim" }) backdropScrim: DialogBackdropScrim = "40";
  @property({ attribute: "scroll" }) dialogScroll: DialogScroll = "popup";
  @property({ attribute: "role-mode" }) roleMode: DialogRoleMode = "dialog";
  @property({ type: Boolean, attribute: "show-heading" }) showHeading = true;
  @property({ type: Boolean, attribute: "show-close" }) showClose = true;
  @property({ attribute: "initial-focus" }) initialFocus: DialogInitialFocus = "first-tabbable";
  @property({ attribute: "border-radius" }) borderRadius?: DialogRadius;
  @state() private closing = false;
  // The first render of an open Dialog adopted from a server's open markup,
  // and the render that holds an open Dialog back, draw no motion: the one is
  // on screen already, the other leaves at once.
  @state() private motionless = false;
  private motionlessRun = 0;
  // Whether the place that holds the Dialog (where its host sits before it
  // portals to body) is rendered. An open Dialog shows only while it is;
  // open keeps its value meanwhile.
  @state() private placeRendered = true;
  private place: PortalPlace | null = null;

  private portalHandle: PortalHandle | null = null;
  private focusTrapHandle: FocusTrapHandle | null = null;
  private dismissHandle: DismissHandle | null = null;
  private backDismissHandle: BackDismissHandle | null = null;
  private scrollLockHandle: ScrollLockHandle | null = null;
  private previousFocus: Element | null = null;
  private keyboardHold: KeyboardHold | null = null;
  private initialFocusTimer: number | null = null;
  private exitFrame: number | null = null;
  private exitTimer: number | null = null;
  private exitPreferenceObserver: { release(): void } | null = null;
  private exitRun = 0;
  private pendingInitialFocus = false;
  private regionObserver: MutationObserver | null = null;
  private observedRegions: HTMLElement[] = [];
  private headingId = "";
  private descriptionId = "";

  // The open property is set inside the tap that asks for the dialog, and
  // this runs right then; the initial focus waits for the entry. A dialog
  // whose first focus is a text field holds the phone keyboard from here
  // (holdKeyboard).
  override requestUpdate(...args: Parameters<NanaosElement["requestUpdate"]>): void {
    super.requestUpdate(...args);
    const [name, oldValue] = args;
    if (name === "open" && this.open && oldValue === false) this.holdKeyboardForEntry();
  }

  private holdKeyboardForEntry(): void {
    this.releaseKeyboardHold();
    if (this.normalizedInitialFocus() !== "first-tabbable") return;
    const purpose = firstFocusInSource(this.host, (element) => element.classList.contains("dialog-close"));
    if (isKeyboardEntry(purpose)) this.keyboardHold = holdKeyboard(purpose);
  }

  private releaseKeyboardHold(): void {
    this.keyboardHold?.release();
    this.keyboardHold = null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      const random = Math.random().toString(36).slice(2, 8);
      this.headingId = `dialog-${random}-heading`;
      this.descriptionId = `dialog-${random}-desc`;
      this.observePlace();
    }
    // An opening reads its place first, so a Dialog whose place is not
    // rendered never draws open.
    if (this.open && this.place && (!this.hasUpdated || changed.has("open"))) this.placeRendered = this.place.rendered();
    if (!this.hasUpdated) this.adoptOpenMarkup();
    if (!this.shown()) this.releaseKeyboardHold();
    // placeRendered is private, so it is read through the plain map.
    const changes = changed as Map<PropertyKey, unknown>;
    if (!this.hasUpdated || !(changes.has("open") || changes.has("placeRendered"))) return;
    const wasOpen = changes.has("open") ? changes.get("open") as boolean : this.open;
    const wasRendered = changes.has("placeRendered") ? changes.get("placeRendered") as boolean : this.placeRendered;
    const was = Boolean(wasOpen && wasRendered);
    const now = this.shown();
    if (was !== now) {
      if (this.open) this.holdBackOrShow(now);
      else this.onOpenChange(now, was);
    } else if (!this.placeRendered && this.closing) {
      // A closing Dialog whose place stops rendering leaves at once.
      this.cancelExitPresence();
      this.closing = false;
    }
  }

  private shown(): boolean {
    return this.open && this.placeRendered;
  }

  // The sentinel goes where the host sits now, before the portal takes it to
  // body, and stays there with the portal's anchor.
  private observePlace(): void {
    const parent = this.host.parentNode;
    if (this.place || !parent) return;
    this.place = observePortalPlace(parent, this.host, (rendered) => {
      this.placeRendered = rendered;
    });
  }

  private releasePlace(): void {
    this.place?.release();
    this.place = null;
  }

  // open stays true: the place became rendered (the Dialog opens as it would
  // from the property) or stopped being rendered (it is held back: focus, the
  // trap, the scroll lock and the listeners are given back, with no exit
  // motion and no dialog-change).
  private holdBackOrShow(show: boolean): void {
    if (show) {
      this.onOpenChange(true, false);
      return;
    }
    this.cancelExitPresence();
    this.closing = false;
    this.stayMotionless();
    this.deactivate();
  }

  private stayMotionless(): void {
    this.motionless = true;
    const run = ++this.motionlessRun;
    const win = this.host.ownerDocument.defaultView;
    // Two frames on, the Dialog takes its motion back for its next change.
    win?.requestAnimationFrame(() => win.requestAnimationFrame(() => {
      if (run === this.motionlessRun) this.motionless = false;
    }));
  }

  // The open markup a server wrote: the Dialog's own class markup inside the
  // host, drawn by the stylesheet before the script. On the first render its
  // header-before nodes, its body's nodes and its actions become the authored
  // slots, moved in place, and the markup leaves in the same task, so nothing
  // is drawn twice. The heading, the description, the close and every axis
  // come from the host's props, as for any Dialog.
  private adoptOpenMarkup(): void {
    const root = Array.from(this.host.children).find((element) => element.classList.contains("dialog-viewport"));
    if (!root) return;
    const popup = root.querySelector(":scope > .dialog-popup");
    const nodes: Node[] = [];
    if (popup) {
      nodes.push(...Array.from(popup.querySelectorAll(":scope > .dialog-header > [slot='header-before']")));
      nodes.push(...Array.from(popup.querySelector(":scope > .dialog-body")?.childNodes ?? []));
      for (const action of Array.from(popup.querySelector(":scope > .dialog-actions")?.children ?? [])) {
        if (!action.hasAttribute("slot")) action.setAttribute("slot", "actions");
        nodes.push(action);
      }
    }
    root.before(...nodes);
    root.remove();
    // Shown at once, it is on screen already: no entry motion.
    if (this.shown()) this.stayMotionless();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.mount();
  }

  // Portal the host to <body> and open it when it is open and its place is
  // rendered. Catalog shell replacement may disconnect an instance before its
  // async first render completes: never portal that retired instance back to
  // body. A host put back in the document keeps a new sentinel in its place.
  private mount(): void {
    if (!this.host.isConnected || this.portalHandle) return;
    if (!this.place) {
      this.observePlace();
      if (this.open && this.place) this.placeRendered = (this.place as PortalPlace).rendered();
    }
    const body = this.host.ownerDocument?.body;
    if (body && this.host.parentNode !== body) {
      this.portalHandle = installPortal(this.host, "body");
    }
    if (this.shown() && !this.dismissHandle) this.activate();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncEmptyRegions();
    if (!this.shown() || !this.pendingInitialFocus) return;
    this.queueInitialFocus();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A reconnected host keeps its rendered regions but lost its observer.
    if (this.hasUpdated && this.observedRegions.length === 0 && this.host.querySelector(".dialog-popup")) {
      this.syncEmptyRegions();
    }
    // When its owner leaves the document the portal returns the host there
    // and the host closes down (disconnectedCallback). An owner put back
    // takes it back into the document: portal it again, and reopen it if it
    // is still open. The portal's own move carries its anchor and is skipped.
    if (this.hasUpdated && !(this.host as PortaledElement)[PORTAL_ANCHOR]) this.mount();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // Portal can move this connected host into a native modal owner. A
    // synchronous reparent must preserve the logical source and active handles.
    // An owner removed from the document takes the host with it: the portal
    // returns the host to its source, and everything below lets go (focus,
    // scroll lock, dismissal, Back, the region observer, the portal).
    if (this.host.isConnected) return;
    this.cancelExitPresence();
    this.deactivate();
    this.releaseRegionObserver();
    this.portalHandle?.release({ restore: false });
    this.portalHandle = null;
    this.releasePlace();
  }

  // Body and actions collapse through [data-empty]. :empty alone misses
  // formatted whitespace and actions whose buttons are all hidden, so the flag
  // follows slotted content, hidden toggles, and text edits.
  private syncEmptyRegions(): void {
    const popup = this.host.querySelector<HTMLElement>(":scope > .dialog-viewport > .dialog-popup");
    const regions = popup
      ? Array.from(popup.children).filter((element): element is HTMLElement =>
          element.classList.contains("dialog-body") || element.classList.contains("dialog-actions"))
      : [];
    const unchanged = regions.length === this.observedRegions.length
      && regions.every((region, index) => region === this.observedRegions[index]);
    if (!unchanged) {
      this.releaseRegionObserver();
      this.observedRegions = regions;
      const win = this.host.ownerDocument.defaultView;
      if (win && regions.length > 0) {
        const observer = new win.MutationObserver(() => this.markEmptyRegions());
        regions.forEach((region) => observer.observe(region, REGION_OBSERVER_OPTIONS));
        this.regionObserver = observer;
      }
    }
    this.markEmptyRegions();
  }

  private markEmptyRegions(): void {
    for (const region of this.observedRegions) {
      const empty = !hasVisibleRegionContent(region);
      if (region.hasAttribute("data-empty") !== empty) region.toggleAttribute("data-empty", empty);
    }
  }

  private releaseRegionObserver(): void {
    this.regionObserver?.disconnect();
    this.regionObserver = null;
    this.observedRegions = [];
  }

  onOpenChange(next: boolean, prev: boolean): void {
    if (next === prev) return;
    if (next) {
      this.cancelExitPresence();
      this.closing = false;
      this.activate();
    } else {
      this.startExitPresence();
      this.deactivate();
    }
  }

  private activate(): void {
    const popup = this.host.querySelector<HTMLElement>(".dialog-popup");
    if (!popup || this.dismissHandle) return;

    // The opener, not the keyboard stand-in that holds focus meanwhile.
    this.previousFocus = this.keyboardHold?.origin ?? this.host.ownerDocument.activeElement;

    if (this.modal) {
      this.scrollLockHandle = lockBodyScroll();
      this.focusTrapHandle = installFocusTrap(popup);
    }
    // Inside the tap that opens the dialog, so Back never skips the entry.
    if (this.dismissOnBack && !this.backDismissHandle) {
      this.backDismissHandle = installBackDismiss(this.host, () => {
        this.backDismissHandle = null;
        this.closeDialog("back");
      });
    }
    this.pendingInitialFocus = true;
    this.queueInitialFocus();
    // Slotted body/actions stay as light-DOM children of <n-dialog>, so the
    // popup element does not contain the actual event target. Use the host as
    // the dismissal boundary so buttons, inputs, and other slot content are
    // treated as inside the dialog instead of as outside presses.
    // Backdrop and viewport clicks are explicitly treated as outside presses,
    // and only this dismissal answers them, so one press asks the product
    // once (dialog-change).
    this.dismissHandle = installDismiss(
      this.host,
      (reason) => {
        this.closeDialog(reason);
      },
      {
        escapeKey: this.dismissOnEscape,
        outsidePress: this.dismissOnOutsidePress,
        isOutside: (target) => {
          if (!this.host.contains(target)) return true;
          const backdrop = this.host.querySelector(".dialog-backdrop");
          if (backdrop && (target === backdrop || backdrop.contains(target))) return true;
          const viewport = this.host.querySelector(".dialog-viewport");
          if (viewport && target === viewport) return true;
          return false;
        },
      },
    );
    // Above every overlay already open, a Drawer this Dialog opened from
    // included. Last, so the move that reconnects the host finds it active.
    raiseOverlay(this.host);
  }

  private deactivate(): void {
    this.releaseKeyboardHold();
    // Any close but Back takes the dialog's history entry off.
    this.backDismissHandle?.release();
    this.backDismissHandle = null;
    this.pendingInitialFocus = false;
    this.cancelInitialFocus();
    this.focusTrapHandle?.release();
    this.focusTrapHandle = null;
    this.dismissHandle?.release();
    this.dismissHandle = null;
    this.scrollLockHandle?.release();
    this.scrollLockHandle = null;
    restoreFinalFocus(this.previousFocus, [this.host, this.host.querySelector(".dialog-popup")]);
    this.previousFocus = null;
  }

  private isOpen(): boolean {
    return this.open || this.host.hasAttribute("open");
  }

  private queueInitialFocus(): void {
    this.cancelInitialFocus();
    const win = this.host.ownerDocument.defaultView;
    if (!win) return;
    this.initialFocusTimer = win.setTimeout(() => {
      this.initialFocusTimer = null;
      this.pendingInitialFocus = false;
      if (!this.isOpen() || !this.placeRendered) return;
      const popup = this.host.querySelector<HTMLElement>(".dialog-popup");
      if (popup) moveInitialFocus(popup, this.resolveInitialFocus(popup));
      this.releaseKeyboardHold();
    }, INITIAL_FOCUS_DELAY_MS);
  }

  private resolveInitialFocus(popup: HTMLElement): InitialFocusTarget {
    const initialFocus = this.normalizedInitialFocus();
    if (initialFocus === "close") {
      return popup.querySelector<HTMLElement>(".dialog-close") ?? "first-tabbable";
    }
    if (initialFocus === "first-tabbable") {
      // The X is a dismissal, not the dialog's purpose: land on the first other
      // tabbable element, and fall back to the close button only when it is alone.
      const purpose = getFocusable(popup).find((element) => !element.classList.contains("dialog-close"));
      return purpose ?? "first-tabbable";
    }
    return initialFocus;
  }

  private cancelInitialFocus(): void {
    if (this.initialFocusTimer === null) return;
    const win = this.host.ownerDocument.defaultView;
    win?.clearTimeout(this.initialFocusTimer);
    this.initialFocusTimer = null;
  }

  private startExitPresence(): void {
    const win = this.host.ownerDocument.defaultView;
    if (!win) return;

    this.cancelExitPresence();
    const run = this.exitRun;
    this.closing = true;
    this.exitFrame = win.requestAnimationFrame(() => {
      this.exitFrame = null;
      const exitDelay = this.resolveExitPresenceDelay();
      if (exitDelay === 0) {
        this.finishExitPresence(run);
        return;
      }

      this.exitTimer = win.setTimeout(() => {
        this.finishExitPresence(run);
      }, exitDelay);
    });
    this.exitPreferenceObserver = observeReducedMotion(this.host, (reduced) => {
      if (reduced) this.finishExitPresence(run);
    });
  }

  private cancelExitPresence(): void {
    this.exitRun += 1;
    this.exitPreferenceObserver?.release();
    this.exitPreferenceObserver = null;
    const win = this.host.ownerDocument.defaultView;
    if (this.exitFrame !== null) {
      win?.cancelAnimationFrame(this.exitFrame);
      this.exitFrame = null;
    }
    if (this.exitTimer !== null) {
      win?.clearTimeout(this.exitTimer);
      this.exitTimer = null;
    }
  }

  private finishExitPresence(run: number): void {
    if (run !== this.exitRun || this.open) return;
    this.exitPreferenceObserver?.release();
    this.exitPreferenceObserver = null;
    const win = this.host.ownerDocument.defaultView;
    if (this.exitFrame !== null) {
      win?.cancelAnimationFrame(this.exitFrame);
      this.exitFrame = null;
    }
    if (this.exitTimer !== null) {
      win?.clearTimeout(this.exitTimer);
      this.exitTimer = null;
    }
    this.closing = false;
  }

  private resolveExitPresenceDelay(): number {
    // Each animated layer can have a different semantic intent. Read the
    // resolved policy after closing styles render, and keep the surface alive
    // until the longest transition (including its delay) can finish.
    return Math.max(0, ...Array.from(
      this.host.querySelectorAll<HTMLElement>(".dialog-viewport, .dialog-backdrop, .dialog-popup"),
      (element) => getTransitionDurationMs(element),
    ));
  }

  // A person's dismissal asks first: dialog-change fires before the dialog
  // closes, and a product that calls preventDefault() keeps it open, to ask
  // about unsaved edits. Back cannot be refused: its history entry is gone.
  private closeDialog(reason: DialogReason): void {
    if (!this.isOpen()) return;
    if (reason !== "back" && !this.emit<DialogChangeDetail>("dialog-change", { open: false, reason })) return;
    this.open = false;
    this.host.removeAttribute("open");
    if (reason === "back") this.emit<DialogChangeDetail>("dialog-change", { open: false, reason });
  }

  // A press beside the dialog closes it on pointerdown, and the focus goes
  // back to the control that opened it. The mousedown that follows would move
  // the focus to the body, because the scrim cannot take it, so its default
  // is prevented (WCAG 2.4.3 Focus Order).
  private keepFocusOnPress = (event: MouseEvent): void => {
    if (event.target === event.currentTarget) event.preventDefault();
  };

  private handleCloseClick = (): void => {
    this.closeDialog("close-button");
  };

  private normalizedSize(): DialogSize {
    return isOneOf(DIALOG_SIZES, this.size) ? this.size : "480";
  }

  private normalizedPlacement(): DialogPlacement {
    return isOneOf(DIALOG_PLACEMENTS, this.placement) ? this.placement : "center";
  }

  private normalizedBackdropBlur(): DialogBackdropBlur {
    return isOneOf(DIALOG_BACKDROP_BLURS, this.backdropBlur) ? this.backdropBlur : "4";
  }

  private normalizedBackdropScrim(): DialogBackdropScrim {
    return isOneOf(DIALOG_BACKDROP_SCRIMS, this.backdropScrim) ? this.backdropScrim : "40";
  }

  private normalizedScroll(): DialogScroll {
    return isOneOf(DIALOG_SCROLLS, this.dialogScroll) ? this.dialogScroll : "popup";
  }

  private normalizedRoleMode(): DialogRoleMode {
    return isOneOf(DIALOG_ROLE_MODES, this.roleMode) ? this.roleMode : "dialog";
  }

  private normalizedInitialFocus(): DialogInitialFocus {
    return isOneOf(DIALOG_INITIAL_FOCUS, this.initialFocus) ? this.initialFocus : "first-tabbable";
  }

  private normalizedRadius(): DialogRadius {
    const value = this.borderRadius;
    return isOneOf(DIALOG_RADII, value ?? "") ? value as DialogRadius : "16";
  }

  render() {
    const hasDescription = this.description.trim().length > 0;
    const openAttr = this.shown() ? "" : undefined;
    const closingAttr = this.closing ? "" : undefined;
    const modalAttr = this.modal ? "" : undefined;
    const size = this.normalizedSize();
    const placement = this.normalizedPlacement();
    const backdropBlur = this.normalizedBackdropBlur();
    const backdropScrim = this.normalizedBackdropScrim();
    const motion = this.motionless ? "none" : undefined;
    const scroll = this.normalizedScroll();
    const roleMode = this.normalizedRoleMode();
    const radius = this.normalizedRadius();

    const closeButton = this.showClose && roleMode !== "alertdialog"
      ? html`<button class="dialog-close" type="button" aria-label=${this.closeLabel} @click=${this.handleCloseClick}><span class="icon" aria-hidden="true">close</span></button>`
      : nothing;

    // Title and description form the spacious overlay head; the header grid
    // places it beside the close button or below a header-before row.
    const heading = overlayHead({
      address: "g14/title:16/body:14:dim1",
      heading: this.heading,
      description: hasDescription ? this.description : "",
      elements: "heading",
      headingId: this.headingId,
      descriptionId: this.descriptionId,
      className: { head: "dialog-heading", title: this.showHeading ? "dialog-title" : "dialog-title dialog-title--visually-hidden", description: "dialog-description" },
    });
    const header = html`<header class="dialog-header">${this.slotted("header-before")}${heading}${closeButton}</header>`;

    const body = html`<div class="dialog-body" data-scroll=${scroll}>${this.slotted()}</div>`;
    const actions = html`<footer class="dialog-actions">${this.slotted("actions")}</footer>`;

    // Default-valued axes stay off the markup, matching the backdrop axes — the
    // base .dialog-popup rule already paints the opaque sheet.
    const popup = html`<div class="dialog-popup" data-container-surface=${resolveContainerStyle(CONTAINER_STYLE_TRANSPARENT_VALUES, this.surface)} role=${roleMode} aria-modal=${this.modal ? "true" : "false"} aria-labelledby=${ifDefined(this.heading ? this.headingId : undefined)} tabindex="-1" data-size=${size} data-close-placement=${ifDefined(this.closePlacement === "corner" ? "corner" : undefined)} data-height=${ifDefined(this.height === "fluid-80" || this.height === "fluid-90" ? this.height : undefined)} data-motion=${ifDefined(motion)} data-scroll=${scroll} data-role-mode=${roleMode} data-border-radius=${radius} data-glass=${ifDefined(this.glass ? "" : undefined)} data-open=${ifDefined(openAttr)} data-closing=${ifDefined(closingAttr)} aria-hidden=${ifDefined(closingAttr !== undefined ? "true" : undefined)} data-modal=${ifDefined(modalAttr)} aria-describedby=${ifDefined(hasDescription ? this.descriptionId : undefined)}>${header}${body}${actions}</div>`;

    const backdrop = html`<div class="dialog-backdrop" aria-hidden="true" data-motion=${ifDefined(motion)} data-open=${ifDefined(openAttr)} data-closing=${ifDefined(closingAttr)} data-backdrop-blur=${ifDefined(backdropBlur !== "4" ? backdropBlur : undefined)} data-backdrop-scrim=${ifDefined(backdropScrim !== "40" ? backdropScrim : undefined)} @mousedown=${this.keepFocusOnPress}></div>`;

    return html`<div class="dialog-viewport" role="presentation" data-size=${size} data-placement=${placement} data-motion=${ifDefined(motion)} data-scroll=${scroll} data-open=${ifDefined(openAttr)} data-closing=${ifDefined(closingAttr)} @mousedown=${this.keepFocusOnPress}>${backdrop}${popup}</div>`;
  }
}
