// Pattern appearance on a mounted DOM: the pattern takes over a composed
// child's neutral default and follows its own appearance, but a brand the
// pattern did not write belongs to the child's caller and stays. The module is
// loaded from source in a real Chromium page, so MutationObserver timing and
// custom element properties are the browser's.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const repository = fileURLToPath(new URL('../', import.meta.url));
const appearanceModule = '/src/patterns/pattern-appearance.mjs';
let browser, server, origin;

const TYPES = { '.mjs': 'text/javascript', '.js': 'text/javascript' };
const FIXTURE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Pattern appearance mount</title><body>
<script type="module">
  import { mountPatternAppearance } from '${appearanceModule}';
  window.mountPatternAppearance = mountPatternAppearance;
  // An upgraded host whose framework sets the property first and reflects it
  // a task later, as a Lit element reflects on its first update. An attribute
  // written in between becomes the property, as Lit's attributeChangedCallback does.
  customElements.define('n-tabs', class extends HTMLElement {
    static observedAttributes = ['appearance'];
    #appearance = null;
    get appearance() { return this.#appearance; }
    set appearance(value) {
      this.#appearance = value;
      setTimeout(() => { if (this.#appearance !== null) this.setAttribute('appearance', this.#appearance); });
    }
    attributeChangedCallback(name, previous, value) { this.#appearance = value; }
  });
  window.ready = true;
</script>
</body></html>`;

const listen = server => new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolveListen(`http://127.0.0.1:${server.address().port}`));
});
const close = server => server?.listening
  ? new Promise((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()))
  : Promise.resolve();

before(async () => {
  server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/fixture') {
      response.writeHead(200, { 'content-type': 'text/html' });
      response.end(FIXTURE);
      return;
    }
    const file = resolve(repository, `.${url.pathname}`);
    if (!file.startsWith(repository.endsWith(sep) ? repository : `${repository}${sep}`)) {
      response.writeHead(403);
      response.end();
      return;
    }
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  origin = await listen(server);
  browser = await chromium.launch(process.env.SCENE_AUDIT_CHROME_PATH
    ? { executablePath: process.env.SCENE_AUDIT_CHROME_PATH, headless: true }
    : { channel: 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
  await close(server);
});

async function openFixture() {
  const page = await browser.newPage();
  await page.goto(`${origin}/fixture`);
  await page.waitForFunction(() => window.ready === true);
  return page;
}
// Builds a pattern root (a header) and a surface outside it (a portalled
// Dialog), mounts with the given appearance and keeps the dispose function.
const mount = (page, { appearance, root, surface = '' }) => page.evaluate(({ appearance, root, surface }) => {
  document.body.insertAdjacentHTML('beforeend', `<header id="root">${root}</header><div id="surface">${surface}</div>`);
  window.dispose = window.mountPatternAppearance(document.getElementById('root'), {
    appearance, childRoots: [document.getElementById('surface')],
  });
}, { appearance, root, surface });
const settle = page => page.waitForTimeout(30);
const values = page => page.evaluate(() => Object.fromEntries(
  [...document.querySelectorAll('[id^="child-"]')].map(node => [node.id.slice(6), node.getAttribute('appearance')]),
));

test('a neutral pattern keeps a brand child its caller set and takes over a child with no value', async () => {
  const page = await openFixture();
  await mount(page, {
    appearance: 'neutral',
    root: '<n-button id="child-button"></n-button>',
    surface: '<n-list id="child-results" appearance="brand"></n-list>',
  });
  await settle(page);
  assert.deepEqual(await values(page), { button: 'neutral', results: 'brand' });
  await page.close();
});

test('a brand child inserted after the mount stays brand, as a result List rendered on the first query', async () => {
  const page = await openFixture();
  await mount(page, { appearance: 'neutral', root: '', surface: '' });
  await page.evaluate(() => {
    document.getElementById('surface').insertAdjacentHTML('beforeend', '<n-list id="child-results" appearance="brand"></n-list><n-chip id="child-chip"></n-chip>');
  });
  await settle(page);
  assert.deepEqual(await values(page), { results: 'brand', chip: 'neutral' });
  await page.close();
});

test('a brand property set before the element reflects it is the caller\'s too', async () => {
  const page = await openFixture();
  await mount(page, { appearance: 'neutral', root: '', surface: '' });
  await page.evaluate(() => {
    const tabs = document.createElement('n-tabs');
    tabs.id = 'child-tabs';
    tabs.appearance = 'brand';
    document.getElementById('surface').append(tabs);
  });
  await settle(page);
  assert.deepEqual(await values(page), { tabs: 'brand' });
  await page.close();
});

test('a child the pattern took over and its caller then set to brand becomes the caller\'s', async () => {
  const page = await openFixture();
  await mount(page, { appearance: 'neutral', root: '', surface: '<n-list id="child-results"></n-list>' });
  await settle(page);
  assert.deepEqual(await values(page), { results: 'neutral' });
  await page.evaluate(() => {
    document.getElementById('child-results').setAttribute('appearance', 'brand');
    // A later render inside the surface runs the pattern's sync again.
    document.getElementById('surface').append(document.createElement('span'));
  });
  await settle(page);
  assert.deepEqual(await values(page), { results: 'brand' });
  await page.close();
});

test('a brand pattern takes over reflected neutral defaults and forwarded brand children, and both follow it back to neutral', async () => {
  const page = await openFixture();
  await mount(page, {
    appearance: 'brand',
    root: '<n-button id="child-button" appearance="neutral"></n-button>',
    surface: '<n-list id="child-results" appearance="brand"></n-list>',
  });
  await settle(page);
  assert.deepEqual(await values(page), { button: 'brand', results: 'brand' });
  await page.evaluate(() => document.getElementById('root').setAttribute('data-appearance', 'neutral'));
  await settle(page);
  assert.deepEqual(await values(page), { button: 'neutral', results: 'neutral' });
  await page.close();
});

test('a value that is not a pattern appearance stays, and disposal restores only what the pattern took over', async () => {
  const page = await openFixture();
  await mount(page, {
    appearance: 'neutral',
    root: '<n-tag id="child-tag" appearance="success"></n-tag><n-button id="child-button"></n-button>',
    surface: '<n-list id="child-results" appearance="brand"></n-list>',
  });
  await settle(page);
  assert.deepEqual(await values(page), { tag: 'success', button: 'neutral', results: 'brand' });
  await page.evaluate(() => window.dispose());
  assert.deepEqual(await values(page), { tag: 'success', button: null, results: 'brand' });
  await page.close();
});
