// Search Dialog submit: what Enter does on the query, the keyboard
// hints the runtime writes on the query host, and the finger drag that lowers
// a soft keyboard. The results runtime is loaded from source in a real
// Chromium page, so capture-phase Enter handling and focus are the browser's.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const repository = fileURLToPath(new URL('../', import.meta.url));
const resultsModule = '/src/patterns/search-dialog/search-dialog-results.mjs';
let browser, server, origin;

const TYPES = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const FIXTURE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Search Dialog submit</title><body>
<div id="content" data-search-dialog-controlled data-kind="popup">
  <div class="search-dialog-dialog__toolbar">
    <div class="search-dialog-dialog__query" inputmode="text"><input id="query" type="search" aria-label="Search"></div>
  </div>
  <div data-search-dialog-playground-results>
    <a href="#alpha" data-search-dialog-playground-row><span class="search-dialog-result__title">Alpha</span></a>
    <a href="#beta" data-search-dialog-playground-row><span class="search-dialog-result__title">Beta</span></a>
  </div>
</div>
<script type="module">
  import { mountSearchDialogResults } from '${resultsModule}';
  const content = document.getElementById('content');
  const input = document.getElementById('query');
  window.log = { clicks: 0, closes: 0, hostEnters: 0 };
  content.querySelectorAll('[data-search-dialog-playground-row]').forEach(row => row.addEventListener('click', event => { event.preventDefault(); window.log.clicks += 1; }));
  // A controlled host's own Enter handler on the native input, as the site has.
  input.addEventListener('keydown', event => { if (event.key === 'Enter') window.log.hostEnters += 1; });
  window.dispose = mountSearchDialogResults(content, { close: () => { window.log.closes += 1; } });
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
const hints = page => page.evaluate(() => {
  const host = document.querySelector('.search-dialog-dialog__query');
  return { inputmode: host.getAttribute('inputmode'), enterkeyhint: host.getAttribute('enterkeyhint') };
});
const focused = page => page.evaluate(() => document.activeElement === document.getElementById('query'));
const log = page => page.evaluate(() => ({ ...window.log }));
const setContent = (page, attributes) => page.evaluate(attributes => {
  const content = document.getElementById('content');
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null) content.removeAttribute(name);
    else content.setAttribute(name, value);
  }
}, attributes).then(() => page.waitForTimeout(20));

test('popup: the query asks for the search keyboard, Enter is go and opens the active result', async () => {
  const page = await openFixture();
  assert.deepEqual(await hints(page), { inputmode: 'search', enterkeyhint: 'go' });
  await page.focus('#query');
  await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), { clicks: 1, closes: 1, hostEnters: 1 });
  assert.equal(await focused(page), true);
  await page.close();
});

test('full-page: Enter is search and commits the query, so the field lets focus go and nothing opens', async () => {
  const page = await openFixture();
  await setContent(page, { 'data-kind': 'full-page' });
  assert.deepEqual(await hints(page), { inputmode: 'search', enterkeyhint: 'search' });
  await page.focus('#query');
  await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), { clicks: 0, closes: 0, hostEnters: 0 }, 'no row opened and the host handler never saw the Enter');
  assert.equal(await focused(page), false, 'the field let focus go');
  await page.close();
});

test('submit overrides the kind in either direction', async () => {
  const page = await openFixture();
  await setContent(page, { 'data-kind': 'full-page', 'data-submit': 'open-result' });
  assert.equal((await hints(page)).enterkeyhint, 'go');
  await page.focus('#query');
  await page.keyboard.press('Enter');
  assert.equal((await log(page)).clicks, 1, 'full-page with open-result opens the active result');
  await setContent(page, { 'data-kind': 'popup', 'data-submit': 'show-results' });
  assert.equal((await hints(page)).enterkeyhint, 'search');
  await page.focus('#query');
  await page.keyboard.press('Enter');
  assert.equal((await log(page)).clicks, 1, 'popup with show-results opens nothing more');
  assert.equal(await focused(page), false);
  await page.close();
});

test('an IME Enter that settles a composition is not a commit', async () => {
  const page = await openFixture();
  await setContent(page, { 'data-kind': 'full-page' });
  await page.focus('#query');
  await page.evaluate(() => document.getElementById('query').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
  assert.equal(await focused(page), true);
  await page.close();
});

test('a finger dragging the results lowers the keyboard; a drag on the query row keeps it', async () => {
  const page = await openFixture();
  await page.focus('#query');
  await page.evaluate(() => document.querySelector('.search-dialog-dialog__toolbar').dispatchEvent(new Event('touchmove', { bubbles: true })));
  assert.equal(await focused(page), true, 'a drag on the query row is a text selection');
  await page.evaluate(() => document.querySelector('[data-search-dialog-playground-row]').dispatchEvent(new Event('touchmove', { bubbles: true })));
  assert.equal(await focused(page), false, 'a drag on the results lets the field go');
  await page.close();
});

test('dispose returns the host its own keyboard hints', async () => {
  const page = await openFixture();
  await page.evaluate(() => window.dispose());
  assert.deepEqual(await hints(page), { inputmode: 'text', enterkeyhint: null });
  await page.close();
});
