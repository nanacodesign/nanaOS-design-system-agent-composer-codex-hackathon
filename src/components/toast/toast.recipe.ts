import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { repeat } from "lit/directives/repeat.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { installPortal, PortalHandle } from "../../capabilities/overlay/portal";
import { observeReducedMotion, prefersReducedMotion } from "../../capabilities/motion/reduced-motion";
import { getTransitionDurationMs, getAnimationDurationMs } from "../../capabilities/motion/presence-style";
import {
  toast,
  toastState,
  ToastApi as StoreToastApi,
  ToastButtonConfig as StoreToastButtonConfig,
  ToastMessageTone as StoreToastMessageTone,
  ToastPosition as StoreToastPosition,
  ToastPromiseOptions as StoreToastPromiseOptions,
  ToastId as StoreToastId,
  ToastOptions as StoreToastOptions,
  ToastRecord as StoreToastRecord,
  ToastType as StoreToastType,
} from "./toast.store";

// Inline aliases keep the public type names next to the element class.
export type ToastApi = StoreToastApi;
export type ToastButtonConfig = StoreToastButtonConfig;
export type ToastMessageTone = StoreToastMessageTone;
export type ToastPosition = StoreToastPosition;
export type ToastPromiseOptions<Value> = StoreToastPromiseOptions<Value>;
export type ToastId = StoreToastId;
export type ToastOptions = StoreToastOptions;
export type ToastRecord = StoreToastRecord;
export type ToastType = StoreToastType;

export type ToastShowOptions = ToastOptions & {
  heading?: string;
  messageTone?: ToastType;
};

const TOAST_POSITIONS = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
  "center",
  "right-center",
  "left-center",
] as const;

function getCoordinates(position: ToastPosition): { y: string; x: string } {
  if (position === "center") {
    return { y: "center", x: "center" };
  }
  if (position === "right-center") {
    return { y: "center", x: "right" };
  }
  if (position === "left-center") {
    return { y: "center", x: "left" };
  }
  const [y, x] = position.split("-");
  return { y, x };
}


// Behavioral constants follow sonner v2 (Emil Kowalski, MIT).
// STACK_GAP_PX mirrors the var(--spacing-14) collapsed peek in _toast.scss;
// JS needs the numeric value for the expanded offset math.
const STACK_GAP_PX = 14;
const SWIPE_DISMISS_PX = 45;
const SWIPE_DISMISS_VELOCITY = 0.11;

let toastInstanceCounter = 0;

type SwipeAxis = "x" | "y";

type SwipeState = {
  id: ToastId;
  pointerId: number;
  startX: number;
  startY: number;
  startedAt: number;
  axis: SwipeAxis | null;
  amountX: number;
  amountY: number;
};

type TimerState = {
  remaining: number;
  startedAt: number;
  handle: number | null;
  duration: number;
};

const toastRecipe = defineRecipe({
  name: "Toast",
  slug: "toast",
  reconciliation: {
    signals: ["toast", "snackbar", "notification", "flash-message"],
  },
  tag: "n-toast",
  description: "Stacked toast viewport with an imperative toast() API, hover-expand, timers, and swipe-to-dismiss.",
  version: "1.0.0",
  source: "src/components/toast/toast.recipe.ts",
  summary:
    "Stacked notifications with timed dismissal, gestures, promise states, and viewport positioning.",
  props: [
    {
      name: "position",
      type: [
        "top-left",
        "top-center",
        "top-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
        "center",
        "right-center",
        "left-center",
      ],
      default: "bottom-right",
      description: "Viewport corner or edge that anchors the stack.",
    },
    { name: "expand", type: "boolean", default: false, description: "Render the stack expanded by default." },
    { name: "visibleToasts", type: "string", default: "3", description: "Maximum number of visible toasts." },
    { name: "closeButton", type: "boolean", default: false, description: "Show a close button on every toast." },
    { name: "richColors", type: "boolean", default: false, description: "Tint toned toasts with status container surfaces." },
    { name: "duration", type: "string", default: "4000", description: "Default auto-dismiss delay in milliseconds." },
    { name: "name", type: "string", default: "", description: "Routes toast(..., { target }) calls to this stack." },
    { name: "portal", type: "boolean", default: true, description: "Relocate the stack to document.body to escape ancestor stacking contexts." },
    { name: "containerLabel", type: "string", default: "Notifications", description: "Accessible label for the live region." },
    { name: "hotkey", type: "string", default: "altKey+KeyT", description: "Keyboard chord that expands and focuses the stack." },
    { name: "closeLabel", type: "string", default: "Close", description: "Accessible label for toast close buttons." },
  ],
  variants: {
    position: [
      "top-left",
      "top-center",
      "top-right",
      "bottom-left",
      "bottom-center",
      "bottom-right",
      "center",
      "right-center",
      "left-center",
    ],
  },
  defaults: {
    position: "bottom-right",
  },
  slots: [],
  tokens: {},
  states: ["default", "expanded", "starting", "ending", "swiping", "focus-visible"],
  capabilities: {
    interaction: {
      nativeControl: "button",
      roles: ["region"],
      keyboard: ["Alt+T", "Escape", "Tab", "Enter", "Space"],
      stateSync: ["data-expanded", "data-front", "data-visible", "data-position-y", "data-position-x"],
    },
    motion: {
      enter: { hook: "presence-attr", semantic: "enter-300" },
      exit: { hook: "presence-attr", semantic: "exit-200" },
      reducedMotion: "instant",
    },
    overlay: {
      modal: false,
      portal: "body",
    },
  },
  accessibility: {
    ariaRequirements: [
      "The viewport is one polite live region: aria-live='polite', aria-relevant='additions text', aria-atomic='false', labelled with the container label plus the hotkey hint.",
      "Toast items are focusable (tabindex='0') and carry no per-item live role; announcements come from the region.",
      "The hotkey (default alt+T) expands and focuses the stack; Escape collapses it without dismissing toasts.",
      "Close, action, and cancel controls are native buttons with explicit accessible labels.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
  },
  packageTypes: [
    "ToastApi",
    "ToastButtonConfig",
    "ToastMessageTone",
    "ToastPosition",
    "ToastPromiseOptions",
    "ToastShowOptions",
    "ToastId",
    "ToastOptions",
    "ToastRecord",
    "ToastType",
  ],
  constraints: [
    "Inspired by Sonner by Emil Kowalski (MIT, Copyright (c) 2023 Emil Kowalski); reimplemented from scratch on nanaOS tokens.",
    "The stack is data-driven: spawn toasts through the imperative toast() module API or the element's show()/promiseToast() methods; never author .toast-viewport markup by hand.",
    "Auto-dismiss timers pause while the stack is hovered or focused-by-hotkey, while a toast is being swiped, and while the document is hidden.",
    "Swipe-to-dismiss tracks the pointer along the axis allowed by the stack position; releases below 45px and 0.11px/ms snap back.",
    "Toast items reuse the Toast component's class anatomy; per-item stacking offsets are JS-driven runtime custom properties.",
    "Motion uses intent tokens only (--enter-300, --exit-300, --enter-150); components reference semantic tokens, never primitives.",
    "Per-toast `duration` overrides the stack default (4000ms); `0` falls back to the stack default, as in Sonner, `Infinity` keeps the toast until explicitly dismissed — persistent toasts must keep a close affordance (closeButton, action, or swipe).",
  ],
  previewCss:
    ".toast-viewport { position: static; inset: auto; display: grid; gap: var(--spacing-8); inline-size: var(--container-320); max-inline-size: var(--container-full); } .toast-viewport__item { position: static; transform: none; block-size: auto; } .toast-viewport__item .toast > * { opacity: 1; }",
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Toast",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Event created</p><p class=\"toast__description\">Monday, June 15 at 9:00.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-default').show({ heading: 'Event created', description: 'Monday, June 15 at 9:00.' })\">Show toast</n-button><n-toast id=\"demo-toast-default\"></n-toast>",
    },
    {
      id: "tones",
      title: "Message tones",
      group: "Toast API",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\" data-message-tone=\"success\"><div class=\"toast\" data-message-tone=\"success\"><span class=\"toast__icon\"><span class=\"icon\" aria-hidden=\"true\">check_circle</span></span><div class=\"toast__content\"><p class=\"toast__title\">Saved</p><p class=\"toast__description\">The component is ready.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li><li class=\"toast-viewport__item\" tabindex=\"0\" data-visible=\"\" data-message-tone=\"danger\"><div class=\"toast\" data-message-tone=\"danger\"><span class=\"toast__icon\"><span class=\"icon\" aria-hidden=\"true\">error</span></span><div class=\"toast__content\"><p class=\"toast__title\">Upload failed</p><p class=\"toast__description\">Try again after checking the file size.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li></ol>",
      webComponentHtml: "<div style=\"display:flex;flex-wrap:wrap;gap:var(--spacing-8);\"><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tones').show({ heading: 'Saved', description: 'The component is ready.', messageTone: 'success' })\">Success</n-button><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tones').show({ heading: 'Check details', messageTone: 'warning' })\">Warning</n-button><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tones').show({ heading: 'Upload failed', messageTone: 'danger' })\">Danger</n-button><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tones').show({ heading: 'Heads up', messageTone: 'note' })\">Note</n-button></div><n-toast id=\"demo-toast-tones\"></n-toast>",
    },
    {
      id: "action",
      title: "Action and cancel",
      group: "Toast API",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Moved</p><p class=\"toast__description\">The component was moved to Drafts.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button><div class=\"toast__buttons\"><button class=\"toast__cancel\" type=\"button\">Dismiss</button><button class=\"toast__action\" type=\"button\">Undo</button></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-action').show({ heading: 'Moved', description: 'The component was moved to Drafts.', action: { label: 'Undo' }, cancel: { label: 'Dismiss' } })\">Show action toast</n-button><n-toast id=\"demo-toast-action\"></n-toast>",
    },
    {
      id: "promise",
      title: "Promise",
      group: "Toast API",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-type=\"loading\"><span class=\"toast__icon\"><span class=\"spinner\" data-size=\"16\" aria-hidden=\"true\"><span class=\"spinner__icon\"></span></span></span><div class=\"toast__content\"><p class=\"toast__title\">Saving changes…</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-promise').promiseToast(new Promise(function (resolve) { setTimeout(resolve, 1600); }), { loading: 'Saving changes…', success: 'Changes saved', error: 'Could not save' })\">Save with promise</n-button><n-toast id=\"demo-toast-promise\"></n-toast>",
    },
    {
      id: "close-button",
      title: "Close button",
      group: "Options",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Scheduled</p><p class=\"toast__description\">Your job will run in the background.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-close').show({ heading: 'Scheduled', description: 'Your job will run in the background.' })\">Show toast</n-button><n-toast id=\"demo-toast-close\" close-button></n-toast>",
    },
    {
      id: "rich-colors",
      title: "Rich colors",
      group: "Options",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\" data-message-tone=\"success\"><div class=\"toast\" data-message-tone=\"success\" data-rich-colors=\"\"><span class=\"toast__icon\"><span class=\"icon\" aria-hidden=\"true\">check_circle</span></span><div class=\"toast__content\"><p class=\"toast__title\">Saved</p><p class=\"toast__description\">The component is ready.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-rich').show({ heading: 'Saved', description: 'The component is ready.', messageTone: 'success' })\">Show rich toast</n-button><n-toast id=\"demo-toast-rich\" rich-colors></n-toast>",
    },
    {
      id: "duration",
      title: "Custom duration",
      group: "Options",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Stays for 8 seconds</p><p class=\"toast__description\">Per-toast duration overrides the stack default.</p></div></div></li></ol>",
      webComponentHtml: "<div style=\"display:flex;flex-wrap:wrap;gap:var(--spacing-8);\"><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-duration').show({ heading: 'Gone in 1.5 seconds', duration: 1500 })\">1.5s toast</n-button><n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-duration').show({ heading: 'Stays for 8 seconds', duration: 8000 })\">8s toast</n-button></div><n-toast id=\"demo-toast-duration\"></n-toast>",
    },
    {
      id: "persistent",
      title: "Persistent",
      group: "Options",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Build finished</p><p class=\"toast__description\">Stays until you dismiss it.</p></div><button class=\"toast__close\" type=\"button\" aria-label=\"Close\"><span class=\"icon\" aria-hidden=\"true\">close</span></button></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-persistent').show({ heading: 'Build finished', description: 'Stays until you dismiss it.', duration: Infinity })\">Show persistent toast</n-button><n-toast id=\"demo-toast-persistent\" close-button></n-toast>",
    },
    {
      id: "expand",
      title: "Expanded stack",
      group: "Options",
      props: {},
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\" data-expanded=\"\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Second</p></div></div></li><li class=\"toast-viewport__item\" tabindex=\"0\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">First</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"var el = document.getElementById('demo-toast-expand'); el.show({ heading: 'First' }); el.show({ heading: 'Second' });\">Show two toasts</n-button><n-toast id=\"demo-toast-expand\" expand></n-toast>",
    },
    {
      id: "position-top-left",
      title: "Top left",
      group: "Position",
      props: { position: "top-left" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"top\" data-position-x=\"left\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Top left</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tl').show({ heading: 'Top left' })\">Show toast</n-button><n-toast id=\"demo-toast-tl\" position=\"top-left\"></n-toast>",
    },
    {
      id: "position-top-center",
      title: "Top center",
      group: "Position",
      props: { position: "top-center" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"top\" data-position-x=\"center\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Top center</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tc').show({ heading: 'Top center' })\">Show toast</n-button><n-toast id=\"demo-toast-tc\" position=\"top-center\"></n-toast>",
    },
    {
      id: "position-top-right",
      title: "Top right",
      group: "Position",
      props: { position: "top-right" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"top\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Top right</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-tr').show({ heading: 'Top right' })\">Show toast</n-button><n-toast id=\"demo-toast-tr\" position=\"top-right\"></n-toast>",
    },
    {
      id: "position-bottom-left",
      title: "Bottom left",
      group: "Position",
      props: { position: "bottom-left" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"left\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Bottom left</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-bl').show({ heading: 'Bottom left' })\">Show toast</n-button><n-toast id=\"demo-toast-bl\" position=\"bottom-left\"></n-toast>",
    },
    {
      id: "position-bottom-center",
      title: "Bottom center",
      group: "Position",
      props: { position: "bottom-center" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"center\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Bottom center</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-bc').show({ heading: 'Bottom center' })\">Show toast</n-button><n-toast id=\"demo-toast-bc\" position=\"bottom-center\"></n-toast>",
    },
    {
      id: "position-bottom-right",
      title: "Bottom right",
      group: "Position",
      props: { position: "bottom-right" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"bottom\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Bottom right</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-br').show({ heading: 'Bottom right' })\">Show toast</n-button><n-toast id=\"demo-toast-br\" position=\"bottom-right\"></n-toast>",
    },
    {
      id: "position-center",
      title: "Center",
      group: "Position",
      props: { position: "center" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"center\" data-position-x=\"center\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Center</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-c').show({ heading: 'Center' })\">Show toast</n-button><n-toast id=\"demo-toast-c\" position=\"center\"></n-toast>",
    },
    {
      id: "position-right-center",
      title: "Right center",
      group: "Position",
      props: { position: "right-center" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"center\" data-position-x=\"right\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Right center</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-rc').show({ heading: 'Right center' })\">Show toast</n-button><n-toast id=\"demo-toast-rc\" position=\"right-center\"></n-toast>",
    },
    {
      id: "position-left-center",
      title: "Left center",
      group: "Position",
      props: { position: "left-center" },
      html: "<ol class=\"toast-viewport\" data-position-y=\"center\" data-position-x=\"left\"><li class=\"toast-viewport__item\" tabindex=\"0\" data-front=\"\" data-visible=\"\"><div class=\"toast\" data-message-tone=\"note\"><div class=\"toast__content\"><p class=\"toast__title\">Left center</p></div></div></li></ol>",
      webComponentHtml: "<n-button surface=\"outlined\" onclick=\"document.getElementById('demo-toast-lc').show({ heading: 'Left center' })\">Show toast</n-button><n-toast id=\"demo-toast-lc\" position=\"left-center\"></n-toast>",
    },
  ],
});

export class NToast extends NanaosElement {
  static readonly tag = "n-toast";

  /**
   * Module-level imperative API, also importable as
   * `nanaos/web-components/toast`.
   */
  static readonly toast: ToastApi = toast;

  @property({ reflect: true }) position: ToastPosition = "bottom-right";
  @property({ type: Boolean }) expand = false;
  @property({ type: Number, attribute: "visible-toasts" }) visibleToasts = 3;
  @property({ type: Boolean, attribute: "close-button" }) closeButton = false;
  @property({ type: Boolean, attribute: "rich-colors" }) richColors = false;
  @property({ type: Number }) duration = 4000;
  @property() name = "";
  @property({ type: Boolean }) portal = true;
  @property({ attribute: "container-label" }) containerLabel = "Notifications";
  @property() hotkey = "altKey+KeyT";
  @property({ attribute: "close-label" }) closeLabel = "Close";

  @state() private toasts: ToastRecord[] = [];
  @state() private hoverExpanded = false;
  @state() private interacting = false;
  @state() private mountedIds = new Set<ToastId>();
  @state() private endingIds = new Set<ToastId>();
  @state() private swipeOutDirections = new Map<ToastId, string>();
  @state() private swipingId: ToastId | null = null;

  private autoName = "";
  private unsubscribe: (() => void) | null = null;
  private portalHandle: PortalHandle | null = null;
  private itemRefs = new Map<ToastId, HTMLLIElement>();
  private heights = new Map<ToastId, number>();
  private timers = new Map<ToastId, TimerState>();
  private dropTimers = new Map<ToastId, number>();
  private dropFrames = new Map<ToastId, number>();
  private dropPreferenceObservers = new Map<ToastId, { release(): void }>();
  private enterFrames = new Map<ToastId, number>();
  private swipe: SwipeState | null = null;
  private documentHidden = false;
  private previousFocus: HTMLElement | null = null;

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (this.hasUpdated) return;
    this.autoName = `n-toast-${++toastInstanceCounter}`;
    const seeded = toastState.getActiveToasts().filter((record) => this.matchesRoute(record));
    this.toasts = seeded;
    this.mountedIds = new Set(seeded.map((record) => record.id));
    this.unsubscribe = toastState.subscribe((event) => {
      if ("dismiss" in event && event.dismiss) {
        if (this.toasts.some((record) => record.id === event.id)) {
          this.removeToast(event.id, { notify: "dismiss" });
        }
        return;
      }
      this.upsertToast(event as ToastRecord);
    });
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.ensurePortal();
    const doc = this.host.ownerDocument;
    doc.addEventListener("keydown", this.handleDocumentKeydown);
    doc.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.host.addEventListener("focusin", this.handleFocusIn);
    this.host.addEventListener("focusout", this.handleFocusOut);
    this.documentHidden = doc.hidden;
    this.syncLayout();
    this.reconcileTimers();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncLayout();
    this.mountCustomContent();
    this.scheduleEnterPresence();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // Frameworks may synchronously move a connected toast stack between
    // containers. Preserve its subscriptions and portal handle in that case.
    if (this.host.isConnected) return;
    this.unsubscribe?.();
    this.unsubscribe = null;
    const doc = this.host.ownerDocument;
    doc.removeEventListener("keydown", this.handleDocumentKeydown);
    doc.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.host.removeEventListener("focusin", this.handleFocusIn);
    this.host.removeEventListener("focusout", this.handleFocusOut);
    for (const timer of this.timers.values()) {
      if (timer.handle !== null) window.clearTimeout(timer.handle);
    }
    this.timers.clear();
    for (const handle of this.dropTimers.values()) window.clearTimeout(handle);
    this.dropTimers.clear();
    for (const frame of this.dropFrames.values()) window.cancelAnimationFrame(frame);
    this.dropFrames.clear();
    for (const observer of this.dropPreferenceObservers.values()) observer.release();
    this.dropPreferenceObservers.clear();
    for (const frame of this.enterFrames.values()) window.cancelAnimationFrame(frame);
    this.enterFrames.clear();
    this.restorePreviousFocus();
    this.portalHandle?.release({ restore: false });
    this.portalHandle = null;
  }

  /** Spawns a toast routed to this stack instance. Returns the toast id. */
  show(options: ToastShowOptions = {}): ToastId {
    const { heading, messageTone, ...rest } = options;
    return toastState.create({
      ...rest,
      target: this.routeName(),
      title: heading ?? "",
      type: messageTone ?? "default",
    });
  }

  /** Runs toast.promise() routed to this stack instance. */
  promiseToast<Value>(promise: Promise<Value> | (() => Promise<Value>), options?: ToastPromiseOptions<Value>) {
    if (!options) return toast.promise(promise, options);
    return toast.promise(promise, { ...options, target: this.routeName() });
  }

  /** Dismisses one toast by id, or every toast held by this stack. */
  dismissToasts(id?: ToastId): void {
    if (id !== undefined) {
      toastState.dismiss(id);
      return;
    }
    for (const record of this.toasts) toastState.dismiss(record.id);
  }

  private routeName(): string {
    return this.name || this.autoName;
  }

  private matchesRoute(record: ToastRecord): boolean {
    if (record.target) {
      return record.target === this.name || record.target === this.autoName;
    }
    return this.name === "";
  }

  private upsertToast(record: ToastRecord): void {
    if (!this.matchesRoute(record)) return;
    const existing = this.toasts.find((toastRecord) => toastRecord.id === record.id);
    if (existing) {
      // Update-by-id (loading -> result transitions); revive if mid-exit.
      this.cancelRemoval(record.id);
      this.toasts = this.toasts.map((toastRecord) => (toastRecord.id === record.id ? record : toastRecord));
      const timer = this.timers.get(record.id);
      if (timer && timer.duration !== this.resolveDuration(record)) this.clearTimer(record.id);
    } else {
      this.toasts = [record, ...this.toasts];
    }
    this.reconcileTimers();
  }

  private cancelRemoval(id: ToastId): void {
    this.dropPreferenceObservers.get(id)?.release();
    this.dropPreferenceObservers.delete(id);
    const win = this.host.ownerDocument.defaultView;
    const frame = this.dropFrames.get(id);
    if (frame !== undefined) {
      win?.cancelAnimationFrame(frame);
      this.dropFrames.delete(id);
    }
    const drop = this.dropTimers.get(id);
    if (drop !== undefined) {
      win?.clearTimeout(drop);
      this.dropTimers.delete(id);
    }
    if (this.endingIds.has(id)) {
      const next = new Set(this.endingIds);
      next.delete(id);
      this.endingIds = next;
    }
    if (this.swipeOutDirections.has(id)) {
      const next = new Map(this.swipeOutDirections);
      next.delete(id);
      this.swipeOutDirections = next;
    }
  }

  private removeToast(
    id: ToastId,
    options: { notify: "dismiss" | "auto" | "none"; swipeDirection?: string },
  ): void {
    if (this.endingIds.has(id) || this.swipeOutDirections.has(id)) return;
    const record = this.toasts.find((toastRecord) => toastRecord.id === id);
    if (!record) return;
    if (options.notify === "dismiss") record.onDismiss?.(record);
    if (options.notify === "auto") record.onAutoClose?.(record);
    this.clearTimer(id);
    // Drop the height entry immediately so remaining toasts reflow while the
    // removed toast plays its exit presence (sonner behavior).
    this.heights.delete(id);
    if (options.swipeDirection) {
      this.swipeOutDirections = new Map(this.swipeOutDirections).set(id, options.swipeDirection);
    } else {
      this.endingIds = new Set(this.endingIds).add(id);
    }
    const win = this.host.ownerDocument.defaultView;
    if (!win || prefersReducedMotion(win, this.host)) {
      this.finalizeRemoval(id);
      return;
    }
    // Normal exits transition; swipe exits use keyframes. Read the ending
    // state's resolved timings after render so the shared speed policy owns
    // both. Dwell timers remain independent of this presence lifetime.
    const frame = win.requestAnimationFrame(() => {
      this.dropFrames.delete(id);
      if (!this.endingIds.has(id) && !this.swipeOutDirections.has(id)) return;
      const item = this.itemRefs.get(id);
      const delay = item ? Math.max(getTransitionDurationMs(item), getAnimationDurationMs(item)) : 0;
      if (delay === 0) this.finalizeRemoval(id);
      else this.dropTimers.set(id, win.setTimeout(() => this.finalizeRemoval(id), delay));
    });
    this.dropFrames.set(id, frame);
    this.dropPreferenceObservers.set(id, observeReducedMotion(this.host, (reduced) => {
      if (reduced) this.finalizeRemoval(id);
    }));
  }

  private finalizeRemoval(id: ToastId): void {
    const pending = this.dropTimers.get(id);
    if (pending !== undefined) this.host.ownerDocument.defaultView?.clearTimeout(pending);
    this.dropTimers.delete(id);
    toastState.markDismissed(id);
    this.toasts = this.toasts.filter((record) => record.id !== id);
    const mounted = new Set(this.mountedIds);
    mounted.delete(id);
    this.mountedIds = mounted;
    this.cancelRemoval(id);
    this.itemRefs.delete(id);
    this.heights.delete(id);
    if (this.toasts.length <= 1) this.hoverExpanded = false;
    this.reconcileTimers();
  }

  private resolveDuration(record: ToastRecord): number {
    // `duration: 0` falls back to the stack default, matching sonner.
    return record.duration || this.duration || 4000;
  }

  private timersPaused(): boolean {
    return this.isExpanded() || this.interacting || this.documentHidden;
  }

  private reconcileTimers(): void {
    const now = Date.now();
    const paused = this.timersPaused();
    const activeIds = new Set<ToastId>();
    for (const record of this.toasts) {
      if (record.type === "loading") continue;
      if (this.endingIds.has(record.id) || this.swipeOutDirections.has(record.id)) continue;
      const duration = this.resolveDuration(record);
      if (duration === Infinity) continue;
      activeIds.add(record.id);
      let timer = this.timers.get(record.id);
      if (!timer) {
        timer = { remaining: duration, startedAt: 0, handle: null, duration };
        this.timers.set(record.id, timer);
      }
      if (paused && timer.handle !== null) {
        window.clearTimeout(timer.handle);
        timer.handle = null;
        timer.remaining = Math.max(0, timer.remaining - (now - timer.startedAt));
      } else if (!paused && timer.handle === null) {
        timer.startedAt = now;
        timer.handle = window.setTimeout(() => {
          this.timers.delete(record.id);
          this.removeToast(record.id, { notify: "auto" });
        }, timer.remaining);
      }
    }
    for (const [id, timer] of this.timers) {
      if (activeIds.has(id)) continue;
      if (timer.handle !== null) window.clearTimeout(timer.handle);
      this.timers.delete(id);
    }
  }

  private clearTimer(id: ToastId): void {
    const timer = this.timers.get(id);
    if (timer?.handle !== null && timer !== undefined) window.clearTimeout(timer.handle);
    this.timers.delete(id);
  }

  private ensurePortal(): void {
    if (!this.portal) return;
    const body = this.host.ownerDocument?.body;
    if (!body || this.host.parentNode === body || this.portalHandle) return;
    this.portalHandle = installPortal(this.host, "body");
  }

  private isExpanded(): boolean {
    return (this.expand || this.hoverExpanded) && this.renderedToasts().length > 1;
  }

  private renderedToasts(): ToastRecord[] {
    return this.toasts;
  }

  private normalizedPosition(value?: ToastPosition): ToastPosition {
    const candidate = value ?? this.position;
    return (TOAST_POSITIONS as readonly string[]).includes(candidate) ? candidate : "bottom-right";
  }

  private positionsInUse(): ToastPosition[] {
    const positions = new Set<ToastPosition>([this.normalizedPosition()]);
    for (const record of this.toasts) {
      if (record.position) positions.add(this.normalizedPosition(record.position));
    }
    return [...positions];
  }

  private toastsForPosition(position: ToastPosition): ToastRecord[] {
    return this.toasts.filter((record) => this.normalizedPosition(record.position) === position);
  }

  private hotkeyLabel(): string {
    return this.hotkey.replace(/Key/g, "").replace(/Digit/g, "");
  }

  private handleDocumentKeydown = (event: KeyboardEvent): void => {
    const tokens = this.hotkey.split("+").filter(Boolean);
    const matchesHotkey =
      tokens.length > 0 &&
      tokens.every((token) => (event as unknown as Record<string, unknown>)[token] === true || event.code === token);
    if (matchesHotkey) {
      this.hoverExpanded = true;
      this.reconcileTimers();
      const list = this.host.querySelector<HTMLElement>(".toast-viewport");
      list?.focus({ preventScroll: true });
      return;
    }
    if (
      event.key === "Escape" &&
      (this.host.contains(this.host.ownerDocument.activeElement) || this.host.contains(event.target as Node))
    ) {
      this.hoverExpanded = false;
      this.reconcileTimers();
    }
  };

  private handleVisibilityChange = (): void => {
    this.documentHidden = this.host.ownerDocument.hidden;
    this.reconcileTimers();
  };

  private handleFocusIn = (event: FocusEvent): void => {
    const related = event.relatedTarget as HTMLElement | null;
    if (!this.previousFocus && related && !this.host.contains(related)) {
      this.previousFocus = related;
    }
  };

  private handleFocusOut = (event: FocusEvent): void => {
    const related = event.relatedTarget as Node | null;
    if (!related || !this.host.contains(related)) this.restorePreviousFocus();
  };

  private restorePreviousFocus(): void {
    if (this.previousFocus && typeof this.previousFocus.focus === "function") {
      this.previousFocus.focus({ preventScroll: true });
    }
    this.previousFocus = null;
  }

  private handleListMouseEnter = (): void => {
    this.hoverExpanded = true;
    this.reconcileTimers();
  };

  private handleListMouseMove = (): void => {
    if (!this.hoverExpanded) {
      this.hoverExpanded = true;
      this.reconcileTimers();
    }
  };

  private handleListMouseLeave = (): void => {
    if (!this.interacting) {
      this.hoverExpanded = false;
      this.reconcileTimers();
    }
  };

  private swipeDirectionsFor(position: ToastPosition): string[] {
    const { y, x } = getCoordinates(position);
    const directions = [y === "top" ? "up" : "down"];
    if (x === "left") directions.push("left");
    if (x === "right") directions.push("right");
    return directions;
  }

  private handleItemPointerDown(event: PointerEvent, record: ToastRecord): void {
    if (event.button === 2) return;
    if ((event.target as HTMLElement).closest("button")) return;
    if (record.dismissible === false || record.type === "loading") return;
    const item = event.currentTarget as HTMLLIElement;
    item.setPointerCapture(event.pointerId);
    this.swipe = {
      id: record.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: Date.now(),
      axis: null,
      amountX: 0,
      amountY: 0,
    };
    this.swipingId = record.id;
    this.interacting = true;
    this.reconcileTimers();
  }

  private handleItemPointerMove(event: PointerEvent, record: ToastRecord): void {
    const swipe = this.swipe;
    if (!swipe || swipe.id !== record.id || swipe.pointerId !== event.pointerId) return;
    const selection = this.host.ownerDocument.getSelection();
    if (selection && selection.toString().length > 0) {
      this.resetSwipe(record.id);
      return;
    }
    const deltaX = event.clientX - swipe.startX;
    const deltaY = event.clientY - swipe.startY;
    if (!swipe.axis && (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1)) {
      swipe.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
    }
    if (!swipe.axis) return;
    const allowed = this.swipeDirectionsFor(this.normalizedPosition(record.position));
    const apply = (delta: number, positive: string, negative: string): number => {
      const direction = delta > 0 ? positive : negative;
      if (allowed.includes(direction)) return delta;
      // Dampened resistance outside the allowed directions (sonner curve),
      // guarded so the value never jumps past the raw delta.
      const dampened = delta * (1 / (1.5 + Math.abs(delta) / 20));
      return Math.abs(dampened) < Math.abs(delta) ? dampened : delta;
    };
    const item = this.itemRefs.get(record.id);
    if (!item) return;
    if (swipe.axis === "x") swipe.amountX = apply(deltaX, "right", "left");
    else swipe.amountY = apply(deltaY, "down", "up");
    // Write the composed transform on the item itself. Driving it through an
    // inherited custom property would recalculate style for the whole toast
    // subtree on every pointer frame.
    const centerY = getCoordinates(this.normalizedPosition(record.position)).y === "center";
    const translateY = item.style.getPropertyValue("--toast-translate-y") || "0px";
    const scale = item.style.getPropertyValue("--toast-scale") || "1";
    item.style.transform = `${centerY ? "translateY(-50%) " : ""}translateY(calc(${translateY} + ${swipe.amountY}px)) translateX(${swipe.amountX}px) scale(${scale})`;
  }

  private handleItemPointerUp(event: PointerEvent, record: ToastRecord): void {
    const swipe = this.swipe;
    if (!swipe || swipe.id !== record.id || swipe.pointerId !== event.pointerId) return;
    const amount = swipe.axis === "x" ? swipe.amountX : swipe.amountY;
    const elapsed = Math.max(1, Date.now() - swipe.startedAt);
    const velocity = Math.abs(amount) / elapsed;
    if (Math.abs(amount) >= SWIPE_DISMISS_PX || velocity > SWIPE_DISMISS_VELOCITY) {
      const direction = swipe.axis === "x" ? (amount > 0 ? "right" : "left") : (amount > 0 ? "down" : "up");
      // The swipe-out keyframes start from the released offset.
      const item = this.itemRefs.get(record.id);
      item?.style.setProperty("--toast-swipe-x", `${swipe.amountX}px`);
      item?.style.setProperty("--toast-swipe-y", `${swipe.amountY}px`);
      item?.style.removeProperty("transform");
      this.swipe = null;
      this.swipingId = null;
      this.interacting = false;
      this.removeToast(record.id, { notify: "dismiss", swipeDirection: direction });
      this.reconcileTimers();
      return;
    }
    this.resetSwipe(record.id);
  }

  private resetSwipe(id: ToastId): void {
    const item = this.itemRefs.get(id);
    item?.style.removeProperty("transform");
    item?.style.setProperty("--toast-swipe-x", "0px");
    item?.style.setProperty("--toast-swipe-y", "0px");
    this.swipe = null;
    this.swipingId = null;
    this.interacting = false;
    this.reconcileTimers();
  }

  private handleActionClick(event: MouseEvent, record: ToastRecord): void {
    record.action?.onClick?.(event);
    if (!event.defaultPrevented) this.removeToast(record.id, { notify: "none" });
  }

  private handleCancelClick(event: MouseEvent, record: ToastRecord): void {
    if (record.dismissible === false) return;
    record.cancel?.onClick?.(event);
    this.removeToast(record.id, { notify: "none" });
  }

  private handleCloseClick(record: ToastRecord): void {
    if (record.dismissible === false) return;
    this.removeToast(record.id, { notify: "dismiss" });
  }

  private syncLayout(): void {
    const expanded = this.isExpanded() || this.expand;
    for (const position of this.positionsInUse()) {
      const records = this.toastsForPosition(position);
      const lift = position.startsWith("top") ? 1 : -1;
      let heightsBefore = 0;
      let frontHeight = 0;
      records.forEach((record, index) => {
        const item = this.itemRefs.get(record.id);
        if (!item) return;
        const surface = item.firstElementChild as HTMLElement | null;
        const removing = this.endingIds.has(record.id) || this.swipeOutDirections.has(record.id);
        if (!removing) {
          const measured = surface?.offsetHeight ?? item.offsetHeight;
          this.heights.set(record.id, measured);
          if (index === 0) frontHeight = measured;
        }
        const height = this.heights.get(record.id) ?? 0;
        const offset = index * STACK_GAP_PX + heightsBefore;
        item.style.setProperty("--toast-index", `${index}`);
        item.style.setProperty("--toast-toasts-before", `${index}`);
        item.style.setProperty("--toast-height", `${height}px`);
        item.style.zIndex = `${records.length - index}`;
        if (!removing) {
          const translate = expanded || index === 0 ? lift * offset : lift * STACK_GAP_PX * index;
          const scale = expanded || index === 0 ? 1 : 1 - index * 0.05;
          item.style.setProperty("--toast-offset", `${lift * offset}px`);
          item.style.setProperty("--toast-translate-y", `${translate}px`);
          item.style.setProperty("--toast-scale", `${scale}`);
        }
        if (!removing) heightsBefore += height;
      });
      const { y, x } = getCoordinates(position);
      const list = this.host.querySelector<HTMLElement>(
        `.toast-viewport[data-position-y="${y}"][data-position-x="${x}"]`,
      );
      list?.style.setProperty("--toast-front-height", `${frontHeight}px`);
    }
  }

  private mountCustomContent(): void {
    for (const record of this.toasts) {
      if (!record.customContent) continue;
      const item = this.itemRefs.get(record.id);
      if (item && record.customContent.parentElement !== item) {
        item.replaceChildren(record.customContent);
      }
    }
  }

  private scheduleEnterPresence(): void {
    for (const record of this.toasts) {
      if (this.mountedIds.has(record.id) || this.enterFrames.has(record.id)) continue;
      if (prefersReducedMotion(this.host.ownerDocument.defaultView ?? window, this.host)) {
        this.markMounted(record.id);
        continue;
      }
      // Double rAF lets data-starting-style paint one frame before the
      // transition to the rest state runs (tooltip/applyEnterPresence twin).
      const frame = window.requestAnimationFrame(() => {
        const inner = window.requestAnimationFrame(() => {
          this.enterFrames.delete(record.id);
          this.markMounted(record.id);
        });
        this.enterFrames.set(record.id, inner);
      });
      this.enterFrames.set(record.id, frame);
    }
  }

  private markMounted(id: ToastId): void {
    if (this.mountedIds.has(id)) return;
    this.mountedIds = new Set(this.mountedIds).add(id);
  }

  private defaultIconFor(type: ToastType): string | null {
    if (type === "success") return "check_circle";
    if (type === "warning") return "warning";
    if (type === "danger") return "error";
    if (type === "note") return "info";
    return null;
  }

  private renderIcon(record: ToastRecord) {
    if (record.icon === false) return [];
    if (record.type === "loading") {
      return [
        html`<span class="toast__icon"><n-spinner size="16" aria-hidden="true"></n-spinner></span>`,
      ];
    }
    const glyph = record.icon ?? this.defaultIconFor(record.type);
    if (!glyph) return [];
    return [html`<span class="toast__icon"><span class="icon" aria-hidden="true">${glyph}</span></span>`];
  }

  private renderItem(record: ToastRecord, index: number, position: ToastPosition) {
    const expanded = this.isExpanded() || this.expand;
    const messageTone = record.type !== "default" && record.type !== "loading" ? record.type : undefined;
    const richColors = record.richColors ?? this.richColors;
    const showClose = (record.closeButton ?? this.closeButton) && record.type !== "loading" && !record.customContent;
    const swipeDirection = this.swipeOutDirections.get(record.id);
    const front = index === 0 ? "" : undefined;
    const visible = index < this.visibleToasts ? "" : undefined;
    const expandedAttr = expanded ? "" : undefined;
    const dismissible = record.dismissible === false ? "false" : undefined;
    const startingStyle = this.mountedIds.has(record.id) ? undefined : "";
    const endingStyle = this.endingIds.has(record.id) ? "" : undefined;
    const swiping = this.swipingId === record.id ? "" : undefined;
    const swipeOut = swipeDirection ? "" : undefined;
    const itemRef = ref((element?: Element) => {
      if (element) this.itemRefs.set(record.id, element as HTMLLIElement);
    });
    const onPointerDown = (event: PointerEvent) => this.handleItemPointerDown(event, record);
    const onPointerMove = (event: PointerEvent) => this.handleItemPointerMove(event, record);
    const onPointerUp = (event: PointerEvent) => this.handleItemPointerUp(event, record);
    const onPointerCancel = () => this.resetSwipe(record.id);

    // Custom content owns the item's children (mountCustomContent moves it in),
    // so this template has no child part for Lit to manage.
    if (record.customContent) {
      return html`<li class="toast-viewport__item" tabindex="0"
        data-front=${ifDefined(front)}
        data-visible=${ifDefined(visible)}
        data-expanded=${ifDefined(expandedAttr)}
        data-message-tone=${ifDefined(messageTone)}
        data-type=${record.type}
        data-styled="false"
        data-dismissible=${ifDefined(dismissible)}
        data-starting-style=${ifDefined(startingStyle)}
        data-ending-style=${ifDefined(endingStyle)}
        data-swiping=${ifDefined(swiping)}
        data-swipe-out=${ifDefined(swipeOut)}
        data-swipe-direction=${ifDefined(swipeDirection)}
        ${itemRef}
        @pointerdown=${onPointerDown}
        @pointermove=${onPointerMove}
        @pointerup=${onPointerUp}
        @pointercancel=${onPointerCancel}></li>`;
    }

    const icon = this.renderIcon(record);
    const closeButton = showClose
      ? html`<button class="toast__close" type="button" aria-label=${this.closeLabel} @click=${() => this.handleCloseClick(record)}><span class="icon" aria-hidden="true">close</span></button>`
      : nothing;
    const cancelButton = record.cancel
      ? html`<button class="toast__cancel" type="button" @click=${(event: MouseEvent) => this.handleCancelClick(event, record)}>${record.cancel.label}</button>`
      : nothing;
    const actionButton = record.action
      ? html`<button class="toast__action" type="button" @click=${(event: MouseEvent) => this.handleActionClick(event, record)}>${record.action.label}</button>`
      : nothing;
    const buttons = record.action || record.cancel
      ? html`<div class="toast__buttons">${cancelButton}${actionButton}</div>`
      : nothing;

    return html`<li class="toast-viewport__item" tabindex="0"
      data-front=${ifDefined(front)}
      data-visible=${ifDefined(visible)}
      data-expanded=${ifDefined(expandedAttr)}
      data-message-tone=${ifDefined(messageTone)}
      data-type=${record.type}
      data-dismissible=${ifDefined(dismissible)}
      data-starting-style=${ifDefined(startingStyle)}
      data-ending-style=${ifDefined(endingStyle)}
      data-swiping=${ifDefined(swiping)}
      data-swipe-out=${ifDefined(swipeOut)}
      data-swipe-direction=${ifDefined(swipeDirection)}
      ${itemRef}
      @pointerdown=${onPointerDown}
      @pointermove=${onPointerMove}
      @pointerup=${onPointerUp}
      @pointercancel=${onPointerCancel}><div class="toast" data-message-tone=${messageTone ?? "note"} data-type=${record.type} data-rich-colors=${ifDefined(richColors && messageTone ? "" : undefined)} data-has-icon=${ifDefined(icon.length > 0 ? "" : undefined)}>${icon}<div class="toast__content"><p class="toast__title">${record.title}</p>${record.description ? html`<p class="toast__description">${record.description}</p>` : nothing}</div>${closeButton}${buttons}</div></li>`;
  }

  render() {
    const expanded = this.isExpanded() || this.expand;
    // Keyed (position, record id) so each toast keeps
    // its <li> and the inline layout styles written on it across renders.
    return html`<section class="toast-region" aria-label=${`${this.containerLabel} ${this.hotkeyLabel()}`} aria-live="polite" aria-relevant="additions text" aria-atomic="false" tabindex="-1">${repeat(
      this.positionsInUse(),
      (position) => position,
      (position) => {
        const { y, x } = getCoordinates(position);
        const records = this.toastsForPosition(position);
        return html`<ol class="toast-viewport" tabindex="-1" data-position-y=${y} data-position-x=${x} data-expanded=${ifDefined(expanded ? "" : undefined)} @mouseenter=${this.handleListMouseEnter} @mousemove=${this.handleListMouseMove} @mouseleave=${this.handleListMouseLeave}>${repeat(
          records,
          (record) => record.id,
          (record, index) => this.renderItem(record, index, position),
        )}</ol>`;
      },
    )}</section>`;
  }
}
