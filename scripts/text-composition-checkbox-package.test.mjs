import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { resolveSubscribeComposition } from "../src/patterns/subscribe/subscribe-composition.mjs";
import { renderTextCompositionMarkup } from "../src/patterns/text-composition/text-composition.mjs";

// Run after build:package: the development bundle has no cascade layers and
// cannot prove that composition ink survives the published component layer.
const root = fileURLToPath(new URL("../", import.meta.url));
const fixtures = [];
for (const size of ["14", "16", "18"]) {
  for (const description of ["", "You can unsubscribe at any time."]) {
    for (const state of ["ready", "invalid", "disabled", "invalid-disabled"]) {
      const record = resolveSubscribeComposition(size);
      const slots = record.slots.map((slot) => slot.id === "consent" ? {
        ...slot,
        props: { ...slot.props, description, invalid: state.includes("invalid"), disabled: state.includes("disabled") },
      } : slot);
      fixtures.push(`<section data-size="${size}" data-state="${state}" data-description="${Boolean(description)}">${renderTextCompositionMarkup({ ...record, slots })}</section>`);
    }
  }
}
const html = `<!doctype html><html data-theme="light"><head><link rel="stylesheet" href="/dist/nanaos.css"></head><body>${fixtures.join("")}<n-checkbox id="standalone" label="Standalone control"></n-checkbox><script type="module">import { defineCustomElement } from "/packages/web-components/n-checkbox.js"; defineCustomElement();</script></body></html>`;
const types = { ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" };

test("published layered CSS keeps composed Checkbox ink, also when invalid, and the disabled ink in both themes", async () => {
  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, "http://localhost").pathname;
      if (pathname === "/") {
        response.setHeader("Content-Type", "text/html");
        response.end(html);
        return;
      }
      const file = path.resolve(root, `.${pathname}`);
      if (!file.startsWith(root)) throw new Error("Invalid fixture path");
      response.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
      response.end(await readFile(file));
    } catch {
      response.statusCode = 404;
      response.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async () => {
      await customElements.whenDefined("n-checkbox");
      await Promise.all([...document.querySelectorAll("n-checkbox")].map((host) => host.updateComplete));
    });
    for (const theme of ["light", "dark"]) {
      const results = await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
        const probe = document.createElement("span");
        document.body.append(probe);
        const tokenColor = (token) => {
          probe.style.color = `var(${token})`;
          return getComputedStyle(probe).color;
        };
        const colors = { ready: tokenColor("--foreground-dim2"), disabled: tokenColor("--state-disabled-foreground"), standalone: tokenColor("--foreground-default") };
        probe.remove();
        return {
          colors,
          layeredStylesheet: [...document.styleSheets].some((sheet) => sheet.href?.endsWith("/dist/nanaos.css") && [...sheet.cssRules].some((rule) => rule.name === "nanaos.components")),
          standalone: getComputedStyle(document.querySelector("#standalone .checkbox-label")).color,
          rows: [...document.querySelectorAll("section[data-state]")].map((section) => ({
            size: section.dataset.size,
            state: section.dataset.state,
            description: section.dataset.description,
            body: getComputedStyle(section.querySelector('[data-composition-role="body"]')).color,
            label: getComputedStyle(section.querySelector(".checkbox-label")).color,
          })),
        };
      }, theme);
      assert.equal(results.layeredStylesheet, true, "the published component cascade layer is loaded");
      assert.equal(new Set(Object.values(results.colors)).size, 3, `${theme}: semantic and disabled inks resolve distinctly`);
      assert.equal(results.standalone, results.colors.standalone, `${theme}: standalone Checkbox keeps default ink`);
      for (const row of results.rows) {
        // An invalid label keeps the composed ink; the box edge and the message carry the error.
        const expected = row.state.includes("disabled") ? results.colors.disabled : results.colors.ready;
        assert.equal(row.label, expected, `${theme}: size ${row.size}, ${row.state}, description ${row.description}`);
        assert.equal(row.body, results.colors.ready, `${theme}: composition body remains dim2`);
      }
    }
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
