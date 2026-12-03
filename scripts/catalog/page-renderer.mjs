export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Text for a generated <pre>: escaped, with every newline written as &#10;.
// The block stays on one source line, so no indent helper the markup passes
// through can enter the code a reader sees and copies.
export function escapePreText(value) {
  return escapeHtml(value).replaceAll("\n", "&#10;");
}

// Whitespace inside <pre>, <textarea> and a text template
// (<script type="text/plain">, the source of a Playground's Code panels) is
// content: a reader sees it and copies it. A <script> never decodes &#10;, so
// every indent helper has to stop at these blocks.
const RAW_TEXT_OPEN = /<(pre|textarea)\b[^>]*>|<(script)\b[^>]*\btype="text\/plain"[^>]*>/i;

// The closing tag a line leaves open, or null when it ends outside raw text.
function rawTextCloseAfter(line, close) {
  let rest = line;
  let open = close;
  for (;;) {
    if (open) {
      const end = rest.toLowerCase().indexOf(open);
      if (end === -1) return open;
      rest = rest.slice(end + open.length);
      open = null;
    }
    const match = RAW_TEXT_OPEN.exec(rest);
    if (!match) return null;
    open = `</${(match[1] || match[2]).toLowerCase()}>`;
    rest = rest.slice(match.index + match[0].length);
  }
}

// Maps each line that starts outside raw text; a line that continues a raw
// text block stays as written.
export function mapLinesOutsideRawText(text, map) {
  let close = null;
  return String(text ?? "")
    .split("\n")
    .map((line) => {
      const insideRawText = close !== null;
      close = rawTextCloseAfter(line, close);
      return insideRawText ? line : map(line);
    })
    .join("\n");
}

export function indent(text, spaces) {
  const prefix = " ".repeat(spaces);
  return mapLinesOutsideRawText(text, (line) => (line.trim() ? `${prefix}${line}` : ""));
}

export function dedent(text) {
  const lines = String(text ?? "").replace(/^\s*\n|\n\s*$/g, "").split("\n");
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^\s*/)?.[0].length ?? 0);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(Math.min(min, line.match(/^\s*/)?.[0].length ?? 0))).join("\n");
}

export function generatedHtml(source) {
  const label = Array.isArray(source) ? source.join(", ") : source;
  return `<!-- AUTO-GENERATED from ${label}. Do not edit by hand. -->`;
}

export function catalogThemeBootstrap() {
  return `<script data-catalog-theme-bootstrap>
    (() => {
      const params = new URLSearchParams(window.location.search);
      const forced = params.get("theme");
      const saved = (() => {
        try {
          return localStorage.getItem("catalog-theme");
        } catch {
          return null;
        }
      })();
      const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      const theme =
        forced === "light" || forced === "dark"
          ? forced
          : saved === "light" || saved === "dark"
            ? saved
            : prefersDark
              ? "dark"
              : "light";

      document.documentElement.setAttribute("data-theme", theme);
    })();
  </script>`;
}

export function renderToc(items) {
  const links = items
    .filter((item) => item.enabled !== false)
    .map((item) => `          <a class="table-of-contents__link list__item" href="#${escapeHtml(item.id)}"><span class="list__item-label">${escapeHtml(item.label)}</span></a>`)
    .join("\n");

  return `<div data-catalog-toc>
      <n-table-of-contents label="On this page" position="viewport-right">
${links}
      </n-table-of-contents>
    </div>`;
}

export function tocItemsFromSections(sectionsHtml) {
  const html = String(sectionsHtml ?? "");
  return docSectionStarts(html)
    .map(({ id, index }) => {
      const openingTagEnd = html.indexOf(">", index);
      const remainder = openingTagEnd === -1 ? "" : html.slice(openingTagEnd + 1);
      const nestedSectionIndex = remainder.search(/<section\b/i);
      const headingRegion = nestedSectionIndex === -1
        ? remainder
        : remainder.slice(0, nestedSectionIndex);
      const heading = headingRegion.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
      return {
        id,
        label: (heading?.[1] ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
      };
    })
    .filter((item) => item.id && item.label);
}

function normalizeRelationshipGroups(groups = []) {
  if (!Array.isArray(groups)) return [];
  return groups
    .map((group) => ({
      label: String(group?.label ?? "").trim(),
      items: Array.isArray(group?.items)
        ? group.items
            .map((item) => {
              if (typeof item === "string") {
                return { label: item.trim(), href: "" };
              }
              return {
                label: String(item?.label ?? "").trim(),
                href: String(item?.href ?? "").trim(),
              };
            })
            .filter((item) => item.label)
        : [],
    }))
    .filter((group) => group.label && group.items.length > 0);
}

export function renderRelationshipsSection(title, groups = []) {
  const relationships = normalizeRelationshipGroups(groups);
  const rows = relationships.length > 0
    ? relationships
        .map(({ label, items }) => `        <tr>
          <th scope="row">${escapeHtml(label)}</th>
          <td>
            <div class="tag-list tag-list--gap-12" aria-label="${escapeHtml(`${title} ${label.toLowerCase()} references`)}">
${items
  .map(({ label: itemLabel, href }) => {
    const tag = `<n-tag>${escapeHtml(itemLabel)}</n-tag>`;
    return href
      ? `              <a href="${escapeHtml(href)}">${tag}</a>`
      : `              ${tag}`;
  })
  .join("\n")}
            </div>
          </td>
        </tr>`)
        .join("\n")
    : `        <tr>
          <th scope="row">Related</th>
          <td><span class="content-layout__note">No catalog relationships declared yet.</span></td>
        </tr>`;

  return `<section class="content-layout__section" id="relationships">
  <h2>Relationships</h2>
  <n-table data-lane="720" column-sizing>
    <table class="data-table" aria-label="${escapeHtml(`${title} relationships`)}">
      <colgroup>
        <col data-width="content">
        <col data-width="fill">
      </colgroup>
      <thead>
        <tr>
          <th scope="col">Relationship</th>
          <th scope="col">References</th>
        </tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </n-table>
</section>`;
}

// A comment, a raw-text element (its text holds no tags), or a section start tag.
const SECTION_TOKEN = /<!--[\s\S]*?-->|<(script|style|textarea)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<section\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;

// The page's own sections. A catalog page is a Content Layout document shell,
// and its sections are untyped .content-layout__section elements. A Content
// Layout that an example renders writes typed sections
// ([data-content-layout-section]) with the same class; they stay part of the
// example.
export function pageSections(html = "") {
  const sections = [];
  for (const match of String(html ?? "").matchAll(SECTION_TOKEN)) {
    const [tag, rawText, attrs] = match;
    if (rawText || attrs === undefined) continue;
    const classes = attrs.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/).filter(Boolean) ?? [];
    if (!classes.includes("content-layout__section") || /\sdata-content-layout-section(?=[\s=/]|$)/.test(attrs)) continue;
    sections.push({ tag, index: match.index, id: attrs.match(/\bid="([^"]+)"/)?.[1] ?? "", classes });
  }
  return sections;
}

function docSectionStarts(html = "") {
  return pageSections(html).filter((section) => section.id);
}

function insertRelationshipsSection(sectionsHtml, relationshipSection, groupLabel) {
  const html = String(sectionsHtml ?? "").trim();
  if (!html || /\bid="relationships"/.test(html)) return html;

  const sections = docSectionStarts(html);
  if (["Components", "Patterns"].includes(groupLabel)) {
    const examplesIndex = sections.findIndex((section) => section.id === "examples");
    if (examplesIndex !== -1) {
      const insertionIndex = sections[examplesIndex + 1]?.index ?? html.length;
      return `${html.slice(0, insertionIndex).trimEnd()}\n\n${relationshipSection}\n\n${html
        .slice(insertionIndex)
        .trimStart()}`.trim();
    }

    const fallback = sections.find((section) =>
      section.id === "contract",
    );
    if (fallback) {
      return `${html.slice(0, fallback.index).trimEnd()}\n\n${relationshipSection}\n\n${html
        .slice(fallback.index)
        .trimStart()}`.trim();
    }
  }

  const lastSection = sections.at(-1);
  if (lastSection?.id === "source") {
    return `${html.slice(0, lastSection.index).trimEnd()}\n\n${relationshipSection}\n\n${html
      .slice(lastSection.index)
      .trimStart()}`.trim();
  }

  return `${html}\n\n${relationshipSection}`;
}

export function catalogSectionsWithRelationships({
  sectionsHtml,
  title,
  relationships = [],
  groupLabel,
}) {
  const referenceGroup = ["Components", "Patterns", "Templates", "Foundations", "Rules"].includes(
    groupLabel,
  );
  return referenceGroup
    ? insertRelationshipsSection(
        dedent(sectionsHtml),
        renderRelationshipsSection(title, relationships),
        groupLabel,
      )
    : dedent(sectionsHtml);
}

function appendClass(openingTag, className) {
  const classMatch = openingTag.match(/\bclass="([^"]*)"/);
  if (!classMatch) {
    return openingTag.replace(/>$/, ` class="${className}">`);
  }

  const classes = classMatch[1].trim().split(/\s+/).filter(Boolean);
  if (classes.includes(className)) return openingTag;
  return openingTag.replace(
    classMatch[0],
    `class="${[...classes, className].join(" ")}"`,
  );
}

function catalogTableOpeningTag(openingTag) {
  if (/\sdata-lane\s*=/i.test(openingTag)) return openingTag;
  return appendClass(openingTag, "content-layout__breakout").replace(
    />$/,
    ' data-lane="1200">',
  );
}

/**
 * Catalog documentation uses one consistent table lane. Keep the policy at
 * the catalog-page boundary so authored pages and generated Component/Pattern
 * pages cannot drift apart. A host that declares its own data-lane
 * keeps it; the Relationships table stays in the 720 reading lane. Script and
 * style blocks are protected because some playgrounds carry HTML templates as
 * text and those templates own their own runtime surface.
 */
export function normalizeCatalogTableHosts(html) {
  return String(html ?? "")
    .split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)>)/gi)
    .map((chunk, index) => index % 2 === 1
      ? chunk
      : chunk.replace(/<n-table(?!-of-contents)\b[^>]*>/gi, catalogTableOpeningTag))
    .join("");
}

function deferTrailingDocumentSections(html) {
  const source = String(html ?? "");
  let output = "";
  let cursor = 0;
  pageSections(source).forEach(({ tag, index }, sectionIndex) => {
    const eager = /\bdata-catalog-eager(?:\s|=|>)/i.test(tag);
    output += source.slice(cursor, index)
      + (sectionIndex >= 2 && !eager ? appendClass(tag, "catalog-section--deferred") : tag);
    cursor = index + tag.length;
  });
  return output + source.slice(cursor);
}

export function contentLayoutSections(
  sectionsHtml,
  { deferTrailingSections = false } = {},
) {
  const authoredSections = String(sectionsHtml ?? "");
  return deferTrailingSections
    ? deferTrailingDocumentSections(authoredSections)
    : authoredSections;
}

export function metaTagsHtml(tags = []) {
  return tags
    .map((tag) => String(tag ?? "").trim())
    .filter((tag) => /^updated:\s*\d{4}-\d{2}-\d{2}$/i.test(tag))
    .map((tag) => `<n-tag emphasis="dim1">${escapeHtml(tag)}</n-tag>`)
    .join("\n            ");
}

/** Optional crumbs inserted between the group label and the page title.
 *  Each entry is { label, href? }; an href renders a link, otherwise a span. */
export function breadcrumbTrailHtml(trail = []) {
  return trail
    .filter((crumb) => crumb && String(crumb.label ?? "").trim())
    .map((crumb) => {
      const label = escapeHtml(crumb.label);
      const node = crumb.href
        ? `<a href="${escapeHtml(crumb.href)}">${label}</a>`
        : `<span>${label}</span>`;
      return `          ${node}\n          <span class="breadcrumb__separator">/</span>\n`;
    })
    .join("");
}

export function heroTitleHtml(title, size = "56") {
  return `<h1 class="catalog-hero__title typography-display-${size}" data-composition-role="display" data-composition-slot="display">${escapeHtml(title)}</h1>`;
}

export function renderCatalogPage(page) {
  const {
    generatedSource,
    title,
    description,
    dataPage,
    groupLabel,
    pageFamily = "",
    heroLede = description,
    heroLedeHtml = "",
    metaTags = [],
    metaHtml = "",
    headHtml = "",
    sectionsHtml = "",
    tocItems,
    bodyEndHtml = "",
    breadcrumb = [],
    hero = true,
    heroTitleSize = "56",
    articleClass = "",
    relationships = [],
  } = page;

  const heroMeta = metaHtml || metaTagsHtml(metaTags);
  const hasHeroMeta = Boolean(String(heroMeta ?? "").trim());
  const heroCompositionSlots = [
    `display:${heroTitleSize}`,
    ...(hasHeroMeta ? ["tag:14"] : []),
    ...(heroLede === null ? [] : ["body:16"]),
  ].join("/");
  const heroCompositionAddress = `g24/${heroCompositionSlots}`;
  const heroMetaMarkup = hasHeroMeta
    ? `<div class="catalog-hero__meta typography-composition__tag-row" data-composition-role="tag" data-composition-slot="tag">\n              ${heroMeta}\n            </div>`
    : "";
  const heroLedeMarkup = heroLede === null
    ? ""
    : `<p class="catalog-hero__lede typography-body-16" data-composition-role="body" data-composition-slot="body">${heroLedeHtml || escapeHtml(heroLede)}</p>`;
  const normalizedHeadHtml = dedent(headHtml);
  const sectionsWithRelationships = catalogSectionsWithRelationships({
    sectionsHtml,
    title,
    relationships,
    groupLabel,
  });
  const normalizedSectionsHtml = contentLayoutSections(
    normalizeCatalogTableHosts(sectionsWithRelationships),
    {
      deferTrailingSections: ["About", "Foundations", "Rules"].includes(groupLabel),
    },
  );
  const normalizedBodyEndHtml = dedent(bodyEndHtml);
  const derivedTocItems = tocItemsFromSections(normalizedSectionsHtml);
  const declaredTocItems = new Map(
    (Array.isArray(tocItems) ? tocItems : []).map((item) => [item.id, item]),
  );
  const normalizedTocItems = derivedTocItems
    .map((item) => declaredTocItems.get(item.id) ?? item)
    .filter((item) => item.enabled !== false);
  const articleClasses = [
    ...new Set(["catalog-article", "content-layout", articleClass].filter(Boolean)),
  ].join(" ");
  const heroContent = [
    heroTitleHtml(title, heroTitleSize),
    heroMetaMarkup,
    heroLedeMarkup,
  ]
    .filter(Boolean)
    .join("\n            ");
  const heroHtml = hero
    ? `
        <header class="catalog-hero">
          <div class="catalog-hero__composition typography-composition" data-gap="24" data-composition-id="${heroCompositionAddress}">
            ${heroContent}
          </div>
        </header>
`
    : "";

  return `<!DOCTYPE html>
${generatedHtml(generatedSource)}
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="text-scale" content="scale">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <title>${escapeHtml(title)} - nanaOS</title>
  <meta name="description" content="${escapeHtml(description)}">
  ${catalogThemeBootstrap()}
  <link rel="stylesheet" href="../../generated/dist/nanaos.css">
  <link rel="stylesheet" href="../assets/css/catalog.css">
  <script type="module" src="../assets/js/catalog.js"></script>
${normalizedHeadHtml ? indent(normalizedHeadHtml, 2) : ""}
</head>
<body data-page="${escapeHtml(dataPage)}" data-catalog-group="${escapeHtml(groupLabel)}"${pageFamily ? ` data-catalog-page-family="${escapeHtml(pageFamily)}"` : ""}>
  <div data-content>
    <div class="catalog-page">
      <article class="${escapeHtml(articleClasses)}">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/">nanaOS</a>
          <span class="breadcrumb__separator">/</span>
          <span>${escapeHtml(groupLabel)}</span>
          <span class="breadcrumb__separator">/</span>
${breadcrumbTrailHtml(breadcrumb)}          <span>${escapeHtml(title)}</span>
        </nav>
${heroHtml}
${indent(normalizedSectionsHtml, 8)}
      </article>

${indent(renderToc(normalizedTocItems), 6)}
    </div>
  </div>
${normalizedBodyEndHtml ? indent(normalizedBodyEndHtml, 2) : ""}
  <!-- Pre-hydration snapshot. mountShell() re-parses this page's content into
       the catalog shell; serialising the live tree after the n-* elements have
       upgraded would capture the element's rendered output — the content-reference
       comment included — and re-parsing that hands those internals back as
       authored light DOM, hiding every slot fallback on the next render (blank
       Toggle and Switch labels). A classic inline script runs while the body is
       still parsing, before any deferred module upgrades anything. -->
  <script>window.__catalogAuthoredContent=document.querySelector("[data-content]")?.cloneNode(true)||null;</script>
</body>
</html>
`;
}
