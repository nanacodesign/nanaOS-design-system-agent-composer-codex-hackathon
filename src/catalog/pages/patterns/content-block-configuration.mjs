import { CAROUSEL_MEDIA_EXAMPLES, renderCarouselMediaExample } from "./carousel-media-examples.mjs";
import {
  CONTENT_BLOCK_DEFINITIONS,
} from "../../../patterns/content-blocks/content-blocks.mjs";
import {
  DEFAULT_MEDIA_EXAMPLE,
  renderMediaExample as renderContentLayoutMediaExample,
  renderVideoExample as renderContentLayoutVideoExample,
} from "./content-layout-media-examples.mjs";

const blockGroups = [
  {
    name: "Text",
    note: "Native headings and Body follow the reading scale; Caption always uses Body 14.",
    values: ["h1", "h2", "h3", "h4", "body", "caption"],
  },
  {
    name: "List",
    note: "To-do List uses Checkbox. Collapsible List is composed from the public Collapsible component and keeps its default styling and behavior. Illustrated List sets a decorative picture beside each item's words.",
    values: ["bulleted-list", "numbered-list", "to-do-list", "collapsible-list", "illustrated-list"],
  },
  {
    name: "Media",
    note: "Image and Video use Media; Gallery arranges Media collections.",
    values: ["image", "video", "gallery"],
  },
  {
    name: "Rich content",
    note: "Existing components and patterns keep their public markup and behavior.",
    values: ["callout", "code", "table", "divider", "card-grid", "carousel", "button-group", "subscribe"],
  },
];

/** Catalog-facing categories are shared by Content Blocks and Content Layout. */
export const CONTENT_BLOCK_GROUPS = Object.freeze(blockGroups.map(({ name, note, values }) => Object.freeze({
  name,
  note,
  choices: Object.freeze(values.map(value => Object.freeze({ value, label: value, group: name }))),
})));

export const CONTENT_BLOCK_GROUP_NOTES = Object.freeze(Object.fromEntries(
  CONTENT_BLOCK_GROUPS.map(({ name, note }) => [name, note]),
));

export const CONTENT_BLOCK_CHOICES = Object.freeze(CONTENT_BLOCK_GROUPS.flatMap(({ choices }) => choices));

export function contentBlockChoices(values) {
  const selected = new Set(values);
  return CONTENT_BLOCK_CHOICES.filter(choice => selected.has(choice.value));
}

const TEXT_EXAMPLES = Object.freeze({
  h1: "A shared page title introduces the topic.",
  h2: "A major section begins with a clear heading.",
  h3: "A subsection gathers related details.",
  h4: "A nested subsection adds one more level.",
  caption: "A caption adds context that helps readers understand the content around it. It can identify what an image shows, explain why a detail matters, or connect an example to the paragraph beside it. Keep the wording clear and useful, with enough detail to make sense on its own. That extra context should help without repeating the main text, so the caption stays distinct and easy to scan.",
});

export const CONTENT_BODY_EXAMPLES = Object.freeze([
  "One shared body paragraph gives readers a clear place to start after a heading. It explains the main idea, adds supporting detail, and stays inside the reading lane. Keeping this sample consistent makes it easy to compare the space after H1, H2, H3, and H4 across the full page.",
  "The next paragraph shows the usual space between separate thoughts. Each paragraph stays distinct and adds another useful detail, so readers can scan a long page without losing the thread. This repeated example also makes the gap between neighboring paragraphs clear while the heading and body sizes change together.",
  "A final paragraph demonstrates how a body group ends before the next section begins. Its extra sentence makes the paragraph easy to read at normal page width, while the heading that follows supplies a larger pause and signals the next idea without disconnecting the text.",
]);

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));
// A block gets a border-radius attribute only when a radius was asked for;
// otherwise it keeps its own, or the Content Layout's around it.
const radiusAttribute = borderRadius => borderRadius === undefined ? "" : ` border-radius="${escapeHtml(borderRadius)}"`;
const sizeMappedValue = (size, values) => String(size) === "{{size}}"
  ? `{{#size14}}${values["14"]}{{/size14}}{{#size16}}${values["16"]}{{/size16}}{{#size18}}${values["18"]}{{/size18}}`
  : values[String(size)] ?? values["16"];

// A 6:5 placeholder fills the whole picture frame, so the example shows how
// much of each row the picture takes; real lists put their own drawings there.
const ILLUSTRATED_LIST_PLACEHOLDER = '<svg viewBox="0 0 240 200" focusable="false">'
  + '<rect x="0.5" y="0.5" width="239" height="199" rx="12" vector-effect="non-scaling-stroke" style="fill: var(--background-dim2); stroke: var(--border-a20)"/>'
  + '<path d="M4 3 L236 197 M236 3 L4 197" vector-effect="non-scaling-stroke" style="fill: none; stroke: var(--border-a20)"/>'
  + "</svg>";
// Each item runs to about the length of a real article point, so the example
// shows the words' true volume beside the picture.
const ILLUSTRATED_LIST_EXAMPLES = Object.freeze([
  "<strong>One picture per point.</strong> Each item pairs one small drawing with the words that explain it. The picture lets a reader see the idea before reading, and the words carry the detail they need to act on it. Every picture in the list keeps the same size, so the list reads as one set and never as a gallery.",
  "<strong>Words carry the meaning.</strong> The pictures are decorative, so assistive technology reads only the words beside them. Write each item so it still makes sense with its picture gone: name the idea first, then say why it matters and where a reader can find the rest. A picture can repeat the point, but it never replaces it.",
  "<strong>Narrow lists stack.</strong> When the list is 600px wide or less, each picture moves above its words and stops at 280px, so a phone keeps a readable line. On a wider lane the picture comes first and the words sit beside it, in one split chosen for the whole list, so every row lines up with the next.",
]);

// Dim previews keep links for comparing the selected remaining opacity.
const listDimAttribute = (dimSiblings) => dimSiblings !== undefined
  ? ` data-dim-siblings="${escapeHtml(dimSiblings)}"`
  : "";
const listItemText = (text, dimSiblings) => dimSiblings !== undefined
  ? `<a href="#">${text}</a>` : text;

const listExample = (kind, size, { split = "1-2", dimSiblings } = {}) => {
  // A document list is styled by data-kind alone. To-do, Collapsible and
  // Illustrated List are styled by their own class too.
  const documentList = kind === "bulleted-list" || kind === "numbered-list";
  const attributes = `class="content-block${documentList ? "" : ` ${kind}`}" data-kind="${kind}" data-content-size="${escapeHtml(size)}"`;
  if (documentList) {
    const tag = kind === "bulleted-list" ? "ul" : "ol";
    const items = kind === "bulleted-list"
      ? ["Group related ideas in a readable list.", "Keep wrapped lines aligned with the text.", "Use a shared rhythm between related items."]
      : ["Choose the first step.", "Describe the next action.", "Finish with a clear outcome."];
    return `<${tag} ${attributes}${listDimAttribute(dimSiblings)}>${items.map(text => `<li><span class="content-block__text">${listItemText(text, dimSiblings)}</span></li>`).join("")}</${tag}>`;
  }
  if (kind === "to-do-list") return `<div ${attributes} role="list" aria-label="Release tasks">
    <n-checkbox role="listitem" size="${escapeHtml(size)}" label="Review the variant notes" checked></n-checkbox>
    <n-checkbox role="listitem" size="${escapeHtml(size)}" label="Verify the catalog preview"></n-checkbox>
    <n-checkbox role="listitem" size="${escapeHtml(size)}" label="Share the updated pattern"></n-checkbox>
  </div>`;
  if (kind === "illustrated-list") return `<ul ${attributes} data-split="${escapeHtml(split)}">${ILLUSTRATED_LIST_EXAMPLES.map(text => `<li class="illustrated-list__item"><div class="illustrated-list__picture" aria-hidden="true">${ILLUSTRATED_LIST_PLACEHOLDER}</div><p class="illustrated-list__text">${text}</p></li>`).join("")}</ul>`;
  if (kind === "collapsible-list") return `<ul ${attributes} role="list" aria-label="Additional details">
    <li><n-collapsible size="${escapeHtml(size)}" label="Why use Content Blocks?">They keep document content consistent across reading surfaces.</n-collapsible></li>
    <li><n-collapsible size="${escapeHtml(size)}" label="Which block disclosure controls are available?" open>Collapsible List uses the same Collapsible component available throughout the design system.</n-collapsible></li>
  </ul>`;
  throw new RangeError(`No list example for ${kind}`);
};

const markupExample = (kind, { size, borderRadius, split, dimSiblings, assetPrefix, idPrefix, mediaExample, mediaCaptions, mediaDescription, lightbox }) => {
  const slides = CAROUSEL_MEDIA_EXAMPLES.slice(-3);
  const gridGap = sizeMappedValue(size, { "14": "12", "16": "16", "18": "20" });
  switch (kind) {
    case "bulleted-list":
    case "numbered-list":
    case "to-do-list":
    case "collapsible-list":
    case "illustrated-list":
          return listExample(kind, size, { split, dimSiblings });
    case "image":
      return renderContentLayoutMediaExample({
        mediaExample: "single", mediaCaptions, mediaDescription: false, lightbox, borderRadius,
      });
    case "video":
      return renderContentLayoutVideoExample({ borderRadius });
    case "gallery":
      return renderContentLayoutMediaExample({
        mediaExample: mediaExample ?? DEFAULT_MEDIA_EXAMPLE,
        mediaCaptions,
        mediaDescription,
        lightbox, borderRadius,
      });
    case "callout":
      return `<n-callout class="content-block" data-kind="callout" role="note" message-tone="note" surface="outlined" size="${escapeHtml(size)}"${radiusAttribute(borderRadius)}><span slot="icon" class="callout__icon icon" aria-hidden="true">info</span><strong slot="heading" class="callout__title">Keep the reading flow clear</strong><p slot="description" class="callout__description">The callout keeps its own surface, spacing, and accessibility contract.</p></n-callout>`;
    case "code":
      return `<n-code class="content-block" data-kind="code" language="HTML" label="Content block example" copy-label="Copy content block example">&lt;p class="content-block" data-kind="body" data-content-size="16"&gt;A shared block keeps its meaning in every layout.&lt;/p&gt;</n-code>`;
    case "table":
      return `<n-table class="content-block" data-kind="table" size="${escapeHtml(size)}" surface="outlined"${radiusAttribute(borderRadius)} divider-style="solid"><table class="data-table" aria-label="Content block evidence"><thead><tr><th scope="col">Block</th><th scope="col">Owner</th><th scope="col">Role</th></tr></thead><tbody><tr><th scope="row">Heading</th><td>Typography</td><td>Section structure</td></tr><tr><th scope="row">Image</th><td>Media</td><td>Visual evidence</td></tr></tbody></table></n-table>`;
    case "divider":
      return `<n-divider class="content-block" data-kind="divider"></n-divider>`;
    case "card-grid":
      return `<n-card-grid class="content-block" data-kind="card-grid" label="Related content" gap="${gridGap}"><n-card role="listitem" surface="outlined" size="${escapeHtml(size)}"${radiusAttribute(borderRadius)}><strong class="typography-title-${escapeHtml(size)}">Research brief</strong><span class="typography-body-${escapeHtml(size)}">Discovery notes and decisions.</span></n-card><n-card role="listitem" surface="outlined" size="${escapeHtml(size)}"${radiusAttribute(borderRadius)}><strong class="typography-title-${escapeHtml(size)}">Interaction map</strong><span class="typography-body-${escapeHtml(size)}">States, keyboard, and focus.</span></n-card></n-card-grid>`;
    case "carousel":
      return `<section class="content-block carousel" id="${escapeHtml(idPrefix)}" data-kind="carousel" data-carousel data-navigation="pagination" role="region" aria-roledescription="carousel" aria-label="Related objects"><div class="carousel__viewport" data-carousel-viewport tabindex="0">${slides.map((item, index) => `<figure class="carousel__slide" id="${escapeHtml(idPrefix)}-slide-${index + 1}" data-carousel-slide role="group" aria-roledescription="slide" aria-label="${index + 1} of ${slides.length}">${renderCarouselMediaExample(item, { borderRadius })}</figure>`).join("")}</div><div class="carousel__pagination" data-carousel-pagination><n-pagination page="1" page-count="${slides.length}" href="#${escapeHtml(idPrefix)}-slide-{page}"></n-pagination></div></section>`;
    // A row of actions in the flow: one Button Group with wrap, the main
    // action first and filled, the others outlined, at the text's size.
    case "button-group":
      return `<n-button-group class="content-block" data-kind="button-group" wrap label="Next steps"><n-button as="a" href="#start" size="${escapeHtml(size)}" label="Start a project"></n-button><n-button as="a" href="#work" surface="outlined" size="${escapeHtml(size)}" label="See the work"></n-button><n-button as="a" href="#guide" surface="outlined" size="${escapeHtml(size)}" label="Read the guide"></n-button></n-button-group>`;
    // A call to action that closes its section: the public Subscribe pattern
    // with its own default copy.
    case "subscribe":
      return `<n-subscribe class="content-block" data-kind="subscribe" size="${escapeHtml(size)}"></n-subscribe>`;
    default:
      throw new RangeError(`No rich content example for ${kind}`);
  }
};

/**
 * Return the shared native text or trusted public markup input for a block.
 * borderRadius is optional: omitted, the blocks write none and keep their own
 * radius, or take the radius of a Content Layout that sets one.
 */
export function getContentBlockExample(kind, {
  size = "16",
  borderRadius,
  split = "1-2",
  dimSiblings,
  assetPrefix = "/assets/placeholders/media",
  idPrefix = "content-block-carousel",
  mediaExample = DEFAULT_MEDIA_EXAMPLE,
  mediaCaptions = true,
  mediaDescription = false,
  lightbox = false,
} = {}) {
  const definition = CONTENT_BLOCK_DEFINITIONS[kind];
  if (!definition) throw new RangeError(`Unknown content block example: ${kind}`);
  if (definition.content === "text") return Object.freeze({
    kind,
    text: kind === "body"
      ? CONTENT_BODY_EXAMPLES[0]
      : TEXT_EXAMPLES[kind] ?? `${definition.label} introduces a document detail.`,
  });
  return Object.freeze({
    kind,
    markup: markupExample(kind, {
      size: String(size), borderRadius: borderRadius === undefined ? undefined : String(borderRadius), split: String(split), dimSiblings: dimSiblings === undefined ? undefined : String(dimSiblings), assetPrefix, idPrefix,
      mediaExample, mediaCaptions, mediaDescription, lightbox,
    }),
  });
}

