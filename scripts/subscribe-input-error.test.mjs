import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname } from "node:path";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
let server, browser, origin;

before(async () => {
  server = createServer(async (request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    try {
      if (pathname === "/") {
        response.setHeader("Content-Type", "text/html");
        response.end('<!doctype html><link rel="stylesheet" href="/generated/dist/nanaos.css"><script type="module">import { defineCustomElement } from "/packages/web-components/n-subscribe.js"; defineCustomElement(); window.ready = true;</script>');
      } else {
        const file = resolve(root, `.${pathname}`);
        if (!file.startsWith(root)) throw new Error("Invalid fixture path");
        response.setHeader("Content-Type", ({ ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" })[extname(file)] ?? "application/octet-stream");
        response.end(await readFile(file));
      }
    } catch { response.statusCode = 404; response.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: "chrome", headless: true });
});

after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function fixture(t, theme = "light") {
  const page = await browser.newPage({ colorScheme: theme, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
  return page;
}

for (const theme of ["light", "dark"]) {
  test(`Subscribe save errors use Input feedback in every size and layout in ${theme}`, async t => {
    const page = await fixture(t, theme);
    const rows = await page.evaluate(async () => {
      const hosts = [];
      for (const size of ["14", "16", "18"]) for (const layout of ["stacked", "inline", "inline-icon"]) {
        const host = document.createElement("n-subscribe");
        Object.assign(host, { size, layout, state: "error", errorText: "This address could not be saved. Try again." });
        document.body.append(host); hosts.push(host);
      }
      await Promise.all(hosts.map(host => host.updateComplete));
      await Promise.all([...document.querySelectorAll("n-input,n-button,n-checkbox")].map(host => host.updateComplete));
      return hosts.map(host => {
        const input = host.querySelector('input[type="email"]');
        const message = host.querySelector('n-input .input-supporting');
        const inputBox = input.getBoundingClientRect(), messageBox = message?.getBoundingClientRect();
        // Supporting text starts where the input's own text starts (v5.10.2):
        // after each box's left border and inline-start padding.
        const textStart = (box, element) => {
          const style = getComputedStyle(element);
          return box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
        };
        const probe = document.createElement("span"); probe.style.color = "var(--status-error)"; host.append(probe);
        const errorColor = getComputedStyle(probe).color; probe.remove();
        return {
          size: host.size, layout: host.layout, invalid: input.getAttribute("aria-invalid"),
          text: message?.textContent.trim(), role: message?.getAttribute("role"),
          described: Boolean(message && input.getAttribute("aria-describedby")?.split(/\s+/).includes(message.id)),
          below: Boolean(messageBox && messageBox.top >= inputBox.bottom),
          aligned: Boolean(messageBox && Math.abs(textStart(messageBox, message) - textStart(inputBox, input)) < 0.1),
          messageColor: message && getComputedStyle(message).color, inputColor: getComputedStyle(input).borderColor, errorColor,
          callouts: host.querySelectorAll("n-callout,.subscribe-pattern__error").length,
          messageCount: [...host.querySelectorAll('[role="alert"]')].filter(node => node.textContent.includes(host.errorText)).length,
        };
      });
    });
    for (const row of rows) {
      const label = `${theme} ${row.size}/${row.layout}`;
      assert.equal(row.invalid, "true", `${label}: native invalid semantics`);
      assert.equal(row.text, "This address could not be saved. Try again.", `${label}: errorText is retained`);
      assert.equal(row.role, "alert", `${label}: Input owns the error announcement`);
      assert.equal(row.described, true, `${label}: error describes the input`);
      assert.equal(row.below, true, `${label}: feedback sits below the field`);
      assert.equal(row.aligned, true, `${label}: feedback text starts where the input's text starts`);
      assert.equal(row.messageColor, row.errorColor, `${label}: standard error ink`);
      assert.equal(row.inputColor, row.errorColor, `${label}: standard invalid boundary`);
      assert.equal(row.callouts, 0, `${label}: no separate Callout`);
      assert.equal(row.messageCount, 1, `${label}: one message owner`);
    }
  });
}

test("Subscribe prioritizes address validation and suppresses stale errors during progress and success", async t => {
  const page = await fixture(t);
  const states = await page.evaluate(async () => {
    const host = document.createElement("n-subscribe");
    Object.assign(host, { consent: false, state: "error", validation: "error", emailError: "Use a complete email address.", errorText: "Unable to save this address." });
    document.body.append(host);
    const rows = [];
    for (const state of ["default", "loading", "success", "default"]) {
      host.state = state; await host.updateComplete; await host.querySelector('n-input').updateComplete;
      rows.push({ state, message: host.querySelector('n-input .input-supporting')?.textContent.trim() ?? "", invalid: host.querySelector('input[type="email"]').getAttribute('aria-invalid'), callouts: host.querySelectorAll('n-callout').length });
    }
    return rows;
  });
  for (const row of states) {
    assert.equal(row.message, row.state === "default" ? "Use a complete email address." : "", `${row.state}: address validation takes priority only when editable`);
    assert.equal(row.invalid === "true", row.state === "default");
    assert.equal(row.callouts, 0);
  }
});

test("Subscribe corrects invalid email and retries a failed save through the same Input", async t => {
  const page = await fixture(t);
  await page.evaluate(async () => {
    const host = document.createElement("n-subscribe");
    Object.assign(host, { consent: false, state: "error", emailError: "Use a complete email address.", errorText: "Unable to save this address." });
    document.body.append(host); await host.updateComplete; await host.querySelector('n-input').updateComplete;
    window.originalInput = host.querySelector('input[type="email"]'); window.submitted = [];
    host.addEventListener('subscribe-submit', event => { submitted.push(event.detail.email); host.state = 'loading'; });
  });
  const input = page.locator('input[type="email"]'), button = page.locator('.subscribe-pattern__submit button');
  await input.fill("nana"); await button.click();
  assert.equal(await page.locator('n-input .input-supporting').textContent(), "Use a complete email address.");
  assert.equal(await page.evaluate(() => submitted.length), 0, "invalid addresses never leave the form");
  await input.fill("nana@example.com"); await button.click();
  await page.waitForFunction(() => document.querySelector('n-subscribe form').dataset.state === 'loading');
  assert.deepEqual(await page.evaluate(() => ({ submitted, sameInput: document.querySelector('input[type="email"]') === originalInput, value: originalInput.value, message: document.querySelector('n-input .input-supporting')?.textContent ?? "", invalid: originalInput.getAttribute('aria-invalid') === 'true' })), { submitted: ["nana@example.com"], sameInput: true, value: "nana@example.com", message: "", invalid: false });
});
