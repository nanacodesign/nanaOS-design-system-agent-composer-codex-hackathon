// A horizontal n-tabs strip wider than its line shows its Select
// stand-in instead, never a scroll, and only the strip that overflows.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { compile } from "sass";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
let browser, server, origin;

before(async () => {
  const css = compile(resolve(root, "src/index.scss"), { logger: { warn() {} } }).css;
  server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://localhost").pathname;
    try {
      if (path === "/style.css") response.writeHead(200, { "Content-Type": "text/css" }).end(css);
      else if (path.startsWith("/packages/web-components/") && path.endsWith(".js")) {
        response.writeHead(200, { "Content-Type": "text/javascript" }).end(await readFile(resolve(root, `.${path}`)));
      } else response.writeHead(200, { "Content-Type": "text/html" }).end(`<!doctype html><link rel="stylesheet" href="/style.css"><body style="margin:0;padding:16px"><script type="module">
        import { defineCustomElement } from '/packages/web-components/n-tabs.js';
        defineCustomElement(); window.ready = true;
      </script>`);
    } catch (error) { response.writeHead(500).end(String(error)); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: "chrome", headless: true });
});

after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function fixture(t) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  t.after(() => page.close());
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  return page;
}


test("a strip that fits keeps its tabs; the same strip in a narrow line shows the Select, and back", async t => {
  const page = await fixture(t);
  const result = await page.evaluate(async () => {
    const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const line = document.createElement("div");
    line.innerHTML = `<n-tabs items="Overview,Details,History,Activity,Settings" label="Record"><div slot="panel">Panel</div></n-tabs>`;
    document.body.append(line);
    const tabs = line.querySelector("n-tabs");
    await tabs.updateComplete;
    await settle();
    const read = () => {
      const strip = tabs.querySelector(":scope > .tabs");
      const standIn = strip.querySelector(":scope > .tabs__stand-in");
      return {
        overflow: strip.hasAttribute("data-overflow"),
        tablist: getComputedStyle(strip.querySelector("[role=tablist]")).display,
        standIn: getComputedStyle(standIn).display,
        overflowX: getComputedStyle(strip.querySelector("[role=tablist]")).overflowX,
      };
    };
    const wide = read();
    line.style.inlineSize = "240px";
    await settle();
    const narrow = read();
    const standIn = tabs.querySelector(".tabs__stand-in");
    const options = JSON.parse(standIn.getAttribute("options"));
    const name = standIn.getAttribute("aria-label");
    line.style.inlineSize = "";
    await settle();
    return { wide, narrow, back: read(), options, name };
  });
  assert.deepEqual(result.wide, { overflow: false, tablist: "flex", standIn: "none", overflowX: "visible" });
  assert.deepEqual(result.narrow, { overflow: true, tablist: "none", standIn: "block", overflowX: "visible" });
  assert.deepEqual(result.back, result.wide);
  assert.deepEqual(result.options.map(option => option.value), ["overview", "details", "history", "activity", "settings"]);
  assert.equal(result.name, "Record");
});

test("choosing in the stand-in fires one tabs-change, moves the panel, and keeps select-change inside", async t => {
  const page = await fixture(t);
  const result = await page.evaluate(async () => {
    const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const line = document.createElement("div");
    line.style.inlineSize = "240px";
    line.innerHTML = `<n-tabs items="Overview,Details,History,Activity,Settings" label="Record"><div slot="panel">Panel</div></n-tabs>`;
    document.body.append(line);
    const tabs = line.querySelector("n-tabs");
    await tabs.updateComplete;
    await settle();
    const changes = [];
    const leaked = [];
    tabs.addEventListener("tabs-change", event => changes.push(event.detail.active));
    line.addEventListener("select-change", () => leaked.push(true));
    const standIn = tabs.querySelector(".tabs__stand-in");
    standIn.querySelector(".select__trigger").click();
    await standIn.updateComplete;
    [...standIn.querySelectorAll("[role=option]")].find(option => option.textContent.trim() === "History").click();
    await tabs.updateComplete;
    await settle();
    return {
      changes, leaked: leaked.length, active: tabs.active,
      selected: tabs.querySelector("[role=tab][aria-selected=true]").textContent.trim(),
      panel: tabs.querySelector("[role=tabpanel]").getAttribute("aria-labelledby").endsWith("history-tab"),
      overflow: tabs.querySelector(".tabs").hasAttribute("data-overflow"),
    };
  });
  assert.deepEqual(result, { changes: ["history"], leaked: 0, active: "history", selected: "History", panel: true, overflow: true });
});

test("only the overflowing strip swaps; vertical Tabs render no stand-in", async t => {
  const page = await fixture(t);
  const result = await page.evaluate(async () => {
    const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const line = document.createElement("div");
    line.style.inlineSize = "240px";
    line.innerHTML = `<n-tabs size="14" items="One,Two" label="Short"></n-tabs><n-tabs surface="transparent" indicator="line" items="Projects,Recent,Shared with me,Archived" label="Long"></n-tabs><n-tabs orientation="vertical" items="Account,Password,Notifications" label="Vertical"></n-tabs>`;
    document.body.append(line);
    const all = [...line.querySelectorAll("n-tabs")];
    await Promise.all(all.map(tabs => tabs.updateComplete));
    await settle();
    return all.map(tabs => ({ overflow: tabs.querySelector(".tabs").hasAttribute("data-overflow"), standIn: Boolean(tabs.querySelector(".tabs__stand-in")) }));
  });
  assert.deepEqual(result, [
    { overflow: false, standIn: true },
    { overflow: true, standIn: true },
    { overflow: false, standIn: false },
  ]);
});
