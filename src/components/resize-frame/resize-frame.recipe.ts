import { html, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { ref } from "lit/directives/ref.js";
import { styleMap } from "lit/directives/style-map.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { ResizeHandleController, type ResizeHandleAxis, type ResizeHandleKey } from "../../capabilities/interaction/resize-handle/resize-handle";

export type ResizeFrameOrientation = "horizontal" | "vertical" | "both";
export type ResizeFrameHandle = "corner" | "edge";
export type ResizeFramePadding = "0" | "8" | "16" | "24";
/** The sizes the frame resizes, in pixels: width when it resizes horizontally, height when vertically. */
export type ResizeFrameChangeDetail = { width?: number; height?: number };

const RESIZE_FRAME_ORIENTATIONS: readonly ResizeFrameOrientation[] = ["horizontal", "vertical", "both"];
const RESIZE_FRAME_HANDLES: readonly ResizeFrameHandle[] = ["corner", "edge"];
const RESIZE_FRAME_PADDINGS: readonly ResizeFramePadding[] = ["0", "8", "16", "24"];
const RESIZE_FRAME_MIN_WIDTH = 240;
const RESIZE_FRAME_MIN_HEIGHT = 120;
// One press of an arrow key, in pixels, as Sidebar's resize bar steps.
const RESIZE_FRAME_STEP = 8;

// ── Catalog content. Recipe metadata reads literal constants only. ───────────
// Seven days that wrap onto joined rows in a narrow frame and come back to
// one line in a wide one.
const DAYS =
  '<n-toggle-group layout="grouped" selection-mode="multiple" overflow="joined" value="mon,wed,fri" items="Mon:mon|Tue:tue|Wed:wed|Thu:thu|Fri:fri|Sat:sat|Sun:sun" label="Repeat on"></n-toggle-group>';
const TEXT = '<p class="typography-body-14 resize-frame-demo__text">Drag the corner, or focus it and press the arrow keys, Home or End.</p>';
// An edge takes a double press, which returns its default.
const EDGE_TEXT = '<p class="typography-body-14 resize-frame-demo__text">Drag the edge, or focus it and press the arrow keys, Home or End. Press it twice to return to the default width.</p>';
// A subject taller than a short frame, so a vertical frame shows it scroll.
const LONG_TEXT =
  '<p class="typography-body-14 resize-frame-demo__text">Drag the edge or the corner, or focus it and press the arrow keys. A frame shorter than its subject scrolls it, and a frame taller than its subject leaves the room below empty.</p><p class="typography-body-14 resize-frame-demo__text">Left and right change the width, up and down the height. Home goes to the minimum, and a double press on an edge returns its default.</p>';

// Static class markup: a frame at its size with its handles. Moving a handle
// needs n-resize-frame, which writes the size. With no data-handle the frame
// draws the corner, the default.
const S_BODY_DAYS = '<div class="resize-frame__body" id="resize-frame-body">' + DAYS + "</div>";
const S_BODY_TEXT = '<div class="resize-frame__body" id="resize-frame-body">' + TEXT + "</div>";
const S_BODY_EDGE = '<div class="resize-frame__body" id="resize-frame-body">' + EDGE_TEXT + "</div>";
const S_BODY_LONG = '<div class="resize-frame__body" id="resize-frame-body">' + LONG_TEXT + "</div>";
const S_ARIA = 'role="separator" tabindex="0" aria-label="Resize frame" aria-controls="resize-frame-body"';
const S_GRIP = '<span class="resize-frame__grip" aria-hidden="true"></span>';
const S_X_280 = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="x" aria-orientation="vertical" aria-valuemin="240" aria-valuemax="720" aria-valuenow="280" aria-valuetext="280 pixels wide">' + S_GRIP + "</div>";
const S_Y_160 = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="y" aria-orientation="horizontal" aria-valuemin="120" aria-valuenow="160" aria-valuetext="160 pixels tall">' + S_GRIP + "</div>";
const S_CORNER_X = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="x" aria-orientation="vertical" aria-valuemin="240" aria-valuemax="720" aria-valuenow="280" aria-valuetext="280 pixels wide"></div>';
const S_CORNER_X_FULL = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="x" aria-orientation="vertical" aria-valuemin="240" aria-valuemax="720" aria-valuenow="720" aria-valuetext="720 pixels wide"></div>';
const S_CORNER_Y = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="y" aria-orientation="horizontal" aria-valuemin="120" aria-valuenow="160" aria-valuetext="160 pixels tall"></div>';
const S_CORNER_XY = '<div class="resize-frame__handle" ' + S_ARIA + ' data-axis="xy" aria-valuemin="240" aria-valuemax="720" aria-valuenow="280" aria-valuetext="280 pixels wide, 160 pixels tall"></div>';
const S_STYLE_280 = ' style="--resize-frame-width: var(--container-280)"';
const S_STYLE_280_160 = ' style="--resize-frame-width: var(--container-280); --resize-frame-height: var(--container-160)"';
const S_STYLE_160 = ' style="--resize-frame-height: var(--container-160)"';
const S_OPEN_280 = '<div class="resize-frame" data-padding="16"' + S_STYLE_280 + ">";
const STATIC_DAYS = S_OPEN_280 + S_BODY_DAYS + S_CORNER_X + "</div>";
const STATIC_TEXT = S_OPEN_280 + S_BODY_TEXT + S_CORNER_X + "</div>";
const STATIC_FULL = '<div class="resize-frame" data-padding="16">' + S_BODY_TEXT + S_CORNER_X_FULL + "</div>";
const S_TEXT_280 = S_BODY_TEXT + S_CORNER_X + "</div>";
const STATIC_BORDER_FALSE = '<div class="resize-frame" data-padding="16" data-border="false"' + S_STYLE_280 + ">" + S_TEXT_280;
const STATIC_PADDING_0 = '<div class="resize-frame" data-padding="0"' + S_STYLE_280 + ">" + S_TEXT_280;
const STATIC_PADDING_8 = '<div class="resize-frame" data-padding="8"' + S_STYLE_280 + ">" + S_TEXT_280;
const STATIC_PADDING_24 = '<div class="resize-frame" data-padding="24"' + S_STYLE_280 + ">" + S_TEXT_280;
const STATIC_VERTICAL = '<div class="resize-frame" data-orientation="vertical" data-padding="16"' + S_STYLE_160 + ">" + S_BODY_LONG + S_CORNER_Y + "</div>";
const STATIC_BOTH = '<div class="resize-frame" data-orientation="both" data-padding="16"' + S_STYLE_280_160 + ">" + S_BODY_LONG + S_CORNER_XY + "</div>";
const STATIC_EDGE = '<div class="resize-frame" data-handle="edge" data-padding="16"' + S_STYLE_280 + ">" + S_BODY_EDGE + S_X_280 + "</div>";
const STATIC_EDGE_BOTH = '<div class="resize-frame" data-orientation="both" data-handle="edge" data-padding="16"' + S_STYLE_280_160 + ">" + S_BODY_LONG + S_X_280 + S_Y_160 + "</div>";

const resizeFrameRecipe = defineRecipe({
  name: "Resize Frame",
  slug: "resize-frame",
  reconciliation: {
    signals: ["resize-frame", "resizable-frame", "resizable-container", "responsive-preview", "width-preview", "viewport-resizer"],
  },
  tag: "n-resize-frame",
  description: "A frame around one subject whose edges or corner a person drags, or moves with the keys, to see how the subject answers a narrower, wider, shorter or taller room.",
  version: "1.0.0",
  source: "src/components/resize-frame/resize-frame.recipe.ts",
  summary:
    "The consumer places one subject in the frame: a component, a table, a header, a page. Resize Frame draws a dashed edge around it and changes its width, its height or both in pixels (orientation), never under its minimum and never wider than its line. The handle is the browser's own grip in its corner, the one Textarea shows, by default, or a grip on each edge it moves, drawn by the resize handle capability; the keys move either. Every change fires an event the product may store.",
  previewCustomElement: true,
  props: [
    { name: "label", type: "string", default: "Resize frame", systemIndex: true, description: "The handle's accessible name: Resize preview. Name what the frame holds." },
    { name: "handle", typeName: "ResizeFrameHandle", type: ["corner", "edge"], default: "corner", systemIndex: true, description: "What a person drags. corner: the browser's own grip in the frame's end corner, the one Textarea shows, with no edge grip; the keys move the frame from the corner's focus stop. edge: a pill grip on each edge the frame resizes, the end edge for the width and the bottom edge for the height. The pill always shows, so a reader sees the edge moves before pointing at it, and the edge draws no line: the dashed edge marks it. Keyboard focus paints the pill and a line along the edge in the focus colour, and a double press on an edge returns its default. Choose edge where touch matters: most touch screens cannot drag the corner." },
    { name: "orientation", typeName: "ResizeFrameOrientation", type: ["horizontal", "vertical", "both"], default: "horizontal", systemIndex: true, description: "What a person resizes, as Scroll Area names its axes: horizontal the width, vertical the height, both the width and the height." },
    { name: "width", type: "number", default: "", systemIndex: true, description: "The frame's width now, in pixels, any number: never under min-width and never wider than its line. Blank stands at default-width. Resize Frame updates it as a person moves the width." },
    { name: "defaultWidth", attribute: "default-width", type: "number", default: "", systemIndex: true, description: "The width a double press on the end edge returns to, in pixels; the arrow keys stop on it on the way. Blank fills the line." },
    { name: "minWidth", attribute: "min-width", type: "number", default: 240, systemIndex: true, description: "The least the frame's width may measure, in pixels, any number. Home goes there. A line narrower than it gives the line." },
    { name: "height", type: "number", default: "", systemIndex: true, description: "The frame's height now, in pixels, any number: never under min-height when a person resizes it, with no most. Blank stands at default-height. Resize Frame updates it as a person moves the height." },
    { name: "defaultHeight", attribute: "default-height", type: "number", default: "", systemIndex: true, description: "The height a double press on the bottom edge returns to, in pixels; the arrow keys stop on it on the way. Blank is the subject's own height." },
    { name: "minHeight", attribute: "min-height", type: "number", default: 120, systemIndex: true, description: "The least the frame's height may measure while it resizes vertically, in pixels, any number. Home goes there." },
    { name: "border", type: "boolean", default: true, systemIndex: true, description: "Shows the dashed edge. False hides it, for a subject that draws its own edge or stands for a screen: a Table, a Top Bar. The handle still marks where the frame ends." },
    { name: "padding", typeName: "ResizeFramePadding", type: ["0", "8", "16", "24"], default: "16", systemIndex: true, description: "The room inside the frame's edge, a spacing step. 0 suits a subject with its own edge and padding: a Table, a Top Bar." },
  ],
  variants: {
    handle: ["corner", "edge"],
    orientation: ["horizontal", "vertical", "both"],
    padding: ["0", "8", "16", "24"],
  },
  defaults: {
    label: "Resize frame",
    handle: "corner",
    orientation: "horizontal",
    width: "",
    defaultWidth: "",
    minWidth: "240",
    height: "",
    defaultHeight: "",
    minHeight: "120",
    padding: "16",
  },
  previewGroupOrder: ["Toggle Group", "Orientation", "Handle", "Width", "Minimum width", "Border", "Padding"],
  previewGroupNotes: {
    "Toggle Group": "Seven days in a 280 frame wrap onto joined rows. Drag the corner wider and they come back to one line, or focus it and press the arrow keys, Home or End. The line under the frame prints each event.",
    Orientation: "horizontal moves the width, vertical the height, both the two, from the grip in the end corner. A frame shorter than its subject scrolls it.",
    Handle: "corner, the default, puts the browser's own grip in the end corner, the one Textarea shows, and its focus stop takes the keys: left and right the width, up and down the height. edge puts a pill grip on each edge the frame moves, and a double press on one returns its default.",
    Width: "width sets where the frame stands; blank stands at default-width, and with both blank the frame fills its line. The arrow keys stop on default-width on the way, and a double press on an edge returns there.",
    "Minimum width": "min-width is the least the frame measures: the handle stops there and Home goes there.",
    Border: "true shows the dashed edge. false hides it for a subject with its own edge or one that stands for a screen; the handle still marks where the frame ends.",
    Padding: "padding is the room inside the dashed edge, a spacing step. 0 suits a subject with its own edge and padding.",
  },
  previewCss: `
.resize-frame-demo__text {
  margin: var(--spacing-0);
  color: var(--foreground-default);
}
.resize-frame-demo__text + .resize-frame-demo__text {
  margin-block-start: var(--spacing-8);
}
[data-playground-id="resize-frame-playground"] .recipe-playground-preview {
  inline-size: var(--container-full);
}
`,
  // The Playground's size is the frame itself: the reader drags its edges.
  playgroundStage: {
    web: '<n-resize-frame label="{{label}}" orientation="{{orientation}}" handle="{{handle}}" width="280" min-width="120"{{^border}} border="false"{{/border}} padding="{{padding}}">' + DAYS + "</n-resize-frame>",
  },
  slots: [
    { name: "default", description: "The subject: one host or one composition. It scrolls inside the frame when it is wider or taller than the frame, and its container queries answer the frame's width.", className: "resize-frame__body", element: "div" },
  ],
  tokens: {
    width: "var(--container-full)",
  },
  states: ["rest", "hover", "focus-visible", "dragging"],
  capabilities: {
    motion: {
      reducedMotion: "instant",
    },
    interaction: {
      focus: ["focus-visible"],
      runtime: "An edge grip is the resize handle capability: it captures the pointer while held and moves its edge as the pointer moves. The corner is the browser's own resize grip on the body; n-resize-frame takes each size it asks for as the frame's own, within the bounds, and commits when the pointer is released. The arrow keys, Home and End move either from its focus stop. n-resize-frame measures its line and its body, so the values stay true as the line resizes.",
    },
  },
  accessibility: {
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      Tab: "Moves focus to each handle, after the subject's own controls: the corner, or the end edge, then the bottom edge.",
      "ArrowLeft / ArrowRight": "Moves the width 8 pixels, and stops on the default width when a press would pass it. Follows the direction on screen in right-to-left text.",
      "ArrowUp / ArrowDown": "Moves the height 8 pixels, and stops on the default height when a press would pass it.",
      Home: "The frame at its minimum width, its minimum height, or both.",
      End: "The frame as wide as its line. The height has no most, so End leaves it.",
    },
    ariaRequirements: [
      "Each handle is role=separator, focusable, named by label, with aria-controls naming the frame's body. The end edge has aria-orientation=vertical and the width as aria-valuenow, min-width as aria-valuemin and the line as aria-valuemax; the bottom edge has aria-orientation=horizontal, the height as aria-valuenow and min-height as aria-valuemin, with no aria-valuemax since the height has no most. aria-valuetext reads the size: 280 pixels wide, 160 pixels tall.",
      "The corner moving both sizes is one separator with no aria-orientation: aria-valuenow is the width and aria-valuetext reads both sizes, so a change of either is announced.",
      "Every pointer action has a keyboard one (WCAG 2.1.1): the arrow keys reach any size, Home reaches the minimum and End the line, and the arrow keys stop on a default a double press returns to.",
      "An edge's grab strip is 12px for a fine pointer and the 32px target for a coarse one (WCAG 2.5.8). Keyboard focus paints its grip and a line along its edge in the focus colour (WCAG 2.4.7). The corner's grip is the browser's, sized by the browser (the user agent exception of 2.5.8); its focus stop draws the keyboard ring around the corner.",
      "Resize Frame adds no role to its body: the subject keeps its own landmarks, names and tab order.",
    ],
  },
  semantics: {
    root: { element: "div", class: "resize-frame", purpose: "The frame: as wide as --resize-frame-width, never wider than its line, and as tall as --resize-frame-height. Carries data-orientation, data-handle, data-padding, data-border and data-dragging (x or y)." },
    body: { element: "div", class: "resize-frame__body", purpose: "The dashed edge around the subject: it scrolls what does not fit and is an inline-size container. With handle=corner it carries the browser's resize grip. The handles name it in aria-controls." },
    handle: { element: "div", class: "resize-frame__handle", purpose: "A focusable separator with data-axis: x on the end edge, y on the bottom edge, or the corner's focus stop (x, y or xy). An edge is drawn and moved by the resize handle capability, always shows its pill, and carries data-dragging while held; the corner draws only the keyboard ring and lets the pointer through to the browser's grip." },
    grip: { element: "span", class: "resize-frame__grip", purpose: "The pill in the middle of an edge, aria-hidden. The corner has none: the browser draws its grip." },
  },
  events: [
    {
      name: "resize-frame-change",
      detail: "{ width?: number; height?: number }",
      description: "Fires each time a size changes while a person moves a handle: on every pointer move that changes it and on every key. width comes when the frame resizes horizontally and height when it resizes vertically, in pixels.",
    },
    {
      name: "resize-frame-commit",
      detail: "{ width?: number; height?: number }",
      description: "Fires once when a change settles: the pointer is released after a move, a key was pressed, or a double press returned a default. Store this one.",
    },
  ],
  packageTypes: ["ResizeFrameOrientation", "ResizeFrameHandle", "ResizeFramePadding", "ResizeFrameChangeDetail"],
  constraints: [
    "Use Resize Frame to let a person see how one subject answers a narrower, wider, shorter or taller room: a component that wraps or scrolls, a Table that stacks its rows, a header that folds its actions, an email or a page at a size they choose. Use Split View for regions a person balances against each other, and Sidebar for a panel beside a page.",
    "orientation says what a person resizes: horizontal the width (the default), vertical the height, both the two. The width and the height are set either way: a horizontal frame given a height keeps it.",
    "The sizes are in pixels: width and height are where the frame stands now, default-width and default-height where a double press returns, min-width and min-height the least they measure. A blank width stands at default-width, and a blank default-width fills the line; a blank height stands at default-height, and a blank default-height is the subject's own height. The most width is the frame's own line; the height has no most.",
    "handle=corner, the default, uses the browser's own resize grip on the body's end corner, as the catalog frames did before Resize Frame and as Textarea does, and no edge grip. Resize Frame takes each size the grip asks for as its own, so the bounds, the events and the keys hold. The grip takes the browser's colour and size, always shows, takes no double press, and most touch screens cannot drag it: choose edge where touch matters.",
    "handle=edge stands a pill grip on each edge the frame moves, half outside it, so the grip falls on the edge. The host keeps that half free inside its own line and below it (6px, 16px for a coarse pointer), so nothing overflows. The pill always shows, so a reader sees the edge moves before pointing at it; the edge draws no line at rest, under the pointer or while held, since the dashed edge already marks it. A double press on an edge returns its default.",
    "Resize Frame reflects and reports: it updates width and height itself and fires resize-frame-change for each change and resize-frame-commit when one settles. A product stores the committed size and sets it again on load.",
    "The body scrolls a subject larger than the frame, and is an inline-size container, so a subject's container queries answer the frame's width.",
    "While an edge is held the subject takes no pointer events, so a preview frame cannot swallow the drag.",
    "A handle does not animate: it follows the pointer, and a key or a double press moves it at once.",
    "The edge grips are the resize handle capability (src/capabilities/interaction/resize-handle), which Split View's separator and Sidebar's resize bar share: the same grip, states and keys. Resize Frame takes no separator input: its pill always shows.",
    "Components reference semantic tokens only — never primitives.",
  ],
  examples: [
    {
      id: "toggle-group",
      title: "Seven days",
      group: "Toggle Group",
      props: { width: "280", minWidth: "120" },
      html: STATIC_DAYS,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" min-width="120" data-resize-frame-demo>' + DAYS + "</n-resize-frame>",
    },
    {
      id: "orientation-horizontal",
      title: "horizontal",
      previewLabel: "orientation=horizontal",
      group: "Orientation",
      props: { width: "280", orientation: "horizontal" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "orientation-vertical",
      title: "vertical",
      previewLabel: "orientation=vertical",
      group: "Orientation",
      props: { height: "160", orientation: "vertical" },
      html: STATIC_VERTICAL,
      webComponentHtml: '<n-resize-frame label="Resize frame" orientation="vertical" height="160">' + LONG_TEXT + "</n-resize-frame>",
    },
    {
      id: "orientation-both",
      title: "both",
      previewLabel: "orientation=both",
      group: "Orientation",
      props: { width: "280", height: "160", orientation: "both" },
      html: STATIC_BOTH,
      webComponentHtml: '<n-resize-frame label="Resize frame" orientation="both" width="280" height="160">' + LONG_TEXT + "</n-resize-frame>",
    },
    {
      id: "handle-corner",
      title: "corner",
      previewLabel: "handle=corner",
      group: "Handle",
      props: { width: "280", handle: "corner" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "handle-corner-both",
      title: "corner, both",
      previewLabel: "handle=corner orientation=both",
      group: "Handle",
      props: { width: "280", height: "160", orientation: "both", handle: "corner" },
      html: STATIC_BOTH,
      webComponentHtml: '<n-resize-frame label="Resize frame" orientation="both" width="280" height="160">' + LONG_TEXT + "</n-resize-frame>",
    },
    {
      id: "handle-edge",
      title: "edge",
      previewLabel: "handle=edge",
      group: "Handle",
      props: { width: "280", handle: "edge" },
      html: STATIC_EDGE,
      webComponentHtml: '<n-resize-frame label="Resize frame" handle="edge" width="280">' + EDGE_TEXT + "</n-resize-frame>",
    },
    {
      id: "handle-edge-both",
      title: "edge, both",
      previewLabel: "handle=edge orientation=both",
      group: "Handle",
      props: { width: "280", height: "160", orientation: "both", handle: "edge" },
      html: STATIC_EDGE_BOTH,
      webComponentHtml: '<n-resize-frame label="Resize frame" orientation="both" handle="edge" width="280" height="160">' + LONG_TEXT + "</n-resize-frame>",
    },
    {
      id: "width-280",
      title: "280",
      previewLabel: "width=280",
      group: "Width",
      props: { width: "280" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "width-blank",
      title: "blank",
      previewLabel: "width blank",
      group: "Width",
      props: {},
      html: STATIC_FULL,
      webComponentHtml: '<n-resize-frame label="Resize frame">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "default-width-360",
      title: "240, default 360",
      previewLabel: "width=240 default-width=360 handle=edge",
      group: "Width",
      props: { width: "240", defaultWidth: "360", handle: "edge" },
      html: STATIC_EDGE,
      webComponentHtml: '<n-resize-frame label="Resize frame" handle="edge" width="240" default-width="360" data-resize-frame-demo>' + EDGE_TEXT + "</n-resize-frame>",
    },
    {
      id: "min-width-120",
      title: "120",
      previewLabel: "min-width=120",
      group: "Minimum width",
      props: { width: "280", minWidth: "120" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" min-width="120">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "min-width-240",
      title: "240",
      previewLabel: "min-width=240",
      group: "Minimum width",
      props: { width: "280", minWidth: "240" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "border-true",
      title: "true",
      previewLabel: "border=true",
      group: "Border",
      props: { width: "280", border: "true" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "border-false",
      title: "false",
      previewLabel: "border=false",
      group: "Border",
      props: { width: "280", border: "false" },
      html: STATIC_BORDER_FALSE,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" border="false">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "padding-0",
      title: "0",
      previewLabel: "padding=0",
      group: "Padding",
      props: { width: "280", padding: "0" },
      html: STATIC_PADDING_0,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" padding="0">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "padding-8",
      title: "8",
      previewLabel: "padding=8",
      group: "Padding",
      props: { width: "280", padding: "8" },
      html: STATIC_PADDING_8,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" padding="8">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "padding-16",
      title: "16",
      previewLabel: "padding=16",
      group: "Padding",
      props: { width: "280", padding: "16" },
      html: STATIC_TEXT,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280">' + TEXT + "</n-resize-frame>",
    },
    {
      id: "padding-24",
      title: "24",
      previewLabel: "padding=24",
      group: "Padding",
      props: { width: "280", padding: "24" },
      html: STATIC_PADDING_24,
      webComponentHtml: '<n-resize-frame label="Resize frame" width="280" padding="24">' + TEXT + "</n-resize-frame>",
    },
  ],
});

type ResizeFrameBounds = { min: number; max: number };
type ResizeFrameAxis = "x" | "y";

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max));
// A size a person or a product gave: a positive number of pixels, else none.
const given = (value: number | null | undefined): number | null => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
// A size the browser's grip wrote on the body's style: "312px", else none.
const asked = (value: string): number | null => given(Number.parseFloat(value));

let resizeFrameSequence = 0;

export class NResizeFrame extends NanaosElement {
  static readonly tag = "n-resize-frame";

  /** The handle's accessible name. */
  @property() label = "Resize frame";
  /** What a person resizes: the width, the height or both. */
  @property({ reflect: true }) orientation: ResizeFrameOrientation = "horizontal";
  /** What a person drags: the browser's grip in the corner, or a grip on each edge. */
  @property({ reflect: true }) handle: ResizeFrameHandle = "corner";
  /** The frame's width now, in pixels; blank stands at default-width. */
  @property({ type: Number, reflect: true }) width?: number;
  /** The width a double press returns to, in pixels; blank fills the line. */
  @property({ type: Number, attribute: "default-width" }) defaultWidth?: number;
  /** The least the frame's width may measure, in pixels. */
  @property({ type: Number, attribute: "min-width" }) minWidth = RESIZE_FRAME_MIN_WIDTH;
  /** The frame's height now, in pixels; blank stands at default-height. */
  @property({ type: Number, reflect: true }) height?: number;
  /** The height a double press returns to, in pixels; blank is the subject's own height. */
  @property({ type: Number, attribute: "default-height" }) defaultHeight?: number;
  /** The least the frame's height may measure while it resizes vertically, in pixels. */
  @property({ type: Number, attribute: "min-height" }) minHeight = RESIZE_FRAME_MIN_HEIGHT;
  /** Shows the dashed edge; false hides it. */
  @property({ type: Boolean }) border = true;
  /** The room inside the frame's edge, a spacing step. */
  @property() padding: ResizeFramePadding = "16";

  /** The most the frame may measure: the host's content width, 0 until measured. */
  @state() private line = 0;
  /** The frame's height as it stands, 0 until measured; read while it resizes vertically. */
  @state() private natural = 0;
  /** The axis of the edge held now. */
  @state() private dragging: ResizeFrameAxis | null = null;

  private readonly bodyId = `resize-frame-${(resizeFrameSequence += 1)}-body`;
  /** The size and the direction when an edge press began. */
  private drag: { from: number; rtl: boolean } | null = null;
  /** The browser's corner grip changed a size since the pointer went down. */
  private cornerMoved = false;
  private body?: HTMLElement;
  private resizeObserver?: ResizeObserver;

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver === "function") {
      // The line resizes: the same width may no longer fit, and the end
      // edge's maximum changes. The body resizes: the corner grip asked for a
      // size, or the height changed. The observer reports the boxes, so
      // measuring never forces layout.
      this.resizeObserver ??= new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === this) {
            const line = Math.floor(entry.contentRect.width);
            if (line > 0 && line !== this.line) this.line = line;
          } else {
            this.bodyResized(entry);
          }
        }
      });
      this.resizeObserver.observe(this);
      if (this.body) this.resizeObserver.observe(this.body, { box: "border-box" });
    }
    // The corner grip's drag ends wherever the pointer is released.
    window.addEventListener("pointerup", this.cornerReleased, true);
    window.addEventListener("mouseup", this.cornerReleased, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resizeObserver?.disconnect();
    window.removeEventListener("pointerup", this.cornerReleased, true);
    window.removeEventListener("mouseup", this.cornerReleased, true);
    this.widthEdge.disconnect();
    this.heightEdge.disconnect();
    this.drag = null;
    this.dragging = null;
    this.cornerMoved = false;
  }

  private orientationNow(): ResizeFrameOrientation {
    return RESIZE_FRAME_ORIENTATIONS.includes(this.orientation) ? this.orientation : "horizontal";
  }

  private handleNow(): ResizeFrameHandle {
    return RESIZE_FRAME_HANDLES.includes(this.handle) ? this.handle : "corner";
  }

  /** Whether a person resizes the frame along this axis. */
  private resizes(axis: ResizeFrameAxis): boolean {
    const orientation = this.orientationNow();
    return orientation === "both" || orientation === (axis === "x" ? "horizontal" : "vertical");
  }

  /** The axes the corner moves. */
  private cornerAxis(): ResizeHandleAxis {
    const orientation = this.orientationNow();
    return orientation === "both" ? "xy" : orientation === "vertical" ? "y" : "x";
  }

  private widthBounds(): ResizeFrameBounds {
    const max = this.line > 0 ? this.line : Number.POSITIVE_INFINITY;
    const least = Number.isFinite(this.minWidth) && this.minWidth >= 0 ? this.minWidth : RESIZE_FRAME_MIN_WIDTH;
    return { min: Math.min(least, max), max };
  }

  private heightBounds(): ResizeFrameBounds {
    const least = Number.isFinite(this.minHeight) && this.minHeight >= 0 ? this.minHeight : RESIZE_FRAME_MIN_HEIGHT;
    return { min: least, max: Number.POSITIVE_INFINITY };
  }

  /** The width the frame stands at: width, else default-width, else its line. */
  private widthNow(): number {
    const { min, max } = this.widthBounds();
    return clamp(given(this.width) ?? given(this.defaultWidth) ?? max, min, max);
  }

  /** The height the frame stands at: height, else default-height, else as measured. */
  private heightNow(): number {
    const { min } = this.heightBounds();
    const set = given(this.height) ?? given(this.defaultHeight);
    return set == null ? this.natural : Math.max(set, min);
  }

  /** The width a double press returns to. */
  private defaultWidthNow(): number {
    const { min, max } = this.widthBounds();
    return clamp(given(this.defaultWidth) ?? max, min, max);
  }

  private rtl(): boolean {
    return this.matches(":dir(rtl)");
  }

  // Applies a width or a height a person asked for, and says whether it changed.
  private changeWidth(next: number): boolean {
    const { min, max } = this.widthBounds();
    const width = Math.round(clamp(next, min, max));
    if (!Number.isFinite(width) || width === Math.round(this.widthNow())) return false;
    this.width = width;
    return true;
  }

  private changeHeight(next: number): boolean {
    const height = Math.round(Math.max(next, this.heightBounds().min));
    if (!Number.isFinite(height) || height === Math.round(this.heightNow())) return false;
    this.height = height;
    return true;
  }

  private detail(): ResizeFrameChangeDetail {
    const detail: ResizeFrameChangeDetail = {};
    if (this.resizes("x")) detail.width = Math.round(this.widthNow());
    if (this.resizes("y")) detail.height = Math.round(this.heightNow());
    return detail;
  }

  private changed(): void {
    this.emit<ResizeFrameChangeDetail>("resize-frame-change", this.detail());
  }

  private commit(): void {
    this.emit<ResizeFrameChangeDetail>("resize-frame-commit", this.detail());
  }

  // ── Edges: the resize handle capability ────────────────────────────────────
  private edge(axis: ResizeFrameAxis): ResizeHandleController {
    const now = (): number => (axis === "x" ? this.widthNow() : this.heightNow());
    return new ResizeHandleController({
      axis: () => axis,
      enabled: () => axis === "y" || this.line > 0,
      start: () => {
        this.drag = { from: now(), rtl: this.rtl() };
      },
      // The end edge follows the pointer: right widens, and right to left,
      // left. The bottom edge follows it down.
      move: (delta) => {
        const drag = this.drag;
        if (!drag) return;
        const moved = axis === "x" ? this.changeWidth(drag.from + (drag.rtl ? -delta : delta)) : this.changeHeight(drag.from + delta);
        if (moved) this.changed();
      },
      end: () => {
        const drag = this.drag;
        this.drag = null;
        if (drag && Math.round(now()) !== Math.round(drag.from)) this.commit();
      },
      key: (intent) => this.keyTo(intent, axis),
      reset: () => void this.reset(axis),
      draggingChanged: (dragging) => {
        this.dragging = dragging ? axis : null;
      },
    });
  }

  private readonly widthEdge = this.edge("x");
  private readonly heightEdge = this.edge("y");

  // ── Corner: the browser's grip moves it; this takes the keys ──────────────
  private readonly corner = new ResizeHandleController({
    axis: () => this.cornerAxis(),
    enabled: () => !this.resizes("x") || this.line > 0,
    start: () => {},
    move: () => {},
    end: () => {},
    key: (intent) => this.keyTo(intent, this.cornerAxis()),
  });

  private readonly bodyRef = (element?: Element): void => {
    const body = element instanceof HTMLElement ? element : undefined;
    if (body === this.body) return;
    if (this.body) this.resizeObserver?.unobserve(this.body);
    this.body = body;
    if (body && this.isConnected) this.resizeObserver?.observe(body, { box: "border-box" });
  };

  // The browser's corner grip writes the size it asks for on the body's
  // style. The frame takes it as its own width or height, within its bounds,
  // and hands the body back to the frame, so one size rules and the next
  // move of the grip starts from it. Otherwise the body measured its height.
  private bodyResized(entry: ResizeObserverEntry): void {
    const body = entry.target as HTMLElement;
    const askedWidth = asked(body.style.width);
    const askedHeight = asked(body.style.height);
    if (askedWidth != null || askedHeight != null) {
      body.style.removeProperty("width");
      body.style.removeProperty("height");
      let moved = false;
      if (askedWidth != null && this.resizes("x")) moved = this.changeWidth(askedWidth) || moved;
      if (askedHeight != null && this.resizes("y")) moved = this.changeHeight(askedHeight) || moved;
      if (moved) {
        this.cornerMoved = true;
        this.changed();
      }
      return;
    }
    if (!this.resizes("y")) return;
    const height = entry.borderBoxSize?.[0]?.blockSize ?? body.offsetHeight;
    if (height > 0 && Math.round(height) !== Math.round(this.natural)) this.natural = height;
  }

  private readonly cornerReleased = (): void => {
    if (!this.cornerMoved) return;
    this.cornerMoved = false;
    this.commit();
  };

  // A double press on an edge returns its default: the size goes blank, so
  // the frame stands at its default, its line or its subject's height.
  private async reset(axis: ResizeFrameAxis): Promise<void> {
    const now = (): number => Math.round(axis === "x" ? this.widthNow() : this.heightNow());
    const before = now();
    if (axis === "x") this.width = undefined;
    else this.height = undefined;
    await this.updateComplete;
    // The subject's own height shows only once laid out: measure it now.
    if (axis === "y" && this.body) this.natural = this.body.offsetHeight;
    if (now() === before) return;
    this.changed();
    this.commit();
  }

  // An arrow press from the size now to the one it asks for. A press that
  // would pass the default stops on it, so the keys reach what a double press
  // returns to. Within a pixel counts as on it and moves on.
  private arrowStep(from: number, to: number, target: number | null): number {
    if (target == null) return to;
    const passes = Math.abs(from - target) > 1 && (from - target) * (to - target) < 0;
    return passes ? target : to;
  }

  private keyTo(intent: ResizeHandleKey, axis: ResizeHandleAxis): boolean {
    const x = axis !== "y";
    const y = axis !== "x";
    let moved = false;
    if ("to" in intent) {
      // The height has no most, so End on the bottom edge is not used.
      if (intent.to === "end" && !x) return false;
      if (x) {
        const { min, max } = this.widthBounds();
        moved = this.changeWidth(intent.to === "home" ? min : max) || moved;
      }
      if (y && intent.to === "home") moved = this.changeHeight(this.heightBounds().min) || moved;
    } else if (intent.axis === "x") {
      // The arrow keys follow the direction on screen: right to left, the end
      // edge is on the left, so moving left widens the frame.
      const { min, max } = this.widthBounds();
      const now = this.widthNow();
      const wider = this.rtl() ? intent.step < 0 : intent.step > 0;
      const to = wider ? Math.min(max, now + RESIZE_FRAME_STEP) : Math.max(min, now - RESIZE_FRAME_STEP);
      moved = this.changeWidth(this.arrowStep(now, to, this.defaultWidthNow()));
    } else {
      const { min } = this.heightBounds();
      const now = this.heightNow();
      const to = intent.step > 0 ? now + RESIZE_FRAME_STEP : Math.max(min, now - RESIZE_FRAME_STEP);
      const target = given(this.defaultHeight);
      moved = this.changeHeight(this.arrowStep(now, to, target == null ? null : Math.max(target, min)));
    }
    if (moved) {
      this.changed();
      this.commit();
    }
    return true;
  }

  private widthText(): string | undefined {
    const now = this.widthNow();
    return Number.isFinite(now) ? `${Math.round(now)} pixels wide` : undefined;
  }

  private heightText(): string | undefined {
    const now = this.heightNow();
    return now > 0 ? `${Math.round(now)} pixels tall` : undefined;
  }

  private edgeHandle(axis: ResizeFrameAxis): TemplateResult {
    const control = axis === "x" ? this.widthEdge : this.heightEdge;
    const bounds = axis === "x" ? this.widthBounds() : this.heightBounds();
    const now = axis === "x" ? this.widthNow() : this.heightNow();
    const valueNow = Number.isFinite(now) && now > 0 ? String(Math.round(now)) : undefined;
    const valueMax = Number.isFinite(bounds.max) ? String(Math.round(bounds.max)) : undefined;
    const valueText = axis === "x" ? this.widthText() : this.heightText();
    return html`<div class="resize-frame__handle" role="separator" tabindex="0" data-axis=${axis} data-dragging=${ifDefined(this.dragging === axis ? "" : undefined)} aria-label=${this.label} aria-orientation=${axis === "x" ? "vertical" : "horizontal"} aria-controls=${this.bodyId} aria-valuemin=${String(Math.round(bounds.min))} aria-valuemax=${ifDefined(valueMax)} aria-valuenow=${ifDefined(valueNow)} aria-valuetext=${ifDefined(valueText)} @pointerdown=${control.pointerdown} @pointermove=${control.pointermove} @pointerup=${control.pointerend} @pointercancel=${control.pointerend} @lostpointercapture=${control.pointerend} @keydown=${control.keydown} @dblclick=${control.dblclick}><span class="resize-frame__grip" aria-hidden="true"></span></div>`;
  }

  // The corner's focus stop: the pointer passes through it to the browser's
  // grip; it takes the keys and shows the keyboard ring.
  private cornerHandle(): TemplateResult {
    const axis = this.cornerAxis();
    const width = axis !== "y";
    const bounds = width ? this.widthBounds() : this.heightBounds();
    const now = width ? this.widthNow() : this.heightNow();
    const valueNow = Number.isFinite(now) && now > 0 ? String(Math.round(now)) : undefined;
    const valueMax = Number.isFinite(bounds.max) ? String(Math.round(bounds.max)) : undefined;
    const valueText = axis === "xy" ? [this.widthText(), this.heightText()].filter(Boolean).join(", ") || undefined : width ? this.widthText() : this.heightText();
    const orientation = axis === "x" ? "vertical" : axis === "y" ? "horizontal" : undefined;
    return html`<div class="resize-frame__handle" role="separator" tabindex="0" data-axis=${axis} aria-label=${this.label} aria-orientation=${ifDefined(orientation)} aria-controls=${this.bodyId} aria-valuemin=${String(Math.round(bounds.min))} aria-valuemax=${ifDefined(valueMax)} aria-valuenow=${ifDefined(valueNow)} aria-valuetext=${ifDefined(valueText)} @keydown=${this.corner.keydown}></div>`;
  }

  render() {
    const subject = this.slotted();
    const orientation = this.orientationNow();
    const handle = this.handleNow();
    const widthBounds = this.widthBounds();
    const askedWidth = given(this.width) ?? given(this.defaultWidth);
    const askedHeight = given(this.height) ?? given(this.defaultHeight);
    const resizesHeight = this.resizes("y");
    const minHeight = this.heightBounds().min;
    const padding = RESIZE_FRAME_PADDINGS.includes(this.padding) ? this.padding : "16";
    // The frame takes the width asked for, never under the minimum and never
    // over the line it measured, so it never widens a line that sizes to its
    // content (a table cell); CSS caps it too until the line is measured. The
    // height takes what was asked, and while it resizes never stands under
    // min-height.
    const style: Record<string, string> = {};
    if (askedWidth != null) style["--resize-frame-width"] = `${Math.round(clamp(askedWidth, widthBounds.min, widthBounds.max))}px`;
    if (askedHeight != null) style["--resize-frame-height"] = `${Math.round(resizesHeight ? Math.max(askedHeight, minHeight) : askedHeight)}px`;
    if (resizesHeight) style["--resize-frame-min-height"] = `${Math.round(minHeight)}px`;
    const handles =
      handle === "corner"
        ? this.cornerHandle()
        : html`${this.resizes("x") ? this.edgeHandle("x") : null}${resizesHeight ? this.edgeHandle("y") : null}`;
    return html`<div class="resize-frame" data-orientation=${orientation} data-handle=${handle} data-padding=${padding} data-border=${ifDefined(this.border ? undefined : "false")} data-dragging=${ifDefined(this.dragging ?? undefined)} style=${styleMap(style)}><div class="resize-frame__body" id=${this.bodyId} ${ref(this.bodyRef)}>${subject}</div>${handles}</div>`;
  }
}
