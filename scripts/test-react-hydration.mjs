#!/usr/bin/env node
// npm run test:react-hydration
// A product may hydrate its first screen before the rest of the page: the
// shell commits first and each Suspense boundary hydrates later. The shell's
// adapters define their tags, and customElements.define upgrades every host
// in the document, including the ones in a boundary React has not claimed.
// This test server-renders a shell Button and a Button inside a Suspense
// boundary whose code arrives later, hydrates, and checks in headless Chrome
// (packages/react, built from the recipes: run `npm run build:recipes` and
// `npm run build:elements` after a source edit):
//   control  without defer-hydration the boundary's host renders on define,
//            so its hydration fails (the failure this protocol prevents);
//   hold     the shell's host renders as soon as the shell hydrates, the
//            boundary's host keeps its server markup until its boundary
//            hydrates, and nothing fails;
//   defined  the same with the tag registered before hydration starts;
//   client   a host mounted on the client renders before the next paint.
import { build } from "esbuild";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODES = ["control", "hold", "defined", "client"];

const page = String.raw`
import * as React from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server.browser";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Button } from "./packages/react/button.js";
import { defineCustomElement as defineButton } from "./packages/web-components/n-button.js";

const h = React.createElement;
const mode = location.hash.slice(1);
const results = [];
const errors = [];
const recoverable = [];
window.addEventListener("error", (event) => errors.push(String(event.error ?? event.message)));
const container = document.getElementById("app");
const frames = (count = 3) => new Promise((resolve) => {
  const step = () => (count-- <= 0 ? setTimeout(resolve, 0) : requestAnimationFrame(step));
  step();
});
const check = (name, actual, expected) => {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  results.push({ name: mode + ": " + name, pass, actual, expected, errors: pass ? [] : [...errors, ...recoverable] });
};
const state = (id) => {
  const host = document.getElementById(id);
  return { upgraded: host instanceof (customElements.get("n-button") ?? class {}), rendered: host.classList.contains("hydrated"), deferred: host.hasAttribute("defer-hydration"), button: Boolean(host.querySelector(":scope > button")) };
};

const label = (text) => h("span", { className: "button__label" }, text);
const Below = () => h(Button, { id: "below", surface: "outlined" }, label("Below"));
const app = (BelowPart) => h("main", null,
  h(Button, { id: "shell" }, label("Shell")),
  h(React.Suspense, { fallback: null }, h(BelowPart)));

async function hydrateSplit({ strip }) {
  let html = renderToString(app(Below));
  if (strip) html = html.replaceAll(' defer-hydration=""', "");
  container.innerHTML = html;
  const serverBelow = document.getElementById("below").innerHTML;
  let arrive;
  const code = new Promise((resolve) => { arrive = resolve; });
  const LazyBelow = React.lazy(() => code.then(() => ({ default: Below })));
  hydrateRoot(container, app(LazyBelow), { onRecoverableError: (error) => recoverable.push(String(error.message ?? error)) });
  await frames(4);
  return { serverBelow, arrive };
}

async function run() {
  if (mode === "control") {
    const { arrive } = await hydrateSplit({ strip: true });
    check("the shell's define renders the boundary's host before React claims it", state("below"), { upgraded: true, rendered: true, deferred: false, button: true });
    arrive();
    await frames(6);
    check("its hydration then fails", recoverable.length > 0, true);
    return;
  }
  if (mode === "hold" || mode === "defined") {
    if (mode === "defined") defineButton();
    const { serverBelow, arrive } = await hydrateSplit({ strip: false });
    check("the shell's host renders once the shell hydrates", state("shell"), { upgraded: true, rendered: true, deferred: false, button: true });
    check("the boundary's host is upgraded but waits", state("below"), { upgraded: true, rendered: false, deferred: true, button: false });
    check("the boundary's host keeps its server markup", document.getElementById("below").innerHTML === serverBelow, true);
    arrive();
    await frames(6);
    check("the boundary's host renders once its boundary hydrates", state("below"), { upgraded: true, rendered: true, deferred: false, button: true });
    check("no hydration error", { recoverable, errors }, { recoverable: [], errors: [] });
    return;
  }
  if (mode === "client") {
    const rootNode = createRoot(container);
    flushSync(() => rootNode.render(h(Button, { id: "mounted" }, label("Mounted"))));
    const afterCommit = document.getElementById("mounted").hasAttribute("defer-hydration");
    const beforePaint = await new Promise((resolve) => requestAnimationFrame(() => resolve(document.getElementById("mounted").classList.contains("hydrated"))));
    check("the commit removes defer-hydration", afterCommit, false);
    check("the host has rendered by the next frame", beforePaint, true);
    check("no error", errors, []);
  }
}

run().catch((error) => errors.push(String(error))).finally(() => {
  document.getElementById("result").textContent = JSON.stringify(results.length ? results : [{ name: mode + ": page", pass: false, errors }]);
});
`;

// Each mode needs a fresh custom element registry, so each gets its own page.
async function runMode(browser, dir, mode) {
  const page = await browser.newPage();
  try {
    await page.goto(`file://${path.join(dir, "index.html")}#${mode}`);
    await page.waitForFunction(() => document.getElementById("result").textContent, null, { timeout: 15000 });
    return JSON.parse(await page.textContent("#result"));
  } catch (error) {
    return [{ name: `${mode}: page`, pass: false, errors: [String(error)] }];
  } finally {
    await page.close();
  }
}

async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "nanaos-react-hydration-"));
  await build({
    stdin: { contents: page, resolveDir: root, loader: "js", sourcefile: "react-hydration.page.js" },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    define: { "process.env.NODE_ENV": '"development"' },
    outfile: path.join(dir, "page.js"),
    logLevel: "error",
  });
  await fs.writeFile(path.join(dir, "index.html"), '<!doctype html><meta charset="utf-8"><div id="app"></div><pre id="result"></pre><script src="page.js"></script>\n');
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const results = [];
  for (const mode of MODES) results.push(...(await runMode(browser, dir, mode)));
  await browser.close();
  await fs.rm(dir, { recursive: true, force: true });
  for (const result of results) {
    console.log(`${result.pass ? "pass" : "FAIL"}  ${result.name}`);
    if (!result.pass) {
      console.log(`      expected ${JSON.stringify(result.expected)}`);
      console.log(`      actual   ${JSON.stringify(result.actual)}`);
      for (const error of result.errors ?? []) console.log(`      error    ${String(error).slice(0, 300)}`);
    }
  }
  const failed = results.filter((result) => !result.pass).length;
  console.log(failed ? `${failed} of ${results.length} steps failed.` : `All ${results.length} steps passed.`);
  process.exit(failed ? 1 : 0);
}

await main();
