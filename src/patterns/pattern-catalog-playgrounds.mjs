import { CAROUSEL_MEDIA_EXAMPLES, renderCarouselMediaExample } from "../catalog/pages/patterns/carousel-media-examples.mjs";
import { lightboxExampleTemplate } from "./lightbox/lightbox-example.mjs";
import { resolveSubscribeComposition } from "./subscribe/subscribe-composition.mjs";
import { renderTextCompositionMarkup } from "./text-composition/text-composition.mjs";

// `default` is the value a choice starts at. It marks the subject's guide prop
// default of the same name; a control that stands in for another prop, or whose
// canonical default no option offers, names `defaultValue`.
const radio = (name, label, options, initial) => ({
  name,
  label: name,
  type: "radio",
  default: initial,
  options: options.map(([value]) => ({ value, label: value })),
  ...(options.some(([value, optionLabel]) => String(optionLabel).toLowerCase() !== String(value))
    ? { infoNote: options.filter(([value, optionLabel]) => String(optionLabel).toLowerCase() !== String(value))
      .map(([value, optionLabel]) => `${value}: ${optionLabel}.`).join(" ") }
    : {}),
});

const booleanControl = (name, label, defaultValue = false, switchLabel = label) => ({
  name,
  label: name,
  type: "boolean",
  default: defaultValue,
  switchLabel: name,
  ...(switchLabel.toLowerCase() !== name ? { infoNote: switchLabel } : {}),
});

function playgroundExample({ intent, controls, markup, includeTemplate = true, previewWidth = "" }) {
  return {
    intent,
    controls,
    sectionHtml: `<section class="content-layout__section" id="playground"${previewWidth ? ` data-preview-width="${previewWidth}"` : ""}>
  <h2>Playground</h2>
  <p class="content-layout__intent">${intent}</p>
${markup}
${includeTemplate ? `  <script type="text/plain" data-format="html">
${markup}
  </script>` : ""}
</section>`,
  };
}

const indentComposition = (markup) => markup.split("\n").map((line) => `  ${line}`).join("\n");
const subscribeTextComposition = (record) => {
  const withConsent = indentComposition(renderTextCompositionMarkup(record));
  const copyOnly = indentComposition(renderTextCompositionMarkup(record, { hiddenSlots: ["consent"] }));
  return `{{#consent}}${withConsent}{{/consent}}{{^consent}}${copyOnly}{{/consent}}`;
};
const subscribeTextComposition14 = subscribeTextComposition(resolveSubscribeComposition("14"));
const subscribeTextComposition16 = subscribeTextComposition(resolveSubscribeComposition("16"));
const subscribeTextComposition18 = subscribeTextComposition(resolveSubscribeComposition("18"));

// The pattern draws the form: the playground hands it the axes and the product's Text Composition.
const subscribe = `<n-subscribe appearance="{{appearance}}" layout="{{layout}}" size="{{size}}" width="{{width}}" surface="{{surface}}" validation="{{validation}}"{{^consent}} consent="false"{{/consent}} state="{{state}}" placeholder="you@example.com" consent-label="I’d like to receive nanaOS updates by email.">
{{#size14}}${subscribeTextComposition14}{{/size14}}
{{#size16}}${subscribeTextComposition16}{{/size16}}
{{#size18}}${subscribeTextComposition18}{{/size18}}
{{#contentSupporting}}  <p slot="supporting">You can unsubscribe at any time. Read nanaOS’s <a href="#privacy-policy">Privacy Policy</a>.</p>{{/contentSupporting}}
</n-subscribe>`;

const WORKSHEET_SECTIONS = [
  ["schedule", "Time Box"],
  ["priority", "Priority"],
  ["checklist", "Brain Dump"],
  ["note", "Daily Review"],
];

const worksheetTextarea = (label, name, value = "") =>
  `<n-textarea size="{{size}}" label="${label}" show-label="false" bare rows="1" resize-handle="none" name="${name}"${value ? ` value="${value}"` : ""}></n-textarea>`;

const worksheetHandle = (label) =>
  `<button type="button" class="worksheet-row__reorder-handle icon" aria-label="Reorder ${label}">drag_indicator</button>`;

const worksheetScheduleRows = [
  ["9", "Deep work: catalog fixes"],
  ["10", "Design review"],
  ["11", ""],
  ["12", "Lunch"],
  ["13", ""],
  ["14", "Ship release notes"],
].map(([hour, value]) => `      <div class="worksheet-row"><span class="worksheet-row__slot" data-reorder-fixed-slot>${hour}</span><div class="worksheet-row__content">${worksheetHandle(`${hour} o’clock block`)}${worksheetTextarea(`${hour} o’clock time box`, `time-${hour.padStart(2, "0")}`, value)}</div></div>`).join("\n");

const worksheetPriorityRows = ["Publish catalog pages", "Review Foundation direction", ""]
  .map((value, index) => `      <div class="worksheet-row"><span class="worksheet-row__slot" data-reorder-fixed-slot>${index + 1}.</span><div class="worksheet-row__content">${worksheetHandle(`priority ${index + 1}`)}${worksheetTextarea(`Priority ${index + 1}`, `priority-${index + 1}`, value)}</div></div>`).join("\n");

const worksheetChecklistRows = ["Capture release note", "Rename token draft", ""]
  .map((value, index) => `      <div class="worksheet-row"><div class="worksheet-row__content">${worksheetHandle(`brain dump row ${index + 1}`)}<n-checkbox size="{{size}}" label="Brain dump ${index + 1} complete" show-label="false" name="brain-dump-${index + 1}-done"></n-checkbox>${worksheetTextarea(`Brain dump ${index + 1}`, `brain-dump-${index + 1}`, value)}</div></div>`).join("\n");

const worksheetNoteRows = [
  ["Keep.", "Keep — what to keep doing", "review-keep", "Short daily notes"],
  ["Problem.", "Problem — what got in the way", "review-problem", "Too many context switches"],
  ["Try.", "Try — what to try next", "review-try", ""],
].map(([prompt, label, name, value]) => `      <div class="worksheet-row"><span class="worksheet-row__slot worksheet-row__slot--note">${prompt}</span><div class="worksheet-row__content">${worksheetTextarea(label, name, value)}</div></div>`).join("\n");

const worksheetMood = `<div class="worksheet-mood" role="radiogroup" aria-label="Daily mood">${[
  ["dissatisfied", "Dissatisfied"],
  ["satisfied", "Satisfied"],
  ["excited", "Excited"],
].map(([mood, label]) => `<button type="button" class="worksheet-mood__option icon icon--symbol" role="radio" aria-checked="${mood === "excited"}" data-mood="${mood}" aria-label="${label}">sentiment_${mood}</button>`).join("")}</div>`;

const worksheetSectionMarkup = {
  schedule: `<section class="worksheet-section" data-kind="schedule" data-reorder-handle="auto-hide" data-reorder-anchor="content" aria-labelledby="worksheet-schedule-title" style="--worksheet-schedule-block-size: var(--container-240);">
    <div class="worksheet-section__title"><h3 class="worksheet-section__heading" id="worksheet-schedule-title">Time Box</h3></div>
    <div class="worksheet-section__body">
${worksheetScheduleRows}
    </div>
  </section>`,
  priority: `<section class="worksheet-section" data-kind="priority" data-reorder-handle="auto-hide" data-reorder-anchor="content" aria-labelledby="worksheet-priority-title">
    <div class="worksheet-section__title"><h3 class="worksheet-section__heading" id="worksheet-priority-title">Priority</h3></div>
    <div class="worksheet-section__body">
${worksheetPriorityRows}
    </div>
  </section>`,
  checklist: `<section class="worksheet-section" data-kind="checklist" data-reorder-handle="auto-hide" aria-labelledby="worksheet-checklist-title">
    <div class="worksheet-section__title"><h3 class="worksheet-section__heading" id="worksheet-checklist-title">Brain Dump</h3></div>
    <div class="worksheet-section__body">
${worksheetChecklistRows}
    </div>
  </section>`,
  note: `<section class="worksheet-section" data-kind="note" aria-labelledby="worksheet-note-title">
    <div class="worksheet-section__title"><h3 class="worksheet-section__heading" id="worksheet-note-title">Daily Review</h3>${worksheetMood}</div>
    <div class="worksheet-section__body">
${worksheetNoteRows}
    </div>
  </section>`,
};

const worksheetFlag = (kind) => `sections${kind.charAt(0).toUpperCase()}${kind.slice(1)}`;

const worksheet = `<form class="worksheet" data-size="{{size}}" data-border-radius="{{borderRadius}}" data-divider-style="{{dividerStyle}}" data-rule="{{rule}}" aria-label="Daily planning worksheet">
${WORKSHEET_SECTIONS.map(([kind]) => `  {{#${worksheetFlag(kind)}}}${worksheetSectionMarkup[kind]}{{/${worksheetFlag(kind)}}}`).join("\n")}
</form>`;

const carouselExample = `<section class="carousel" id="carousel-preview" data-carousel data-navigation="pagination" data-slide-view="peek" role="region" aria-roledescription="carousel" aria-label="Object image collection">
  <div class="carousel__viewport" data-carousel-viewport tabindex="0">
    ${CAROUSEL_MEDIA_EXAMPLES.map((object, index) => `
    <figure class="carousel__slide" id="carousel-preview-slide-${index + 1}" data-carousel-slide role="group" aria-roledescription="slide" aria-label="${index + 1} of ${CAROUSEL_MEDIA_EXAMPLES.length}">
      ${renderCarouselMediaExample(object)}
    </figure>`).join("")}
  </div>
  <div class="carousel__pagination" data-carousel-pagination>
    <n-pagination kind="{{kind}}" page="1" page-count="${CAROUSEL_MEDIA_EXAMPLES.length}" href="#carousel-preview-slide-{page}"></n-pagination>
  </div>
</section>`;

const carouselTabItems = CAROUSEL_MEDIA_EXAMPLES.map((object) => object.caption).join(",");
const carouselTabValues = CAROUSEL_MEDIA_EXAMPLES.map((object) => object.id).join(",");

const carouselTabsExample = `<section class="carousel" id="carousel-tabs-preview" data-carousel data-navigation="tabs" data-slide-view="peek" role="region" aria-roledescription="carousel" aria-label="Image collection">
  <div class="carousel__navigation" data-carousel-navigation>
    <n-tabs{{#layoutGrouped}} layout="grouped" shape="round"{{/layoutGrouped}}{{^layoutGrouped}} layout="standalone"{{/layoutGrouped}} label="Images" items="${carouselTabItems}" value="${carouselTabValues}" active="${CAROUSEL_MEDIA_EXAMPLES[0].id}">
      <div class="carousel__viewport" data-carousel-viewport slot="panel">
        ${CAROUSEL_MEDIA_EXAMPLES.map((object, index) => {
          const position = index === 0 ? "active" : index === 1 ? "next" : "far-next";
          const hidden = index === 0 ? "" : ' aria-hidden="true" inert';
          return `
        <figure class="carousel__slide" data-carousel-slide data-slide="${position}"${hidden} role="group" aria-roledescription="slide" aria-label="${index + 1} of ${CAROUSEL_MEDIA_EXAMPLES.length}">
          ${renderCarouselMediaExample(object)}
        </figure>`;
        }).join("")}
      </div>
    </n-tabs>
  </div>
</section>`;

const sectionContent = (markup) => markup.slice(markup.indexOf("\n") + 1, markup.lastIndexOf("</section>")).trimEnd();
// Each navigation writes only its own markup: slideSize and the nested Tabs
// belong to tabs, the nested Pagination to pagination, so the Code never
// carries the other navigation or an attribute its hidden control left empty.
const carouselPlaygroundMarkup = `<section class="carousel" id="carousel-playground" data-carousel data-navigation="{{navigation}}" data-slide-view="{{slideView}}"{{#navigationTabs}} data-slide-size="{{slideSize}}"{{/navigationTabs}}{{#arrows}} data-arrows{{/arrows}} role="region" aria-roledescription="carousel" aria-label="Carousel example">
{{#navigationPagination}}${sectionContent(carouselExample)}{{/navigationPagination}}
{{#navigationTabs}}${sectionContent(carouselTabsExample)}{{/navigationTabs}}
</section>`;

export const patternCatalogPlaygrounds = {
carousel: {
    ...playgroundExample({
      intent: "Scroll or swipe with Pagination, click an inactive slide to center it, or select it with Pagination links, Tabs, or optional arrows.",
      // Carousel's own Props first, then the nested Tabs and Pagination Props,
      // matching carousel.catalog.json.
      controls: [
        { ...radio("navigation", "navigation", [["pagination", "pagination"], ["tabs", "tabs"]], "pagination"), group: "Carousel Props" },
        { ...booleanControl("arrows", "arrows", false), infoNote: "Shows previous and next buttons that each move exactly one slide. Visible inactive slide clicks select that slide; active slide content keeps its own interactions.", group: "Carousel Props" },
        {
          ...radio("slideView", "slideView", [["single", "single"], ["peek", "peek"]], "peek"),
          infoNote: "Shows only the active slide or previews the neighboring slides at both sides.",
          group: "Carousel Props",
        },
        {
          ...radio("slideSize", "slideSize", [["fixed", "fixed"], ["fill", "fill"]], "fixed"),
          visibleWhen: "navigation:tabs",
          infoNote: "fixed keeps the 480px Tabs lane. fill gives a single-view slide the container's full width, for a slide that is a whole stage.",
          group: "Carousel Props",
        },
        {
          ...radio("layout", "layout", [["standalone", "standalone"], ["grouped", "grouped"]], "standalone"),
          visibleWhen: "navigation:tabs",
          infoNote: "Sets the nested n-tabs layout; grouped joins the tabs into one rail and uses shape=round.",
          group: "Tabs Props",
        },
        {
          ...radio("kind", "kind", [["numbered", "numbered"], ["counter", "counter"]], "numbered"),
          visibleWhen: "navigation:pagination",
          infoNote: "Sets the nested n-pagination kind; available when navigation is pagination.",
          group: "Pagination Props",
        },
      ],
      markup: carouselPlaygroundMarkup,
      previewWidth: "1200",
    }),
    livePreview: { adapter: "carousel" },
  },
  lightbox: {
    ...playgroundExample({
      intent: "Open a thumbnail to inspect an image or play a video. Browse with the viewer controls; Arrow keys browse when the video player is not focused.",
      controls: [radio("paginationKind", "paginationKind", [["counter", "counter"], ["numbered", "numbered"]], "counter")],
      markup: lightboxExampleTemplate,
      previewWidth: "1200",
    }),
    livePreview: { adapter: "lightbox" },
  },
  subscribe: {
    ...playgroundExample({
      intent: "Compare newsletter layouts, compact, base, and spacious scales, the capped and full widths, the transparent and filled surfaces, optional consent and supporting copy, default/loading/success states, and independent error feedback. Loading and success preserve mounted controls and Button geometry; save errors use the Input message directly below the email field. Press Subscribe with the box unticked or the field empty to see the pattern's own check.",
      controls: [
        radio("appearance", "appearance", [["neutral", "neutral"], ["brand", "brand"]], "neutral"),
        radio("size", "Size", [["14", "14 · Compact"], ["16", "16 · Base"], ["18", "18 · Spacious"]], "16"),
        radio("layout", "Layout", [["stacked", "Stacked"], ["inline", "Inline button"], ["inline-icon", "Inline arrow"]], "stacked"),
        radio("width", "width", [["480", "480"], ["full", "full"]], "480"),
        { ...radio("surface", "surface", [["transparent", "transparent"], ["filled", "filled"]], "transparent"), infoNote: "transparent: no panel. filled: a background-dim1 panel; the email field and consent box share one fill." },
        radio("validation", "Email state", [["ready", "Default"], ["error", "Invalid"]], "ready"),
        booleanControl("consent", "Consent", true, "With checkbox"),
        radio("state", "state", [["default", "default"], ["loading", "loading"], ["success", "success"], ["error", "error"]], "default"),
        {
          ...radio("content", "content", [["none", "none"], ["supporting", "supporting"]], "supporting"),
          internal: true,
          group: "Examples",
          infoNote: "supporting adds withdrawal copy and underlined noninteractive Privacy Policy text in the named slot. none omits it. A product may supply its actual policy link.",
        },
      ],
      markup: subscribe,
      previewWidth: "720",
    }),
    livePreview: { adapter: "subscribe" },
  },
  worksheet: {
    ...playgroundExample({
      intent: "Check section kinds to compare Time Box, Priority, Brain Dump, and Daily Review in one preview, then tune the shared row surface and column rule.",
      controls: [
        {
          name: "sections",
          label: "sections",
          type: "checkbox",
          default: WORKSHEET_SECTIONS.map(([kind]) => kind),
          options: WORKSHEET_SECTIONS.map(([kind]) => ({ value: kind, label: kind })),
          infoNote: `Section kinds stacked in the worksheet, in this order. ${WORKSHEET_SECTIONS.map(([kind, name]) => `${kind}: ${name}.`).join(" ")}`,
        },
        radio("size", "size", [["14", "14"], ["16", "16"], ["18", "18"]], "16"),
        radio("borderRadius", "border-radius", [["0", "0"], ["8", "8"], ["16", "16"], ["24", "24"]], "16"),
        radio("dividerStyle", "Divider style", [["solid", "Solid"], ["dashed", "Dashed"], ["none", "None"]], "solid"),
        { ...radio("rule", "Rule", [["rows", "Rows"], ["grid", "Grid"]], "grid"), infoNote: "rows draws horizontal dividers only; grid adds the vertical rule between the leading slot and the content." },
      ],
      markup: worksheet,
    }),
    head: "src/catalog/pages/patterns/worksheet.head.html",
    livePreview: { adapter: "worksheet" },
  },
};
