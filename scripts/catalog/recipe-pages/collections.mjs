// Playground controls and templates: Accordion, Avatar, Card, Breadcrumb,
// Table of Contents, Info Grid, Diagram, Empty, List, Table,
// Scroll Area, Skeleton.

import {
  TEXT_COMPOSITION_SIZE_VALUES,
  resolveTextCompositionSize,
} from "../../../src/capabilities/text-composition-size.mjs";
import {
  TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS,
  TABLE_OF_CONTENTS_PLAYGROUND_TITLE,
  renderTableOfContentsPlaygroundArticleMarkup,
} from "../../../src/catalog/pages/components/table-of-contents-playground.mjs";
import { renderConfigurationField } from "../../../src/patterns/configuration/configuration.mjs";
import { renderPlaygroundPropGroups } from "../../../src/patterns/playground/playground.mjs";
import { escapeHtml, propDefinitions, kebabAttrName } from "../../lib/recipe-shared.mjs";
import { renderAddressCompositionMarkup } from "./markup.mjs";
import {
  displayPropName,
  renderControlFieldset,
  playgroundAxisVisibilityAttrs,
  recipePropDefault,
  renderRadioControl,
  renderNumberControl,
  renderHiddenValueControl,
  renderHiddenBooleanControl,
  renderSelectControl,
  renderBooleanControl,
  renderControlBody,
  renderCheckboxListControl,
  renderContentSlotsControl,
  playgroundDefaultProps,
  playgroundLabelDefault,
  playgroundControlGuidance,
  playgroundPropGroup,
  descriptionApiControls,
  renderVisibleControlFieldset,
} from "./controls.mjs";

export function accordionPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const defaultItems = defaults.items ?? "Overview,Details,History";
  const defaultOpen = defaults.open ?? "overview";
  const radiusProp = propDefinitions(recipe).find(
    (prop) => prop.name === "borderRadius"
  );
  const sizeProp = propDefinitions(recipe).find(
    (prop) => prop.name === "size"
  );
  const radiusOptions = Array.isArray(radiusProp?.type)
    ? radiusProp.type
    : ["0", "4", "8", "16", "32"];
  const sizeOptions = Array.isArray(sizeProp?.type)
    ? sizeProp.type
    : ["4", "8", "12", "16", "20", "24"];
  return [
    `<input type="hidden" data-prop="items" value="${escapeHtml(
      defaultItems
    )}">`,
    `<input type="hidden" data-prop="open" value="${escapeHtml(defaultOpen)}">`,
    renderControlFieldset(
      "open-mode",
      renderRadioControl(
        "openMode",
        ["single", "multiple"],
        defaults.openMode ?? recipePropDefault(recipe, "openMode"),
        { defaultValue: recipePropDefault(recipe, "openMode") }
      )
    ),
    // loop-focus is on by default, so its Switch starts checked and off writes
    // loop-focus="false".
    renderControlFieldset(
      "loop-focus",
      renderBooleanControl(
        "loopFocus",
        "loop-focus",
        String(defaults.loopFocus ?? recipePropDefault(recipe, "loopFocus")) !== "false"
      ),
      { infoNote: "ArrowDown on the last trigger moves focus to the first, and ArrowUp on the first moves it to the last. Off, focus stops at either end." }
    ),
    renderHiddenBooleanControl("disabled", defaults.disabled),
    renderControlFieldset(
      "border",
      renderBooleanControl(
        "border",
        "border",
        defaults.border === true || defaults.border === "true"
      )
    ),
    renderControlFieldset(
      "border-radius",
      renderRadioControl(
        "borderRadius",
        radiusOptions,
        defaults.borderRadius ?? recipePropDefault(recipe, "borderRadius"),
        { defaultValue: recipePropDefault(recipe, "borderRadius") }
      )
    ),
    renderControlFieldset(
      "card",
      renderBooleanControl(
        "card",
        "card",
        defaults.card === true || defaults.card === "true"
      )
    ),
    ...descriptionApiControls(recipe, defaults, {
      infoNote: "Turn on to add supporting copy below the card heading. Enable Card to see this Description in the preview.",
    }),
    renderControlFieldset(
      "size",
      renderRadioControl("size", sizeOptions, defaults.size ?? "16")
    ),
    renderControlFieldset(
      "appearance",
      renderRadioControl("appearance", recipe.variants?.appearance ?? ["neutral", "brand"], defaults.appearance ?? "neutral")
    ),
  ].join("\n\n");
}

export function accordionPlaygroundHtmlTemplate() {
  return `{{#card}}<n-accordion appearance="{{appearance}}" items="What subscription plans do you offer?,How does billing work?,How do I cancel my subscription?" open="what-subscription-plans-do-you-offer" card heading="Subscription & Billing"{{#descriptionEnabled}} description="{{description}}"{{/descriptionEnabled}}{{#borderRadius}} border-radius="{{borderRadius}}"{{/borderRadius}} size="{{size}}" open-mode="{{openMode}}"{{^loopFocus}} loop-focus="false"{{/loopFocus}}{{#disabled}} disabled{{/disabled}}>
  <span slot="panel-0">We offer three subscription tiers: Starter ($9/month), Professional ($29/month), and Enterprise ($99/month). Each plan includes increasing storage limits, API access, priority support, and team collaboration features.</span>
  <span slot="panel-1">Billing occurs automatically at the start of each billing cycle. We accept all major credit cards, PayPal, and ACH transfers for enterprise customers. You'll receive an invoice via email after each payment.</span>
  <span slot="panel-2">You can cancel your subscription anytime from your account settings. There are no cancellation fees or penalties. Your access will continue until the end of your current billing period.</span>
</n-accordion>{{/card}}{{^card}}<n-accordion appearance="{{appearance}}" items="{{items}}" open="{{open}}"{{#borderRadius}} border-radius="{{borderRadius}}"{{/borderRadius}} size="{{size}}"{{#border}} border{{/border}} open-mode="{{openMode}}"{{^loopFocus}} loop-focus="false"{{/loopFocus}}{{#disabled}} disabled{{/disabled}}>
  <span slot="panel-0">Design tokens are named decisions for color, spacing, type, motion, and shape. Components read semantic tokens instead of raw values.</span>
  <span slot="panel-1">Create a component when a pattern needs reusable behavior, accessibility guarantees, and a stable API surface.</span>
  <span slot="panel-2">Recipe axes live in metadata so previews, contracts, and package wrappers stay in sync.</span>
  <span slot="panel-3">Accessibility rules live in src/rules and are treated as system rules, not optional styling.</span>
  <span slot="panel-4">Recipe previews are generated from component recipes and verified through catalog handoff checks.</span>
</n-accordion>{{/card}}`;
}

export function cardPlaygroundControls(recipe) {
  // Three sections: the card itself, its picture, and its select slot. The
  // Select section follows the select slot: off, its controls rest disabled.
  const card = [
    renderContentSlotsControl(recipe),
    renderControlFieldset("interactive", renderBooleanControl("interactive", "interactive", false), { infoNote: "Enables Card feedback for action compositions. Supply a native Button for keyboard activation; the Card itself remains an article." }),
    renderControlFieldset("selected", renderBooleanControl("selected", "selected", false), { infoNote: "Draws the card selected: a primary border on a framed card, or round the picture of a separate placement. With the select slot on, it checks the slot's Checkbox, which draws the same state." }),
    renderControlFieldset(
      "surface",
      renderRadioControl(
        "surface",
        recipe.variants.surface,
        recipe.defaults.surface
      )
    ),
    // The Card's own radii, from its recipe: never the union of radii across
    // components (a Card has no 800).
    renderControlFieldset(
      "border-radius",
      renderRadioControl(
        "borderRadius",
        recipe.variants.borderRadius,
        recipe.defaults.borderRadius,
        { defaultValue: recipePropDefault(recipe, "borderRadius") }
      )
    ),
    renderControlFieldset(
      "size",
      renderRadioControl("size", ["14", "16", "18"], "16")
    ),
    renderControlFieldset(
      "truncate",
      renderRadioControl("truncate", recipe.variants.truncate, recipe.defaults.truncate),
      { infoNote: "none wraps every line of the copy. ellipsis keeps the title, the body and the tag row to one line each and ends what does not fit in an ellipsis." }
    ),
    renderControlFieldset(
      "hoverEffects",
      renderCheckboxListControl("hoverEffects", recipe.variants.hoverEffects, recipe.defaults.hoverEffects.split(/\s+/), { separator: " " }),
      { infoNote: "Applies to a Card with click-area card or an interactive action Card. The preview's title is the card's link while the footer slot is off; nested actions keep their own feedback. Select any combination; clear all to disable effects without removing the link." }
    ),
    renderControlFieldset(
      "click-area",
      // The Playground's card starts as a link card (its title the primary
      // action, the whole card its target), so hover, press and the edge ring
      // show at once; the prompt still diffs against the public default action.
      renderRadioControl("clickArea", recipe.variants.clickArea, "card", { defaultValue: recipe.defaults.clickArea }),
      { infoNote: "card makes the whole card the target of its primary action: the title link, or the footer Open button when the footer slot is on. That action stays the one keyboard stop, its keyboard ring is drawn on the card's edge, and a click anywhere else on the card follows it. The preview's Open shows the video in a Dialog." }
    ),
  ];
  const media = [
    renderControlFieldset(
      "media-placement",
      renderRadioControl(
        "mediaPlacement",
        recipe.variants.mediaPlacement,
        recipe.defaults.mediaPlacement
      )
    ),
    renderControlFieldset(
      "media-ratio",
      renderRadioControl("mediaRatio", ["16-9", "3-2", "1-1"], "16-9")
    ),
    renderControlFieldset(
      "media-border",
      renderRadioControl("mediaBorder", ["none", "auto"], "none")
    ),
    renderControlFieldset(
      "media-size",
      renderRadioControl("mediaSize", ["auto", "match-content"], "auto")
    ),
    renderControlFieldset(
      "media-tone",
      renderRadioControl("mediaTone", recipe.variants.mediaTone, recipe.defaults.mediaTone)
    ),
    renderControlFieldset(
      "media-playback",
      renderRadioControl("mediaPlayback", recipe.variants.mediaPlayback, recipe.defaults.mediaPlayback),
      { infoNote: "hover swaps the preview image for a muted video loop. It plays while the pointer is over the card or focus is inside it." }
    ),
    renderControlFieldset(
      "media-loading",
      renderBooleanControl("mediaLoading", "media-loading", false),
      { infoNote: "The picture's file is still uploading: the picture rests grey and still, and a Spinner turns at its centre. The card's words say how far it is." }
    ),
  ];
  const select = [
    renderControlFieldset(
      "shape",
      renderRadioControl("selectShape", ["rectangle", "round"], "rectangle"),
      { infoNote: "The shape of the Checkbox in the select slot, its own shape prop: rectangle is a box, round a circle." }
    ),
    renderControlFieldset(
      "select-placement",
      renderRadioControl("selectPlacement", recipe.variants.selectPlacement, recipe.defaults.selectPlacement),
      { infoNote: "The corner of the picture the select slot stands in: top-start, as a file grid shows it, or bottom-end, as a photo grid shows it." }
    ),
    renderControlFieldset(
      "select-visibility",
      renderRadioControl("selectVisibility", recipe.variants.selectVisibility, recipe.defaults.selectVisibility),
      { infoNote: "auto-hide shows the slot on hover, on keyboard focus and while it is checked. On a touch screen it stays hidden and a held touch presses it." }
    ),
  ];
  return renderPlaygroundPropGroups([
    playgroundPropGroup("Card Props", "card-props", card),
    playgroundPropGroup("Media", "card-media", media),
    playgroundPropGroup("Select slot", "card-select", select, {
      attributes: {
        "data-playground-enabled-when": "slots:select",
        // The section says how it turns on: it rests disabled until then.
        description: "Check select in slots, under Card Props, to put a Checkbox in the card. These options then apply to it.",
      },
    }),
  ]);
}

export function cardPlaygroundHtmlTemplate() {
  const topAction = `<n-button class="card__action" size="14" surface="transparent" shape="round" slots="icon-only" icon="more_vert" label="Open menu"></n-button>`;
  // A card-wide click area forwards to this marked action, which opens the
  // preview Dialog the way the Dialog Playground opens its own.
  const dialogId = "card-playground-dialog";
  const footerAction = `<n-button size="14" surface="filled" slots="label" label="Open"{{#clickAreaCard}} data-card-primary-action aria-haspopup="dialog" data-live-preview-action="open" data-live-preview-target="${dialogId}" onclick="document.getElementById('${dialogId}').open=true"{{/clickAreaCard}}></n-button>`;
  const video = `src="/assets/placeholders/media/objects-loop.mp4" poster="/assets/placeholders/media/objects-loop-poster.jpg"`;
  const dialog = `{{#clickAreaCard}}<n-dialog id="${dialogId}" heading="Card preview" size="600"><n-media><video ${video} controls playsinline preload="metadata"></video></n-media></n-dialog>{{/clickAreaCard}}`;
  // A link never wraps the Card (its name would be empty): the title holds it.
  const titleLinkOpen = `{{^interactive}}{{^slotsFooter}}<a href="#card-playground" data-card-primary-action>{{/slotsFooter}}{{/interactive}}`;
  const titleLinkClose = `{{^interactive}}{{^slotsFooter}}</a>{{/slotsFooter}}{{/interactive}}`;
  // This catalog-owned content explicitly follows Card size. Consumer slot
  // markup remains opaque to Card.
  const composition = TEXT_COMPOSITION_SIZE_VALUES.map((size) => {
    // The description stands one size under the title (nana, 2026-11-22):
    // 14/12, 16/14 and 18/16 at the three card sizes.
    const resolved = resolveTextCompositionSize({
      address: "g16/title:16/body:14",
      baseSize: "16",
      anchor: "title",
    }, size);
    // The title is the card's link, its primary action, while no footer
    // Open button is; an interactive card has no link.
    return `{{#size${size}}}${renderAddressCompositionMarkup(resolved.id, {
      title: "Card preview",
      body: "nanaOS {{surface}} card surface.",
    }).replace(">Card preview<", `>${titleLinkOpen}Card preview${titleLinkClose}<`)}{{/size${size}}}`;
  }).join("");
  const actionPlacement = `{{#slotsTopAction}}{{#slotsFooter}}both{{/slotsFooter}}{{^slotsFooter}}top{{/slotsFooter}}{{/slotsTopAction}}{{^slotsTopAction}}{{#slotsFooter}}footer{{/slotsFooter}}{{^slotsFooter}}none{{/slotsFooter}}{{/slotsTopAction}}`;
  const media = `{{#mediaPlaybackHover}}<video class="card__media" ${video} muted loop playsinline preload="none" aria-hidden="true"></video>{{/mediaPlaybackHover}}{{^mediaPlaybackHover}}<img class="card__media" src="/assets/placeholders/media/object-blue-orb.webp" alt="">{{/mediaPlaybackHover}}`;
  const leading = `{{#slotsLeading}}<n-avatar class="card__leading" size="32" fallback="NA" alt="Nana"></n-avatar>{{/slotsLeading}}`;
  const content = `${leading}{{#slotsContent}}${composition}{{/slotsContent}}{{#slotsTopAction}}${topAction}{{/slotsTopAction}}`;
  const mediaBehavior = `{{#mediaToneGrayscale}} media-tone="grayscale"{{/mediaToneGrayscale}}{{#mediaPlaybackHover}} media-playback="hover"{{/mediaPlaybackHover}}{{#mediaLoading}} media-loading{{/mediaLoading}}`;
  // The select slot holds a Checkbox, which says the selected state itself;
  // without the slot, selected is written on the card.
  const selection = `{{^slotsSelect}}{{#selected}} selected{{/selected}}{{/slotsSelect}}{{#slotsSelect}} select-placement="{{selectPlacement}}" select-visibility="{{selectVisibility}}"{{/slotsSelect}}`;
  // The media tag: a video's length over the picture's bottom start corner.
  const mediaTag = `{{#slotsMediaTag}}<n-tag slot="media-tag" size="14">0:08</n-tag>{{/slotsMediaTag}}`;
  const select = `{{#slotsSelect}}<n-checkbox slot="select" floating{{#selectShapeRound}} shape="round"{{/selectShapeRound}}{{#selected}} checked{{/selected}} label="Select Card preview" show-label="false" click-area="control"></n-checkbox>{{/slotsSelect}}`;
  return `<n-card{{#interactive}} interactive{{/interactive}}${selection} hover-effects="{{hoverEffects}}" surface="{{surface}}" border-radius="{{borderRadius}}" size="{{size}}"{{#slotsMedia}} media-placement="{{mediaPlacement}}" media-ratio="{{mediaRatio}}" media-border="{{mediaBorder}}" media-size="{{mediaSize}}"${mediaBehavior}{{/slotsMedia}}{{#clickAreaCard}} click-area="card"{{/clickAreaCard}}{{#truncateEllipsis}} truncate="ellipsis"{{/truncateEllipsis}} action-placement="${actionPlacement}">{{#slotsMedia}}{{#mediaPlacementTop}}${media}{{/mediaPlacementTop}}{{#mediaPlacementTopInner}}${media}{{/mediaPlacementTopInner}}{{#mediaPlacementTopSeparate}}${media}{{/mediaPlacementTopSeparate}}{{#mediaPlacementInlineStart}}${media}{{/mediaPlacementInlineStart}}{{#mediaPlacementInlineStartInner}}${media}{{/mediaPlacementInlineStartInner}}{{#mediaPlacementInlineStartSeparate}}${media}{{/mediaPlacementInlineStartSeparate}}{{/slotsMedia}}${select}${mediaTag}${content}{{#slotsFooter}}<div class="card__footer">${footerAction}</div>{{/slotsFooter}}{{#slotsMedia}}{{#mediaPlacementBottom}}${media}{{/mediaPlacementBottom}}{{#mediaPlacementBottomInner}}${media}{{/mediaPlacementBottomInner}}{{#mediaPlacementBottomSeparate}}${media}{{/mediaPlacementBottomSeparate}}{{#mediaPlacementInlineEnd}}${media}{{/mediaPlacementInlineEnd}}{{#mediaPlacementInlineEndInner}}${media}{{/mediaPlacementInlineEndInner}}{{#mediaPlacementInlineEndSeparate}}${media}{{/mediaPlacementInlineEndSeparate}}{{/slotsMedia}}</n-card>${dialog}`;
}

// Breadcrumb's public booleans. Each is one horizontal Field with a checkbox,
// never an off/on choice; its explanation is the Field help note.
const BREADCRUMB_PLAYGROUND_BOOLEANS = Object.freeze([
  Object.freeze({
    prop: "collapse",
    infoNote: "Hides the middle items behind an overflow button and keeps the first, previous, and current items visible until the trail is expanded.",
  }),
  Object.freeze({
    prop: "underline",
    infoNote: "Underlines interactive breadcrumb text on hover and focus-visible so the state does not rely on color alone.",
  }),
]);

export function breadcrumbPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const truncate = renderControlFieldset(
    "truncate",
    renderRadioControl("truncate", recipe.variants?.truncate ?? ["none", "ellipsis", "fade"], defaults.truncate ?? recipePropDefault(recipe, "truncate"), {
      defaultValue: recipePropDefault(recipe, "truncate"),
    }),
    { infoNote: "none lets item labels wrap. ellipsis and fade keep the trail on one line and cap each item label by rendered text width: ellipsis cuts a capped label with an ellipsis, fade fades out the end of one that runs past its cap. The first item stays uncapped." }
  );
  return [
    truncate,
    ...BREADCRUMB_PLAYGROUND_BOOLEANS.map(({ prop, infoNote }) =>
      renderControlFieldset(
        prop,
        renderBooleanControl(prop, prop, defaults[prop]),
        { infoNote }
      )
    ),
  ].join("\n\n");
}

export function breadcrumbPlaygroundHtmlTemplate() {
  return `<n-breadcrumb label="Breadcrumb" truncate="{{truncate}}"{{#collapse}} collapse{{/collapse}}{{#underline}} underline{{/underline}} items="Home,Documentation,Components,Navigation patterns,Breadcrumb" href="#,#,#,#,"></n-breadcrumb>`;
}

export function breadcrumbPlaygroundContractTemplate() {
  return `{
  "component": "Breadcrumb",
  "properties": {
    "label": "Breadcrumb",
    "truncate": "{{truncate}}",
    "collapse": {{collapse}},
    "underline": {{underline}},
    "items": "Home,Documentation,Components,Navigation patterns,Breadcrumb",
    "href": "#,#,#,#,"
  }
}`;
}

// Every row links to a real heading in the Playground article, including one
// h3 sub-section with a label long enough to wrap in the opened panel.
function tableOfContentsPlaygroundRowsTemplate() {
  return TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS.map(({ id, kind, label }, index) => `<a class="table-of-contents__link${kind === "h2" ? "" : " table-of-contents__link-sub"} list__item${index === 0 ? " is-current" : ""}" href="#${id}"${index === 0 ? ' aria-current="location"' : ""}>
    {{#slotsStartIcon}}<span class="list__item-icon icon" data-content-slot="start-icon" aria-hidden="true">article</span>{{/slotsStartIcon}}
    {{#slotsAvatar}}<n-avatar class="list__item-icon" data-content-slot="avatar" src="/assets/placeholders/avatars/nana.png" size="24" fallback="NA" alt="${label}"></n-avatar>{{/slotsAvatar}}
    {{#slotsStartTag}}<n-tag class="list__item-icon" data-content-slot="start-tag" size="14">New</n-tag>{{/slotsStartTag}}
    <span class="list__item-label">${label}</span>
    {{#slotsEndIcon}}<span class="list__item-end icon" data-content-slot="end-icon" aria-hidden="true">arrow_forward</span>{{/slotsEndIcon}}
    {{#slotsEndTag}}<n-tag class="list__item-end" data-content-slot="end-tag" size="14">3</n-tag>{{/slotsEndTag}}
    {{#slotsMeta}}<span class="list__item-end" data-content-slot="meta">${index + 1}</span>{{/slotsMeta}}
  </a>`).join("\n");
}

export function tableOfContentsPlaygroundHtmlTemplate() {
  const rows = tableOfContentsPlaygroundRowsTemplate();
  return `<div class="toc-playground-layout">
  <article class="toc-playground-article" aria-labelledby="${TABLE_OF_CONTENTS_PLAYGROUND_TITLE.id}">
    ${renderTableOfContentsPlaygroundArticleMarkup()}
  </article>
  <n-table-of-contents{{#label}} label="{{label}}"{{/label}}{{#modeRail}} mode="rail"{{/modeRail}}{{^modeRail}} mode="list"{{/modeRail}}{{#modeRail}} panel="{{panel}}"{{/modeRail}} position="{{position}}" surface="{{surface}}" list-item-surface="{{listItemSurface}}"{{#appearanceBrand}} appearance="brand"{{/appearanceBrand}}{{#borderRadius}} border-radius="{{borderRadius}}"{{/borderRadius}} size="{{size}}" slots="{{slots}}"{{^animation}} animation="false"{{/animation}}>
    ${rows}
  </n-table-of-contents>
</div>`;
}

export function listPlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const variants = recipe.variants ?? {};

  const radio = (name, fallback = []) =>
    renderRadioControl(name, variants[name] ?? fallback, defaults[name] ?? "", {
      defaultValue: recipePropDefault(recipe, name),
    });
  const accessoryVerticalAlign = (name) =>
    renderRadioControl(
      name,
      variants[name] ?? ["start", "center", "end"],
      defaults[name] ?? "center",
      { defaultValue: recipePropDefault(recipe, name) },
    );

  const props = [
    renderContentSlotsControl(recipe),
    renderVisibleControlFieldset("Row content example", `<n-input size="14" type="text" input-id="list-label-composition" label="" show-label="false" data-prop="labelComposition" value="" placeholder="g8/title:16/body:14:dim3" autocomplete="off" spellcheck="false" aria-describedby="list-label-composition-error"></n-input>
<p id="list-label-composition-error" role="status" hidden></p>`, {
      infoNote: "Paste a Text Composition address for the example row's default slot using size 16 as the baseline. Text follows List size within each role's supported steps; spacing and embedded components stay fixed. Leave empty to use the default List label.",
    }),
    renderControlFieldset("size", radio("size")),
    renderControlFieldset(
      "compact",
      renderBooleanControl("compact", "compact", defaults.compact === true),
      { infoNote: "Reduce only row padding: sizes 14/16/18 use 8/12/16 instead of 12/16/20. Text, accessories, content gap, and minimum row height keep their selected size." }
    ),
    renderControlFieldset(
      "choice",
      renderBooleanControl("choice", "choice", defaults.choice === true),
      { infoNote: "Match Radio List geometry: block padding 10, inline padding 12, and row/content gaps 8. Overrides compact without adding selection behavior." }
    ),
    renderControlFieldset("appearance", radio("appearance", ["neutral", "brand"])),
    // media-zoom and mediaTone act on a row's Media frame; the Playground rows
    // carry none, so the Preview's Media examples demonstrate them instead.
    renderControlFieldset(
      "hoverEffects",
      renderCheckboxListControl("hoverEffects", (variants.hoverEffects ?? ["fill"]).filter((effect) => effect === "fill"), String(recipe.defaults.hoverEffects ?? "fill").split(/\s+/), { separator: " " }),
      { infoNote: "fill paints a background behind the hovered row. Clear it to keep the row background transparent. Sibling dimming is controlled independently below." }
    ),
    renderControlFieldset(
      "dim-siblings",
      renderRadioControl("dimSiblings", variants.dimSiblings ?? ["50", "30"], defaults.dimSiblings ?? "50", { defaultValue: null }),
      { infoNote: "The value is the remaining opacity of the other rows: 50 means 50%, and 30 means 30%. The hovered and focused rows and their dividers stay at full strength. Omit dim-siblings in your code to disable dimming." }
    ),
    renderControlFieldset("reorder-handle", radio("reorderHandle")),
    renderControlFieldset("emphasis", radio("emphasis")),
    renderControlFieldset(
      "truncate",
      radio("truncate"),
      { infoNote: "none wraps row text. ellipsis keeps it to one line and cuts it with an ellipsis; fade keeps it to one line and fades out the end of a text that runs past the row." }
    ),
    renderControlFieldset(
      "start-accessory-vertical-align",
      accessoryVerticalAlign("startAccessoryVerticalAlign")
    ),
    renderControlFieldset(
      "end-accessory-vertical-align",
      accessoryVerticalAlign("endAccessoryVerticalAlign")
    ),
    renderControlFieldset("width", radio("width")),
    renderControlFieldset("surface", radio("surface")),
    renderControlFieldset("divider-style", radio("dividerStyle")),
    renderControlFieldset("border-radius", radio("borderRadius")),
  ];
  // fold changes how rows answer a narrow List, a capability with two values:
  // one Switch that submits headline, as Table's fold submits stack. It
  // measures the List's own width, so it shows while width is full.
  const capabilities = [
    renderControlFieldset(
      "fold",
      renderBooleanControl("fold", "fold", String(defaults.fold ?? recipePropDefault(recipe, "fold")) === "headline"),
      {
        extraAttrs: `data-playground-visible-when="width:full"${String(defaults.width ?? "full") === "full" ? "" : " hidden"}`,
        infoNote: "On submits fold=\"headline\": below 600px of the List's own width, each row keeps the first line of its Text Composition and its start and end slots; the lines after it and the row's Media frame leave. The stage List is narrower than 600px: enter a Row content example with two lines, such as g8/title:16/body:14:dim3, to see it.",
      }
    ),
  ];
  return [
    renderHiddenValueControl(
      "label",
      defaults.label ?? playgroundLabelDefault(recipe, defaultExample)
    ),
    renderPlaygroundPropGroups([
      playgroundPropGroup("List Props", "list-props", props),
      playgroundPropGroup("Capabilities", "list-capabilities", capabilities),
    ]),
  ].join("\n\n");
}

export function tableOfContentsPlaygroundControls(recipe, defaultExample) {
  // Component defaults first, then the Playground's starting values: an
  // omitted position is the in-flow default, but the stage demonstrates an
  // anchored rail.
  const defaults = { ...playgroundDefaultProps(recipe, defaultExample), ...recipe.defaults, ...(recipe.playgroundDefaults ?? {}) };
  const props = new Map(propDefinitions(recipe).map((prop) => [prop.name, prop]));
  const choice = (name, values) => {
    const prop = props.get(name);
    const guidance = prop ? playgroundControlGuidance(recipe, prop) : {};
    return renderControlFieldset(
      prop?.attribute ?? kebabAttrName(name),
      renderRadioControl(name, values ?? prop?.type ?? [], defaults[name] ?? prop?.default ?? "", {
        defaultValue: recipePropDefault(recipe, name),
      }),
      {
        infoNote: guidance.note,
        extraAttrs: recipe.axisVisibleWhen?.[name]
          ? playgroundAxisVisibilityAttrs(recipe, name, defaults)
          : "",
      },
    );
  };
  const section = (title, id, controls) => ({
    title,
    content: controls.filter(Boolean).join("\n\n"),
    attributes: { "data-playground-section": id },
  });
  // animation is on by default, so its Switch starts checked and off writes
  // animation="false".
  const animation = renderControlFieldset(
    "animation",
    renderBooleanControl("animation", "animation", String(defaults.animation ?? recipePropDefault(recipe, "animation")) !== "false"),
    { infoNote: "Moves the current marker and the rail panel with the standard motion. Off, they change at once. Reduced motion always settles them at once." },
  );
  const groups = [
    `<input type="hidden" data-prop="label" value="${escapeHtml(
      defaults.label ?? playgroundLabelDefault(recipe, defaultExample)
    )}">`,
    renderPlaygroundPropGroups([
      section("Placement", "placement", [choice("mode"), choice("position"), choice("panel"), animation]),
      section("Content", "content", [renderContentSlotsControl(recipe, "slots", { legend: "slots" })]),
      section("List style", "list-style", [
        choice("surface"),
        choice("listItemSurface"),
        choice("appearance"),
        choice("borderRadius"),
      ]),
      section("List content", "list-content", [choice("size")]),
    ]),
  ];

  return groups.filter(Boolean).join("\n\n");
}

// Table capabilities the Playground turns on and off, one Switch each, in the
// order a reader meets them. A capability with a public boolean or two-value
// prop is labelled with that prop; one carried only by markup is labelled with
// its recipe capability key (capabilities.interaction). Values a capability
// has of its own show right below its Switch, only while it is on.
const TABLE_CAPABILITY_PROPS = new Set(["columnSizing", "fold", "selectable", "reorderHandle"]);

function tablePlaygroundCapabilities(recipe, defaults) {
  const capability = (prop, label, checked, note) => renderControlFieldset(
    label,
    renderBooleanControl(prop, label, checked),
    { infoNote: note }
  );
  const reorderDefault = recipePropDefault(recipe, "reorderHandle");
  return [
    capability("columnSizing", "columnSizing", defaults.columnSizing !== false && defaults.columnSizing !== "false",
      "Per-column sizing from the col elements: data-width, data-fixed-width, data-fill-weight, min and max widths and content overflow, set in each column section."),
    capability("sortHeaders", "sortHeaders", true,
      "Every column's col carries data-sortable, so its header is a sort button. The Table fires table-sort; this page sorts the rows and sets sort-column and sort-direction."),
    capability("selectable", "selectable", false,
      "Adds the selection column: one n-checkbox per row and select all in the header, which shows mixed while some rows are selected."),
    capability("rowActions", "rowActions", false,
      "Adds the actions column: one icon-only n-button at the end of each row, named for its row."),
    capability("columnVisibility", "columnVisibility", false,
      "Each column section gets a data-hidden switch; a hidden column's header and cells leave together. Column 3 starts hidden."),
    capability("fold", "fold", false,
      "On submits fold=\"stack\": below 600px of the Table's own width every row becomes a block. Narrow the stage or the Live Preview to see it."),
    capability("reorderHandle", "reorderHandle", false,
      "Adds the reorder cell: one handle button at the start of each row, named for its row. Choose where it shows in reorder-handle below."),
    renderControlFieldset(
      "reorder-handle",
      renderRadioControl("reorderHandleMode", ["auto-hide", "visible"], "auto-hide", { defaultValue: reorderDefault === "none" ? "auto-hide" : reorderDefault }),
      {
        extraAttrs: 'data-playground-visible-when="reorderHandle:true" hidden',
        infoNote: "auto-hide hides the handle at rest and shows it on row hover or keyboard focus; a device that cannot hover always shows it. visible always shows it. Both stand in the reorder column.",
      }
    ),
  ];
}

export function tablePlaygroundControls(recipe, defaultExample) {
  const defaults = playgroundDefaultProps(recipe, defaultExample);
  const componentControls = propDefinitions(recipe)
    .filter((prop) => prop.name !== "open" && prop.playgroundControl !== false && !TABLE_CAPABILITY_PROPS.has(prop.name))
    .map((prop) => {
      const current = defaults[prop.name] ?? prop.default ?? "";
      const guidance = playgroundControlGuidance(recipe, prop);
      if (Array.isArray(prop.type)) {
        return renderControlFieldset(
          guidance.label ?? displayPropName(prop.name),
          renderRadioControl(prop.name, prop.type, current, {
            defaultValue: recipePropDefault(recipe, prop.name),
          })
        );
      }
      if (prop.type === "boolean") {
        return renderControlFieldset(
          guidance.label ?? displayPropName(prop.name),
          renderBooleanControl(
            prop.name,
            displayPropName(prop.name),
            current === true || current === "true"
          )
        );
      }
      return "";
    })
    .filter(Boolean);

  const columnCount = renderControlFieldset(
    "columns",
    renderControlBody(
      renderNumberControl(
        "columnCount",
        "3",
        { min: 1, max: 12, step: 1, inputMode: "numeric", ariaLabel: "Number of columns" }
      ),
      "Enter 1–12 columns. Sizing controls column geometry; content overflow independently wraps, clips, or shows an ellipsis."
    )
  );
  // Omitted column attributes resolve to fill, wrap, and weight 1 (Table
  // constraints). A fixed column requires its width, so data-fixed-width has
  // no default to mark; omitted min and max widths are the offered none.
  const columnDefaults = {
    "data-width": "fill",
    "data-content-overflow": "wrap",
    "data-fixed-width": null,
    "data-fill-weight": "1",
  };
  const columnControls = Array.from({ length: 12 }, (_, index) => {
    const number = index + 1;
    const mode = number === 1 ? "content" : number <= 3 ? "fixed" : "fill";
    const fixedWidth = number <= 3 ? "track-320" : "track-160";
    const contentOverflow = number === 1 ? "clip" : "wrap";
    const fillWeight = number === 2 ? "2" : "1";
    const minWidth = "";
    const tokenOptions = [
      { value: "", label: "none" },
      ..."48 64 80 96 120 140 160 200 240 320 400 480"
        .split(" ")
        .map((value) => ({
          value: `track-${value}`,
          label: `track-${value}`,
        })),
    ];
    const fixedOptions = tokenOptions.filter((option) => option.value);
    // Each column Field takes the full row, like the Table Props above, so the
    // Configuration Pattern picks its control from the region's width.
    const choiceField = (label, prop, options, value, mode = "", note = "") => renderConfigurationField({
      label,
      content: renderSelectControl(prop, options, value, label, {
        defaultValue: columnDefaults[label],
      }),
      attributes: {
        ...(mode ? { "data-table-column-option": mode } : {}),
        ...(note ? { "data-playground-info": note } : {}),
      },
    });
    // Shown while columnVisibility is on; column 3 starts hidden.
    const hidden = renderControlFieldset(
      "data-hidden",
      renderBooleanControl(`column${number}Hidden`, "data-hidden", number === 3),
      { extraAttrs: 'data-playground-visible-when="columnVisibility:true" hidden' }
    );
    const fields = [
      hidden,
      choiceField("data-width", `column${number}Mode`, ["content", "fill", "fixed"], mode, "", "content fits the content, fill shares available width, and fixed uses data-fixed-width."),
      choiceField("data-content-overflow", `column${number}ContentOverflow`, ["wrap", "clip", "ellipsis"], contentOverflow, "", "wrap allows multiple lines. clip hides overflow. ellipsis clips text with an ellipsis."),
      choiceField("data-fixed-width", `column${number}FixedWidth`, fixedOptions, fixedWidth, "fixed"),
      choiceField("data-fill-weight", `column${number}Weight`, ["1", "2", "3", "4"], fillWeight, "fill", "Relative share of available width among fill columns."),
      choiceField("data-min-width", `column${number}MinWidth`, tokenOptions, minWidth, "flexible"),
      choiceField("data-max-width", `column${number}MaxWidth`, tokenOptions, "", "flexible"),
    ];
    return playgroundPropGroup(`column ${number}`, `column-${number}`, fields, {
      attributes: {
        "data-table-column-control": String(number),
        "data-table-column-index": String(number),
        "data-table-column-tier": number <= 3 ? "3" : number <= 6 ? "6" : number <= 9 ? "9" : "12",
      },
    });
  });

  // The table-wide Props and each column are separate groups, so every Field
  // sits in a section. The shared runtime hides columns past the column count.
  return renderPlaygroundPropGroups([
    playgroundPropGroup("Table Props", "table-props", [...componentControls, columnCount]),
    playgroundPropGroup("Capabilities", "table-capabilities", tablePlaygroundCapabilities(recipe, defaults)),
    ...columnControls,
  ]);
}

function tablePlaygroundColumnMarkup(number) {
  return `    <col data-column="column-${number}"{{#sortHeaders}} data-sortable{{/sortHeaders}}{{#columnVisibility}}{{#column${number}Hidden}} data-hidden{{/column${number}Hidden}}{{/columnVisibility}} data-width="{{column${number}Mode}}" data-content-overflow="{{column${number}ContentOverflow}}"{{#column${number}ModeFill}} data-fill-weight="{{column${number}Weight}}"{{/column${number}ModeFill}}{{#column${number}ModeFixed}} data-fixed-width="{{column${number}FixedWidth}}"{{/column${number}ModeFixed}}{{^column${number}ModeFixed}}{{#column${number}MinWidth}} data-min-width="{{column${number}MinWidth}}"{{/column${number}MinWidth}}{{#column${number}MaxWidth}} data-max-width="{{column${number}MaxWidth}}"{{/column${number}MaxWidth}}{{/column${number}ModeFixed}}>`;
}

function tablePlaygroundColumnsFor(count, renderColumn) {
  return Array.from({ length: count }, (_, index) =>
    renderColumn(index + 1)
  ).join("\n");
}

function tablePlaygroundConditionalColumns(renderColumn) {
  return Array.from({ length: 12 }, (_, index) => index + 1)
    .map(
      (count) =>
        `{{#columnCount${count}}}\n${tablePlaygroundColumnsFor(
          count,
          renderColumn
        )}\n{{/columnCount${count}}}`
    )
    .join("\n");
}

function tablePlaygroundHeader(number) {
  const labels = ["Token", "Intent", "Preview"];
  return `        <th scope="col">${
    labels[number - 1] ?? `Field ${number}`
  }</th>`;
}

const TABLE_PLAYGROUND_ROWS = [
  ["--foreground-default", "Default text and icons.", "A deliberately long typography preview value"],
  ["--background-dim1", "Soft row striping and recessed cells.", "A deliberately long surface preview value"],
  ["--action-primary", "Primary buttons, links and checked controls.", "Blue fill preview value"],
  ["--border-a20", "Quiet edges and dividers.", "Hairline edge preview value"],
];

const TABLE_PLAYGROUND_SELECT = `<n-checkbox show-label="false" click-area="control"></n-checkbox>`;

// A reorderable row opens with its reorder cell: one handle button
// named for its row. n-table opens or collapses the reorder column.
const tablePlaygroundReorderCell = (title) => `{{#reorderHandle}}        <td class="data-table__reorder"><button type="button" class="data-table__reorder-handle icon" aria-label="Reorder ${title}">drag_indicator</button></td>
{{/reorderHandle}}`;

function tablePlaygroundCell(number, row) {
  const values = TABLE_PLAYGROUND_ROWS;
  return `        <${number === 1 ? 'th scope="row"' : "td"}>${
    values[row - 1]?.[number - 1] ?? `Value ${row}.${number}`
  }</${number === 1 ? "th" : "td"}>`;
}

export function tablePlaygroundHtmlTemplate() {
  const columns = tablePlaygroundConditionalColumns(
    tablePlaygroundColumnMarkup
  );
  const headers = tablePlaygroundConditionalColumns(tablePlaygroundHeader);
  const rows = TABLE_PLAYGROUND_ROWS.map((_, index) => `      <tr{{#selectable}} data-row-id="row-${index + 1}"{{/selectable}}>
${tablePlaygroundReorderCell(TABLE_PLAYGROUND_ROWS[index][0])}{{#selectable}}        <td class="data-table__select">${TABLE_PLAYGROUND_SELECT}</td>
{{/selectable}}${tablePlaygroundConditionalColumns((number) => tablePlaygroundCell(number, index + 1))}
{{#rowActions}}        <td class="data-table__actions"><n-button slots="icon-only" icon="more_horiz" surface="transparent" label="Actions for ${TABLE_PLAYGROUND_ROWS[index][0]}"></n-button></td>
{{/rowActions}}      </tr>`).join("\n");
  return `{{#fold}}<n-resize-frame width="360" border="false" padding="0">{{/fold}}<n-table stripe="{{stripe}}"{{#borderRadius}} border-radius="{{borderRadius}}"{{/borderRadius}} divider-style="{{dividerStyle}}" width="{{width}}" size="{{size}}" surface="{{surface}}"{{#reorderHandle}} reorder-handle="{{reorderHandleMode}}"{{/reorderHandle}}{{#columnSizing}} column-sizing{{/columnSizing}}{{^columnSizing}} column-sizing="false"{{/columnSizing}}{{#fold}} fold="stack"{{/fold}}{{#selectable}} selectable{{/selectable}}>
  <table class="data-table" aria-label="Table playground preview">
    <colgroup>
{{#reorderHandle}}    <col data-column="reorder" data-width="fixed" data-fixed-width="track-40">
{{/reorderHandle}}{{#selectable}}    <col data-column="select" data-width="fixed" data-fixed-width="track-48">
{{/selectable}}${columns}
{{#rowActions}}    <col data-column="actions" data-width="content">
{{/rowActions}}    </colgroup>
    <thead>
      <tr>
{{#reorderHandle}}        <th class="data-table__reorder" scope="col" aria-label="Reorder"></th>
{{/reorderHandle}}{{#selectable}}        <th class="data-table__select" scope="col">${TABLE_PLAYGROUND_SELECT}</th>
{{/selectable}}${headers}
{{#rowActions}}        <th class="data-table__actions" scope="col" aria-label="Actions"></th>
{{/rowActions}}      </tr>
    </thead>
    <tbody>
${rows}
    </tbody>
  </table>
</n-table>{{#fold}}</n-resize-frame>{{/fold}}`;
}

export function tablePlaygroundContractTemplate() {
  const columns = Array.from({ length: 12 }, (_, index) => index + 1)
    .map((count) => {
      const entries = tablePlaygroundColumnsFor(
        count,
        (number) =>
          `    { "column": ${number}, "sortable": {{#sortHeaders}}true{{/sortHeaders}}{{^sortHeaders}}false{{/sortHeaders}}, "hidden": {{#columnVisibility}}{{#column${number}Hidden}}true{{/column${number}Hidden}}{{^column${number}Hidden}}false{{/column${number}Hidden}}{{/columnVisibility}}{{^columnVisibility}}false{{/columnVisibility}}, "width": "{{column${number}Mode}}", "contentOverflow": "{{column${number}ContentOverflow}}"{{#column${number}ModeFixed}}, "fixedWidth": "{{column${number}FixedWidth}}"{{/column${number}ModeFixed}}{{#column${number}ModeFill}}, "fillWeight": {{column${number}Weight}}{{/column${number}ModeFill}}{{^column${number}ModeFixed}}{{#column${number}MinWidth}}, "minWidth": "{{column${number}MinWidth}}"{{/column${number}MinWidth}}{{#column${number}MaxWidth}}, "maxWidth": "{{column${number}MaxWidth}}"{{/column${number}MaxWidth}}{{/column${number}ModeFixed}} }`
      ).replace(/ }\n    {/g, " },\n    {");
      return `{{#columnCount${count}}}\n${entries}\n{{/columnCount${count}}}`;
    })
    .join("\n");
  return `{
  "component": "Table",
  "columnSizing": {{columnSizing}},
  "sortHeaders": {{sortHeaders}},
  "selectable": {{selectable}},
  "rowActions": {{rowActions}},
  "columnVisibility": {{columnVisibility}},
  "fold": {{#fold}}"stack"{{/fold}}{{^fold}}"none"{{/fold}},
  "reorderHandle": {{#reorderHandle}}"{{reorderHandleMode}}"{{/reorderHandle}}{{^reorderHandle}}"none"{{/reorderHandle}},
  "columnCount": {{columnCount}},
  "columns": [
${columns}
  ]
}`;
}

function listPlaygroundRows() {
  return [
    {
      icon: "home",
      endIcon: "arrow_forward",
      label: "Dashboard",
      eyebrow: "Overview",
      title: "Dashboard",
      meta: "Today",
      body: "Workspace health, open work, and recent changes.",
    },
    {
      icon: "book_2",
      endIcon: "arrow_outward",
      label: "Projects",
      eyebrow: "Work",
      title: "Projects",
      meta: "8 active",
      body: "Product surfaces currently moving through design review.",
    },
    {
      icon: "deployed_code",
      endIcon: "add",
      label: "Components",
      eyebrow: "System",
      title: "Components",
      meta: "Recipe-backed",
      body: "Button, Card, Dialog, List, and other packaged UI units.",
    },
    {
      icon: "palette",
      endIcon: "arrow_forward",
      label: "Foundations",
      eyebrow: "Base",
      title: "Foundations",
      meta: "Tokens",
      body: "Color, typography, spacing, shape, motion, and shadow.",
    },
    {
      icon: "code",
      endIcon: "download",
      label: "Tokens",
      eyebrow: "Semantics",
      title: "Tokens",
      meta: "Generated",
      body: "Named decisions consumed by recipes and catalog pages.",
    },
    {
      icon: "category",
      endIcon: "arrow_outward",
      label: "Patterns",
      eyebrow: "Composition",
      title: "Patterns",
      meta: "Docs shell",
      body: "Larger workflows assembled from components and rules.",
    },
    {
      icon: "verified",
      endIcon: "check_circle",
      label: "Rules",
      eyebrow: "Governance",
      title: "Rules",
      meta: "Required",
      body: "Accessibility, contrast, target size, and interaction rules.",
    },
    {
      icon: "auto_awesome",
      endIcon: "add",
      label: "Experiments",
      eyebrow: "Research",
      title: "Experiments",
      meta: "Compare",
      body: "Candidate decisions before they become system contracts.",
    },
    {
      icon: "check_circle",
      endIcon: "download",
      label: "Releases",
      eyebrow: "Shipping",
      title: "Releases",
      meta: "Notes",
      body: "Contract changes, migration notes, and package updates.",
    },
    {
      icon: "tune",
      endIcon: "close",
      label: "Settings",
      eyebrow: "Preferences",
      title: "Settings",
      meta: "Local",
      body: "Catalog theme, preview options, and workspace controls.",
    },
  ];
}

export function listPlaygroundHtmlTemplate(recipe) {
  const itemMarkup = listPlaygroundRows()
    .map(
      (row) => `  <a class="list__item" href="#">
    {{^reorderHandleNone}}<span class="list__reorder-handle icon" aria-hidden="true">drag_indicator</span>{{/reorderHandleNone}}
    {{#slotsStartIcon}}<span class="list__item-icon icon" data-content-slot="start-icon" aria-hidden="true">${row.icon}</span>{{/slotsStartIcon}}
    {{#slotsAvatar}}<n-avatar class="list__item-icon" data-content-slot="avatar" src="/assets/placeholders/avatars/nana.png" size="{{listAvatarSize}}" fallback="NA" alt="${row.label}"></n-avatar>{{/slotsAvatar}}
    {{#slotsStartTag}}<n-tag class="list__item-icon" data-content-slot="start-tag" size="{{listTagSize}}">New</n-tag>{{/slotsStartTag}}
    <span class="list__item-label" data-list-label-copy="${escapeHtml(JSON.stringify({ label: row.eyebrow, title: row.title, body: row.body, mono: row.meta, icon: row.icon, tag: row.meta, avatar: "NA" }))}">${row.label}</span>
    {{#slotsEndIcon}}<span class="list__item-end icon" data-content-slot="end-icon" aria-hidden="true">${row.endIcon}</span>{{/slotsEndIcon}}
    {{#slotsEndTag}}<n-tag class="list__item-end" data-content-slot="end-tag" size="{{listTagSize}}">8</n-tag>{{/slotsEndTag}}
    {{#slotsMeta}}<span class="list__item-end" data-content-slot="meta">${row.meta}</span>{{/slotsMeta}}
  </a>`
    )
    .join("\n");

  return `<n-list{{#label}} label="{{label}}"{{/label}} size="{{size}}"{{#compact}} compact{{/compact}}{{#choice}} choice{{/choice}} appearance="{{appearance}}" hover-effects="{{hoverEffects}}"{{#dimSiblings}} dim-siblings="{{dimSiblings}}"{{/dimSiblings}} emphasis="{{emphasis}}"{{#borderRadius}} border-radius="{{borderRadius}}"{{/borderRadius}} slots="{{slots}}" start-accessory-vertical-align="{{startAccessoryVerticalAlign}}" end-accessory-vertical-align="{{endAccessoryVerticalAlign}}" width="{{width}}" surface="{{surface}}" divider-style="{{dividerStyle}}"{{^reorderHandleNone}} reorder-handle="{{reorderHandle}}"{{/reorderHandleNone}} truncate="{{truncate}}"{{#fold}} fold="headline"{{/fold}}>
${itemMarkup}
</n-list>`;
}
