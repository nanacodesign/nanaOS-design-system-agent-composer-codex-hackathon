// CHANGELOG.md → the catalog Changelog page's sections. CHANGELOG.md is the one
// source: the repository and the npm package carry the file, and the catalog
// page is rendered from it, so the two cannot drift.
//
// The file keeps to a small Markdown subset, and anything outside it stops the
// build rather than rendering wrong:
//   # Title                      the file's title (the page has its own)
//   ## <version> - <YYYY-MM-DD>  one release, newest first
//   ### Heading                  a group inside a release
//   paragraphs, "- " bullets (continued by indented lines), `code`,
//   [text](https://…) links and **bold**.

const escapeHtml = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function inline(text) {
  const parts = text.split(/(`[^`]+`)/);
  return parts.map((part) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    return escapeHtml(part)
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }).join("");
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Parse CHANGELOG.md into releases: { version, date, blocks }. */
export function parseChangelog(markdown, file = "CHANGELOG.md") {
  const releases = [];
  let release = null;
  let block = null;
  const fail = (index, message) => { throw new Error(`${file}:${index + 1}: ${message}`); };
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  lines.forEach((line, index) => {
    if (/^# /.test(line)) { block = null; return; }
    const heading = line.match(/^## (\S+) - (\d{4}-\d{2}-\d{2})$/);
    if (/^## /.test(line)) {
      if (!heading) fail(index, 'a release heading reads "## <version> - <YYYY-MM-DD>".');
      if (!/^\d+\.\d+\.\d+(?:-[\w.]+)?$/.test(heading[1])) fail(index, `"${heading[1]}" is not a semantic version.`);
      release = { version: heading[1], date: heading[2], blocks: [] };
      releases.push(release);
      block = null;
      return;
    }
    if (!release) return; // The file's introduction belongs to the file.
    if (/^### /.test(line)) { release.blocks.push({ type: "h3", text: line.slice(4).trim() }); block = null; return; }
    if (/^#/.test(line)) fail(index, "only #, ## and ### headings are supported.");
    if (line.trim() === "") { block = null; return; }
    if (/^- /.test(line)) {
      if (block?.type !== "ul") { block = { type: "ul", items: [] }; release.blocks.push(block); }
      block.items.push(line.slice(2).trim());
      return;
    }
    if (/^ {2,}\S/.test(line) && block?.type === "ul") {
      block.items[block.items.length - 1] += ` ${line.trim()}`;
      return;
    }
    if (/^\s/.test(line) || /^(\d+\.|\*|\+|>|\||```)/.test(line)) fail(index, "only paragraphs and \"- \" bullets are supported.");
    if (block?.type === "p") { block.text += ` ${line.trim()}`; return; }
    block = { type: "p", text: line.trim() };
    release.blocks.push(block);
  });
  if (releases.length === 0) throw new Error(`${file}: no "## <version> - <date>" release found.`);
  return releases;
}

/** The catalog page sections, one per release. */
export function renderChangelogSections(markdown, file) {
  return parseChangelog(markdown, file).map(({ version, date, blocks }) => {
    const [year, month, day] = date.split("-").map(Number);
    const body = blocks.map((block) => {
      if (block.type === "h3") return `  <h3>${inline(block.text)}</h3>`;
      if (block.type === "p") return `  <p>${inline(block.text)}</p>`;
      return `  <ul>\n${block.items.map((item) => `    <li>${inline(item)}</li>`).join("\n")}\n  </ul>`;
    }).join("\n");
    return `<section class="content-layout__section" id="v${version.replace(/\./g, "-")}">
  <h2>${escapeHtml(version)}</h2>
  <p class="content-layout__intent">Released on <time datetime="${date}">${day} ${MONTHS[month - 1]} ${year}</time>.</p>
${body}
</section>`;
  }).join("\n\n");
}
