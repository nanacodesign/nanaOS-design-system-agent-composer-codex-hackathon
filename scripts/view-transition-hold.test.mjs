import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// A view transition's animations wait at their first frame until the page
// draws two frames in a row. The frames right after an update carry
// everything the update deferred, and a browser that animates on the main
// thread takes their time out of the animation: on an iPhone the first frame
// drawn was 100 to 270ms into a 550ms morph, so the card stood still and the
// page appeared.
const override = process.env.SCENE_AUDIT_PLAYWRIGHT_MODULE;
const { chromium } = await import(override ? pathToFileURL(override).href : 'playwright-core');
const root = new URL('../', import.meta.url);
let browser, server, origin;

before(async () => {
  server = createServer(async (request, response) => {
    const route = new URL(request.url, 'http://localhost').pathname;
    try {
      if (route.startsWith('/motion/') && route.endsWith('.mjs') && !route.includes('..')) {
        response.writeHead(200, { 'content-type': 'text/javascript' });
        response.end(await readFile(new URL(`src/capabilities${route}`, root), 'utf8'));
        return;
      }
      response.writeHead(200, { 'content-type': 'text/html' });
      response.end(`<!doctype html><html lang="en"><title>View transition hold regression</title>
        <style>
          :root { --view-transition-300: 400ms linear; }
          ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 400ms; animation-timing-function: linear; }
        </style>
        <body><main><p id="target">Before</p></main></body></html>`);
    } catch {
      response.writeHead(404).end();
    }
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

// Runs one view transition and samples its animations on every frame. `busy`
// milliseconds of script block the first frame after the browser activates the
// transition, the way a page's deferred work does; `every` blocks each of the
// first twelve frames that long instead, a page that never draws two frames
// in a row.
async function run(t, busy, every = 0) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  t.after(() => page.close());
  await page.goto(origin);
  return page.evaluate(async ([busy, every]) => {
    const { viewTransition } = await import('/motion/transitions/index.mjs');
    const samples = [];
    let heldAtReady = null;
    const native = document.startViewTransition.bind(document);
    document.startViewTransition = argument => {
      const transition = native(argument);
      const animations = () => document.getAnimations().filter(animation => animation.effect?.pseudoElement?.startsWith('::view-transition'));
      transition.ready.then(() => {
        let running = true;
        transition.finished.finally(() => { running = false; });
        // After the capability's own reaction to `ready`: what it left the animations in.
        queueMicrotask(() => queueMicrotask(() => {
          heldAtReady = animations().map(animation => ({ state: animation.playState, time: Number(animation.currentTime) }));
        }));
        let first = true;
        let count = 0;
        const frame = now => {
          if (!running) return;
          const block = first ? busy : 0;
          if (block || (every && count++ < 12)) { const until = performance.now() + (block || every); while (performance.now() < until); }
          first = false;
          const times = animations().map(animation => Number(animation.currentTime));
          if (times.length) samples.push({ now, time: Math.max(...times) });
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }, () => {});
      return transition;
    };
    const began = performance.now();
    const outcome = await viewTransition(() => { document.querySelector('#target').textContent = 'After'; }).finished;
    return { outcome, samples, heldAtReady, elapsed: performance.now() - began, text: document.querySelector('#target').textContent };
  }, [busy, every]);
}

test('a view transition waits at its first frame while the page is busy, then runs in full', async t => {
  const { outcome, samples, heldAtReady, text } = await run(t, 180);
  assert.deepEqual(outcome, { status: 'completed', mode: 'animated' });
  assert.equal(text, 'After');
  assert(heldAtReady?.length > 0, 'The transition has animations to hold.');
  for (const animation of heldAtReady) assert.deepEqual(animation, { state: 'paused', time: 0 });
  const moving = samples.filter(sample => sample.time > 0);
  assert(moving.length > 5, `The animation is drawn over many frames, not a few: ${moving.length}`);
  // The busy first frame is not taken out of the animation: the first frame
  // that shows it moving is one or two frames in, not 180ms in.
  assert(moving[0].time <= 60, `The first moving frame is at ${moving[0].time}ms.`);
});

test('a page that never draws two frames in a row is let go at the limit, inside a frame', async t => {
  const { outcome, samples } = await run(t, 0, 80);
  assert.deepEqual(outcome, { status: 'completed', mode: 'animated' });
  const moving = samples.filter(sample => sample.time > 0);
  assert(moving.length > 3, `The animation is still drawn: ${moving.length}`);
  const held = moving[0].now - samples[0].now;
  assert(held >= 250 && held <= 300 + 3 * 100, `Held ${Math.round(held)}ms.`);
  // Let go in a frame, the animation begins on that frame's time: its first
  // moving frame is one busy frame in, not the whole wait.
  assert(moving[0].time <= 130, `The first moving frame is at ${moving[0].time}ms.`);
});

test('an idle page holds a view transition for a few frames only', async t => {
  const { outcome, samples, elapsed } = await run(t, 0);
  assert.deepEqual(outcome, { status: 'completed', mode: 'animated' });
  const moving = samples.filter(sample => sample.time > 0);
  assert(moving.length > 5);
  const held = moving[0].now - samples[0].now;
  assert(held <= 120, `An idle page held the animation ${Math.round(held)}ms.`);
  assert(elapsed < 400 + 300 + 250, `The whole transition took ${Math.round(elapsed)}ms.`);
});
