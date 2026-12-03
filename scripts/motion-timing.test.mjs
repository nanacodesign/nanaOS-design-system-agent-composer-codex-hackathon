import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// The timing resolver keeps one probe element per document. A probe
// appended and removed on every read restyled a whole large page twice per
// read, which held a shared transform back by a quarter to half a second.
const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const root = new URL('../', import.meta.url);
let browser, server, origin;

before(async () => {
  const runtime = await readFile(new URL('src/capabilities/motion/timing.mjs', root), 'utf8');
  server = createServer((request, response) => {
    const route = new URL(request.url, 'http://localhost').pathname;
    const content = route === '/timing.mjs' ? ['text/javascript', runtime]
      : ['text/html', `<!doctype html><html lang="en"><title>Motion timing regression</title>
        <style>:root { --factor: 1.5; --enter: calc(300ms * var(--factor)) cubic-bezier(0.2, 0, 0, 1); --exit: 150ms linear; }</style>
        <body><main><p id="target">Target</p></main></body></html>`];
    response.writeHead(200, { 'content-type': content[0] });
    response.end(content[1]);
  });
  origin = await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
  browser = await chromium.launch(process.env.SCENE_AUDIT_CHROME_PATH
    ? { executablePath: process.env.SCENE_AUDIT_CHROME_PATH, headless: true }
    : { channel: 'chrome', headless: true });
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function pageFor(t, options = {}) {
  const page = await browser.newPage(options);
  t.after(() => page.close());
  await page.goto(origin);
  await page.evaluate(async () => { window.timing = await import('/timing.mjs'); });
  return page;
}

test('a composite with calc() resolves through the browser, and each read returns its own object', async t => {
  const page = await pageFor(t);
  const result = await page.evaluate(() => {
    const target = document.querySelector('#target');
    const first = window.timing.resolveMotionTiming(target, '--enter');
    first.duration = -1;
    return { again: window.timing.resolveMotionTiming(target, '--enter'), exit: window.timing.resolveMotionTiming(target, '--exit'), missing: window.timing.resolveMotionTiming(target, '--absent') };
  });
  assert.deepEqual(result.again, { duration: 450, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
  assert.deepEqual(result.exit, { duration: 150, easing: 'linear' });
  assert.deepEqual(result.missing, { duration: 0, easing: 'linear' });
});

test('one probe stays in the document, and a read after the first adds and removes nothing', async t => {
  const page = await pageFor(t);
  const result = await page.evaluate(async () => {
    const target = document.querySelector('#target');
    window.timing.resolveMotionTiming(target, '--enter');
    let changes = 0;
    const observer = new MutationObserver(records => { changes += records.length; });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    for (let index = 0; index < 5; index++) { window.timing.resolveMotionTiming(target, '--enter'); window.timing.resolveMotionTiming(target, '--exit'); }
    await new Promise(resolve => setTimeout(resolve));
    observer.disconnect();
    const probes = [...document.querySelectorAll('[data-nanaos-motion-probe]')];
    return { changes, probes: probes.length, hidden: probes[0]?.hidden, aria: probes[0]?.getAttribute('aria-hidden'), display: getComputedStyle(probes[0]).display };
  });
  assert.deepEqual(result, { changes: 0, probes: 1, hidden: true, aria: 'true', display: 'none' });
});

test('a changed policy resolves again, and a removed probe is replaced by one', async t => {
  const page = await pageFor(t);
  const result = await page.evaluate(() => {
    const target = document.querySelector('#target');
    const before = window.timing.resolveMotionTiming(target, '--enter').duration;
    document.documentElement.style.setProperty('--factor', '2');
    const slower = window.timing.resolveMotionTiming(target, '--enter').duration;
    document.querySelector('[data-nanaos-motion-probe]').remove();
    const after = window.timing.resolveMotionTiming(target, '--enter').duration;
    return { before, slower, after, probes: document.querySelectorAll('[data-nanaos-motion-probe]').length };
  });
  assert.deepEqual(result, { before: 450, slower: 600, after: 600, probes: 1 });
});

test('reduced motion resolves to an instant timing without a probe', async t => {
  const page = await pageFor(t, { reducedMotion: 'reduce' });
  const result = await page.evaluate(() => ({
    timing: window.timing.resolveMotionTiming(document.querySelector('#target'), '--enter'),
    probes: document.querySelectorAll('[data-nanaos-motion-probe]').length,
  }));
  assert.deepEqual(result, { timing: { duration: 0, easing: 'linear' }, probes: 0 });
});
