import {
  CONTENT_BODY_EXAMPLES,
  CONTENT_BLOCK_GROUPS,
  getContentBlockExample,
} from "./content-block-configuration.mjs";
import {
  CONTENT_LAYOUT_LANES,
  CONTENT_LAYOUT_RADII,
  CONTENT_LAYOUT_TEXT_KINDS,
  CONTENT_LAYOUT_TEXT_SIZES,
  renderContentLayout,
} from "../../../patterns/content-layout/content-layout.mjs";
import {
  DEFAULT_MEDIA_EXAMPLE,
  mediaExampleLane,
} from "./content-layout-media-examples.mjs";

const CONTENT_LAYOUT_PLAYGROUND_BLOCK_KINDS = Object.freeze(
  CONTENT_BLOCK_GROUPS.flatMap(({ choices }) => choices.map(({ value }) => value)),
);
export const CONTENT_LAYOUT_PLAYGROUND_KINDS = Object.freeze([
  "header",
  ...CONTENT_LAYOUT_PLAYGROUND_BLOCK_KINDS,
]);

// The borderRadius control starts at 16, each block's own radius, so the
// opening preview paints what a layout without a border-radius paints.
export const DEFAULT_CONTENT_LAYOUT_PLAYGROUND_STATE = Object.freeze({
  appearance: "neutral",
  size: "16",
  lane: "720",
  borderRadius: "16",
  content: Object.freeze([...CONTENT_LAYOUT_PLAYGROUND_KINDS]),
  mediaExample: DEFAULT_MEDIA_EXAMPLE,
  mediaCaptions: true,
  mediaDescription: false,
});

const CONTENT_LAYOUT_HEADING_KINDS = Object.freeze(["h1", "h2", "h3", "h4"]);
// Each text sample opens with its role, so a reader can tell every rung apart.
const CONTENT_LAYOUT_TEXT_LABELS = Object.freeze({ h1: "H1", h2: "H2", h3: "H3", h4: "H4", body: "Body", caption: "Caption" });
const labelled = (kind, text) => `${CONTENT_LAYOUT_TEXT_LABELS[kind]} · ${text}`;

const normalizeContentLayoutSize = (size) => {
  const value = String(size ?? "16");
  return CONTENT_LAYOUT_TEXT_SIZES.includes(value) ? value : "16";
};

// The header is a Page Header placed first: it takes the layout's
// lane and size and draws the registered Content Header composition, its
// title in Display.
const CONTENT_LAYOUT_HEADER_TAGS = Object.freeze(["Design systems", "Frontend", "Agent experience"]);
const renderHeader = () => [
  "    <n-page-header>",
  "      <span slot=\"eyebrow\">nanaOS 2026</span>",
  "      <span slot=\"eyebrow\">Designer &amp; Builder</span>",
  "      <h1>Display · Design systems that agents can read.</h1>",
  "      <p slot=\"description\">A code-first system connects tokens and components through agent-readable contracts. It helps teams build interfaces that stay consistent as products grow.</p>",
  ...CONTENT_LAYOUT_HEADER_TAGS.map((tag) => `      <n-tag slot="tags" surface="filled" emphasis="base" shape="round" slots="label">${tag}</n-tag>`),
  "      <span slot=\"meta\">Updated <time datetime=\"2026-09-24\">September 24, 2026</time></span>",
  "    </n-page-header>",
].join("\n");

const renderSelectedContent = (kind, state) => {
  if (kind === "header") {
    return [{ kind, markup: renderHeader() }];
  }

  // No border-radius per block: the layout's border-radius reaches Media,
  // Card, Callout, Table and Diagram through --border-radius-context.
  const example = getContentBlockExample(kind, {
    size: state.size,
    mediaExample: state.mediaExample,
    mediaCaptions: state.mediaCaptions,
    mediaDescription: state.mediaDescription,
    lightbox: true,
    assetPrefix: "/assets/placeholders/media/",
    idPrefix: state.idPrefix,
  });

  if (CONTENT_LAYOUT_TEXT_KINDS.includes(kind) || kind === "caption") {
    const heading = { kind, text: labelled(kind, example.text) };
    const body = { kind: "body", text: labelled("body", CONTENT_BODY_EXAMPLES[0]) };
    if (kind === "body") return [body];
    // Every heading rank brings a body paragraph, so the preview shows the
    // space from each heading to the text it introduces.
    if (CONTENT_LAYOUT_HEADING_KINDS.includes(kind)) return [heading, body];
    return [heading];
  }

  return [{
    kind,
    ...(kind === "gallery" ? { lane: mediaExampleLane(state.mediaExample) } : {}),
    markup: example.markup,
  }];
};

export function renderContentLayoutPlaygroundPreview({
  appearance = "neutral",
  size = "16",
  lane = "720",
  borderRadius,
  content = [],
  idPrefix = "content-layout",
  mediaExample = DEFAULT_MEDIA_EXAMPLE,
  mediaCaptions = true,
  mediaDescription = false,
} = {}) {
  const normalizedSize = normalizeContentLayoutSize(size);
  const selected = new Set(Array.isArray(content) ? content : []);
  // Not given (or not a layout value): the root carries no border-radius.
  const normalizedRadius = CONTENT_LAYOUT_RADII.includes(String(borderRadius)) ? String(borderRadius) : undefined;
  const state = {
    size: normalizedSize,
    idPrefix,
    mediaExample,
    mediaCaptions,
    mediaDescription,
  };
  const blocks = CONTENT_LAYOUT_PLAYGROUND_KINDS
    .filter((kind) => selected.has(kind))
    .flatMap((kind) => renderSelectedContent(kind, state));

  const layout = renderContentLayout({
    config: { appearance, size: normalizedSize, lane: CONTENT_LAYOUT_LANES.includes(String(lane)) ? String(lane) : "720", borderRadius: normalizedRadius },
    blocks: [{
      kind: "section",
      id: `${idPrefix}-playground-section`,
      attributes: { "aria-label": "Content Layout content" },
      blocks,
    }],
    attributes: { "aria-label": "Content Layout preview" },
  });
  return layout + (selected.has("gallery") || selected.has("image") ? "\n<n-dialog heading=\"Image viewer\" show-heading=\"false\" close-label=\"Close image\" initial-focus=\"close\" size=\"fullscreen\" surface=\"transparent\" backdrop-blur=\"8\" backdrop-scrim=\"80\" data-content-layout-lightbox-dialog>\n  <div class=\"lightbox\" data-content-layout-lightbox-root></div>\n</n-dialog>" : "");
}
