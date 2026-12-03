import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compile } from "sass";
import { chromium } from "playwright-core";

// Compile the owning source in memory; an optional CSS path also checks a
// released/generated stylesheet without changing any generated artifacts.
const root = fileURLToPath(new URL("../", import.meta.url));
let browser, css;
before(async () => {
  css = process.env.NANAOS_TEST_CSS
    ? readFileSync(process.env.NANAOS_TEST_CSS, "utf8")
    : compile(`${root}src/index.scss`, { logger: { warn() {}, debug() {} } }).css;
  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH, headless: true }
    : { channel: "chrome", headless: true });
});
after(async () => { await browser?.close(); });

for (const scheme of ["light", "dark"]) {
  for (const width of [320, 1440]) {
    test(`Content Blocks list spacing in ${scheme} at ${width}px`, async t => {
      const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: scheme });
      t.after(() => page.close());
      const fixtures = [];
      for (const size of ["14", "16", "18"]) {
        for (const kind of ["bulleted-list", "numbered-list"]) {
          for (const context of ["standalone", "layout", "section"]) {
            for (const mode of ["none", "50", "30", "empty"]) {
              const id = `${size}-${kind}-${context}-${mode}`;
              const attribute = mode === "none" ? "" : `data-dim-siblings="${mode === "empty" ? "" : mode}"`;
              const tag = kind === "bulleted-list" ? "ul" : "ol";
              const list = `<${tag} id="${id}" class="content-block content-layout__text" data-kind="${kind}" ${context === "standalone" ? `data-content-size="${size}"` : ""} ${attribute}><li><a href="#first">First resource</a></li><li><a href="#second">Second resource</a></li></${tag}>`;
              const block = `<div class="content-layout__block" data-content-kind="${kind}">${list}</div>`;
              const html = context === "standalone" ? list : `<div class="content-layout" data-size="${size}">${context === "section" ? `<section class="content-layout__section" data-content-layout-section>${block}</section>` : block}</div>`;
              fixtures.push({ id, size, mode, context, html });
            }
          }
        }
      }
      await page.setContent(`<!doctype html><html lang="en" data-theme="${scheme}"><head><style>${css}</style></head><body>${fixtures.map(fixture => fixture.html).join("")}</body></html>`);
      const actual = await page.evaluate(ids => ids.map(id => {
        const [first, second] = document.getElementById(id).children;
        const styles = getComputedStyle(second);
        return { id, gap: second.getBoundingClientRect().top - first.getBoundingClientRect().bottom,
          marginStart: styles.marginBlockStart, marginEnd: styles.marginBlockEnd,
          paddingStart: styles.paddingBlockStart, paddingEnd: styles.paddingBlockEnd };
      }), fixtures.map(fixture => fixture.id));
      for (const [index, result] of actual.entries()) {
        const fixture = fixtures[index];
        // A size 18 Content Layout 600px or narrower resolves to 16, so
        // its lists take the 16 gap there; a standalone list keeps its own size.
        const narrow = width <= 600 && fixture.context !== "standalone" && fixture.size === "18";
        const listGap = narrow ? 12 : { "14": 10, "16": 12, "18": 14 }[fixture.size];
        assert.deepEqual(result, { id: fixture.id, gap: fixture.mode === "none" ? listGap : 0,
          marginStart: fixture.mode === "none" ? `${listGap}px` : "0px", marginEnd: "0px",
          paddingStart: fixture.mode === "none" ? "0px" : "6px", paddingEnd: fixture.mode === "none" ? "0px" : "6px" },
        `${fixture.id}: dim rows remain contiguous; ordinary prose keeps its size-specific gap`);
      }
    });
  }
}
