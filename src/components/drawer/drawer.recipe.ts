import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { CONTAINER_STYLE_PLAIN_VALUES, CONTAINER_STYLE_DEFAULT, CONTAINER_STYLE_PLAIN_PROP, CONTAINER_STYLE_PLAIN_CAPABILITY, containerStyleAttributes, type ContainerStyle } from "../../capabilities/surface/container-style";
import { installPortal, querySelectorThroughPortals, raiseOverlay, type PortalHandle } from "../../capabilities/overlay/portal";
import { observePortalPlace, type PortalPlace } from "../../capabilities/overlay/portal-place";
import {
  firstFocusInSource,
  getFocusable,
  holdKeyboard,
  installFocusTrap,
  isKeyboardEntry,
  moveInitialFocus,
  restoreFinalFocus,
  type FocusTrapHandle,
  type KeyboardHold,
} from "../../capabilities/overlay/focus-trap";
import { installDismiss, type DismissHandle, type DismissReason } from "../../capabilities/overlay/dismiss";
import { installBackDismiss, type BackDismissHandle } from "../../capabilities/overlay/back-dismiss";
import { lockBodyScroll, type ScrollLockHandle } from "../../capabilities/overlay/scroll-lock";
import { installSoftKeyboard, type SoftKeyboardHandle } from "../../capabilities/overlay/soft-keyboard";
import { applyExitPresence, getTransitionDurationMs } from "../../capabilities/motion/presence-style";
import { hasOverlayRegionContent, overlayHead } from "../../capabilities/overlay/content";

// size="720": a related record edited beside the page. The Form keeps two
// columns of fields, and a second Drawer opens on top from inside the first.
// The Form keeps a draft and guards the sheet: Save submits it and
// closes the sheet once the form is valid; Cancel and Escape ask first while
// it has changes. The build reads these top-level const string literals statically.
const DRAWER_720_FIELD = `<n-field data-form-item orientation="vertical" label="`;
const DRAWER_720_FORM = `<n-form id="drawer-720-form" layout="paired" options='{"draftKey":"drawer-720-author"}'><div class="form-pattern__inputs"><n-field-set legend="Author"><div class="form-pattern__row">${DRAWER_720_FIELD}First name"><n-input data-form-control name="first-name" label="" show-label="false" value="Ada"></n-input></n-field>${DRAWER_720_FIELD}Last name"><n-input data-form-control name="last-name" label="" show-label="false" value="Lovelace"></n-input></n-field></div><div class="form-pattern__row">${DRAWER_720_FIELD}Email address"><n-input data-form-control name="email" type="email" label="" show-label="false" value="ada@example.com"></n-input></n-field>${DRAWER_720_FIELD}Role"><n-select data-form-control name="role" label="" items="Writer:writer|Editor:editor|Guest:guest" value="writer"></n-select></n-field></div>${DRAWER_720_FIELD}Short bio" description="Shown under every article by this author."><n-textarea data-form-control name="bio" label="" show-label="false" rows="3" value="Writes about numbers and the machines that work with them."></n-textarea></n-field></n-field-set></div></n-form>`;
const DRAWER_720_NESTED = `<n-button size="14" surface="outlined" shape="round" onclick="this.nextElementSibling.open=true"><span class="button__label">Choose a portrait</span></n-button><n-drawer side="right" heading="Media library" description="This Drawer opened from inside the first one and sits on top of it." show-close="false">Escape, the backdrop and Done close this Drawer only. The author form stays open behind it.<n-button slot="actions" size="14" data-drawer-close><span class="button__label">Done</span></n-button></n-drawer>`;
const DRAWER_720_WEB = `<n-button size="14" surface="outlined" shape="round" onclick="this.nextElementSibling.open=true"><span class="button__label">Open 720 drawer</span></n-button><n-drawer id="drawer-720" size="720" side="right" heading="Edit author" description="The article stays in view beside this sheet." show-close="false">${DRAWER_720_FORM}${DRAWER_720_NESTED}<n-button slot="actions" size="14" surface="outlined" data-drawer-close><span class="button__label">Cancel</span></n-button><n-button slot="actions" size="14" onclick="const form=document.getElementById('drawer-720-form');form.addEventListener('form-pattern-submit',()=>{document.getElementById('drawer-720').open=false},{once:true});form.requestSubmit()"><span class="button__label">Save author</span></n-button></n-drawer>`;
const DRAWER_720_STATIC = `<div class="drawer drawer-viewport" data-open data-modal><div class="drawer-backdrop" data-open aria-hidden="true"></div><div class="drawer-popup" role="dialog" aria-modal="true" aria-labelledby="drawer-720-title" aria-describedby="drawer-720-desc" tabindex="-1" data-open data-size="720" data-swipe-axis="x" data-swipe-direction="right"><div class="drawer-content"><header class="drawer-header"><div class="drawer-heading typography-composition" data-gap="14" data-composition-id="g14/title:16/body:14:dim1"><h2 class="drawer-title typography-title-16" id="drawer-720-title" data-composition-role="title" data-composition-slot="title">Edit author</h2><p class="drawer-description typography-body-14" id="drawer-720-desc" data-composition-role="body" data-composition-slot="body" data-composition-foreground="dim1">The article stays in view beside this sheet.</p></div></header><div class="drawer-body">A form with two columns of fields.</div><footer class="drawer-actions"><button class="button button--outlined button--14 button--round" type="button"><span class="button__label">Cancel</span></button><button class="button button--filled button--14 button--round" type="button"><span class="button__label">Save author</span></button></footer></div></div></div>`;

// Open before its script: the open markup a server writes (the open host
// holding the Drawer's own class markup), shown in frames whose documents hold
// only nanaos.css, then once more waiting for its script (defer-hydration);
// the catalog page's Run the script releases it (page-scripts.mjs). The build
// reads these top-level const string literals statically.
const DRAWER_OPEN_MARKUP = "<n-drawer open side=\"bottom\" heading=\"File details\" description=\"team.jpg\"><div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" data-container-surface=\"elevated\" data-surface role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"file-details-title\" aria-describedby=\"file-details-desc\" tabindex=\"-1\" data-open data-modal data-size=\"400\" data-swipe-axis=\"y\" data-swipe-direction=\"bottom\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"drawer-title\" id=\"file-details-title\" data-composition-role=\"title\" data-composition-slot=\"title\">File details</h2><p class=\"drawer-description\" id=\"file-details-desc\" data-composition-role=\"body\" data-composition-slot=\"body\">team.jpg</p></div><a class=\"drawer-close\" href=\"#media\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></a></header><div class=\"drawer-body\"><p>JPG image, 1.2 MB, 2400 by 1600 pixels, updated 14 Nov 2026.</p></div></div></div></div></n-drawer>";
const DRAWER_BEFORE_SCRIPT = "<div class=\"no-script-frames\"><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Drawer open before its script, Light\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Drawer open before its script, Light&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Media&lt;/h1&gt;&lt;p&gt;Twelve files in the library.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Upload&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-drawer open side=&quot;bottom&quot; heading=&quot;File details&quot; description=&quot;team.jpg&quot;&gt;&lt;div class=&quot;drawer drawer-viewport&quot; data-open data-modal&gt;&lt;div class=&quot;drawer-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;drawer-popup&quot; data-container-surface=&quot;elevated&quot; data-surface role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;file-details-title&quot; aria-describedby=&quot;file-details-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;400&quot; data-swipe-axis=&quot;y&quot; data-swipe-direction=&quot;bottom&quot;&gt;&lt;div class=&quot;drawer-content&quot;&gt;&lt;header class=&quot;drawer-header&quot;&gt;&lt;div class=&quot;drawer-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;drawer-title&quot; id=&quot;file-details-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;File details&lt;/h2&gt;&lt;p class=&quot;drawer-description&quot; id=&quot;file-details-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;team.jpg&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;drawer-close&quot; href=&quot;#media&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;drawer-body&quot;&gt;&lt;p&gt;JPG image, 1.2 MB, 2400 by 1600 pixels, updated 14 Nov 2026.&lt;/p&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-drawer&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Drawer open before its script, Dark\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;dark&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Drawer open before its script, Dark&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Media&lt;/h1&gt;&lt;p&gt;Twelve files in the library.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Upload&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-drawer open side=&quot;bottom&quot; heading=&quot;File details&quot; description=&quot;team.jpg&quot;&gt;&lt;div class=&quot;drawer drawer-viewport&quot; data-open data-modal&gt;&lt;div class=&quot;drawer-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;drawer-popup&quot; data-container-surface=&quot;elevated&quot; data-surface role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;file-details-title&quot; aria-describedby=&quot;file-details-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;400&quot; data-swipe-axis=&quot;y&quot; data-swipe-direction=&quot;bottom&quot;&gt;&lt;div class=&quot;drawer-content&quot;&gt;&lt;header class=&quot;drawer-header&quot;&gt;&lt;div class=&quot;drawer-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;drawer-title&quot; id=&quot;file-details-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;File details&lt;/h2&gt;&lt;p class=&quot;drawer-description&quot; id=&quot;file-details-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;team.jpg&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;drawer-close&quot; href=&quot;#media&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;drawer-body&quot;&gt;&lt;p&gt;JPG image, 1.2 MB, 2400 by 1600 pixels, updated 14 Nov 2026.&lt;/p&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-drawer&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe></div><div class=\"drawer-before-script\" data-drawer-demo=\"before-script\"><iframe class=\"no-script-frame\" data-block-size=\"400\" title=\"Drawer open, waiting for its script\" srcdoc=\"&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Drawer open, waiting for its script&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{margin:0;padding:var(--spacing-24)}.before-script-page{display:grid;gap:var(--spacing-12);color:var(--foreground-default)}.before-script-page :is(h1,p){margin:0}&lt;/style&gt;&lt;script&gt;document.documentElement.dataset.theme = parent.document.documentElement.dataset.theme || &quot;light&quot;;&lt;/script&gt;&lt;script type=&quot;module&quot;&gt;import &quot;../../packages/web-components/elements.js&quot;;&lt;/script&gt;&lt;/head&gt;&lt;body&gt;&lt;main class=&quot;before-script-page&quot;&gt;&lt;h1 class=&quot;typography-title-20&quot;&gt;Media&lt;/h1&gt;&lt;p&gt;Twelve files in the library.&lt;/p&gt;&lt;p&gt;&lt;a href=&quot;#behind&quot;&gt;Upload&lt;/a&gt;&lt;/p&gt;&lt;/main&gt;&lt;n-drawer open side=&quot;bottom&quot; heading=&quot;File details&quot; description=&quot;team.jpg&quot; defer-hydration&gt;&lt;div class=&quot;drawer drawer-viewport&quot; data-open data-modal&gt;&lt;div class=&quot;drawer-backdrop&quot; data-open aria-hidden=&quot;true&quot;&gt;&lt;/div&gt;&lt;div class=&quot;drawer-popup&quot; data-container-surface=&quot;elevated&quot; data-surface role=&quot;dialog&quot; aria-modal=&quot;true&quot; aria-labelledby=&quot;file-details-title&quot; aria-describedby=&quot;file-details-desc&quot; tabindex=&quot;-1&quot; data-open data-modal data-size=&quot;400&quot; data-swipe-axis=&quot;y&quot; data-swipe-direction=&quot;bottom&quot;&gt;&lt;div class=&quot;drawer-content&quot;&gt;&lt;header class=&quot;drawer-header&quot;&gt;&lt;div class=&quot;drawer-heading typography-composition&quot; data-gap=&quot;14&quot; data-composition-id=&quot;g14/title:16/body:14:dim1&quot;&gt;&lt;h2 class=&quot;drawer-title&quot; id=&quot;file-details-title&quot; data-composition-role=&quot;title&quot; data-composition-slot=&quot;title&quot;&gt;File details&lt;/h2&gt;&lt;p class=&quot;drawer-description&quot; id=&quot;file-details-desc&quot; data-composition-role=&quot;body&quot; data-composition-slot=&quot;body&quot;&gt;team.jpg&lt;/p&gt;&lt;/div&gt;&lt;a class=&quot;drawer-close&quot; href=&quot;#media&quot; aria-label=&quot;Close&quot;&gt;&lt;span class=&quot;icon&quot; aria-hidden=&quot;true&quot;&gt;close&lt;/span&gt;&lt;/a&gt;&lt;/header&gt;&lt;div class=&quot;drawer-body&quot;&gt;&lt;p&gt;JPG image, 1.2 MB, 2400 by 1600 pixels, updated 14 Nov 2026.&lt;/p&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/div&gt;&lt;/n-drawer&gt;&lt;/body&gt;&lt;/html&gt;\"></iframe><n-button surface=\"outlined\" size=\"14\" label=\"Run the script\" data-drawer-demo-upgrade></n-button></div>";

const drawerRecipe = defineRecipe({
  name: "Drawer",
  slug: "drawer",
  reconciliation: {
    signals: ["drawer", "sheet", "offcanvas", "slide-over", "side-panel"],
  },
  tag: "n-drawer",
  description: "Swipe-aware dialog panel that slides in from a screen edge.",
  version: "5.1.0",
  source: "src/components/drawer/drawer.recipe.ts",
  summary:
    "Edge-anchored panel that can float as a detached card, with gestures and snap points.",
  props: [
    CONTAINER_STYLE_PLAIN_PROP,
    { name: "open", type: "boolean", default: false, description: "Whether the drawer is shown." },
    { name: "side", type: ["bottom", "left", "right", "top"], default: "bottom", description: "Physical viewport edge from which the drawer opens and toward which it is dismissed." },
    { name: "floating", type: "boolean", default: false, description: "Float the drawer inside its viewport edge as a detached card, spacing-8 from every window edge it faces, so a phone shows the page around it. Absent keeps the edge-attached sheet." },
    { name: "size", type: ["400", "720", "fluid-90", "fullscreen"], default: "400", description: "The sheet's size along its axis, in the size vocabulary it shares with Dialog: a number names a container token, fluid-N is N% of the window, fullscreen fills it, and each of the two lists only the sizes its uses need. 400: a left or right sheet is at most 400 wide and a bottom or top sheet at most 400 tall, never past the window. 720: at most container-720 along the same axis, the room a related record needs to be edited without leaving the page: a Form inside keeps its two columns of fields and the page stays in view beside the sheet; under the 1200 breakpoint a left or right 720 sheet is the page, edge to edge with square corners, because less than 480 of the page would show beside it; at or under the 600 breakpoint its content insets spacing-16 and the Form is one column. fluid-90: 90% of the window, so the page stays in view beside or above the sheet and a press on it closes the sheet. fullscreen: the sheet reaches from the edge it opens at to the opposite edge, with square corners; floating keeps the spacing-8 inset on every side and its rounded corners. Snap points still size a bottom or top sheet." },
    { name: "swipeHandle", type: "boolean", default: false, description: "Render the directional swipe handle. Snap points imply this behavior automatically." },
    { name: "nonModal", type: "boolean", default: false, description: "Allow page scroll, focus, and pointer interaction while the drawer remains open." },
    { name: "snapPoints", type: "boolean", default: false, description: "Enable vertical snap points using snapPointValues and always render the swipe handle." },
    { name: "snapPointValues", type: "string", default: "0.35,0.7", description: "Comma-separated vertical snap point values. Fractions from 0 to 1 use viewport height; numbers above 1 and px/rem lengths use absolute sizes." },
    { name: "snapPoint", type: "string", default: "", description: "Active vertical snap point. Defaults to the first valid snap point when omitted." },
    { name: "heading", type: "string", default: "Drawer", description: "Heading text. Ignored while a Pane fills the default slot: the Pane's header is the head and its heading names the Drawer." },
    { name: "showHeading", type: "boolean", default: true, description: "Show the heading. false keeps it in the accessibility tree, where it still names the drawer; use it when the content's first control already says what the sheet is, as the Search Dialog query does." },
    { name: "description", type: "string", default: "", description: "Optional description rendered inside .drawer-header after the title. Ignored while a Pane fills the default slot." },
    {
      name: "showClose",
      type: "boolean",
      default: true,
      description:
        "Render the icon close in the header's first row. A drawer carries one dismissal: keep the X when the footer has no Cancel, Close, or Done action (content you read or browse, filters you can abandon); set false when a footer action already dismisses.",
    },
    { name: "swipeToDismiss", type: "boolean", default: true, description: "Allow a directional pointer gesture to dismiss the drawer." },
    { name: "disablePointerDismissal", type: "boolean", default: false, description: "Prevent backdrop or outside presses from closing the drawer." },
    { name: "dismissOnEscape", type: "boolean", default: true, description: "Close on Escape when this is the frontmost drawer." },
    { name: "dismissOnBack", type: "boolean", default: false, description: "Close on the browser's Back. Opening pushes one history entry at the same address, so Back closes the drawer and the reader stays on the page, scrolled where they were; any other close takes the entry off again. Set it on a sheet a reader takes for a page, such as a fullscreen or fluid-90 sheet on a phone." },
    { name: "closeLabel", type: "string", default: "Close", description: "Close button accessible label." },
  ],
  variants: {
    surface: [...CONTAINER_STYLE_PLAIN_VALUES],
    side: ["bottom", "left", "right", "top"],
    size: ["400", "720", "fluid-90", "fullscreen"],
  },
  playgroundDefaults: { surface: CONTAINER_STYLE_DEFAULT },
  defaults: {
    surface: CONTAINER_STYLE_DEFAULT,
    open: "false",
    side: "bottom",
    floating: "false",
    size: "400",
    swipeHandle: "false",
    nonModal: "false",
    snapPoints: "false",
    snapPointValues: "0.35,0.7",
    snapPoint: "",
    heading: "Drawer",
    showHeading: "true",
    description: "",
    showClose: "true",
    swipeToDismiss: "true",
    disablePointerDismissal: "false",
    dismissOnEscape: "true",
    dismissOnBack: "false",
    closeLabel: "Close",
  },
  slots: [
    {
      name: "default",
      description: "Scrollable content rendered inside .drawer-body.",
      className: "drawer-body",
      element: "div",
    },
    {
      name: "actions",
      description: "Action buttons rendered inside .drawer-actions. Add data-drawer-close to an authored action that should dismiss the drawer.",
      className: "drawer-actions",
      element: "footer",
    },
  ],
  tokens: {
    "side-width": "min(var(--container-full), var(--container-400))",
    "bottom-height": "min(var(--container-full), var(--container-400))",
    "side-width-fluid-90": "min(var(--container-full), 90vw)",
    "bottom-height-fluid-90": "min(var(--container-full), 90dvh)",
  },
  states: [
    "closed",
    "open",
    "starting-style",
    "ending-style",
    "modal",
    "non-modal",
    "swiping",
    "swipe-dismiss",
    "snap-points",
    "expanded",
    "nested-drawer-open",
    "focus-visible",
  ],
  capabilities: {
    surface: { containerStyle: CONTAINER_STYLE_PLAIN_CAPABILITY },
    interaction: {
      nativeControl: "button",
      roles: ["dialog"],
      keyboard: ["Escape", "Tab", "Shift+Tab", "Enter", "Space"],
      event: "drawer-change",
      stateSync: [
        "data-open",
        "data-closed",
        "data-starting-style",
        "data-ending-style",
        "data-modal",
        "data-non-modal",
        "data-swipe-axis",
        "data-swipe-direction",
        "data-floating",
        "data-size",
        "data-swiping",
        "data-swipe-dismiss",
        "data-snap-points",
        "data-snap-transition",
        "data-expanded",
        "data-nested-drawer-open",
        "data-soft-keyboard",
        "aria-modal",
        "aria-labelledby",
        "aria-describedby",
      ],
    },
    overlay: {
      portal: "body",
      focusTrap: true,
      initialFocus: "first-tabbable",
      returnFocus: true,
      dismiss: { escapeKey: true, outsidePress: true, back: true },
      scrollLock: true,
      modal: true,
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-300" },
      exit: { hook: "presence-attr", semantic: "exit-200" },
      reducedMotion: "instant",
    },
  },
  previewCustomElement: true,
  previewGroupOrder: [
    "Floating",
    "Surface",
    "Size",
    "Dismiss On Back",
    "Side",
    "Swipe Handle",
    "Non-modal",
    "Snap Points",
    "Snap Point Values",
    "Disable Pointer Dismissal",
    "Before its script",
  ],
  previewGroupNotes: {
    "Before its script":
      "The frames hold only nanaos.css and the open markup a server writes: the open n-drawer holding the Drawer's own class markup. n-drawer is never defined there, yet the sheet draws open at its side and size and its scrim takes every press on the page behind. The close is a link: on a server page its address is the same page without the open markup. Below them the same markup waits for its script (defer-hydration); Run the script adopts it in place, with no second copy and no entry from its edge. Focus stays on Run the script: the frame does not have the focus, so the Drawer moves none. Tab into the frame, or press in it, and focus goes into the Drawer, which closes on Escape, its close button or a swipe.",
  },
  previewCss: `
.drawer-before-script {
  display: grid;
  gap: var(--spacing-12);
  justify-items: start;
  inline-size: var(--container-full);
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .drawer-viewport {
  position: relative;
  inset: auto;
  z-index: auto;
  display: block;
  inline-size: min(var(--container-full), var(--container-520));
  min-block-size: var(--container-240);
  overflow: hidden;
  isolation: isolate;
  border-radius: var(--border-radius-8);
  background: var(--background-dim1);
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .drawer-viewport > .drawer-backdrop {
  position: absolute;
  inset: var(--spacing-0);
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .drawer-viewport > .drawer-popup {
  position: absolute;
  max-inline-size: var(--container-full);
  max-block-size: var(--container-full);
}

.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .drawer-viewport > .drawer-popup[data-swipe-direction="right"],
.preview-table :is(.data-table__preview-items, .data-table__preview-items) > .drawer-viewport > .drawer-popup[data-swipe-direction="left"] {
  inline-size: min(var(--container-full), var(--container-240));
}
`,
  accessibility: {
    ariaRequirements: [
      "Popup carries role='dialog'; aria-modal is present only while modal behavior is active.",
      "Popup aria-labelledby points to the rendered drawer title; with show-heading='false' the title stays in the accessibility tree, visually hidden, and keeps naming the popup.",
      "Popup aria-describedby points to the drawer description when present.",
      "Close button is a native button with an explicit aria-label.",
      "Unless non-modal is present, focus is trapped and page scroll is locked until the exit transition completes.",
      "While a modal Drawer shows (and not held back because its place is not rendered), everything outside it is inert (WCAG 2.2 2.4.3 Focus Order, 1.3.2 Meaningful Sequence, 4.1.2 Name, Role, Value): the page behind, a lower modal and anything added beside it while it shows cannot be focused, pressed or reached by assistive technology. Not inert: the Drawer's portaled viewport with its sheet and scrim, an overlay opened from inside it (a Drawer it opens on top, a Dialog, a Popover), and a document-level announcement layer (a live region at the body, or a host whose own child is one, as Toast's region), which keeps announcing. Closing or being held back gives every element back exactly the inert it had; an inert an author set stays. A non-modal Drawer makes nothing inert, and a server page that writes the open markup has no inert page behind it until the script takes the Drawer over.",
      "Overlays stack in the order they open, and a Drawer that opens is drawn above every overlay already open. One Escape closes only the topmost: an overlay opened from inside the Drawer (a Dialog, another Drawer, a Select, Combobox, Dropdown Menu, Popover or a shown Tooltip) closes first and the Drawer stays, with focus back on the control that opened it; the next Escape closes the Drawer. A press inside an overlay above the Drawer is never an outside press for it.",
      "When non-modal is present, aria-modal, the backdrop, focus trap, and scroll lock are omitted so the page remains operable.",
      "Focus returns to the element that opened the drawer.",
      "Authored close actions use data-drawer-close so they continue working while the viewport is portaled.",
      "An open Drawer whose place is not rendered (an ancestor is display: none) is held back and takes no focus; one held back while it shows gives focus back as a close does, with no drawer-change.",
      "An open Drawer adopted from a server's open markup has the role, the name, aria-modal, the initial focus, the trap and the dismissals of one opened from the property. The page load has no opener, so when it closes focus returns to the document.",
      "In a framed document the person is not in (its window is a frame and the document does not have the focus), the Drawer moves no focus (WCAG 2.2 3.2.1 On Focus, 3.2.2 On Input, 2.4.3 Focus Order, 2.1.2 No Keyboard Trap): opening makes no initial focus call and the page that embeds the frame keeps the keyboard, while the sheet shows with its role, name, aria-modal, scroll lock and trap. When the person enters the document (Tab into the frame, or a press in it), a modal Drawer keeps focus where the browser placed it inside the sheet, or else takes it on its first control, and on close returns it to where they entered; a non-modal Drawer leaves it where the browser put it. With the rest of the document inert, Tab lands on the sheet's first control and Shift+Tab on its last, and closing puts the focus on the document's first or last tabbable, so one Shift+Tab or one Tab leaves the frame the way the person came in (a single control counts as coming in with Tab; a press records nothing). Closing, or being held back, makes no focus call while the document does not have the focus. A top-level page is unchanged, also while its window is inactive.",
      "Without script the open markup is drawn only: focus does not move into it and is not trapped, Escape, the scrim and a swipe do nothing, the page behind still takes the keyboard and scrolls, and nothing returns focus. The server page gives it a close that works without script: a link (a.drawer-close with its aria-label, or an action) to the same page without the open markup, or a form whose submission reloads it.",
    ],
    minTargetSize: "{target-size.semantic.44}",
    requiresFocusVisible: true,
    keyboard: {
      "popup.Escape": "Close only the frontmost drawer when dismiss-on-escape is enabled.",
      "popup.Tab": "Move focus to the next tabbable element inside a modal drawer.",
      "popup.Shift+Tab": "Move focus to the previous tabbable element inside a modal drawer.",
      "close.Enter": "Close the drawer.",
      "close.Space": "Close the drawer.",
    },
  },
  packageTypes: [
    "DrawerSide",
    "DrawerSize",
    "DrawerReason",
    "DrawerChangeDetail",
    "DrawerSnapPointChangeDetail",
  ],
  constraints: [
    "Expose boolean interaction state through presence attributes, not is-* classes.",
    "data-size-context on the n-drawer host makes the sheet a size region: the host carries it to the portaled viewport, every participant inside with an omitted size reads it, and the head titles itself one rung over the rows, Title 20 over a 16 description at 16 and Title 22 over 18 at 18. With no region on the host, or 14, the head stays Title 16 over 14; an ambient region around the Drawer never resizes its head. size stays the sheet's dimension and never a text size.",
    "The side vocabulary is bottom, left, right, or top across the public API, runtime data attributes, styling, gesture calculations, and tests.",
    "Without floating the drawer stays an edge-attached sheet; floating uses spacing-8 and border-radius-16 to create an inset card that keeps spacing-8 from every window edge it faces: a left or right sheet is never wider than the window minus two spacing-8 insets, and a bottom or top sheet, its tallest snap point included, never taller, so on a phone the page shows around it. surface independently chooses the container border and shadow: outlined, elevated, or plain. plain keeps the sheet's fill, the colour an elevated sheet paints in both themes, and drops the border and the shadow. A Drawer has no transparent: a see-through sheet would put its text over the page's.",
    "size is one axis along the sheet's own direction, in the size vocabulary it shares with Dialog (the two lists differ, because each holds only the sizes its uses need): 400 is the default bound, 720 is the bound for editing a related record (container-720: inside the sheet's spacing-24 insets a Form keeps the 600 it needs for two columns of fields, and on a desktop window the page stays in view beside the sheet), fluid-90 takes 90% of the window and leaves the page in view (and pressable, to close) beside or above it, and fullscreen fills the viewport and squares the corners; with floating the card keeps spacing-8 from every window edge and border-radius-16 at every size. A fullscreen body is a column a single child can fill, so a list inside it scrolls under a fixed row. At or under the 600 breakpoint its content insets --spacing-16, as a fullscreen Dialog; a Pane filling it keeps its own insets and stays edge to edge. A fullscreen sheet crosses the whole window and a fluid-90 sheet 90% of it, so both enter on --enter-500 and still leave on --exit-200.",
    "A 720 sheet is the page where the window cannot show the page beside it: under the 1200 breakpoint a left or right sheet reaches both edges with square corners, and at or under the 600 breakpoint its content insets spacing-16, as a fullscreen sheet does, and a Form inside drops to one column by its own container query; floating keeps the spacing-8 insets and its corners. It enters on --enter-300 and leaves on --exit-200 like the 400 sheet. A Drawer opened from inside it (choose a file, add a related record) stacks on top at its own size with its own backdrop; Escape, the backdrop and Back close the frontmost one only, and focus returns to the control that opened it.",
    "On a touch screen a left or right sheet carries data-soft-keyboard while a text field inside it holds focus, and keeps it through the keyboard's descent until the window gives the height back (installSoftKeyboard). Chrome for iOS shortens the window above its keyboard and restores it only once the keyboard has lowered, and the page cannot paint the strip it gives up, so meanwhile the sheet draws no edge at the window's bottom: square bottom corners, no bottom keyline, and a floating sheet reaches the edge. It reads as running on under the keyboard, and growing back moves no edge.",
    "A swipe starts on a vertical drawer only once the nearest scroller under the pointer rests at the edge the drawer is dismissed toward, so a list inside the body scrolls first.",
    "Left and right remain physical viewport edges in both LTR and RTL; logical reading direction does not rename or mirror the swipe gesture.",
    "swipeHandle, nonModal, and snapPoints are boolean presence props, never true/false variant axes.",
    "snapPoints=true implies the swipe-handle affordance without mutating the independently controlled swipeHandle prop.",
    "Snap points apply only to bottom and top drawers; horizontal drawers keep the side-width contract.",
    "A snap-point drag changes block-size while the selected viewport edge stays anchored; release settles with the panel-expand or panel-collapse motion intent.",
    "Pointer gestures ignore interactive descendants plus [data-base-ui-swipe-ignore] and [data-drawer-swipe-ignore].",
    "The fixed viewport, not the n-drawer host, is portaled so sibling triggers remain connected and repeat open/close works.",
    "An open Drawer shows only while the place that holds it is rendered: the place is where the n-drawer host sits, and it is not rendered while an ancestor is display: none (hidden, or a stylesheet rule such as a template's data-state). Meanwhile the Drawer is held back: no sheet, no scrim, no portal, no focus move, no trap, no scroll lock, no Escape, outside press or swipe; open keeps its value and drawer-change fires only when open itself changes. When the place is rendered again the Drawer opens as it would from the property; when it stops being rendered while the Drawer shows, the sheet leaves at once with no exit motion and gives back focus, the scroll lock, the trap, its listeners and the portal. visibility: hidden and content-visibility do not count. It holds for every open Drawer: one opened by the property or the attribute, one a host renders inside itself (Media Library's detail, Sidebar's and Header's menus), and adopted open markup. A Drawer declared inside a container that is hidden while it should show does not show: declare it outside that container.",
    "Close button glyph uses the Material Symbols 'close' ligature through .icon.",
    "Header anatomy follows Dialog: .drawer-header is a grid whose first column holds div.drawer-heading, the g14/title:16/body:14:dim1 Text Composition (h2.drawer-title, then p.drawer-description only when description is non-empty, 14px apart), and whose 24px second column holds the close button on row 1. The 44px close target overlaps the --spacing-24 inset, so its 24px glyph lands on the content edge, and it centers on the title's line, out of flow, as Dialog.",
    "Header, body, and actions are the spacious overlay content regions (Overlay Foundation, Content): they sit --spacing-32 apart, a step past the inset, and the actions --spacing-12 from each other. The body is a grid whose items sit --spacing-16 apart, and a Form pattern inside it takes that --spacing-16 gap instead of its page gap; running text with links belongs in one <p>. The body is as tall as its content, so the actions sit right under it, as in a Dialog; a body taller than the sheet scrolls and the actions stay at the sheet's bottom edge. A fullscreen body and a Pane fill the sheet, so their actions stay at the bottom edge. .drawer-actions with no visible element and no non-whitespace text is display:none (the Web Component flags it with data-empty; static markup relies on :empty), so an unused footer adds no gap.",
    "One dismissal per drawer: show-close (default true) renders the X; set show-close=\"false\" when a footer action already dismisses. A drawer never shows both.",
    "dismiss-on-back pushes one history entry at the same address inside the tap that opens the drawer (browsers skip, on Back, an entry added without the reader's activation). Back closes the frontmost drawer with reason back and holds the page's scroll through the traversal, since Chrome scrolls a same-document traversal to the address's fragment; any other close goes back one entry first, so the next Back leaves the page, and a link that leaves the document from the drawer's entry replaces that entry, so Back from the next page returns to the page with the drawer closed. A sheet with dismiss-on-back may leave out its own close when the reader still has Back, Escape, a swipe and, for a fluid-90 sheet, the page beside it.",
    "Initial focus lands on the first tabbable element that is not the close button; the X receives focus only when it is the only tabbable element.",
    "On close, focus returns to the opener only while the drawer still holds it or focus is lost to the page; focus another overlay took meanwhile stays there.",
    "On a touch screen, when that first focus is a text field, the tap that opens the drawer raises the keyboard: iOS opens it only for a focus made inside the tap, so a stand-in field takes focus then and holds the keyboard while the drawer enters, and the field takes focus once the drawer is on screen. Focus returns to the opener on close.",
    "Components reference semantic tokens only; runtime swipe and snap CSS variables carry measured geometry.",
    "Before the element renders (not defined yet, or waiting through defer-hydration) a closed Drawer shows nothing: its light DOM never runs into the page's flow.",
    "Open before its script: a server writes an open Drawer as the open host holding the Drawer's own class markup, the open markup: div.drawer-viewport with data-open and data-modal, div.drawer-backdrop with data-open and aria-hidden, and div.drawer-popup with data-container-surface and data-surface, its role, aria-modal, aria-labelledby, tabindex -1, data-open, data-modal, data-size, data-swipe-axis and data-swipe-direction (and data-floating when set), holding div.drawer-content with the header, div.drawer-body and footer.drawer-actions. With the stylesheet alone it draws the open sheet at every side, size and floating inset, and its scrim covers the page and takes every press there. Anything else the host holds stays hidden. Write the props on the host too: they say what the element renders.",
    "When the element renders it adopts the open markup: the body's nodes and the actions become its slots, moved in place (a field keeps what was typed), and the markup leaves in the same task, so nothing is drawn twice. While its place is rendered it renders open without the entry from its edge and from then on is the open Drawer the property opens: focus moves in and is trapped, the page scroll is locked, Escape, its own close button, data-drawer-close and a swipe close it, and drawer-change fires. The authored close is replaced by the element's own; a link among the actions stays a link.",
    "Without script the open markup is drawn only: focus does not move into it and is not trapped, Escape, the scrim and a swipe do nothing, the page behind still scrolls and takes the keyboard, and there is no opener to return focus to. A server page therefore closes it without script: write the close as a link to the same page without the open markup (a.drawer-close with an aria-label, which takes the close button's look), or put a link or a form whose submission reloads the page among the actions.",
  ],
  events: [
    { name: "drawer-change", detail: "{ open: boolean; reason: string }", description: "Fires when the drawer opens or closes. A dismissal by the person (the close button, an authored close, the backdrop, Escape, a swipe) fires it before the sheet closes: call preventDefault() to keep the sheet open, for example while a form inside has unsaved edits, then tell the person why and offer a way to discard. Back and a change of open by the product cannot be refused." },
    { name: "drawer-snap-point-change", detail: "{ snapPoint: string }", description: "Fires when a swipe chooses a different snap point." },
  ],
  examples: [
    {
      id: "default",
      title: "Bottom",
      group: "Side",
      props: { side: "bottom", heading: "Notifications", description: "You are all caught up." },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-title\" aria-describedby=\"drawer-desc\" tabindex=\"-1\" data-open data-swipe-axis=\"y\" data-swipe-direction=\"bottom\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16/body:14:dim1\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Notifications</h2><p class=\"drawer-description typography-body-14\" id=\"drawer-desc\" data-composition-role=\"body\" data-composition-slot=\"body\" data-composition-foreground=\"dim1\">You are all caught up.</p></div></header><div class=\"drawer-body\">No pending alerts.</div><footer class=\"drawer-actions\"><button class=\"button button--filled button--14\" type=\"button\" data-drawer-close>Done</button></footer></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open bottom drawer</span></n-button><n-drawer side=\"bottom\" heading=\"Notifications\" description=\"You are all caught up.\" show-close=\"false\">No pending alerts.<n-button slot=\"actions\" size=\"14\" data-drawer-close><span class=\"button__label\">Done</span></n-button></n-drawer>",
    },
    {
      id: "left",
      title: "Left",
      group: "Side",
      props: { heading: "Reference", side: "left" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-left-title\" tabindex=\"-1\" data-open data-swipe-axis=\"x\" data-swipe-direction=\"left\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-left-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Reference</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Swipe left to dismiss this drawer.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open left drawer</span></n-button><n-drawer side=\"left\" heading=\"Reference\">Swipe left to dismiss this drawer.</n-drawer>",
    },
    {
      id: "right",
      title: "Right",
      group: "Side",
      props: { heading: "Filters", side: "right" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-filter-title\" tabindex=\"-1\" data-open data-swipe-axis=\"x\" data-swipe-direction=\"right\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-filter-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Filters</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Facet controls belong here.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open right drawer</span></n-button><n-drawer side=\"right\" heading=\"Filters\">Facet controls belong here.</n-drawer>",
    },
    {
      id: "top",
      title: "Top",
      group: "Side",
      props: { heading: "Shortcuts", side: "top" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-top-title\" tabindex=\"-1\" data-open data-swipe-axis=\"y\" data-swipe-direction=\"top\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-top-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Shortcuts</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Swipe upward to dismiss this drawer.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open top drawer</span></n-button><n-drawer side=\"top\" heading=\"Shortcuts\">Swipe upward to dismiss this drawer.</n-drawer>",
    },
    {
      id: "floating",
      title: "True",
      group: "Floating",
      props: { floating: "true", side: "bottom", heading: "Floating drawer" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-floating-title\" tabindex=\"-1\" data-open data-floating data-swipe-axis=\"y\" data-swipe-direction=\"bottom\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-floating-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Floating drawer</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">The panel is inset from the viewport and rounded on every corner.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open floating drawer</span></n-button><n-drawer floating side=\"bottom\" heading=\"Floating drawer\">The panel is inset from the viewport and rounded on every corner.</n-drawer>",
    },
    {
      id: "surface-plain",
      title: "plain",
      group: "Surface",
      props: { heading: "Projects", side: "left", surface: "plain" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" data-container-surface=\"plain\" data-surface role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-plain-title\" tabindex=\"-1\" data-open data-swipe-axis=\"x\" data-swipe-direction=\"left\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-plain-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Projects</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">The sheet keeps its fill, the colour an elevated sheet paints, with no border and no shadow.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open plain drawer</span></n-button><n-drawer side=\"left\" surface=\"plain\" heading=\"Projects\">The sheet keeps its fill, the colour an elevated sheet paints, with no border and no shadow.</n-drawer>",
    },
    {
      id: "size-fullscreen",
      title: "fullscreen",
      group: "Size",
      props: { size: "fullscreen", side: "right", heading: "Reading list" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-fullscreen-title\" tabindex=\"-1\" data-open data-size=\"fullscreen\" data-swipe-axis=\"x\" data-swipe-direction=\"right\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-fullscreen-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Reading list</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">The sheet slides in from the right and fills the window.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open fullscreen drawer</span></n-button><n-drawer size=\"fullscreen\" side=\"right\" heading=\"Reading list\">The sheet slides in from the right and fills the window.</n-drawer>",
    },
    {
      id: "size-720",
      title: "720: edit a related record",
      group: "Size",
      props: { size: "720", side: "right", heading: "Edit author" },
      html: DRAWER_720_STATIC,
      webComponentHtml: DRAWER_720_WEB,
    },
    {
      id: "size-fluid-90",
      title: "fluid-90",
      group: "Size",
      props: { size: "fluid-90", side: "left", heading: "Search" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-fluid-title\" tabindex=\"-1\" data-open data-size=\"fluid-90\" data-swipe-axis=\"x\" data-swipe-direction=\"left\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-fluid-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Search</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">The sheet takes 90% of the window, and the page stays in view beside it.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open fluid-90 drawer</span></n-button><n-drawer size=\"fluid-90\" side=\"left\" heading=\"Search\">The sheet takes 90% of the window, and the page stays in view beside it. Press the page or swipe left to close it.</n-drawer>",
    },
    {
      id: "dismiss-on-back",
      title: "True",
      group: "Dismiss On Back",
      props: { side: "right", heading: "Back closes me", dismissOnBack: "true" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-back-title\" tabindex=\"-1\" data-open data-swipe-axis=\"x\" data-swipe-direction=\"right\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-back-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Back closes me</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Press the browser's Back: the drawer closes and this page stays where it was.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open, then press Back</span></n-button><n-drawer side=\"right\" heading=\"Back closes me\" dismiss-on-back>Press the browser's Back: the drawer closes and this page stays where it was. The close button, Escape and a swipe take the history entry off again, so the next Back leaves the page.</n-drawer>",
    },
    {
      id: "swipe-handle",
      title: "True",
      group: "Swipe Handle",
      props: { side: "bottom", heading: "Notifications", swipeHandle: "true" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-handle-title\" tabindex=\"-1\" data-open data-swipe-axis=\"y\" data-swipe-direction=\"bottom\"><div class=\"drawer-swipe-handle\" aria-hidden=\"true\"></div><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-handle-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Notifications</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Drag the handle downward to dismiss.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open drawer with handle</span></n-button><n-drawer side=\"bottom\" heading=\"Notifications\" swipe-handle>Drag the handle downward to dismiss.</n-drawer>",
    },
    {
      id: "snap-points",
      title: "True",
      group: "Snap Points",
      props: { side: "bottom", heading: "Snap points", snapPoints: "true", snapPointValues: "31rem,1", snapPoint: "31rem" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-snap-title\" tabindex=\"-1\" data-open data-swipe-axis=\"y\" data-swipe-direction=\"bottom\" data-snap-points data-snap-transition=\"expand\"><div class=\"drawer-swipe-handle\" aria-hidden=\"true\"></div><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-snap-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Snap points</h2></div></header><div class=\"drawer-body\">Drag the drawer between a compact peek and the full-height view.</div><footer class=\"drawer-actions\"><button class=\"button button--outlined button--14\" type=\"button\" data-drawer-close>Close</button></footer></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open snap drawer</span></n-button><n-drawer side=\"bottom\" heading=\"Snap points\" description=\"Drag the drawer between a compact peek and the full-height view.\" snap-points snap-point-values=\"31rem,1\" snap-point=\"31rem\" show-close=\"false\">Drawer content remains scrollable at either snap point.<n-button slot=\"actions\" size=\"14\" data-drawer-close><span class=\"button__label\">Close</span></n-button></n-drawer>",
    },
    {
      id: "snap-point-values",
      title: "0.25, 0.5, 0.85",
      group: "Snap Point Values",
      props: { side: "bottom", heading: "Custom snap points", snapPoints: "true", snapPointValues: "0.25,0.5,0.85", snapPoint: "0.25" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-modal><div class=\"drawer-backdrop\" data-open aria-hidden=\"true\"></div><div class=\"drawer-popup\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"drawer-custom-snap-title\" tabindex=\"-1\" data-open data-swipe-axis=\"y\" data-swipe-direction=\"bottom\" data-snap-points><div class=\"drawer-swipe-handle\" aria-hidden=\"true\"></div><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-custom-snap-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Custom snap points</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">This drawer starts at 25% and can expand to 50% or 85%.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open custom snap points</span></n-button><n-drawer side=\"bottom\" heading=\"Custom snap points\" snap-points snap-point-values=\"0.25,0.5,0.85\" snap-point=\"0.25\">This drawer starts at 25% and can expand to 50% or 85%.</n-drawer>",
    },
    {
      id: "non-modal",
      title: "True",
      group: "Non-modal",
      props: { side: "right", heading: "Reference", nonModal: "true" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-non-modal><div class=\"drawer-popup\" role=\"dialog\" aria-labelledby=\"drawer-reference-title\" tabindex=\"-1\" data-open data-non-modal data-swipe-axis=\"x\" data-swipe-direction=\"right\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-reference-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Reference</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">The page remains interactive.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open non-modal drawer</span></n-button><n-drawer side=\"right\" heading=\"Reference\" non-modal>The page remains interactive while this drawer is open.</n-drawer>",
    },
    {
      id: "disable-pointer-dismissal",
      title: "True",
      group: "Disable Pointer Dismissal",
      props: { side: "right", heading: "Persistent reference", nonModal: "true", disablePointerDismissal: "true" },
      html: "<div class=\"drawer drawer-viewport\" data-open data-non-modal><div class=\"drawer-popup\" role=\"dialog\" aria-labelledby=\"drawer-persistent-reference-title\" tabindex=\"-1\" data-open data-non-modal data-swipe-axis=\"x\" data-swipe-direction=\"right\"><div class=\"drawer-content\"><header class=\"drawer-header\"><div class=\"drawer-heading typography-composition\" data-gap=\"14\" data-composition-id=\"g14/title:16\"><h2 class=\"drawer-title typography-title-16\" id=\"drawer-persistent-reference-title\" data-composition-role=\"title\" data-composition-slot=\"title\">Persistent reference</h2></div><button class=\"drawer-close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></header><div class=\"drawer-body\">Outside presses do not close this drawer.</div></div></div></div>",
      webComponentHtml: "<n-button size=\"14\" surface=\"outlined\" shape=\"round\" onclick=\"this.nextElementSibling.open=true\"><span class=\"button__label\">Open persistent non-modal drawer</span></n-button><n-drawer side=\"right\" heading=\"Persistent reference\" non-modal disable-pointer-dismissal>Outside presses do not close this drawer.</n-drawer>",
    },
    {
      id: "open-before-script",
      title: "Open before its script",
      previewLabel: "not defined, then adopted",
      group: "Before its script",
      props: { side: "bottom", heading: "File details", description: "team.jpg" },
      html: DRAWER_OPEN_MARKUP,
      webComponentHtml: DRAWER_BEFORE_SCRIPT,
    },
  ],
});

export type DrawerSide = "bottom" | "left" | "right" | "top";
export type DrawerSize = "400" | "720" | "fluid-90" | "fullscreen";
export type DrawerReason = "imperative" | "close-button" | "authored-close" | "backdrop" | "swipe" | "back" | DismissReason;
export type DrawerChangeDetail = {
  open: boolean;
  reason: DrawerReason;
};
export type DrawerSnapPointChangeDetail = {
  snapPoint: string;
};

type ResolvedSnapPoint = {
  value: string;
  pixels: number;
};

type DrawerSwipeState = {
  pointerId: number;
  startX: number;
  startY: number;
  startedAt: number;
  axisLocked: boolean;
  mainDelta: number;
  startSnapSize: number | null;
};

const DRAWER_SIDES = ["bottom", "left", "right", "top"] as const;
const DRAWER_SIZES = ["400", "720", "fluid-90", "fullscreen"] as const;
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
// Two frames after the entry transition, for the style that starts it.
const ENTRY_SETTLE_MS = 34;
const ACTIONS_OBSERVER_OPTIONS: MutationObserverInit = {
  childList: true,
  characterData: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["hidden"],
};

function hasVisibleRegionContent(region: Element): boolean {
  return Array.from(region.childNodes).some((node) => {
    if (node.nodeType === ELEMENT_NODE) return !(node as Element).hasAttribute("hidden");
    if (node.nodeType === TEXT_NODE) return (node.textContent ?? "").trim().length > 0;
    return false;
  });
}
const SWIPE_AXIS_LOCK_PX = 6;
const SWIPE_DISMISS_RATIO = 0.25;
const SWIPE_SNAP_RATIO = 0.12;
const SWIPE_DISMISS_VELOCITY = 0.5;
const OPEN_DRAWERS: NDrawer[] = [];

export class NDrawer extends NanaosElement {
  static readonly tag = "n-drawer";

  @property({ reflect: true }) surface?: ContainerStyle;
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ reflect: true }) side: DrawerSide = "bottom";
  @property({ type: Boolean, reflect: true }) floating = false;
  @property({ reflect: true }) size: DrawerSize = "400";
  @property({ type: Boolean, reflect: true, attribute: "swipe-handle" }) swipeHandle = false;
  @property({ type: Boolean, reflect: true, attribute: "non-modal" }) nonModal = false;
  @property({ type: Boolean, reflect: true, attribute: "snap-points" }) snapPoints = false;
  @property({ attribute: "snap-point-values" }) snapPointValues = "0.35,0.7";
  @property({ reflect: true, attribute: "snap-point" }) snapPoint = "";
  @property() heading = "Drawer";
  @property({ type: Boolean, attribute: "show-heading" }) showHeading = true;
  @property({ attribute: "description" }) description = "";
  @property({ type: Boolean, attribute: "show-close" }) showClose = true;
  @property({ type: Boolean, attribute: "swipe-to-dismiss" }) swipeToDismiss = true;
  @property({ type: Boolean, attribute: "disable-pointer-dismissal" }) disablePointerDismissal = false;
  @property({ type: Boolean, attribute: "dismiss-on-escape" }) dismissOnEscape = true;
  @property({ type: Boolean, attribute: "dismiss-on-back" }) dismissOnBack = false;
  @property({ attribute: "close-label" }) closeLabel = "Close";

  @state() private startingStyle = false;
  @state() private endingStyle = false;
  @state() private snapExpanded = false;
  @state() private hasResolvedSnapPoints = false;
  @state() private snapTransition: "expand" | "collapse" = "expand";

  private portalHandle: PortalHandle | null = null;
  private focusTrapHandle: FocusTrapHandle | null = null;
  private dismissHandle: DismissHandle | null = null;
  private backDismissHandle: BackDismissHandle | null = null;
  private scrollLockHandle: ScrollLockHandle | null = null;
  private softKeyboardHandle: SoftKeyboardHandle | null = null;
  private previousFocus: Element | null = null;
  private keyboardHold: KeyboardHold | null = null;
  private parentDrawer: NDrawer | null = null;
  private viewportElement: HTMLElement | null = null;
  private popupElement: HTMLElement | null = null;
  private backdropElement: HTMLElement | null = null;
  private swipe: DrawerSwipeState | null = null;
  private pendingReason: DrawerReason | null = null;
  private changeAnnounced = false;
  private swipeDismiss = false;
  private lifecycleVersion = 0;
  private startFrame: number | null = null;
  private resizeWindow: Window | null = null;
  private actionsObserver: MutationObserver | null = null;
  private observedActions: HTMLElement | null = null;
  private headingId = "";
  private descriptionId = "";

  // A Pane in the default slot: the Drawer draws no head of its own and names
  // itself by the Pane's heading.
  private pane(): (HTMLElement & { headingId?: string; updateComplete?: Promise<unknown> }) | null {
    const pane = this.authoredSlot().find((node) => node instanceof HTMLElement && node.localName === "n-pane");
    return (pane as HTMLElement & { headingId?: string }) ?? null;
  }

  private accessibleHeadingId(): string | undefined {
    const paneHeadingId = this.pane()?.headingId;
    if (paneHeadingId) return paneHeadingId;
    if (this.heading) return this.headingId;
    return undefined;
  }

  // The Pane assigns its heading id after its own render, so the dialog's name
  // settles once that render has completed.
  private syncPaneLabel(): void {
    const pane = this.pane();
    if (!pane) return;
    const apply = (): void => {
      const popup = this.popupElement;
      const id = pane.headingId;
      if (!popup || !id || popup.getAttribute("aria-labelledby") === id) return;
      popup.setAttribute("aria-labelledby", id);
    };
    if (pane.updateComplete) void pane.updateComplete.then(apply);
    else apply();
  }

  // The open property is set inside the tap that asks for the drawer, and
  // this runs right then; the render, the portal and the initial focus come a
  // frame or more later. A drawer whose first focus is a text field holds the
  // phone keyboard from here (holdKeyboard).
  override requestUpdate(...args: Parameters<NanaosElement["requestUpdate"]>): void {
    super.requestUpdate(...args);
    const [name, oldValue] = args;
    if (name === "open" && this.open && oldValue === false) this.holdKeyboardForEntry();
  }

  private holdKeyboardForEntry(): void {
    this.releaseKeyboardHold();
    const purpose = firstFocusInSource(this.host, (element) => element.classList.contains("drawer-close"));
    if (isKeyboardEntry(purpose)) this.keyboardHold = holdKeyboard(purpose);
  }

  private releaseKeyboardHold(): void {
    this.keyboardHold?.release();
    this.keyboardHold = null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      const random = Math.random().toString(36).slice(2, 8);
      this.headingId = `drawer-${random}-heading`;
      this.descriptionId = `drawer-${random}-desc`;
      this.observePlace();
      // An opening reads its place first, so a Drawer whose place is not
      // rendered never draws open.
      if (this.open && this.place) this.placeRendered = this.place.rendered();
      this.adoptOpenMarkup();
      if (!this.shown()) this.releaseKeyboardHold();
      return;
    }
    if (this.open && this.place && changed.has("open")) this.placeRendered = this.place.rendered();
    if (!this.shown()) this.releaseKeyboardHold();
    if (changed.has("open")) this.onOpenChange(this.open, changed.get("open") as boolean);
    // placeRendered is private, so it is read through the plain map.
    else if ((changed as Map<PropertyKey, unknown>).has("placeRendered") && this.open) this.holdBackOrShow(this.placeRendered);
    if (changed.has("snapPoint") || changed.has("snapPoints") || changed.has("snapPointValues")) this.onSnapConfigurationChange();
    if (changed.has("side")) this.onSideChange();
    if (changed.has("nonModal") || changed.has("disablePointerDismissal")) this.onInteractionBoundaryChange();
  }

  // The open markup a server wrote: the Drawer's own class markup inside the
  // host, drawn by the stylesheet before the script. On the first render its
  // body's nodes and its actions become the authored slots, moved in place,
  // and the markup leaves in the same task, so nothing is drawn twice. The
  // heading, the description, the close and every axis come from the host's
  // props, as for any Drawer.
  private adoptedOpenMarkup = false;

  private adoptOpenMarkup(): void {
    const root = Array.from(this.host.children).find((element) => element.classList.contains("drawer-viewport"));
    if (!root) return;
    const content = root.querySelector(":scope > .drawer-popup > .drawer-content");
    const nodes: Node[] = [];
    if (content) {
      nodes.push(...Array.from(content.querySelector(":scope > .drawer-body")?.childNodes ?? []));
      for (const action of Array.from(content.querySelector(":scope > .drawer-actions")?.children ?? [])) {
        if (!action.hasAttribute("slot")) action.setAttribute("slot", "actions");
        nodes.push(action);
      }
    }
    root.before(...nodes);
    root.remove();
    this.adoptedOpenMarkup = true;
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    if (!this.shown()) return;
    if (this.adoptedOpenMarkup) this.openInPlace();
    else this.beginOpen();
  }

  // Whether the place that holds the Drawer (where its host sits; only the
  // viewport portals) is rendered. An open Drawer shows only while it is;
  // open keeps its value meanwhile.
  @state() private placeRendered = true;
  private place: PortalPlace | null = null;

  private shown(): boolean {
    return this.open && this.placeRendered;
  }

  // The host is display: contents, so a sentinel inside it is rendered
  // exactly where the host is.
  private observePlace(): void {
    if (this.place) return;
    this.place = observePortalPlace(this.host, this.host.firstChild, (rendered) => {
      this.placeRendered = rendered;
    });
  }

  private releasePlace(): void {
    this.place?.release();
    this.place = null;
  }

  // open stays true: the place became rendered (the Drawer opens as it would
  // from the property) or stopped being rendered (it is held back).
  private holdBackOrShow(show: boolean): void {
    if (show) this.beginOpen();
    else this.holdBack();
  }

  // Held back: the sheet leaves at once, with no exit motion and no
  // drawer-change, and gives back focus, the trap, the scroll lock, its
  // listeners and the portal; the viewport returns to the host.
  private holdBack(): void {
    this.releaseBackDismiss();
    this.lifecycleVersion += 1;
    this.cancelStartFrame();
    this.startingStyle = false;
    this.endingStyle = false;
    this.swipeDismiss = false;
    this.resetSwipe();
    this.deactivate();
    this.portalHandle?.release();
    this.portalHandle = null;
  }

  // An open Drawer adopted from a server's open markup is on screen already:
  // it portals and takes the focus, the trap, the scroll lock and its
  // dismissals at once, without the entry from its edge.
  private openInPlace(): void {
    if (this.dismissOnBack && !this.backDismissHandle) {
      this.backDismissHandle = installBackDismiss(this.host, () => {
        this.backDismissHandle = null;
        this.closeDrawer("back");
      });
    }
    this.lifecycleVersion += 1;
    this.cancelStartFrame();
    this.ensurePortal();
    this.applySnapPoint();
    this.activate();
  }

  // A Drawer holding a Pane places its close in the Pane's close region, on
  // any viewport, instead of drawing a head of its own.
  private paneClose: HTMLButtonElement | null = null;

  private syncPaneClose(): void {
    const pane = this.pane();
    if (!pane || !this.showClose) {
      this.paneClose?.remove();
      return;
    }
    if (!this.paneClose) {
      const button = this.host.ownerDocument.createElement("button");
      button.className = "drawer-close";
      button.type = "button";
      button.setAttribute("slot", "close");
      button.setAttribute("data-drawer-close", "");
      button.innerHTML = '<span class="icon" aria-hidden="true">close</span>';
      this.paneClose = button;
    }
    this.paneClose.setAttribute("aria-label", this.closeLabel);
    if (this.paneClose.closest("n-pane") !== pane) {
      const slots = String(pane.getAttribute("slots") ?? "").trim();
      if (slots && !slots.split(/[\s,]+/).includes("close")) pane.setAttribute("slots", `${slots} close`);
      pane.appendChild(this.paneClose);
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncEmptyActions();
    this.syncPaneLabel();
    this.syncPaneClose();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A reconnected host keeps its rendered footer but lost its observer.
    if (!this.observedActions && querySelectorThroughPortals(this.host, ".drawer-actions")) this.syncEmptyActions();
    // And its place's sentinel.
    if (this.hasUpdated) this.observePlace();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // A connected drawer can be reparented by a consumer without actually
    // being removed. Keep its active overlay handles across that move.
    if (this.host.isConnected) return;
    // The close placed in a Pane's close region leaves with the Drawer,
    // so a Pane handed back to a desktop panel carries no stale close.
    this.paneClose?.remove();
    this.releaseBackDismiss();
    this.lifecycleVersion += 1;
    this.cancelStartFrame();
    this.resetSwipe();
    this.deactivate();
    this.releaseActionsObserver();
    this.portalHandle?.release();
    this.portalHandle = null;
    this.releasePlace();
  }

  // Stable ref callbacks: Lit calls them again only when the element changes.
  private viewportRef = (element?: Element): void => {
    if (element) this.viewportElement = element as HTMLElement;
  };

  private backdropRef = (element?: Element): void => {
    if (element) this.backdropElement = element as HTMLElement;
  };

  private popupRef = (element?: Element): void => {
    if (element) this.popupElement = element as HTMLElement;
  };

  // The footer collapses through [data-empty]. :empty alone misses
  // formatted whitespace and actions whose buttons are all hidden. While the
  // drawer is open its footer sits in the viewport portaled to <body>.
  private syncEmptyActions(): void {
    const actions = querySelectorThroughPortals<HTMLElement>(this.host, ".drawer-actions");
    if (actions !== this.observedActions) {
      this.releaseActionsObserver();
      this.observedActions = actions;
      const win = this.host.ownerDocument.defaultView;
      if (win && actions) {
        const observer = new win.MutationObserver(() => this.markEmptyActions());
        observer.observe(actions, ACTIONS_OBSERVER_OPTIONS);
        this.actionsObserver = observer;
      }
    }
    this.markEmptyActions();
  }

  private markEmptyActions(): void {
    const actions = this.observedActions;
    if (!actions) return;
    const empty = !hasVisibleRegionContent(actions);
    if (actions.hasAttribute("data-empty") !== empty) actions.toggleAttribute("data-empty", empty);
  }

  private releaseActionsObserver(): void {
    this.actionsObserver?.disconnect();
    this.actionsObserver = null;
    this.observedActions = null;
  }

  onOpenChange(next: boolean, prev: boolean): void {
    if (next === prev) return;
    const reason = this.pendingReason ?? "imperative";
    this.pendingReason = null;
    // closeDrawer already announced a person's dismissal, before it closed.
    if (this.changeAnnounced) this.changeAnnounced = false;
    else this.emit<DrawerChangeDetail>("drawer-change", { open: next, reason });
    // While its place is not rendered the Drawer is held back: open
    // changes and drawer-change fires, but the sheet neither opens nor plays
    // an exit; one that was showing leaves at once.
    if (!this.placeRendered) {
      if (!next) this.holdBack();
      return;
    }
    if (next) this.beginOpen();
    else this.beginClose();
  }

  onSnapConfigurationChange(): void {
    this.queueSnapPointSync();
  }

  onSideChange(): void {
    this.resetSwipe();
    this.queueSnapPointSync();
  }

  onInteractionBoundaryChange(): void {
    if (!this.shown()) return;
    this.deactivate();
    this.activate();
  }

  private normalizedSize(): DrawerSize {
    return (DRAWER_SIZES.includes(this.size) ? this.size : "400") as DrawerSize;
  }

  private normalizedSide(): DrawerSide {
    return (DRAWER_SIDES.includes(this.side) ? this.side : "bottom") as DrawerSide;
  }

  private isModal(): boolean {
    return !this.nonModal;
  }

  private swipeAxis(): "x" | "y" {
    const side = this.normalizedSide();
    return side === "left" || side === "right" ? "x" : "y";
  }

  private isVertical(): boolean {
    return this.swipeAxis() === "y";
  }

  private ownerWindow(): Window | null {
    return this.host.ownerDocument.defaultView;
  }

  private cancelStartFrame(): void {
    if (this.startFrame === null) return;
    this.ownerWindow()?.cancelAnimationFrame(this.startFrame);
    this.startFrame = null;
  }

  private beginOpen(): void {
    const win = this.ownerWindow();
    if (!win) return;
    // Inside the tap that opens the drawer, so Back never skips the entry.
    if (this.dismissOnBack && !this.backDismissHandle) {
      this.backDismissHandle = installBackDismiss(this.host, () => {
        this.backDismissHandle = null;
        this.closeDrawer("back");
      });
    }
    const version = ++this.lifecycleVersion;
    this.cancelStartFrame();
    this.endingStyle = false;
    this.startingStyle = true;
    this.swipeDismiss = false;
    this.resetSwipe();

    this.startFrame = win.requestAnimationFrame(() => {
      this.startFrame = null;
      if (!this.shown() || version !== this.lifecycleVersion) return;
      this.ensurePortal();
      this.applySnapPoint();
      this.activate();
      this.startFrame = win.requestAnimationFrame(() => {
        this.startFrame = null;
        if (!this.shown() || version !== this.lifecycleVersion) return;
        this.startingStyle = false;
      });
    });
  }

  private beginClose(): void {
    const win = this.ownerWindow();
    this.releaseBackDismiss();
    const version = ++this.lifecycleVersion;
    this.cancelStartFrame();
    this.startingStyle = false;
    this.endingStyle = true;
    if (!this.swipeDismiss) this.resetSwipe();

    if (!win) {
      this.finishClose(version);
      return;
    }

    win.requestAnimationFrame(() => {
      void this.waitForExit(version);
    });
  }

  private async waitForExit(version: number): Promise<void> {
    const transitions: Promise<void>[] = [];
    if (this.popupElement) transitions.push(applyExitPresence(this.popupElement));
    if (this.isModal() && this.backdropElement) transitions.push(applyExitPresence(this.backdropElement));
    await Promise.all(transitions);
    this.finishClose(version);
  }

  private finishClose(version: number): void {
    if (this.open || version !== this.lifecycleVersion) return;
    this.deactivate();
    this.portalHandle?.release();
    this.portalHandle = null;
    this.endingStyle = false;
    this.swipeDismiss = false;
    this.resetSwipe();
  }

  private ensurePortal(): void {
    if (this.portalHandle || !this.viewportElement) return;
    const body = this.host.ownerDocument.body;
    if (!body || this.viewportElement.parentNode === body) return;
    // The viewport leaves the host's subtree, so the host's width token (a
    // runtime API an app shell sets per instance) rides along inline.
    const sideWidth = this.host.ownerDocument.defaultView?.getComputedStyle(this.host).getPropertyValue("--drawer-side-width").trim() ?? "";
    if (sideWidth) this.viewportElement.style.setProperty("--drawer-side-width", sideWidth);
    this.portalHandle = installPortal(this.viewportElement, "body");
  }

  private activate(): void {
    const popup = this.popupElement;
    if (!popup || this.dismissHandle) return;

    // The opener, not the keyboard stand-in that holds focus meanwhile.
    this.previousFocus = this.keyboardHold?.origin ?? this.host.ownerDocument.activeElement;
    this.parentDrawer = OPEN_DRAWERS[OPEN_DRAWERS.length - 1] ?? null;
    this.parentDrawer?.popupElement?.setAttribute("data-nested-drawer-open", "");
    if (!OPEN_DRAWERS.includes(this)) OPEN_DRAWERS.push(this);

    if (this.isModal()) {
      this.scrollLockHandle = lockBodyScroll();
      this.focusTrapHandle = installFocusTrap(popup);
    }
    // A side sheet draws no edge where a phone's keyboard meets it.
    this.softKeyboardHandle = installSoftKeyboard(popup, { held: Boolean(this.keyboardHold) });

    this.dismissHandle = installDismiss(
      popup,
      (reason) => {
        if (OPEN_DRAWERS[OPEN_DRAWERS.length - 1] !== this) return;
        this.closeDrawer(reason);
      },
      {
        escapeKey: this.dismissOnEscape,
        outsidePress: this.nonModal && !this.disablePointerDismissal,
      },
    );
    // Above every overlay already open (a viewport still portaled from an
    // earlier opening stays where it was otherwise).
    if (this.viewportElement) raiseOverlay(this.viewportElement);

    const win = this.ownerWindow();
    if (win) {
      this.resizeWindow = win;
      win.addEventListener("resize", this.handleWindowResize);
      win.requestAnimationFrame(() => {
        if (!this.shown()) return;
        const focusPurpose = (): void => {
          if (!this.shown()) return;
          // The X is a dismissal, not the drawer's purpose: land on the first
          // other tabbable element and fall back to the X only when it is alone.
          const purpose = getFocusable(popup).find((element) => !element.classList.contains("drawer-close"));
          moveInitialFocus(popup, purpose ?? "first-tabbable");
          this.releaseKeyboardHold();
        };
        // A held keyboard hands over once the drawer has entered: the panel
        // starts off screen, and iOS drops the keyboard for a field focused
        // from code while it cannot be seen. The stand-in keeps it up meanwhile.
        if (this.keyboardHold) win.setTimeout(focusPurpose, getTransitionDurationMs(popup) + ENTRY_SETTLE_MS);
        else focusPurpose();
      });
    }
  }

  private deactivate(): void {
    this.releaseKeyboardHold();
    this.dismissHandle?.release();
    this.focusTrapHandle?.release();
    this.scrollLockHandle?.release();
    this.softKeyboardHandle?.release();
    this.dismissHandle = null;
    this.focusTrapHandle = null;
    this.scrollLockHandle = null;
    this.softKeyboardHandle = null;
    this.resizeWindow?.removeEventListener("resize", this.handleWindowResize);
    this.resizeWindow = null;

    const stackIndex = OPEN_DRAWERS.indexOf(this);
    if (stackIndex >= 0) OPEN_DRAWERS.splice(stackIndex, 1);
    this.parentDrawer?.popupElement?.removeAttribute("data-nested-drawer-open");
    this.parentDrawer = null;

    restoreFinalFocus(this.previousFocus, [this.host, this.viewportElement, this.popupElement]);
    this.previousFocus = null;
  }

  // Any close but Back takes the drawer's history entry off.
  private releaseBackDismiss(): void {
    this.backDismissHandle?.release();
    this.backDismissHandle = null;
  }

  // A person's dismissal asks first: drawer-change fires before the sheet
  // closes, and a product that calls preventDefault() keeps it open, to ask
  // about unsaved edits. Back cannot be refused: its history entry is gone.
  private closeDrawer(reason: DrawerReason): void {
    if (!this.open) return;
    if (reason !== "back") {
      if (!this.emit<DrawerChangeDetail>("drawer-change", { open: false, reason })) return;
      this.changeAnnounced = true;
    }
    this.pendingReason = reason;
    this.swipeDismiss = reason === "swipe";
    this.open = false;
  }

  private handleBackdrop = (event: PointerEvent): void => {
    if (this.disablePointerDismissal || !this.isModal()) return;
    if (event.target !== event.currentTarget) return;
    if (OPEN_DRAWERS[OPEN_DRAWERS.length - 1] !== this) return;
    this.closeDrawer("backdrop");
  };

  private handleClose = (): void => {
    this.closeDrawer("close-button");
  };

  private handlePopupClick = (event: MouseEvent): void => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target?.closest("[data-drawer-close]")) return;
    this.closeDrawer("authored-close");
  };

  private handleWindowResize = (): void => {
    this.applySnapPoint();
  };

  private queueSnapPointSync(): void {
    const win = this.ownerWindow();
    if (!win) return;
    win.requestAnimationFrame(() => this.applySnapPoint());
  }

  private resolvedSnapPoints(): ResolvedSnapPoint[] {
    if (!this.snapPoints || !this.isVertical()) return [];
    const win = this.ownerWindow();
    if (!win) return [];
    const rootFontSize = Number.parseFloat(win.getComputedStyle(this.host.ownerDocument.documentElement).fontSize) || 16;
    const viewportSize = win.innerHeight;
    const points: ResolvedSnapPoint[] = [];

    for (const rawValue of this.snapPointValues.split(",")) {
      const value = rawValue.trim();
      if (!value) continue;
      let pixels = Number.NaN;

      if (value.endsWith("rem")) {
        pixels = Number.parseFloat(value) * rootFontSize;
      } else if (value.endsWith("px")) {
        pixels = Number.parseFloat(value);
      } else {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) pixels = numeric <= 1 ? viewportSize * numeric : numeric;
      }

      if (!Number.isFinite(pixels) || pixels <= 0) continue;
      points.push({ value, pixels: Math.min(viewportSize, pixels) });
    }

    return points
      .sort((a, b) => a.pixels - b.pixels)
      .filter((point, index, list) => index === 0 || Math.abs(point.pixels - list[index - 1].pixels) > 1);
  }

  private applySnapPoint(): void {
    const popup = this.popupElement;
    if (!popup) return;
    const points = this.resolvedSnapPoints();
    this.hasResolvedSnapPoints = points.length > 0;

    if (points.length === 0) {
      this.snapExpanded = false;
      popup.removeAttribute("data-snap-transition");
      popup.style.removeProperty("--drawer-snap-size");
      return;
    }

    const exactIndex = points.findIndex((point) => point.value === this.snapPoint.trim());
    const index = exactIndex >= 0 ? exactIndex : 0;
    const active = points[index];
    const currentSize = popup.getBoundingClientRect().height;
    const direction: "expand" | "collapse" = active.pixels < currentSize ? "collapse" : "expand";
    this.snapTransition = direction;
    popup.setAttribute("data-snap-transition", direction);
    popup.style.setProperty("--drawer-snap-size", `${Math.round(active.pixels)}px`);
    this.snapExpanded = index === points.length - 1;
    if (this.snapPoint !== active.value) this.snapPoint = active.value;
  }

  private setSnapPoint(value: string): void {
    const changed = this.snapPoint !== value;
    this.snapPoint = value;
    this.applySnapPoint();
    if (changed) this.emit<DrawerSnapPointChangeDetail>("drawer-snap-point-change", { snapPoint: value });
  }

  private pointerCanStartSwipe(event: PointerEvent): boolean {
    if (!this.open || !this.swipeToDismiss || event.button === 2) return false;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target) return false;
    if (target.closest("[data-base-ui-swipe-ignore], [data-drawer-swipe-ignore]")) return false;
    if (target.closest("button, a, input, select, textarea, summary, [contenteditable='true']")) return false;
    if (event.pointerType === "mouse" && !target.closest(".drawer-swipe-handle, .drawer-header")) return false;

    if (!this.isVertical()) return true;
    const scroller = this.verticalScrollerOf(target);
    if (!scroller) return true;
    if (this.normalizedSide() === "bottom") return scroller.scrollTop <= 0;
    return scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight;
  }

  // The nearest box under the pointer that scrolls on the block axis, the body
  // or a list inside it: it scrolls first, and the sheet follows the finger
  // only once it rests at the edge the drawer is dismissed toward.
  private verticalScrollerOf(target: HTMLElement): HTMLElement | null {
    const popup = this.popupElement;
    const win = this.ownerWindow();
    for (let node: HTMLElement | null = target; node && node !== popup; node = node.parentElement) {
      if (node.scrollHeight <= node.clientHeight) continue;
      const overflow = win?.getComputedStyle(node).overflowY;
      if (overflow === "auto" || overflow === "scroll") return node;
    }
    return null;
  }

  private handlePointerDown = (event: PointerEvent): void => {
    if (!this.pointerCanStartSwipe(event)) return;
    const popup = this.popupElement;
    if (!popup) return;
    popup.setPointerCapture?.(event.pointerId);
    popup.setAttribute("data-swiping", "");
    this.backdropElement?.setAttribute("data-swiping", "");
    this.swipe = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: Date.now(),
      axisLocked: false,
      mainDelta: 0,
      startSnapSize: this.hasResolvedSnapPoints && this.isVertical()
        ? popup.getBoundingClientRect().height
        : null,
    };
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const swipe = this.swipe;
    const popup = this.popupElement;
    if (!swipe || !popup || swipe.pointerId !== event.pointerId) return;

    const selection = this.host.ownerDocument.getSelection();
    if (selection?.toString()) {
      this.resetSwipe();
      return;
    }

    const deltaX = event.clientX - swipe.startX;
    const deltaY = event.clientY - swipe.startY;
    const mainRaw = this.swipeAxis() === "x" ? deltaX : deltaY;
    const crossRaw = this.swipeAxis() === "x" ? deltaY : deltaX;
    const side = this.normalizedSide();
    const directionSign = side === "left" || side === "top" ? -1 : 1;
    const mainDelta = mainRaw * directionSign;

    if (!swipe.axisLocked) {
      if (Math.abs(mainRaw) < SWIPE_AXIS_LOCK_PX && Math.abs(crossRaw) < SWIPE_AXIS_LOCK_PX) return;
      if (Math.abs(crossRaw) > Math.abs(mainRaw)) {
        this.resetSwipe();
        return;
      }
      swipe.axisLocked = true;
    }

    event.preventDefault();
    swipe.mainDelta = mainDelta;

    if (swipe.startSnapSize !== null) {
      const points = this.resolvedSnapPoints();
      const maxSize = points[points.length - 1]?.pixels ?? swipe.startSnapSize;
      const nextSize = Math.min(maxSize, Math.max(0, swipe.startSnapSize - mainDelta));
      popup.style.setProperty("--drawer-snap-size", `${Math.round(nextSize)}px`);

      const progress = swipe.startSnapSize > 0
        ? Math.min(1, Math.max(0, mainDelta / swipe.startSnapSize))
        : 0;
      if (this.backdropElement) this.backdropElement.style.opacity = String(1 - progress);
      return;
    }

    const allowsExpansion = this.hasResolvedSnapPoints;
    const resisted = mainDelta < 0 && !allowsExpansion ? mainDelta * 0.16 : mainDelta;
    const offset = resisted * directionSign;
    // Write the transform on the popup itself. Driving it through an inherited
    // custom property would recalculate style for every descendant on each
    // pointer frame, so a long drawer would drag slower the more it holds.
    popup.style.transform = this.swipeAxis() === "x"
      ? `translateX(${Math.round(offset)}px)`
      : `translateY(${Math.round(offset)}px)`;

    const rect = popup.getBoundingClientRect();
    const size = this.swipeAxis() === "x" ? rect.width : rect.height;
    const progress = size > 0 ? Math.min(1, Math.max(0, mainDelta / size)) : 0;
    if (this.backdropElement) this.backdropElement.style.opacity = String(1 - progress);
  };

  private handlePointerEnd = (event: PointerEvent): void => {
    const swipe = this.swipe;
    const popup = this.popupElement;
    if (!swipe || !popup || swipe.pointerId !== event.pointerId) return;
    const cancelled = event.type === "pointercancel";
    const rect = popup.getBoundingClientRect();
    const size = this.swipeAxis() === "x" ? rect.width : rect.height;
    const elapsed = Math.max(1, Date.now() - swipe.startedAt);
    const velocity = swipe.mainDelta / elapsed;
    const points = this.resolvedSnapPoints();
    const snapGesture = points.length > 0 && swipe.startSnapSize !== null;
    const gestureSize = swipe.startSnapSize ?? size;

    if (snapGesture) {
      const targetSnapPoint = !cancelled
        ? this.chooseSnapPoint(swipe.mainDelta, velocity, gestureSize)
        : null;
      if (targetSnapPoint) {
        this.settleSnapPoint(targetSnapPoint);
        return;
      }
    }

    const shouldDismiss =
      !cancelled &&
      swipe.mainDelta > 0 &&
      (swipe.mainDelta >= gestureSize * SWIPE_DISMISS_RATIO || velocity >= SWIPE_DISMISS_VELOCITY);

    if (shouldDismiss) {
      popup.releasePointerCapture?.(swipe.pointerId);
      popup.removeAttribute("data-swiping");
      // The exit transition starts from the swiped position and the authored
      // ending style owns the destination.
      popup.style.removeProperty("transform");
      this.backdropElement?.removeAttribute("data-swiping");
      this.backdropElement?.style.removeProperty("opacity");
      this.swipe = null;
      this.closeDrawer("swipe");
      return;
    }

    if (snapGesture) {
      const current = points.find((point) => point.value === this.snapPoint) ?? points[0];
      this.settleSnapPoint(current.value);
      return;
    }

    this.resetSwipe();
  };

  private chooseSnapPoint(mainDelta: number, velocity: number, size: number): string | null {
    const points = this.resolvedSnapPoints();
    if (points.length === 0) return null;
    const currentIndex = Math.max(0, points.findIndex((point) => point.value === this.snapPoint));
    const threshold = size * SWIPE_SNAP_RATIO;
    const towardDismiss = mainDelta >= threshold || velocity >= SWIPE_DISMISS_VELOCITY;
    const towardExpand = mainDelta <= -threshold || velocity <= -SWIPE_DISMISS_VELOCITY;

    if (towardDismiss && currentIndex > 0) {
      return points[currentIndex - 1].value;
    }
    if (towardExpand && currentIndex < points.length - 1) {
      return points[currentIndex + 1].value;
    }
    return null;
  }

  private settleSnapPoint(value: string): void {
    const popup = this.popupElement;
    const swipe = this.swipe;
    const win = this.ownerWindow();
    if (!popup || !swipe || !win) {
      this.setSnapPoint(value);
      this.resetSwipe();
      return;
    }

    const target = this.resolvedSnapPoints().find((point) => point.value === value);
    const currentSize = popup.getBoundingClientRect().height;
    const direction: "expand" | "collapse" = target && target.pixels < currentSize
      ? "collapse"
      : "expand";

    popup.releasePointerCapture?.(swipe.pointerId);
    popup.removeAttribute("data-swiping");
    popup.setAttribute("data-snap-transition", direction);
    this.backdropElement?.removeAttribute("data-swiping");
    this.backdropElement?.style.removeProperty("opacity");
    this.swipe = null;
    this.snapTransition = direction;

    win.requestAnimationFrame(() => {
      if (!this.open) return;
      this.setSnapPoint(value);
    });
  }

  private resetSwipe(): void {
    const popup = this.popupElement;
    if (popup && this.swipe) popup.releasePointerCapture?.(this.swipe.pointerId);
    popup?.removeAttribute("data-swiping");
    popup?.style.removeProperty("transform");
    popup?.style.removeProperty("--drawer-swipe-offset");
    this.backdropElement?.removeAttribute("data-swiping");
    this.backdropElement?.style.removeProperty("opacity");
    this.swipe = null;
  }

  render() {
    const isOpen = this.shown();
    const isClosed = !isOpen;
    const modal = this.isModal();
    const modalAttr = modal ? "" : undefined;
    const nonModalAttr = this.nonModal ? "" : undefined;
    const openAttr = isOpen ? "" : undefined;
    const closedAttr = isClosed ? "" : undefined;
    const startingAttr = this.startingStyle ? "" : undefined;
    const endingAttr = this.endingStyle ? "" : undefined;
    const side = this.normalizedSide();
    const swipeAxis = this.swipeAxis();
    const containerStyle: { "data-container-surface": string; "data-surface"?: string } = containerStyleAttributes(CONTAINER_STYLE_PLAIN_VALUES, this.surface);

    const swipeHandle = this.swipeHandle || this.snapPoints
      ? html`<div class="drawer-swipe-handle" aria-hidden="true"></div>`
      : nothing;
    // Title and description form the spacious overlay head, as Dialog. A
    // hidden heading stays in the accessibility tree and keeps naming the
    // popup (show-heading="false").
    const titleClass = this.showHeading ? "drawer-title" : "drawer-title drawer-title--visually-hidden";
    const heading = overlayHead({
      address: "g14/title:16/body:14:dim1",
      heading: this.heading,
      description: this.description,
      elements: "heading",
      headingId: this.headingId,
      descriptionId: this.descriptionId,
      className: { head: "drawer-heading", title: titleClass, description: "drawer-description" },
    });
    const closeButton = this.showClose
      ? html`<button class="drawer-close" type="button" aria-label=${this.closeLabel} @click=${this.handleClose}><span class="icon" aria-hidden="true">close</span></button>`
      : nothing;
    // A Drawer holding a Pane draws no head of its own: the Pane's header is
    // the head, its close region holds the close, and the dialog is named by
    // the Pane's heading. The regions render only when they have content,
    // so an empty head or footer adds no gap. A head left with only the hidden
    // title is that title alone, out of flow, so the content starts on the inset.
    const visibleHead = (Boolean(this.heading) && this.showHeading) || Boolean(this.description) || this.showClose;
    const hasHead = !this.pane() && visibleHead;
    const hiddenTitle = !this.pane() && this.heading && !visibleHead
      ? html`<h2 class=${titleClass} id=${this.headingId}>${this.heading}</h2>`
      : nothing;
    const hasActions = hasOverlayRegionContent(this.authoredSlot("actions"));
    const content = html`<div class="drawer-content" data-pane=${ifDefined(this.pane() ? "" : undefined)}>${hasHead ? html`<header class="drawer-header">${heading}${closeButton}</header>` : hiddenTitle}<div class="drawer-body">${this.slotted()}</div>${hasActions ? html`<footer class="drawer-actions">${this.slotted("actions")}</footer>` : nothing}</div>`;

    const backdrop = html`<div class="drawer-backdrop" data-open=${ifDefined(isOpen && modal ? "" : undefined)} data-closed=${ifDefined(closedAttr)} data-starting-style=${ifDefined(startingAttr)} data-ending-style=${ifDefined(endingAttr)} aria-hidden="true" @pointerdown=${this.handleBackdrop} ${ref(this.backdropRef)}></div>`;

    const popup = html`<div class="drawer-popup" data-container-surface=${containerStyle["data-container-surface"]} data-surface=${ifDefined(containerStyle["data-surface"])} role="dialog" tabindex="-1" aria-modal=${ifDefined(modal ? "true" : undefined)} aria-labelledby=${ifDefined(this.accessibleHeadingId())} aria-describedby=${ifDefined(this.pane() ? undefined : this.description ? this.descriptionId : undefined)} data-open=${ifDefined(openAttr)} data-closed=${ifDefined(closedAttr)} data-starting-style=${ifDefined(startingAttr)} data-ending-style=${ifDefined(endingAttr)} data-modal=${ifDefined(modalAttr)} data-non-modal=${ifDefined(nonModalAttr)} data-swipe-axis=${swipeAxis} data-swipe-direction=${side} data-floating=${ifDefined(this.floating ? "" : undefined)} data-size=${this.normalizedSize()} data-swipe-dismiss=${ifDefined(this.swipeDismiss ? "" : undefined)} data-snap-points=${ifDefined(this.hasResolvedSnapPoints ? "" : undefined)} data-snap-transition=${ifDefined(this.hasResolvedSnapPoints ? this.snapTransition : undefined)} data-expanded=${ifDefined(this.snapExpanded ? "" : undefined)} @click=${this.handlePopupClick} @pointerdown=${this.handlePointerDown} @pointermove=${this.handlePointerMove} @pointerup=${this.handlePointerEnd} @pointercancel=${this.handlePointerEnd} ${ref(this.popupRef)}>${swipeHandle}${content}</div>`;

    // The viewport is portaled out of the host, so a region the author set on
    // the host rides along: omitted participants read it and the head titles
    // itself for it.
    const sizeContext = this.host.getAttribute("data-size-context") ?? undefined;
    return html`<div class="drawer-viewport" data-size-context=${ifDefined(sizeContext)} data-open=${ifDefined(openAttr)} data-closed=${ifDefined(closedAttr)} data-starting-style=${ifDefined(startingAttr)} data-ending-style=${ifDefined(endingAttr)} data-modal=${ifDefined(modalAttr)} data-non-modal=${ifDefined(nonModalAttr)} ${ref(this.viewportRef)}>${backdrop}${popup}</div>`;
  }
}
