import { renderContentLayout } from "../../../patterns/content-layout/content-layout.mjs";

export const TABLE_OF_CONTENTS_PLAYGROUND_TITLE = Object.freeze({
  id: "toc-playground-title",
  text: "Designing a guide people can follow",
  body: "A long article is easier to use when its ideas have a clear order. This example pairs each section heading with a short explanation, so the table of contents has real destinations across a narrow reading column.",
});

export const TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS = Object.freeze([
  Object.freeze({
    id: "toc-playground-reading-path",
    kind: "h2",
    label: "Start with a clear reading path",
    body: "Give the page an order that follows the reader’s task. A clear sequence makes each new section feel like the next useful step.",
  }),
  Object.freeze({
    id: "toc-playground-main-question",
    kind: "h3",
    label: "Begin with the main question",
    body: "Name the question the page will answer before introducing its supporting details. Readers can then tell which information matters most.",
  }),
  Object.freeze({
    id: "toc-playground-specific-headings",
    kind: "h4",
    label: "Make each heading specific",
    body: "A concrete heading helps readers recognize the right destination at a glance, even when several sections appear together.",
  }),
  Object.freeze({
    id: "toc-playground-related-ideas",
    kind: "h2",
    label: "Keep related ideas together",
    body: "Group details that support the same point. A reader can follow the explanation without jumping between distant parts of the page.",
  }),
  Object.freeze({
    id: "toc-playground-connect-evidence",
    kind: "h3",
    label: "Connect explanation to evidence",
    body: "Place examples and evidence near the claim they support. This keeps the relationship between an idea and its source easy to understand.",
  }),
  Object.freeze({
    id: "toc-playground-name-sources",
    kind: "h4",
    label: "Name sources where they help",
    body: "A nearby source label gives readers enough context to judge the detail without interrupting the flow of the section.",
  }),
  Object.freeze({
    id: "toc-playground-concrete-examples",
    kind: "h3",
    label: "Use examples to make ideas concrete",
    body: "A short example shows how a decision works in practice. Keep it close to the explanation so readers can compare them easily.",
  }),
  Object.freeze({
    id: "toc-playground-predictable-movement",
    kind: "h2",
    label: "Make movement through the page predictable",
    body: "Consistent structure helps readers move forward, return to a previous point, and understand how sections relate to one another.",
  }),
  Object.freeze({
    id: "toc-playground-familiar-labels",
    kind: "h3",
    label: "Use familiar labels for navigation",
    body: "Repeat the same wording in a heading and its navigation link. The matching labels confirm that a reader has reached the expected place.",
  }),
  Object.freeze({
    id: "toc-playground-return-to-context",
    kind: "h4",
    label: "Make it easy to return to context",
    body: "A stable sequence of headings gives readers clear landmarks when they revisit the page or move between related sections.",
  }),
]);

export function renderTableOfContentsPlaygroundArticleMarkup() {
  const blocks = [
    {
      kind: "h1",
      text: TABLE_OF_CONTENTS_PLAYGROUND_TITLE.text,
      attributes: { id: TABLE_OF_CONTENTS_PLAYGROUND_TITLE.id },
    },
    { kind: "body", text: TABLE_OF_CONTENTS_PLAYGROUND_TITLE.body },
    ...TABLE_OF_CONTENTS_PLAYGROUND_SECTIONS.flatMap(({ id, kind, label, body }) => [
      { kind, text: label, attributes: { id } },
      { kind: "body", text: body },
    ]),
  ];

  return renderContentLayout({
    config: { size: "16", lane: "720" },
    blocks,
  });
}
