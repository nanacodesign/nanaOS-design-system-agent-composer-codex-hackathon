import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compile } from "sass";
import { chromium } from "playwright-core";
import {
  CONTENT_LAYOUT_RADII,
  getContentLayoutMetadata,
  normalizeContentLayoutConfig,
  renderContentLayout,
} from "../src/patterns/content-layout/content-layout.mjs";

// Content Layout's border-radius (--border-radius-context): only when written,
// and then the layout wins over the own radius of Media, Card, Callout and
// Table (frame, table and corner cells). Compiles the owning source in
// memory; NANAOS_TEST_CSS checks a built stylesheet instead.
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

test("Content Layout writes data-border-radius only when one is given", () => {
  assert.equal(normalizeContentLayoutConfig({}).borderRadius, undefined);
  assert.equal(normalizeContentLayoutConfig({ borderRadius: "7" }).borderRadius, undefined);
  assert.equal(normalizeContentLayoutConfig({ borderRadius: 8 }).borderRadius, "8");
  assert.equal("borderRadius" in getContentLayoutMetadata().defaults, false);
  assert.doesNotMatch(renderContentLayout({ blocks: [] }), /data-border-radius/);
  assert.doesNotMatch(renderContentLayout({ config: { size: "16", lane: "720" } }), /data-border-radius/);
  for (const value of CONTENT_LAYOUT_RADII) {
    assert.match(renderContentLayout({ config: { borderRadius: value } }), new RegExp(`class="content-layout" [^>]*data-border-radius="${value}"`));
  }
});

// Each block carries a different own radius.
const OWN = { media: "4px", card: "8px", callout: "24px", table: "12px", collapsed: "12px", "auto-hide": "12px", always: "12px", capsule: "800px" };
const rows = '<thead><tr><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead><tbody><tr><th scope="row">1</th><td>2</td><td>3</td></tr><tr><th scope="row">4</th><td>5</td><td>6</td></tr></tbody>';
const reorderRows = '<thead><tr><th class="data-table__reorder" scope="col"></th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody><tr><td class="data-table__reorder"></td><th scope="row">1</th><td>2</td></tr><tr><td class="data-table__reorder"></td><th scope="row">3</th><td>4</td></tr></tbody>';
const blocks = id => `
  <figure class="media" data-radius="4" data-block="media" data-set="${id}"><div class="media__frame" style="aspect-ratio: 4 / 3"><img alt="" width="4" height="3" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div></figure>
  <article class="card" data-container-surface="outlined" data-surface data-radius="8" data-block="card" data-set="${id}"><p>Card</p></article>
  <aside class="callout" data-radius="24" data-block="callout" data-set="${id}"><p class="callout__description">Callout</p></aside>
  <div class="data-table-scroll" data-radius="12" data-block="table" data-set="${id}"><table class="data-table">${rows}</table></div>
  <div class="data-table-scroll" data-radius="12" data-reorder-handle="invisible" data-block="collapsed" data-set="${id}"><table class="data-table">${reorderRows}</table></div>
  <div class="data-table-scroll" data-radius="12" data-reorder-handle="auto-hide" data-block="auto-hide" data-set="${id}"><table class="data-table">${reorderRows}</table></div>
  <div class="data-table-scroll" data-radius="12" data-reorder-handle="visible" data-block="always" data-set="${id}"><table class="data-table">${reorderRows}</table></div>
  <div class="data-table-scroll" data-radius="800" data-reorder-handle="visible" data-block="capsule" data-set="${id}"><table class="data-table">${reorderRows}</table></div>`;

// Every corner the block paints: the outer box, and for a Table the table
// surface and the corner cells a reorder frame rounds.
function readCorners(id) {
  const all = element => {
    const style = getComputedStyle(element);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
  };
  return [...document.querySelectorAll(`[data-set="${id}"]`)].map(block => {
    const kind = block.dataset.block;
    const corners = { outer: all(kind === "media" ? block.querySelector(".media__frame") : block) };
    if (kind === "media") corners.visual = all(block.querySelector(".media__frame > img"));
    // The frame clips its corners, so the table inside a plain frame stays square.
    if (kind === "table") return { kind, corners, square: all(block.querySelector(".data-table")) };
    if (["collapsed", "auto-hide", "always", "capsule"].includes(kind)) {
      const table = block.querySelector(".data-table");
      const head = table.tHead.rows[0], last = table.tBodies[0].rows[table.tBodies[0].rows.length - 1];
      const style = element => getComputedStyle(element);
      corners.table = all(table);
      corners.cells = [
        style(head.cells[0]).borderTopLeftRadius, style(head.cells[head.cells.length - 1]).borderTopRightRadius,
        style(last).borderBottomLeftRadius, style(last).borderBottomRightRadius,
        style(last.cells[0]).borderBottomLeftRadius, style(last.cells[last.cells.length - 1]).borderBottomRightRadius,
      ];
      // invisible collapses the reorder cell, so the next cell meets the frame;
      // auto-hide and visible keep the reorder column open.
      if (kind === "collapsed") corners.cells.push(style(head.cells[1]).borderTopLeftRadius, style(last.cells[1]).borderBottomLeftRadius);
    }
    return { kind, corners };
  });
}

const expectAll = (rows, radiusOf, label) => {
  for (const { kind, corners, square } of rows) {
    const expected = radiusOf(kind);
    for (const [part, values] of Object.entries(corners)) {
      assert.deepEqual(values, values.map(() => expected), `${label}: ${kind} ${part} paints ${expected}`);
    }
    if (square) assert.deepEqual(square, ["0px", "0px", "0px", "0px"], `${label}: the table inside its frame stays square`);
  }
};

for (const scheme of ["light", "dark"]) {
  test(`Media, Card, Callout and Table follow the Content Layout border-radius in ${scheme}`, async t => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: scheme });
    t.after(() => page.close());
    const values = ["0", "4", "8", "12", "16", "24", "32"];
    await page.setContent(`<!doctype html><html lang="en" data-theme="${scheme}"><head><style>${css}</style></head><body>
      <main id="outside">${blocks("outside")}</main>
      <div class="content-layout" id="unset">${blocks("unset")}</div>
      ${values.map(value => `<div class="content-layout" data-border-radius="${value}">${blocks(`set-${value}`)}</div>`).join("")}
      <div class="content-layout" data-border-radius="8">${blocks("outer")}
        <div class="content-layout" data-border-radius="32">${blocks("inner")}</div>
        <div class="content-layout">${blocks("inner-unset")}</div>
      </div>
    </body></html>`);
    const token = await page.evaluate(values => Object.fromEntries(values.map(value => {
      const probe = document.createElement("div");
      probe.style.borderTopLeftRadius = `var(--border-radius-${value})`;
      document.body.append(probe);
      const px = getComputedStyle(probe).borderTopLeftRadius;
      probe.remove();
      return [value, px];
    })), [...values, "800"]);
    const read = id => page.evaluate(readCorners, id);
    // The Media visual inherits its frame's corners, so it follows the frame.
    const own = kind => OWN[kind];

    // No Content Layout, and a Content Layout without border-radius: each block keeps its own.
    expectAll(await read("outside"), own, "outside any Content Layout");
    expectAll(await read("unset"), own, "Content Layout without border-radius");

    // With a value, every block and every Table corner paints it, a Table that asked for the capsule (800) included.
    for (const value of values) {
      expectAll(await read(`set-${value}`), () => token[value], `data-border-radius=${value}`);
    }

    // The nearest Content Layout with a value wins; one without a value passes the outer on.
    expectAll(await read("outer"), () => token["8"], "outer layout 8");
    expectAll(await read("inner"), () => token["32"], "nested layout 32");
    expectAll(await read("inner-unset"), () => token["8"], "nested layout without a value");

    // The property is not registered, so outside a layout it has no value at all.
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("outside")).getPropertyValue("--border-radius-context")), "");
  });
}
