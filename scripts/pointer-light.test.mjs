import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compile } from 'sass';

const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const root = new URL('../', import.meta.url);
let browser, server, origin;

before(async () => {
  // Compile the authored source in memory, leaving generated/package files alone.
  const css = compile(fileURLToPath(new URL('src/index.scss', root)), { logger: { warn() {}, debug() {} } }).css;
  const runtime = await readFile(new URL('src/capabilities/motion/transitions/pointer-light.mjs', root), 'utf8');
  server = createServer((request, response) => {
    const route = new URL(request.url, 'http://localhost').pathname;
    const content = route === '/pointer-light.mjs' ? ['text/javascript', runtime]
      : route === '/nanaos.css' ? ['text/css', css]
      : ['text/html', '<!doctype html><html lang="en"><title>Pointer light regression</title><body></body></html>'];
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
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, colorScheme: 'light', ...options });
  t.after(() => page.close());
  await page.goto(origin);
  await page.setContent(`<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/nanaos.css"><title>Pointer light regression</title>
    <style>
      #scope { margin: 40px; padding: 60px; width: 850px; height: 550px; }
      svg { display: block; overflow: visible; }
      #filled { width: 640px; height: 180px; transform: rotate(-7deg); }
      #default { width: 250px; height: 100px; margin-top: 100px; }
      .source { fill: none; stroke: var(--border-a40); stroke-width: 1px; fill-rule: evenodd; }
    </style></head><body><div id="scope">
      <svg id="filled" viewBox="0 -120 640 180" data-pointer-light="stroke" data-pointer-light-fill="light" aria-hidden="true">
        <path class="source" d="M20 -100H620V40H20Z M300 -60H340V0H300Z" transform="translate(2 0)" />
      </svg>
      <svg id="default" viewBox="0 0 250 100" data-pointer-light="stroke" aria-hidden="true">
        <path class="source" d="M10 10H240V90H10Z" />
      </svg>
    </div></body></html>`);
  await page.evaluate(async () => {
    const { createPointerLightMotion } = await import('/pointer-light.mjs');
    window.light = createPointerLightMotion(document.querySelector('#scope'));
  });
  return page;
}

async function moveToGlyph(page, x = 100, y = -20) {
  const point = await page.locator('#filled').evaluate((svg, [x, y]) => {
    const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: point.x, y: point.y };
  }, [x, y]);
  await page.mouse.move(point.x, point.y);
  return point;
}

test('opted-in fill shares the radial glow and transformed coordinates, while default SVGs remain outlines', async t => {
  const page = await pageFor(t);
  assert.equal(await page.locator('#default .pointer-light__fill').count(), 0);
  assert.equal(await page.locator('#filled .pointer-light__fill').count(), 1);
  assert.equal(await page.locator('#filled > .source').evaluate(path => getComputedStyle(path).fill), 'none');
  await moveToGlyph(page);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#filled .pointer-light__glow')).opacity === '1');
  const result = await page.locator('#filled').evaluate(svg => {
    const glow = svg.querySelector('.pointer-light__glow');
    const fill = svg.querySelector('.pointer-light__fill path');
    const circle = svg.querySelector('mask circle');
    return {
      layers: [...glow.children].map(child => child.getAttribute('class')),
      sharedMask: fill.parentNode.parentNode === glow && glow.getAttribute('mask') === `url(#${svg.querySelector('mask').id})`,
      cx: Number(circle.getAttribute('cx')), cy: Number(circle.getAttribute('cy')), radius: Number(circle.getAttribute('r')),
      fill: getComputedStyle(fill).fill, stroke: getComputedStyle(fill).stroke,
      fillRule: getComputedStyle(fill).fillRule, transform: fill.getAttribute('transform'),
    };
  });
  assert.deepEqual(result.layers, ['pointer-light__fill', 'pointer-light__halo', 'pointer-light__core']);
  assert.equal(result.sharedMask, true);
  assert.ok(Math.abs(result.cx - 100) < 0.1 && Math.abs(result.cy + 20) < 0.1, 'rotation and negative viewBox coordinates keep the glow under the pointer');
  assert.ok(Math.abs(result.radius - 240) < 0.1);
  assert.ok(600 - result.cx > result.radius, 'the far end of the same shape is outside the fill mask');
  assert.match(result.fill, /^url\(/);
  assert.equal(result.stroke, 'none');
  assert.equal(result.fillRule, 'evenodd');
  assert.equal(result.transform, 'translate(2 0)');

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  assert.equal(await page.locator('#filled .pointer-light__fill path').evaluate(path => getComputedStyle(path).fill), 'rgba(0, 0, 0, 0)');
  assert.doesNotMatch(await page.locator('#filled .pointer-light__core path').evaluate(path => getComputedStyle(path).stroke), /^url\(/);
  assert.equal(await page.locator('#default .pointer-light__fill').count(), 0);

  await page.mouse.move(990, 690);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#filled .pointer-light__glow')).opacity === '0');
  assert.equal(await page.locator('#scope').getAttribute('data-pointer-light-active'), null);
});

test('refresh applies changed fill markers once and destroy removes all generated paint', async t => {
  const page = await pageFor(t);
  const result = await page.evaluate(() => {
    const svg = document.querySelector('#filled');
    svg.removeAttribute('data-pointer-light-fill');
    window.light.refresh();
    const omitted = svg.querySelectorAll('.pointer-light__fill').length;
    svg.setAttribute('data-pointer-light-fill', 'dark');
    window.light.refresh();
    const unsupported = svg.querySelectorAll('.pointer-light__fill').length;
    svg.setAttribute('data-pointer-light-fill', 'light');
    window.light.refresh();
    window.light.refresh();
    const restored = { fills: svg.querySelectorAll('.pointer-light__fill').length, paths: svg.querySelectorAll('path').length };
    window.light.destroy();
    return { omitted, unsupported, restored,
      remaining: svg.querySelectorAll('.pointer-light__defs, .pointer-light__glow').length,
      source: svg.querySelectorAll('.source').length,
      spectrum: svg.style.getPropertyValue('--pointer-light-spectrum'),
      scope: document.querySelector('#scope').hasAttribute('data-pointer-light-scope') };
  });
  assert.deepEqual(result, { omitted: 0, unsupported: 0, restored: { fills: 1, paths: 4 }, remaining: 0, source: 1, spectrum: '', scope: false });
  await moveToGlyph(page);
  assert.equal(await page.locator('#scope').getAttribute('data-pointer-light-active'), null);
});

test('reduced motion and app opt-out keep the localized fill without fades or spectrum animation', async t => {
  const page = await pageFor(t, { reducedMotion: 'reduce' });
  await moveToGlyph(page);
  const read = () => page.locator('#filled').evaluate(svg => ({
    opacity: getComputedStyle(svg.querySelector('.pointer-light__glow')).opacity,
    duration: getComputedStyle(svg.querySelector('.pointer-light__glow')).transitionDuration,
    animation: getComputedStyle(svg.querySelector('.pointer-light__spectrum stop')).animationName,
    fill: getComputedStyle(svg.querySelector('.pointer-light__fill path')).fill,
  }));
  const reduced = await read();
  assert.equal(reduced.opacity, '1');
  assert.equal(reduced.duration, '0s');
  assert.equal(reduced.animation, 'none');
  assert.match(reduced.fill, /^url\(/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => document.documentElement.setAttribute('data-motion-preference', 'none'));
  assert.deepEqual(await read(), reduced);
});

test('a finger lights where it lands, carries the light sideways, and a tap holds it until it has entered', async t => {
  const page = await pageFor(t, { hasTouch: true, isMobile: true });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const glyph = (x, y) => page.locator('#filled').evaluate((svg, [x, y]) => {
    const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: point.x, y: point.y };
  }, [x, y]);
  const lit = () => page.locator('#filled').evaluate(svg => {
    const circle = svg.querySelector('mask circle');
    return { active: svg.closest('[data-pointer-light-scope]').hasAttribute('data-pointer-light-active'),
      cx: Number(circle.getAttribute('cx')), cy: Number(circle.getAttribute('cy')) };
  });

  // The scope pans only vertically, so a sideways slide stays with the light.
  assert.equal(await page.locator('#scope').evaluate(scope => getComputedStyle(scope).touchAction), 'pan-y pinch-zoom');

  const start = await glyph(100, -20);
  await touch('touchStart', [start]);
  let state = await lit();
  assert.equal(state.active, true, 'a finger lights the outlines');
  assert.ok(Math.abs(state.cx - 100) < 0.5 && Math.abs(state.cy + 20) < 0.5, `the light sits under the finger, not at (${state.cx}, ${state.cy})`);

  const slid = await glyph(260, -20);
  await touch('touchMove', [slid]);
  state = await lit();
  assert.ok(Math.abs(state.cx - 260) < 0.5, `a sideways slide carries the light, not to ${state.cx}`);

  await touch('touchEnd', []);
  await page.waitForFunction(() => !document.querySelector('#scope').hasAttribute('data-pointer-light-active'));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#filled .pointer-light__glow')).opacity === '0');

  // A tap is shorter than the fade in: the light stays on until it has entered.
  await touch('touchStart', [start]);
  await touch('touchEnd', []);
  const tapped = await page.evaluate(() => performance.now());
  assert.equal((await lit()).active, true, 'a tap keeps the light on while it enters');
  await page.waitForFunction(() => !document.querySelector('#scope').hasAttribute('data-pointer-light-active'));
  const held = await page.evaluate(() => performance.now()) - tapped;
  assert.ok(held > 150, `the tap's light held for ${Math.round(held)}ms, less than its enter`);
  assert.equal(await page.locator('#filled > .source').evaluate(path => getComputedStyle(path).fill), 'none');
});

test('under reduced motion a lifted finger lets the light go at once', async t => {
  const page = await pageFor(t, { hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const cdp = await page.context().newCDPSession(page);
  const point = await page.locator('#filled').evaluate(svg => {
    const point = new DOMPoint(100, -20).matrixTransform(svg.getScreenCTM());
    return { x: point.x, y: point.y };
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  assert.equal(await page.locator('#filled .pointer-light__glow').evaluate(glow => getComputedStyle(glow).opacity), '1');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.locator('#scope').getAttribute('data-pointer-light-active'), null);
});

test('the Footer wordmark holds a finger: a vertical drag draws with the light and the page stays', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 700 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
  t.after(() => page.close());
  await page.goto(origin);
  await page.setContent(`<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/nanaos.css"><title>Pointer light regression</title>
    <style>#before { height: 900px; }</style></head><body><div id="before"></div>
    <footer class="footer" data-regions="wordmark baseline"><div class="footer__wordmark" aria-hidden="true">
      <svg viewBox="0 0 300 300"><path d="M10 10H290V290H10Z" /></svg>
    </div><div class="footer__baseline"><p>Copyright</p></div></footer></body></html>`);
  await page.evaluate(async () => {
    const { createPointerLightMotion } = await import('/pointer-light.mjs');
    const wordmark = document.querySelector('.footer__wordmark');
    window.light = createPointerLightMotion(wordmark, { strokes: ':scope > svg' });
    scrollTo(0, 400);
  });
  const wordmark = page.locator('.footer__wordmark');
  assert.equal(await wordmark.evaluate(element => getComputedStyle(element).touchAction), 'pinch-zoom');
  const box = await wordmark.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  // The drag stays on the part of the wordmark the 700px viewport shows.
  const x = box.x + box.width / 2;
  const top = box.y + 10;
  assert.ok(top + 120 < 700, 'the drag starts inside the viewport');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: top + 120 }] });
  for (const y of [top + 90, top + 60, top + 30, top]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  const state = await page.evaluate(() => ({ scrollY, active: document.querySelector('.footer__wordmark').hasAttribute('data-pointer-light-active') }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(state.scrollY, 400, `a drag that starts on the wordmark scrolled the page to ${state.scrollY}`);
  assert.equal(state.active, true, 'the light follows the finger through a vertical drag');
});

test('a tilted ring inside a scaled parent lights under the pointer, in its own box', async t => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, colorScheme: 'dark' });
  t.after(() => page.close());
  await page.goto(origin);
  // Each probe sits at a known point of its ring's padding box, where the
  // ring's ::after mask is drawn, so its screen position is the truth.
  await page.setContent(`<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/nanaos.css"><title>Pointer light regression</title>
    <style>
      #scope { padding: 80px; width: 840px; height: 540px; }
      #parent { transform: scale(1.5); transform-origin: 0 0; }
      .ring { display: block; width: 300px; height: 80px; margin: 40px; border: 3px solid; border-radius: 999px; }
      #tilted { transform: rotate(-56deg); }
      #turned { rotate: 30deg; scale: 1.2; }
      .probe { position: absolute; left: 40px; top: 20px; width: 0; height: 0; }
    </style></head><body><div id="scope"><div id="parent">
      <a class="ring" id="tilted" data-pointer-light="border"><span class="probe"></span></a>
      <a class="ring" id="turned" data-pointer-light="border"><span class="probe"></span></a>
      <a class="ring" id="upright" data-pointer-light="border"><span class="probe"></span></a>
    </div></div></body></html>`);
  await page.evaluate(async () => {
    const { createPointerLightMotion } = await import('/pointer-light.mjs');
    window.light = createPointerLightMotion(document.querySelector('#scope'));
  });
  for (const id of ['tilted', 'turned', 'upright']) {
    const probe = await page.locator(`#${id} .probe`).boundingBox();
    await page.mouse.move(probe.x, probe.y);
    const light = await page.locator(`#${id}`).evaluate(ring => ({
      x: Number.parseFloat(ring.style.getPropertyValue('--pointer-light-x')),
      y: Number.parseFloat(ring.style.getPropertyValue('--pointer-light-y')),
    }));
    assert.ok(Math.abs(light.x - 40) < 0.5 && Math.abs(light.y - 20) < 0.5, `${id}: the light sits at (40, 20) of its box, not at (${light.x}, ${light.y})`);
  }
  assert.equal(await page.locator('#scope').getAttribute('data-pointer-light-active'), '');
});
