import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const repository = fileURLToPath(new URL('../', import.meta.url));
const pointerModule = '/src/capabilities/interaction/pointer-state/pointer-state.mjs';
let browser, server, foreignServer, origin, foreignOrigin;

const listen = server => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
});
const close = server => server?.listening
  ? new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  : Promise.resolve();

before(async () => {
  foreignServer = createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/css' });
    response.end('#foreign:hover { color: rgb(200, 20, 30); }');
  });
  foreignOrigin = await listen(foreignServer);
  const fixtures = {
    '/fixture/print.css': '#print:hover { color: rgb(200, 20, 30); }',
    '/fixture/imported.css': '#imported:hover { color: rgb(200, 20, 30); }',
    '/fixture/dark.css': '#dark:hover { color: rgb(200, 20, 30); }',
    '/fixture/disabled.css': '#disabled:hover { color: rgb(200, 20, 30); }',
  };
  server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/fixture') {
      response.writeHead(200, { 'content-type': 'text/html' });
      response.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Pointer state regression</title><body></body></html>');
      return;
    }
    if (fixtures[url.pathname]) {
      response.writeHead(200, { 'content-type': 'text/css' });
      response.end(fixtures[url.pathname]);
      return;
    }
    const path = resolve(repository, `.${decodeURIComponent(url.pathname)}`);
    if (!path.startsWith(`${repository.replace(/\/$/, '')}${sep}`)) { response.writeHead(403).end(); return; }
    try {
      const bytes = await readFile(path);
      response.writeHead(200, { 'content-type': path.endsWith('.css') ? 'text/css'
        : path.endsWith('.mjs') || path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
      response.end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  origin = await listen(server);
  browser = await chromium.launch(process.env.SCENE_AUDIT_CHROME_PATH
    ? { executablePath: process.env.SCENE_AUDIT_CHROME_PATH, headless: true }
    : { channel: 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
  await Promise.all([close(server), close(foreignServer)]);
});

async function pageFor(t, html, { css = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, colorScheme: 'light', reducedMotion: 'no-preference' });
  t.after(() => page.close());
  await page.goto(`${origin}/fixture`);
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Regression fixture</title>
    ${css ? '<link rel="stylesheet" href="/generated/dist/nanaos.css">' : ''}<body>${html}</body></html>`);
  await page.evaluate(async url => { window.pointerState = await import(url); }, pointerModule);
  return page;
}

test('installing pointer styles leaves disabled is-active buttons unchanged under actual generated CSS', async t => {
  const page = await pageFor(t, '<button id="button" class="button is-active" disabled style="margin:32px">Disabled active button</button>', { css: true });
  const result = await page.evaluate(() => {
    document.documentElement.setAttribute('data-motion-preference', 'none');
    const button = document.querySelector('#button');
    const read = () => {
      const css = getComputedStyle(button);
      return { color: css.color, background: css.backgroundColor, border: css.borderColor,
        scale: css.scale, opacity: css.opacity, backgroundToken: css.getPropertyValue('--button-background') };
    };
    const before = read();
    const handle = window.pointerState.installPointerStateStyles(document);
    const installed = read();
    window.pointerState.setPointerState(button, 'active');
    const attributed = read();
    window.pointerState.setPointerState(button, 'active', false);
    handle.release();
    return { before, installed, attributed, released: read() };
  });
  assert.deepEqual(result.installed, result.before);
  assert.deepEqual(result.attributed, result.before, 'disabled paint remains authoritative even with an explicit active marker');
  assert.deepEqual(result.released, result.before);
});

test('stylesheet media, imported media and disabled sheets constrain derived hover paint', async t => {
  const page = await pageFor(t, `<link rel="stylesheet" href="/fixture/print.css" media="print">
    <link rel="stylesheet" href="/fixture/dark.css" media="(prefers-color-scheme: dark)">
    <link id="disabled-sheet" rel="stylesheet" href="/fixture/disabled.css">
    <style>@import url('/fixture/imported.css') print;</style>
    <style>button { color: rgb(1, 2, 3); margin: 10px; } #enabled:hover { color: rgb(20, 100, 30); }</style>
    <button id="print">Print</button><button id="dark">Dark</button><button id="imported">Imported</button>
    <button id="disabled">Disabled sheet</button><button id="enabled">Enabled</button>`);
  await page.evaluate(() => {
    document.querySelector('#disabled-sheet').sheet.disabled = true;
    window.pointerHandle = window.pointerState.installPointerStateStyles(document);
    for (const button of document.querySelectorAll('button')) window.pointerState.setPointerState(button, 'hover');
  });
  const colors = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('button')]
    .map(button => [button.id, getComputedStyle(button).color])));
  assert.deepEqual(await colors(), {
    print: 'rgb(1, 2, 3)', dark: 'rgb(1, 2, 3)', imported: 'rgb(1, 2, 3)',
    disabled: 'rgb(1, 2, 3)', enabled: 'rgb(20, 100, 30)',
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  assert.equal((await colors()).dark, 'rgb(200, 20, 30)');
  await page.emulateMedia({ media: 'print' });
  const printed = await colors();
  assert.equal(printed.print, 'rgb(200, 20, 30)');
  assert.equal(printed.imported, 'rgb(200, 20, 30)');
  await page.evaluate(() => {
    document.querySelector('#disabled-sheet').sheet.disabled = false;
    window.pointerHandle.refresh();
  });
  assert.equal((await colors()).disabled, 'rgb(200, 20, 30)');
});

test('an unreadable cross-origin state stylesheet reports incomplete and unsupported paint', async t => {
  const page = await pageFor(t, `<link rel="stylesheet" href="${foreignOrigin}/foreign.css">
    <style>button { color: rgb(1, 2, 3); margin: 40px; }</style><button id="foreign">Foreign hover</button>`);
  const result = await page.evaluate(() => {
    const button = document.querySelector('#foreign');
    const handle = window.pointerState.installPointerStateStyles(document);
    window.pointerState.setPointerState(button, 'hover');
    return { complete: handle.complete(), supported: handle.supports('hover'), skipped: handle.skipped(),
      attributedColor: getComputedStyle(button).color };
  });
  assert.equal(result.complete, false);
  assert.equal(result.supported, false);
  assert.ok(result.skipped.some(sheet => sheet.href === `${foreignOrigin}/foreign.css` && sheet.reason === 'SecurityError'));
  assert.equal(result.attributedColor, 'rgb(1, 2, 3)');
  await page.locator('#foreign').hover();
  assert.equal(await page.locator('#foreign').evaluate(element => getComputedStyle(element).color), 'rgb(200, 20, 30)',
    'the foreign sheet really loaded and paints native hover, although CSSOM cannot derive it');
});

test('releasing a completed carry removes its held animation', async t => {
  const page = await pageFor(t, '<div id="flyer" style="position:absolute;left:20px;top:20px;width:40px;height:40px;background:red"></div>', { css: true });
  const result = await page.evaluate(async () => {
    const { carryTransition } = await import('/src/capabilities/motion/transitions/index.mjs');
    const flyer = document.querySelector('#flyer');
    const from = { left: 20, top: 20, width: 40, height: 40 };
    const to = { left: 140, top: 80, width: 60, height: 60 };
    const carry = carryTransition(flyer, from, to);
    const finished = await carry.finished;
    const held = { rect: flyer.getBoundingClientRect().toJSON(), animations: flyer.getAnimations().length };
    carry.release();
    await new Promise(resolve => requestAnimationFrame(resolve));
    return { finished, held,
      released: { transform: getComputedStyle(flyer).transform, animations: flyer.getAnimations().length } };
  });
  assert.deepEqual(result.finished, { status: 'completed', mode: 'animated' });
  assert.ok(result.held.animations > 0);
  assert.ok(Math.abs(result.held.rect.left - 140) < 1);
  assert.ok(Math.abs(result.held.rect.top - 80) < 1);
  assert.ok(Math.abs(result.held.rect.width - 60) < 1);
  assert.deepEqual(result.released, { transform: 'none', animations: 0 });
});
