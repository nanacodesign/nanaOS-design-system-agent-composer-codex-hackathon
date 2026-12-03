import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { resolveSubscribeComposition } from "../src/patterns/subscribe/subscribe-composition.mjs";
import { renderTextCompositionMarkup } from "../src/patterns/text-composition/text-composition.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixtures = [];
for (const size of ["14", "16", "18"]) {
  for (const layout of ["stacked", "inline", "inline-icon"]) {
    for (const state of ["default", "loading", "error", "success"]) {
      for (const supporting of [false, true]) {
        const copy = renderTextCompositionMarkup(resolveSubscribeComposition(size));
        fixtures.push(`<n-subscribe data-test-state="${state}" data-test-supporting="${supporting}" size="${size}" layout="${layout}" state="${state}" consent-label="I’d like to receive nanaOS updates by email.">${copy}${supporting ? '<p slot="supporting">You can unsubscribe at any time. Read nanaOS’s <a href="#policy-example">Privacy Policy</a>.</p>' : ""}</n-subscribe>`);
      }
    }
  }
}
const html = `<!doctype html><html data-theme="light"><head><link rel="stylesheet" href="/dist/nanaos.css"></head><body>${fixtures.join("")}<div id="policy-example"></div><script type="module">import { defineCustomElement } from "/packages/web-components/n-subscribe.js"; defineCustomElement();</script></body></html>`;
const types = { ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" };

test("Subscribe owns optional supporting text, semantic inline links, and placement in published CSS", async () => {
  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, "http://localhost").pathname;
      if (pathname === "/") {
        response.setHeader("Content-Type", "text/html");
        response.end(html);
        return;
      }
      const file = path.resolve(root, pathname === "/dist/nanaos.css" ? "generated/dist/nanaos.css" : `.${pathname}`);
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
      await customElements.whenDefined("n-subscribe");
      await Promise.all([...document.querySelectorAll("n-subscribe,n-checkbox,n-input,n-button")].map((host) => host.updateComplete));
    });
    for (const theme of ["light", "dark"]) {
      const rows = await page.evaluate(value => {
        document.documentElement.dataset.theme = value;
        return [...document.querySelectorAll("n-subscribe")].map(host => {
          const form = host.querySelector("form");
          const controls = form.querySelector(".subscribe-pattern__controls");
          const input = controls.querySelector('input[type="email"]');
          const button = controls.querySelector("button");
          const supporting = form.querySelector(".subscribe-pattern__supporting");
          const status = form.querySelector(':scope > [role="status"]');
          const bounds = controls.getBoundingClientRect();
          const geometry = element => { const rect = element.getBoundingClientRect(); return { x: rect.x - bounds.x, y: rect.y - bounds.y, width: rect.width, height: rect.height }; };
          return {
            size: host.getAttribute("size"), layout: host.getAttribute("layout"), state: host.dataset.testState,
            supporting: Boolean(supporting), expectedSupporting: host.dataset.testSupporting === "true",
            fontSize: supporting && getComputedStyle(supporting).fontSize,
            underline: supporting && getComputedStyle(supporting.querySelector("a")).textDecorationLine,
            input: geometry(input), button: geometry(button), inputReadOnly: input.readOnly, inputDisabled: input.disabled,
            buttonVisible: button.getBoundingClientRect().height > 0, buttonDisabled: button.disabled,
            checkboxCount: host.querySelectorAll('n-checkbox[name="newsletter-consent"]').length,
            statusCount: form.querySelectorAll(':scope > [role="status"][aria-live="polite"]').length,
            message: status.textContent, successVisible: status.classList.contains('subscribe-pattern__done'),
            transform: getComputedStyle(controls).transform,
          };
        });
      }, theme);
      for (const row of rows) {
        const label = `${theme}: ${row.size}, ${row.layout}, ${row.state}, supporting=${row.expectedSupporting}`;
        assert.equal(row.supporting, row.expectedSupporting, `${label}: optional supporting region`);
        assert.equal(row.checkboxCount, 1, `${label}: one consent owner`);
        assert.equal(row.statusCount, 1, `${label}: one polite status owner`);
        assert.equal(row.inputDisabled, false, `${label}: input remains normally painted`);
        assert.equal(row.buttonDisabled, false, `${label}: button retains focusability`);
        assert.equal(row.buttonVisible, true, `${label}: button remains in the layout`);
        assert.equal(row.inputReadOnly, row.state === "loading" || row.state === "success", `${label}: read-only progress`);
        assert.equal(row.transform, "none", `${label}: controls never move through transforms`);
        assert.equal(row.successVisible, row.state === "success", `${label}: compact success message`);
        if (row.state === "success") assert.equal(row.message, "Check your inbox to confirm your subscription.");
        if (row.supporting) {
          assert.equal(row.fontSize, row.size === "18" ? "16px" : "14px", `${label}: secondary typography`);
          assert.equal(row.underline, "underline", `${label}: product links remain underlined`);
        }
        const baseline = rows.find(other => other.size === row.size && other.layout === row.layout && other.state === "default" && other.expectedSupporting === row.expectedSupporting);
        if (row.state !== "error") for (const part of ["input", "button"]) for (const key of ["x", "y", "width", "height"]) assert.ok(Math.abs(row[part][key] - baseline[part][key]) < 0.1, `${label}: fixed ${part} ${key}`);
      }
    }
    const target = page.locator('n-subscribe[size="16"][layout="stacked"][data-test-state="default"][data-test-supporting="true"]');
    await target.locator('input[type="email"]').fill("nana@example.com");
    await target.locator('input[type="checkbox"]').check();
    await target.locator('.subscribe-pattern__submit button').focus();
    const results = await target.evaluate(async host => {
      const input = host.querySelector('input[type="email"]');
      const button = host.querySelector('.subscribe-pattern__submit button');
      const checkbox = host.querySelector('input[type="checkbox"]');
      const notice = host.querySelector('[slot="supporting"]');
      const results = [];
      for (const state of ['loading', 'success', 'default']) {
        host.state = state;
        await host.updateComplete;
        await Promise.all([...host.querySelectorAll('n-input,n-button,n-checkbox')].map(child => child.updateComplete));
        results.push({ state, inputStable: input === host.querySelector('input[type="email"]'), buttonStable: button === host.querySelector('.subscribe-pattern__submit button'), focused: document.activeElement === button, email: input.value, checked: checkbox.checked, readonly: checkbox.getAttribute('aria-readonly'), noticeStable: notice === host.querySelector('[slot="supporting"]') });
      }
      return results;
    });
    for (const row of results) {
      assert.equal(row.inputStable, true); assert.equal(row.buttonStable, true); assert.equal(row.noticeStable, true);
      assert.equal(row.focused, true, `${row.state}: no unnecessary focus jump`);
      assert.equal(row.email, "nana@example.com"); assert.equal(row.checked, true);
      assert.equal(row.readonly, row.state === 'default' ? null : 'true');
    }
    await target.evaluate(host => host.addEventListener('subscribe-submit', () => { host.state = "loading"; }, { once: true }));
    await target.locator('input[type="email"]').press("Enter");
    await target.evaluate(async host => { await host.updateComplete; host.state = "success"; await host.updateComplete; await host.querySelector('n-button').updateComplete; });
    assert.equal(await target.locator('form').getAttribute('data-motion-preference'), "none", "keyboard operations use the shared instant policy");
    assert.equal(await target.getByRole('button', { name: "Request sent", exact: true }).count(), 1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await target.evaluate(async host => {
      host.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); host.state = 'default'; await host.updateComplete;
      host.state = 'success'; await host.updateComplete; await host.querySelector('n-button').updateComplete;
    });
    assert.equal(await target.locator('.subscribe-pattern__submit button').evaluate(element => getComputedStyle(element).transitionDuration.split(',').every(duration => Number.parseFloat(duration) === 0)), true, "OS reduced motion keeps feedback instant");
    await target.evaluate(async host => { host.state = 'loading'; await host.updateComplete; await host.querySelector('n-button').updateComplete; });
    assert.equal(await target.locator('form').getAttribute('data-state'), 'loading');
    assert.equal(await target.getByRole('button', { name: 'Subscribing…', exact: true }).count(), 1);
    await target.evaluate(async host => { host.loadingLabel = 'Joining…'; await host.updateComplete; await host.querySelector('n-button').updateComplete; });
    assert.equal(await target.getByRole('button', { name: 'Joining…', exact: true }).count(), 1);
    const error = await target.evaluate(async host => {
      host.state = 'error'; await host.updateComplete; await host.querySelector('n-input').updateComplete;
      const input = host.querySelector('input[type="email"]');
      const message = host.querySelector('.input-supporting');
      const save = { invalid: input.getAttribute('aria-invalid'), text: message.textContent, linked: input.getAttribute('aria-describedby').split(' ').includes(message.id), callouts: host.querySelectorAll('n-callout').length };
      host.validation = 'error'; await host.updateComplete; await host.querySelector('n-input').updateComplete;
      return { save, validation: host.querySelector('.input-supporting').textContent };
    });
    assert.deepEqual(error.save, { invalid: 'true', text: 'Your address did not save. Try again in a moment.', linked: true, callouts: 0 }, 'save errors belong to the Input and its linked alert');
    assert.equal(error.validation, 'Enter a complete email address.', 'email validation takes precedence over a save error');

  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
