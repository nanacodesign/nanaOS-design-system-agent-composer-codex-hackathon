// Playground controls and templates: Drawer, Tooltip, Hover Card.

import { renderPlaygroundPropGroups } from "../../../src/patterns/playground/playground.mjs";
import { panePlaygroundStage } from "../../../src/components/pane/pane-playground.mjs";
import { panePlaygroundSections } from "./panes.mjs";
import { propDefinitions } from "../../lib/recipe-shared.mjs";
import {
  recipePropDefault,
  renderControlFieldset,
  renderRadioControl,
  renderTextareaComponentControl,
  renderHiddenValueControl,
  renderHiddenPropControl,
  renderBooleanControl,
  renderContentSlotsControl,
  playgroundDefaultProps,
  playgroundLabelDefault,
  renderAppearanceControl,
  descriptionApiControls,
  renderVisibleControlFieldset,
} from "./controls.mjs";

export function drawerPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const flag = (name) => defaults[name] === true || defaults[name] === "true";
  // The Drawer's own props lead; a Divider, then the Pane it holds. The Drawer
  // places its close in the Pane's close region while show-close is on.
  const drawerProps = [
    renderControlFieldset(
      "side",
      renderRadioControl("side", recipe.variants?.side ?? ["bottom", "left", "right", "top"], defaults.side ?? "bottom"),
    ),
    renderControlFieldset("floating", renderBooleanControl("floating", "floating", flag("floating"))),
    renderControlFieldset(
      "size",
      renderRadioControl("size", recipe.variants?.size ?? ["400", "fluid-90", "fullscreen"], defaults.size ?? "400"),
      {
        infoNote:
          "The sheet's size along its axis, in Dialog's words. 400 is the default bound; fluid-90 takes 90% of the window and keeps the page in view beside it, where a press closes the sheet; fullscreen fills the window with square corners. With floating the card keeps its 8 inset and rounded corners at every size.",
      },
    ),
    renderControlFieldset(
      "dismiss-on-back",
      renderBooleanControl("dismissOnBack", "dismiss-on-back", flag("dismissOnBack")),
      {
        infoNote:
          "The browser's Back closes the drawer and the page stays where it was. Opening adds one history entry; the close button, Escape and a swipe take it off again, so the next Back leaves the page.",
      },
    ),
    renderControlFieldset(
      "swipe-handle",
      renderBooleanControl("swipeHandle", "swipe-handle", flag("swipeHandle")),
      {
        infoNote:
          "Adds a visible grab handle to show where users can drag the drawer. It does not change dismissal rules; swipe-to-dismiss controls whether a drag can close the drawer.",
      },
    ),
    renderControlFieldset(
      "non-modal",
      renderBooleanControl("nonModal", "non-modal", flag("nonModal")),
      {
        infoNote:
          "Keeps the drawer non-blocking: the page remains scrollable and interactive, with no backdrop, focus trap, or scroll lock. Use it for persistent tools or reference content.",
      },
    ),
    renderControlFieldset(
      "disable-pointer-dismissal",
      renderBooleanControl("disablePointerDismissal", "disable-pointer-dismissal", flag("disablePointerDismissal")),
      {
        infoNote:
          "A press on the backdrop, or outside a non-modal drawer, no longer closes it. The close button, Escape and a swipe still do.",
      },
    ),
    renderControlFieldset(
      "snap-points",
      renderBooleanControl("snapPoints", "snap-points", flag("snapPoints")),
      {
        infoNote:
          "Lets a vertical drawer settle at several heights as users drag it. snap-point-values defines the heights; the handle is shown automatically. It applies only to top and bottom drawers.",
      },
    ),
    renderControlFieldset(
      "show-close",
      renderBooleanControl("showClose", "show-close", defaults.showClose === undefined ? true : flag("showClose")),
      {
        infoNote:
          "The Drawer's one dismissal, placed in the Pane's close region. Turn it off when a footer action already dismisses.",
      },
    ),
    ...[
      "showHeading",
      "snapPointValues",
      "snapPoint",
      "swipeToDismiss",
      "dismissOnEscape",
      "closeLabel",
    ].map((name) => renderHiddenPropControl(recipe, name, defaults[name] ?? "")),
  ]
    .filter(Boolean)
    .join("\n\n");
  return renderPlaygroundPropGroups([
    { title: "Drawer Props", content: drawerProps },
    ...panePlaygroundSections({ props: ["appearance"], exclude: ["close"], section: (title) => `Pane ${title}`, dividerBefore: true }),
  ]);
}

export function drawerPlaygroundHtmlTemplate() {
  const drawerId = "drawer-playground-drawer";
  return `<n-button size="14" surface="outlined" shape="round" data-live-preview-action="open" data-live-preview-target="${drawerId}" onclick="document.getElementById('${drawerId}').open=true"><span class="button__label">Open Drawer</span></n-button><n-drawer id="${drawerId}" side="{{side}}"{{#floating}} floating{{/floating}} size="{{size}}"{{#dismissOnBack}} dismiss-on-back{{/dismissOnBack}}{{#swipeHandle}} swipe-handle{{/swipeHandle}}{{#nonModal}} non-modal{{/nonModal}}{{#disablePointerDismissal}} disable-pointer-dismissal{{/disablePointerDismissal}}{{#snapPoints}} snap-points{{#snapPointValues}} snap-point-values="{{snapPointValues}}"{{/snapPointValues}}{{#snapPoint}} snap-point="{{snapPoint}}"{{/snapPoint}}{{/snapPoints}}{{^showClose}} show-close="false"{{/showClose}}{{^swipeToDismiss}} swipe-to-dismiss="false"{{/swipeToDismiss}}{{^dismissOnEscape}} dismiss-on-escape="false"{{/dismissOnEscape}}{{#closeLabel}} close-label="{{closeLabel}}"{{/closeLabel}}>${panePlaygroundStage({ attributes: ' appearance="{{appearance}}"' })}</n-drawer>`;
}

export function tooltipPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const variants = recipe.variants ?? {};

  const props = [
    renderHiddenValueControl(
      "label",
      defaults.label ?? playgroundLabelDefault(recipe, defaultExample)
    ),
    renderContentSlotsControl(recipe),
    renderHiddenValueControl("startIcon", "star"),
    renderHiddenValueControl("endText", "⌘K"),
    renderControlFieldset(
      "side",
      renderRadioControl(
        "side",
        variants.side ?? ["top", "right", "bottom", "left"],
        defaults.side ?? "top"
      )
    ),
    renderControlFieldset(
      "size",
      renderRadioControl(
        "size",
        variants.size ?? ["14", "16", "18"],
        defaults.size ?? "16"
      )
    ),
    renderControlFieldset(
      "shape",
      renderRadioControl(
        "shape",
        variants.shape ?? ["rectangle", "round"],
        defaults.shape ?? "round"
      )
    ),
    renderControlFieldset(
      "arrow",
      renderBooleanControl("arrow", "arrow", defaults.arrow ?? true)
    ),
    renderControlFieldset(
      "surface",
      renderRadioControl(
        "surface",
        variants.surface ?? ["solid", "inverse", "elevated", "outlined"],
        defaults.surface ?? "solid"
      )
    ),
    renderControlFieldset(
      "content slot",
      renderRadioControl(
        "contentSlot",
        [
          { value: "text", label: "text" },
          { value: "list", label: "list" },
        ],
        "text"
      )
    ),
    renderVisibleControlFieldset(
      "content",
      renderTextareaComponentControl("content", "Hello world!", {
        label: "Content",
        rows: "2",
        showLabel: false,
      }),
      {
        extraAttrs: 'data-playground-visible-when="contentSlot:text"',
      }
    ),
    renderHiddenValueControl("delay", defaults.delay ?? "0"),
    renderHiddenValueControl("closeDelay", defaults.closeDelay ?? "100"),
  ];
  const capabilities = [
    renderControlFieldset(
      "dismiss-on-press",
      renderBooleanControl("dismissOnPress", "dismiss-on-press", defaults.dismissOnPress === true || defaults.dismissOnPress === "true"),
      {
        infoNote: "A press on the trigger closes the hint at once without blocking the trigger's own action, and it stays closed for the rest of that hover or focus visit. For a button that opens a menu.",
      },
    ),
  ];
  return renderPlaygroundPropGroups([
    { title: "Tooltip Props", content: props.filter(Boolean).join("\n\n"), attributes: { "data-playground-section": "tooltip-props" } },
    { title: "Capabilities", content: capabilities.join("\n\n"), attributes: { "data-playground-section": "tooltip-capabilities" } },
  ]);
}

export function tooltipPlaygroundHtmlTemplate() {
  return `<n-tooltip slots="{{slots}}"{{#label}} label="{{label}}"{{/label}} side="{{side}}" size="{{size}}" shape="{{shape}}" arrow="{{arrow}}" surface="{{surface}}"{{#delay}} delay="{{delay}}"{{/delay}}{{#closeDelay}} close-delay="{{closeDelay}}"{{/closeDelay}}{{#dismissOnPress}} dismiss-on-press{{/dismissOnPress}}>{{#slotsStartIcon}}
  <span slot="start" data-content-slot="start-icon" class="icon icon--symbol" aria-hidden="true">{{startIcon}}</span>{{/slotsStartIcon}}{{#contentSlotText}}
  <span class="tooltip__text">{{content}}</span>{{/contentSlotText}}{{#contentSlotList}}
  <ul class="compact-bulleted-list">
    <li><span class="content-block__text">filled: uses a solid background.</span></li>
    <li><span class="content-block__text">outlined: uses a visible border with a quieter background.</span></li>
    <li><span class="content-block__text">text: uses a component-specific text treatment without implying navigation.</span></li>
  </ul>{{/contentSlotList}}{{#slotsEndShortcut}}
  <n-tag slot="end" data-content-slot="end-shortcut" surface="filled" size="14" shape="rectangle">{{endText}}</n-tag>{{/slotsEndShortcut}}{{#slotsEndIcon}}
  <span slot="end" data-content-slot="end-icon" class="icon" aria-hidden="true">info</span>{{/slotsEndIcon}}
</n-tooltip>`;
}

export function tooltipPlaygroundContractTemplate() {
  return `{
  "component": "Tooltip",
  "properties": {
    "label": "{{label}}",
    {{#contentSlotText}}"content": "{{content}}",{{/contentSlotText}}
    {{#contentSlotList}}"content": "• filled: uses a solid background.\\n• outlined: uses a visible border with a quieter background.\\n• text: uses a component-specific text treatment without implying navigation.",{{/contentSlotList}}
    "side": "{{side}}",
    "size": "{{size}}",
    "shape": "{{shape}}",
    "arrow": {{arrow}},
    "surface": "{{surface}}",
    "delay": "{{delay}}",
    "close-delay": "{{closeDelay}}",
    "dismiss-on-press": {{dismissOnPress}}
  },
  "slots": "{{slots}}",
  "content": { "startIcon": "{{startIcon}}", "endText": "{{endText}}" }
}`;
}

export function hoverCardPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const variants = recipe.variants ?? {};
  const flag = (name) => defaults[name] === true || defaults[name] === "true";
  const triggerSurfaces = propDefinitions(recipe).find((prop) => prop.name === "triggerSurface")?.type ?? ["link", "outlined"];
  // inline stays out: the Playground keeps the trigger so hover and focus can
  // be tried (the recipe's inline constraint).
  const props = [
    renderControlFieldset(
      "surface",
      renderRadioControl("surface", variants.surface, defaults.surface, { defaultValue: recipePropDefault(recipe, "surface") }),
    ),
    renderAppearanceControl(),
    renderControlFieldset(
      "trigger-surface",
      renderRadioControl("triggerSurface", triggerSurfaces, defaults.triggerSurface, { defaultValue: recipePropDefault(recipe, "triggerSurface") }),
      {
        infoNote: "• link (default): the trigger is an anchor to href, and the built-in card follows it when pressed.\n• outlined: a native outlined button, for a preview that goes nowhere.\nThe Playground starts on outlined: its trigger has no href, so a link here would point at #.",
      },
    ),
    renderContentSlotsControl(recipe, "slots", {
      selected: ["heading", "description"],
      infoNote: "Parts of the built-in card, top to bottom: image (16-9, cover), heading, description, tag, in any combination. image, heading, description and tag make a link preview.",
    }),
    renderControlFieldset(
      "truncate",
      renderRadioControl("truncate", variants.truncate ?? ["none", "ellipsis", "fade"], defaults.truncate ?? recipePropDefault(recipe, "truncate"), { defaultValue: recipePropDefault(recipe, "truncate") }),
      { infoNote: "none wraps the heading. ellipsis keeps it to one line and cuts it with an ellipsis before it would wrap; fade keeps it to one line and fades out the end of a heading that runs past the card. The description still wraps." },
    ),
    renderControlFieldset(
      "border-radius",
      renderRadioControl(
        "borderRadius",
        variants.borderRadius ?? ["8", "12", "16", "20", "24"],
        defaults.borderRadius ?? "8"
      )
    ),
    renderControlFieldset(
      "side",
      renderRadioControl(
        "side",
        variants.side ?? ["top", "right", "bottom", "left"],
        defaults.side ?? "bottom"
      )
    ),
    renderControlFieldset(
      "align",
      renderRadioControl(
        "align",
        variants.align ?? ["start", "center", "end"],
        defaults.align ?? "center"
      )
    ),
    renderHiddenValueControl("delay", "0"),
    renderHiddenValueControl("closeDelay", "0"),
  ];
  const capabilities = [
    renderControlFieldset(
      "interactive",
      renderBooleanControl("interactive", "interactive", flag("interactive")),
      {
        infoNote: "The card holds choices of its own, like a submenu: hover or a press on the trigger opens it, focus alone does not, and the trigger reports aria-expanded instead of aria-describedby. Focus inside keeps it open; Escape closes only the card.",
      },
    ),
  ];
  return renderPlaygroundPropGroups([
    { title: "Hover Card Props", content: props.filter(Boolean).join("\n\n"), attributes: { "data-playground-section": "hover-card-props" } },
    { title: "Capabilities", content: capabilities.join("\n\n"), attributes: { "data-playground-section": "hover-card-capabilities" } },
  ]);
}

// The sample payloads: a wide placeholder stands in for a page's og:image.
const LINK_PREVIEW_IMAGE = "/assets/placeholders/media/object-blue-orb.webp";
const PLAYGROUND_DESCRIPTION = "Supplemental details help readers decide whether to open the full reference.";

export function hoverCardPlaygroundHtmlTemplate() {
  return `<n-hover-card label="Typography" trigger-surface="{{triggerSurface}}" appearance="{{appearance}}" border-radius="{{borderRadius}}" side="{{side}}" align="{{align}}" slots="{{slots}}" truncate="{{truncate}}"{{#interactive}} interactive{{/interactive}}{{#delay}} delay="{{delay}}"{{/delay}}{{#closeDelay}} close-delay="{{closeDelay}}"{{/closeDelay}}{{#slotsHeading}} heading="Typography"{{/slotsHeading}}{{#slotsDescription}} description="${PLAYGROUND_DESCRIPTION}"{{/slotsDescription}}{{#slotsImage}} image="${LINK_PREVIEW_IMAGE}" image-alt=""{{/slotsImage}}{{#slotsTag}} tag="Foundations"{{/slotsTag}}></n-hover-card>`;
}

export function hoverCardPlaygroundContractTemplate() {
  return `{
  "component": "Hover Card",
  "properties": {
    "surface": "{{surface}}",
    "appearance": "{{appearance}}",
    "trigger-surface": "{{triggerSurface}}",
    "slots": "{{slots}}",
    "truncate": "{{truncate}}",
    "interactive": {{interactive}},
    "border-radius": "{{borderRadius}}",
    "side": "{{side}}",
    "align": "{{align}}",
    "delay": "{{delay}}",
    "close-delay": "{{closeDelay}}"
  },
  "content": {
    "heading": "{{#slotsHeading}}Typography{{/slotsHeading}}",
    "description": "{{#slotsDescription}}${PLAYGROUND_DESCRIPTION}{{/slotsDescription}}",
    "image": "{{#slotsImage}}${LINK_PREVIEW_IMAGE}{{/slotsImage}}",
    "tag": "{{#slotsTag}}Foundations{{/slotsTag}}"
  },
  "interactive": true
}`;
}
