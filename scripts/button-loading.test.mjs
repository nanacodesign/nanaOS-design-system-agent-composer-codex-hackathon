import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { compile } from "sass";
import { chromium } from "playwright-core";
import { apcaLc, wcagRatio } from "../packages/brand/index.js";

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
      } else response.writeHead(200, { "Content-Type": "text/html" }).end(`<!doctype html><link rel="stylesheet" href="/style.css"><script type="module">
        import { defineCustomElement } from '/packages/web-components/n-button.js';
        defineCustomElement(); defineCustomElement(); window.ready = true;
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

async function fixture(t, theme = "light", reducedMotion = "reduce") {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: theme, reducedMotion });
  t.after(() => page.close());
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
  return page;
}

for (const theme of ["light", "dark"]) {
  test(`all async states retain one box with correct paint and contrast in ${theme}`, async t => {
    const page = await fixture(t, theme);
    const result = await page.evaluate(async () => {
      const hosts = [];
      for (const appearance of ["neutral", "brand"]) for (const surface of ["filled", "outlined", "transparent", "link"]) for (const size of ["14", "16", "18"]) for (const slots of ["label", "icon-only"]) {
        const host = document.createElement("n-button");
        Object.assign(host, { appearance, surface, size, state: "default", label: "Subscribe", loadingLabel: "Subscribing…", successLabel: "Request sent", slots, icon: "add" });
        if (surface === "link") Object.assign(host, { as: "a", href: "#destination" });
        document.body.append(host);
        hosts.push(host);
      }
      await Promise.all(hosts.map(host => host.updateComplete));
      const read = host => {
        const control = host.querySelector(".button"), box = control.getBoundingClientRect();
        return { width: box.width, height: box.height, x: box.x, y: box.y, color: getComputedStyle(control).color, paint: getComputedStyle(control, "::before").backgroundColor };
      };
      const rgb = color => {
        const context = document.createElement("canvas").getContext("2d");
        context.fillStyle = color; context.fillRect(0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        return { r: r / 255, g: g / 255, b: b / 255 };
      };
      const before = hosts.map(read);
      for (const host of hosts) host.state = "loading";
      await Promise.all(hosts.map(host => host.updateComplete));
      const loading = hosts.map(read);
      const ink = hosts.map(host => ({ button: getComputedStyle(host.querySelector(".button")).color, spinner: getComputedStyle(host.querySelector(".spinner")).color }));
      const spinnerBeforeLabel = hosts.every(host => host.querySelector(".button__loading").firstElementChild.localName === "n-spinner");
      const staticSpinners = hosts.every(host => getComputedStyle(host.querySelector(".spinner__icon")).animationName === "none");
      for (const host of hosts) host.state = "success";
      await Promise.all(hosts.map(host => host.updateComplete));
      const success = hosts.map(read);
      const successPaint = hosts.map(host => {
        const style = getComputedStyle(host.querySelector(".button"));
        return { foreground: rgb(style.color), background: rgb(style.backgroundColor) };
      });
      const checkBeforeLabel = hosts.every(host => host.querySelector(".button__success").firstElementChild.localName === "n-icon");
      const liveRegions = hosts.reduce((count, host) => count + host.querySelectorAll('[aria-live], [role="status"]:not(n-spinner *)').length, 0);
      for (const host of hosts) host.state = "default";
      await Promise.all(hosts.map(host => host.updateComplete));
      return { before, loading, success, after: hosts.map(read), ink, successPaint, spinnerBeforeLabel, checkBeforeLabel, staticSpinners, liveRegions, registered: Boolean(customElements.get("n-spinner") && customElements.get("n-icon")) };
    });
    assert.deepEqual(result.loading, result.before);
    assert.deepEqual(result.after, result.before);
    const geometry = values => values.map(({ width, height, x, y }) => ({ width, height, x, y }));
    assert.deepEqual(geometry(result.success), geometry(result.before));
    assert.ok(result.ink.every(({ button, spinner }) => button === spinner));
    assert.equal(result.spinnerBeforeLabel, true);
    assert.equal(result.checkBeforeLabel, true);
    assert.equal(result.staticSpinners, true);
    assert.equal(result.liveRegions, 0);
    assert.equal(result.registered, true);
    for (const { foreground, background } of result.successPaint) {
      assert.ok(Math.abs(apcaLc(foreground, background)) >= 60, `Success text must meet the APCA Content floor: ${JSON.stringify({foreground, background, lc: apcaLc(foreground, background)})}`);
      assert.ok(wcagRatio(foreground, background) >= 4.5, "Success text must meet the normal-text WCAG reference.");
    }
    t.diagnostic(`Success: Lc ${Math.abs(apcaLc(result.successPaint[0].foreground, result.successPaint[0].background)).toFixed(1)}, WCAG ${wcagRatio(result.successPaint[0].foreground, result.successPaint[0].background).toFixed(2)}:1`);
  });
}

test("loading and success preserve focus and block repeated activation, submits, and navigation", async t => {
  const page = await fixture(t);
  await page.evaluate(async () => {
    document.body.innerHTML = '<form><n-button state="default" type="submit" label="Subscribe" loading-label="Subscribing…" slots="label"></n-button></form><n-button state="default" as="a" href="#destination" label="Open" loading-label="Opening…"></n-button>';
    const [submit, link] = document.querySelectorAll("n-button");
    await Promise.all([submit.updateComplete, link.updateComplete]);
    window.accepted = 0; window.submits = 0;
    submit.addEventListener("click", () => { accepted++; submit.state = "loading"; });
    document.querySelector("form").addEventListener("submit", event => { event.preventDefault(); submits++; });
    window.originalControl = submit.querySelector("button");
    originalControl.focus();
    originalControl.click();
    await submit.updateComplete;
    originalControl.click();
    originalControl.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, cancelable: true }));
    link.state = "loading";
    await link.updateComplete;
  });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  const state = await page.evaluate(() => ({
    accepted, submits, focused: document.activeElement === originalControl,
    sameControl: document.querySelector("n-button button") === originalControl,
    disabled: originalControl.disabled, busy: originalControl.getAttribute("aria-busy"),
    unavailable: originalControl.getAttribute("aria-disabled"),
    linkHref: document.querySelector("n-button a").getAttribute("href"),
    linkTabIndex: document.querySelector("n-button a").tabIndex,
    linkRole: document.querySelector("n-button a").getAttribute("role"),
  }));
  assert.deepEqual(state, { accepted: 1, submits: 1, focused: true, sameControl: true, disabled: false, busy: "true", unavailable: "true", linkHref: null, linkTabIndex: 0, linkRole: "link" });
  await page.locator("n-button a").focus();
  await page.keyboard.press("Enter");
  await page.locator("n-button a").evaluate(link => link.click());
  assert.equal(new URL(page.url()).hash, "");
  await page.evaluate(async () => {
    const [submit, link] = document.querySelectorAll("n-button");
    submit.state = link.state = "success";
    await Promise.all([submit.updateComplete, link.updateComplete]);
    originalControl.focus(); originalControl.click();
    link.querySelector("a").click();
  });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  assert.deepEqual(await page.evaluate(() => ({ accepted, submits, focused: document.activeElement === originalControl, busy: originalControl.getAttribute("aria-busy"), state: originalControl.dataset.state })), { accepted: 1, submits: 1, focused: true, busy: null, state: "success" });
  assert.equal(new URL(page.url()).hash, "");
});

test("explicit disabled paint wins and icon-only geometry stays fixed", async t => {
  const page = await fixture(t);
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<n-button label="Save" loading-label="Saving…" slots="label"></n-button><n-button state="default" slots="icon-only" icon="add" label="Add" loading-label="Adding…"></n-button><n-spinner></n-spinner>';
    const [labeled, icon] = document.querySelectorAll("n-button");
    await Promise.all([labeled.updateComplete, icon.updateComplete]);
    const button = labeled.querySelector("button"), iconButton = icon.querySelector("button");
    const normalInk = getComputedStyle(button).color;
    const size = () => ({ width: iconButton.getBoundingClientRect().width, height: iconButton.getBoundingClientRect().height });
    const before = size();
    labeled.disabled = true; labeled.state = "success"; icon.state = "success";
    await Promise.all([labeled.updateComplete, icon.updateComplete]);
    return { normalInk, disabledInk: getComputedStyle(button).color, disabled: button.disabled, before, after: size(), standaloneInk: getComputedStyle(document.querySelector("body > n-spinner .spinner")).color, bodyInk: getComputedStyle(document.body).color };
  });
  assert.notEqual(result.disabledInk, result.normalInk);
  assert.equal(result.disabled, true);
  assert.deepEqual(result.after, result.before);
  assert.equal(result.standaloneInk, result.bodyInk);
});

test("reserved spinners animate only while loading and honor the app motion preference", async t => {
  const page = await fixture(t, "light", "no-preference");
  const result = await page.evaluate(async () => {
    document.body.innerHTML = '<n-button label="Save" loading-label="Saving…" slots="label"></n-button>';
    const host = document.querySelector("n-button");
    await host.updateComplete;
    const animation = () => getComputedStyle(host.querySelector(".spinner__icon")).animationName;
    const idle = animation();
    host.state = "loading";
    await host.updateComplete;
    const loading = animation();
    document.documentElement.dataset.motionPreference = "none";
    return { idle, loading, paused: animation() };
  });
  assert.equal(result.idle, "none");
  assert.equal(result.loading, "loading-spin");
  assert.equal(result.paused, "none");
});
