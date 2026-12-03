import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve, extname } from "node:path";
import { compile } from "sass";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
let browser, server, origin;

before(async () => {
  // Check authored styles without rewriting shared generated files while the
  // catalog watcher or another task is running.
  const css = compile(resolve(root, "src/index.scss"), { logger: { warn() {} } }).css;
  server = createServer(async (request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    try {
      if (pathname === "/style.css") response.writeHead(200, { "Content-Type": "text/css" }).end(css);
      else if (pathname.startsWith("/src/") || pathname.startsWith("/packages/web-components/")) {
        const file = resolve(root, `.${pathname}`);
        if (!file.startsWith(root)) throw new Error("Invalid fixture path");
        const type = extname(file) === ".css" ? "text/css" : "text/javascript";
        response.writeHead(200, { "Content-Type": type }).end(await readFile(file));
      } else response.writeHead(200, { "Content-Type": "text/html" }).end(`<!doctype html>
        <html data-theme="light" data-motion-duration="150"><head><link rel="stylesheet" href="/style.css">
        <style>body { padding: 32px; } #controls { display: flex; flex-wrap: wrap; align-items: center; gap: 40px; }
        #scroll { width: 360px; height: 180px; overflow: auto; margin-top: 32px; }
        #scroll-content { height: 500px; padding: 60px 24px; }
        #dialog, #popup { padding: 32px; } #dialog button, #popup button { margin: 16px; }
        </style></head><body><script type="module">
          import { defineCustomElement as button } from '/packages/web-components/n-button.js';
          import { defineCustomElement as checkbox } from '/packages/web-components/n-checkbox.js';
          import { mountGlobalFocusRing } from '/src/capabilities/interaction/global-focus-ring.mjs';
          button(); checkbox(); window.mountGlobalFocusRing = mountGlobalFocusRing; window.ready = true;
        </script></body></html>`);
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

async function fixture(t, { theme = "light", reducedMotion = "reduce", forcedColors = "none", mount = true, popover = true } = {}) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, colorScheme: theme, reducedMotion, forcedColors });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, [], "No uncaught browser errors"); });
  await page.addInitScript(() => {
    window.audioContexts = 0;
    if (window.AudioContext) window.AudioContext = new Proxy(window.AudioContext, {
      construct(Type, args) { audioContexts++; return Reflect.construct(Type, args); },
    });
  });
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  await page.evaluate(async ({ theme, mount, popover }) => {
    document.documentElement.dataset.theme = theme;
    document.body.innerHTML = `<div id="controls">
      <a id="link" href="#destination">First link</a>
      <button id="native" type="button">Native control</button>
      <n-button id="host" label="nanaOS control" shape="round"></n-button>
      <label>Email <input id="field" type="email" autocomplete="email"></label>
      <n-checkbox id="check" label="Consent"></n-checkbox>
      <button id="last" type="button">Last control</button>
    </div>
    <div id="scroll"><div id="scroll-content"><button id="scrolled" type="button">Scrollable control</button></div></div>
    <dialog id="dialog"><button id="dialog-first" type="button">First modal control</button><button id="dialog-last" type="button">Last modal control</button></dialog>
    <div id="popup" popover="manual"><button id="popup-first" type="button">Popover control</button></div>`;
    await Promise.all([...document.querySelectorAll("n-button, n-checkbox")].map(host => host.updateComplete));
    await document.fonts.ready;
    window.cues = [];
    if (!popover) Object.defineProperty(HTMLElement.prototype, "showPopover", { configurable: true, value: undefined });
    window.install = () => window.mountGlobalFocusRing(document, { onFocus: target => cues.push(target.id || target.closest("n-button, n-checkbox")?.id || target.localName) });
    if (mount) window.release = install();
  }, { theme, mount, popover });
  return page;
}

const ringSelector = "[data-global-focus-ring]";
const state = page => page.evaluate(() => {
  const ring = document.querySelector("[data-global-focus-ring]");
  const control = document.activeElement;
  const style = ring && getComputedStyle(ring);
  const rect = ring?.getBoundingClientRect();
  return {
    active: control?.id || control?.closest("n-button, n-checkbox")?.id,
    ringCount: document.querySelectorAll("[data-global-focus-ring]").length,
    visible: Boolean(ring && style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0.5 && rect.width > 0 && rect.height > 0),
    popover: Boolean(ring?.matches(":popover-open")),
    marked: control?.hasAttribute("data-global-focus-ring-target"),
    outline: getComputedStyle(control).outlineStyle,
    outlineVisible: (() => {
      const style = getComputedStyle(control), canvas = document.createElement("canvas");
      const context = canvas.getContext("2d"); context.fillStyle = style.outlineColor; context.fillRect(0, 0, 1, 1);
      return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && context.getImageData(0, 0, 1, 1).data[3] > 0;
    })(),
    transition: style?.transitionDuration,
    cues: [...cues],
  };
});

async function follows(page, selector) {
  try { await page.waitForFunction(selector => {
    const target = document.querySelector(selector), ring = document.querySelector("[data-global-focus-ring]");
    if (!target || !ring) return false;
    const box = target.getBoundingClientRect(), frame = ring.getBoundingClientRect(), style = getComputedStyle(ring);
    return Number(style.opacity) > 0.99 && style.display !== "none" && frame.width >= box.width && frame.height >= box.height
      && Math.abs(frame.x + frame.width / 2 - box.x - box.width / 2) < 1
      && Math.abs(frame.y + frame.height / 2 - box.y - box.height / 2) < 1;
  }, selector); } catch (error) {
    const diagnostic = await page.evaluate(selector => {
      const target = document.querySelector(selector), ring = document.querySelector("[data-global-focus-ring]");
      const style = ring && getComputedStyle(ring);
      return { target: target?.getBoundingClientRect().toJSON(), ring: ring?.getBoundingClientRect().toJSON(), html: ring?.outerHTML,
        style: style && Object.fromEntries(["position", "display", "visibility", "transform", "width", "height", "left", "top", "right", "bottom", "pointer-events", "box-sizing", "border-width"].map(name => [name, style.getPropertyValue(name)])) };
    }, selector);
    throw new Error(`Ring did not follow ${selector}: ${JSON.stringify(diagnostic)}`, { cause: error });
  }
}

for (const theme of ["light", "dark"]) {
  test(`Tab and Shift+Tab move one ring across links, native controls and n-button in ${theme}`, async t => {
    const page = await fixture(t, { theme });
    await page.keyboard.press("Tab");
    await follows(page, "#link");
    await page.keyboard.press("Tab");
    await follows(page, "#native");
    await page.keyboard.press("Tab");
    await follows(page, "#host button");
    const computed = await page.locator(ringSelector).evaluate(ring => {
      const probe = document.createElement("span");
      probe.style.color = "var(--focus-ring-move-color)";
      document.body.append(probe);
      const result = { color: getComputedStyle(ring).borderTopColor, expected: getComputedStyle(probe).color, ariaHidden: ring.getAttribute("aria-hidden"), pointerEvents: getComputedStyle(ring).pointerEvents };
      probe.remove(); return result;
    });
    assert.equal(computed.color, computed.expected, "The ring uses this theme's semantic focus color");
    assert.equal(computed.ariaHidden, "true");
    assert.equal(computed.pointerEvents, "none");
    await page.keyboard.press("Shift+Tab");
    await follows(page, "#native");
    const actual = await state(page);
    assert.equal(actual.ringCount, 1);
    assert.deepEqual(actual.cues, ["link", "native", "host", "native"]);
  });
}

test("pointer focus and text editing stay silent; returning to keyboard navigation works", async t => {
  const page = await fixture(t);
  await page.locator("#native").click();
  assert.equal((await state(page)).visible, false);
  await page.locator("#field").click();
  await page.keyboard.type("nana@example.com");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("End");
  assert.deepEqual((await state(page)).cues, []);
  assert.equal((await state(page)).visible, false);
  await page.keyboard.press("Shift+Tab");
  await follows(page, "#host button");
  assert.deepEqual((await state(page)).cues, ["host"]);
  await page.locator("#native").click();
  await page.waitForFunction(() => !document.querySelector("[data-global-focus-ring-target]"));
  assert.equal((await state(page)).visible, false);
  assert.deepEqual((await state(page)).cues, ["host"]);
});

test("nested scrolling, resizing, and target resize track geometry without replaying focus feedback", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.locator("#scrolled").focus();
  await follows(page, "#scrolled");
  const cues = (await state(page)).cues;
  await page.locator("#scroll").evaluate(node => { node.scrollTop = 30; });
  await follows(page, "#scrolled");
  await page.setViewportSize({ width: 700, height: 650 });
  await follows(page, "#scrolled");
  await page.locator("#scrolled").evaluate(node => { node.textContent = "Scrollable control with a longer label"; });
  await follows(page, "#scrolled");
  assert.deepEqual((await state(page)).cues, cues);
});

test("the ring stays above a native modal and a subsequently opened popover", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.locator("#dialog").evaluate(dialog => dialog.showModal());
  await follows(page, "#dialog-first");
  assert.equal((await state(page)).popover, true, "The ring is in the top layer above the modal");
  await page.keyboard.press("Tab");
  await follows(page, "#dialog-last");
  await page.locator("#dialog").evaluate(dialog => dialog.close());
  await page.locator("#popup").evaluate(popup => popup.showPopover());
  await page.locator("#popup-first").focus();
  await follows(page, "#popup-first");
  assert.equal((await state(page)).popover, true);
  await page.locator("#popup").evaluate(popup => popup.hidePopover());
  await page.waitForFunction(() => !document.querySelector("[data-global-focus-ring-target]"));
});

test("without Popover support a modal retains its local focus indicator", async t => {
  const page = await fixture(t, { popover: false });
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.locator("#dialog").evaluate(dialog => dialog.showModal());
  await page.keyboard.press("Tab");
  const actual = await state(page);
  assert.equal(actual.active, "dialog-last");
  assert.equal(actual.visible, false);
  assert.equal(actual.marked, false);
  assert.equal(actual.outlineVisible, true);
});

test("forced colors and an absent runtime preserve visible local keyboard focus", async t => {
  for (const options of [{ forcedColors: "active" }, { mount: false }]) {
    const page = await fixture(t, options);
    await page.keyboard.press("Tab");
    const actual = await state(page);
    assert.equal(actual.active, "link");
    assert.equal(actual.visible, false);
    assert.equal(actual.marked, false);
    assert.equal(actual.outlineVisible, true);
  }
});

test("OS and app reduced motion stop ring travel without removing focus", async t => {
  const page = await fixture(t, { reducedMotion: "no-preference" });
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  assert.ok((await state(page)).transition.split(",").some(value => parseFloat(value) > 0));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Tab");
  await follows(page, "#host button");
  assert.ok((await state(page)).transition.split(",").every(value => parseFloat(value) === 0));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => { document.documentElement.dataset.motionPreference = "none"; });
  await page.keyboard.press("Shift+Tab");
  await follows(page, "#native");
  assert.ok((await state(page)).transition.split(",").every(value => parseFloat(value) === 0));
});

test("removal and teardown clear stale paint and a fresh mount does not duplicate cues", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.locator("#link").evaluate(node => node.remove());
  await page.waitForFunction(() => !document.querySelector("[data-global-focus-ring-target]"));
  assert.equal((await state(page)).visible, false);
  await page.locator("#native").focus();
  await follows(page, "#native");
  await page.evaluate(() => release());
  assert.equal((await state(page)).ringCount, 0);
  assert.equal((await state(page)).marked, false);
  const count = (await state(page)).cues.length;
  await page.keyboard.press("Tab");
  assert.equal((await state(page)).cues.length, count);
  await page.evaluate(() => { release = install(); });
  assert.equal((await state(page)).cues.length, count, "Restoring the current focus after remount is silent");
  await page.evaluate(() => { cues.length = 0; });
  await page.keyboard.press("Shift+Tab");
  await follows(page, "#native");
  assert.deepEqual((await state(page)).cues, ["native"]);
  assert.equal((await state(page)).ringCount, 1);
});

test("filtered controls retain local focus and never invoke feedback", async t => {
  const page = await fixture(t, { mount: false });
  await page.evaluate(() => {
    window.release = mountGlobalFocusRing(document, { filter: target => target.id !== "native", onFocus: target => cues.push(target.id) });
  });
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.keyboard.press("Tab");
  const actual = await state(page);
  assert.equal(actual.active, "native");
  assert.equal(actual.visible, false);
  assert.equal(actual.marked, false);
  assert.equal(actual.outlineVisible, true);
  assert.deepEqual(actual.cues, ["link"]);
});

test("a visually hidden Checkbox input hands the ring to its box, and the box hands over its outline", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.locator("#field").focus();
  await follows(page, "#field");
  await page.keyboard.press("Tab");
  // The hidden 32px hit area is not what is drawn: the ring surrounds the box.
  await follows(page, "#check .checkbox__box");
  const actual = await page.evaluate(() => {
    const input = document.querySelector("#check input");
    const box = document.querySelector("#check .checkbox__box");
    const ring = document.querySelector("[data-global-focus-ring]");
    const gap = parseFloat(getComputedStyle(input).getPropertyValue("--focus-ring-move-padding")) + parseFloat(getComputedStyle(ring).borderTopWidth);
    const style = getComputedStyle(box), canvas = document.createElement("canvas"), context = canvas.getContext("2d");
    context.fillStyle = style.outlineColor; context.fillRect(0, 0, 1, 1);
    return {
      focused: document.activeElement === input,
      proxy: box.hasAttribute("data-focus-ring-proxy"),
      outset: Math.round(box.getBoundingClientRect().left - ring.getBoundingClientRect().left),
      gap,
      local: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && context.getImageData(0, 0, 1, 1).data[3] > 0,
      cues: cues.length,
    };
  });
  assert.equal(actual.focused, true);
  assert.equal(actual.proxy, true, "n-checkbox marks the box that draws its hidden input");
  assert.equal(actual.outset, Math.round(actual.gap), "The ring sits the gap and its width outside the box, not the hit area");
  assert.equal(actual.local, false, "One ring: the box's own outline stands down while the ring surrounds it");
  await page.keyboard.press("Space");
  assert.equal((await state(page)).cues.length, actual.cues, "Activation is not another focus change");
});

test("a visually hidden input without a proxy keeps its component's own indicator", async t => {
  const page = await fixture(t);
  await page.evaluate(() => document.querySelector("#check .checkbox__box").removeAttribute("data-focus-ring-proxy"));
  await page.keyboard.press("Tab");
  await page.locator("#field").focus();
  await follows(page, "#field");
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => document.querySelector("[data-global-focus-ring]").hidden);
  const local = await page.evaluate(() => getComputedStyle(document.querySelector("#check .checkbox__box")).outlineStyle !== "none");
  assert.equal(local, true);
});


test("the destination's own ring stands down as the moving ring sets off, so one ring shows", async t => {
  const page = await fixture(t, { reducedMotion: "no-preference" });
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.keyboard.press("Tab");
  const travel = await page.evaluate(async () => {
    const center = node => { const rect = node.getBoundingClientRect(); return rect.x + rect.width / 2; };
    const origin = center(document.querySelector("#link")), destination = center(document.querySelector("#native"));
    const positions = [];
    for (let frame = 0; frame < 3; frame++) {
      await new Promise(requestAnimationFrame);
      positions.push(center(document.querySelector("[data-global-focus-ring]")));
    }
    return { origin, destination, positions };
  });
  assert.ok(travel.positions.slice(1).every(value => value > Math.min(travel.origin, travel.destination) + 0.1 && value < Math.max(travel.origin, travel.destination) - 0.1), `The ring travels across multiple frames: ${JSON.stringify(travel)}`);
  const during = await state(page);
  assert.equal(during.active, "native");
  assert.equal(during.marked, true, "The destination delegates its outline while the ring travels toward it");
  assert.equal(during.outlineVisible, false);
  await follows(page, "#native");
  assert.equal((await state(page)).outlineVisible, false);
  // A pointer press hides the ring and gives the local outline back at once.
  await page.mouse.click(5, 5);
  assert.equal((await state(page)).marked, false);
});

test("a link on two lines gets one piece per line, open where the link breaks, in either direction", async t => {
  const page = await fixture(t);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend",
    '<p id="wrap-box" style="inline-size: 150px; font: 16px/24px sans-serif"><a id="wrapped" href="#wrapped">A link that wraps over two lines</a></p>'));
  const read = () => page.evaluate(() => {
    const link = document.querySelector("#wrapped");
    const style = getComputedStyle(link);
    const outset = parseFloat(style.getPropertyValue("--focus-ring-move-padding")) + parseFloat(style.getPropertyValue("--focus-ring-move-width"));
    const around = r => [r.left - outset, r.top - outset, r.width + outset * 2, r.height + outset * 2].map(Math.round);
    const box = element => around({ left: element.getBoundingClientRect().left + outset, top: element.getBoundingClientRect().top + outset, width: element.getBoundingClientRect().width - outset * 2, height: element.getBoundingClientRect().height - outset * 2 });
    const sides = element => { const c = getComputedStyle(element); return [c.borderLeftStyle, c.borderRightStyle, c.borderTopLeftRadius, c.borderTopRightRadius]; };
    const lines = [...link.getClientRects()].filter(rect => rect.width > 0.5);
    const ring = document.querySelector("[data-global-focus-ring]");
    const pieces = [...document.querySelectorAll("[data-global-focus-ring-piece]")].filter(piece => !piece.hidden);
    return {
      lines: lines.map(around), ring: box(ring), ringSides: sides(ring),
      pieces: pieces.map(box), pieceSides: pieces.map(sides),
      marked: link.hasAttribute("data-global-focus-ring-target"),
    };
  });
  await page.keyboard.press("Tab");
  await page.locator("#wrapped").focus();
  await page.waitForFunction(() => !document.querySelector("[data-global-focus-ring]").hidden);
  let actual = await read();
  assert.equal(actual.lines.length, 2, "The link wraps onto two lines");
  assert.deepEqual(actual.ring, actual.lines[0], "The ring takes the first line, not a box around both");
  assert.deepEqual(actual.ringSides, ["solid", "none", "6px", "0px"], "Open at its end, where the link breaks");
  assert.deepEqual(actual.pieces, [actual.lines[1]], "One piece takes the second line");
  assert.deepEqual(actual.pieceSides, [["none", "solid", "0px", "6px"]], "Open at its start");
  assert.equal(actual.marked, true);

  // Another control: one box again, and every piece gone.
  await page.keyboard.press("Shift+Tab");
  await page.waitForFunction(() => document.activeElement?.id !== "wrapped");
  await page.waitForFunction(() => [...document.querySelectorAll("[data-global-focus-ring-piece]")].every(piece => piece.hidden));
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("[data-global-focus-ring]")).borderRightStyle), "solid");

  // Right to left: the first line opens on its left, the second on its right.
  await page.evaluate(() => { document.querySelector("#wrap-box").dir = "rtl"; });
  await page.keyboard.press("Tab");
  await page.waitForFunction(() => document.activeElement?.id === "wrapped" && !document.querySelector("[data-global-focus-ring]").hidden);
  actual = await read();
  assert.deepEqual(actual.ring, actual.lines[0]);
  assert.deepEqual(actual.ringSides, ["none", "solid", "0px", "6px"]);
  assert.deepEqual(actual.pieceSides, [["solid", "none", "6px", "0px"]]);
});

test("the ring's corner eases between two drawn corners and never through 0", async t => {
  const page = await fixture(t, { reducedMotion: "no-preference" });
  await page.locator("#host button").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await follows(page, "#host button");
  const corners = await page.evaluate(async () => {
    const ring = document.querySelector("[data-global-focus-ring]");
    const button = document.querySelector("#host button");
    const drawn = Math.min(parseFloat(getComputedStyle(button).borderTopLeftRadius), button.getBoundingClientRect().height / 2);
    const outset = parseFloat(getComputedStyle(button).getPropertyValue("--focus-ring-move-padding")) + parseFloat(getComputedStyle(ring).borderTopWidth);
    const before = parseFloat(getComputedStyle(ring).borderTopLeftRadius);
    document.querySelector("#field").focus();
    const seen = [];
    const start = performance.now();
    while (performance.now() - start < 1300) {
      await new Promise(requestAnimationFrame);
      seen.push(parseFloat(getComputedStyle(ring).borderTopLeftRadius));
    }
    return { before, expected: drawn + outset, lowest: Math.min(...seen), after: seen.at(-1) };
  });
  assert.ok(Math.abs(corners.before - corners.expected) < 0.5, `The pill's 800px corner is drawn as half its height plus the gap and width: ${JSON.stringify(corners)}`);
  assert.ok(corners.lowest > 0, `No frame has a square corner: ${JSON.stringify(corners)}`);
});

test("data-focus-ring-gap and data-focus-ring-width choose the ring's gap and width; 4 and 2 are the defaults", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  const measure = () => page.evaluate(() => {
    const ring = document.querySelector("[data-global-focus-ring]"), target = document.querySelector("#native");
    const width = parseFloat(getComputedStyle(ring).borderTopWidth);
    return { width, gap: Math.round(target.getBoundingClientRect().left - ring.getBoundingClientRect().left - width) };
  });
  assert.deepEqual(await measure(), { width: 2, gap: 4 });
  await page.evaluate(() => Object.assign(document.documentElement.dataset, { focusRingGap: "8", focusRingWidth: "4" }));
  await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector("[data-global-focus-ring]")).borderTopWidth) === 4);
  await page.waitForFunction(() => {
    const ring = document.querySelector("[data-global-focus-ring]"), target = document.querySelector("#native");
    return Math.round(target.getBoundingClientRect().left - ring.getBoundingClientRect().left) === 12;
  });
  assert.deepEqual(await measure(), { width: 4, gap: 8 });
});

test("a product motion callback keeps the ring static while preserving focus feedback", async t => {
  const page = await fixture(t, { mount: false, reducedMotion: "no-preference" });
  await page.evaluate(() => {
    window.release = mountGlobalFocusRing(document, { motion: () => false, onFocus: target => cues.push(target.id) });
  });
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  assert.ok((await state(page)).transition.split(",").every(value => parseFloat(value) === 0));
  assert.deepEqual((await state(page)).cues, ["link", "native"]);
});

test("a focused control moving without resize never leaves a stale replacement ring", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  await page.locator("#controls").evaluate(async node => {
    await node.animate([{ transform: "translate(0px, 0px)" }, { transform: "translate(90px, 45px)" }], { duration: 240, fill: "forwards" }).finished;
  });
  await page.waitForFunction(() => {
    const target = document.querySelector("#native"), ring = document.querySelector("[data-global-focus-ring]");
    const box = target.getBoundingClientRect(), frame = ring?.getBoundingClientRect();
    const aligned = frame && Math.abs(frame.x + frame.width / 2 - box.x - box.width / 2) < 1 && Math.abs(frame.y + frame.height / 2 - box.y - box.height / 2) < 1;
    const local = !target.hasAttribute("data-global-focus-ring-target") && getComputedStyle(target).outlineStyle !== "none" && getComputedStyle(target).outlineColor !== "rgba(0, 0, 0, 0)";
    return aligned || local;
  });
  assert.deepEqual((await state(page)).cues, ["link", "native"], "Geometry changes never replay focus audio");
});

test("an arrived global ring replaces the n-button visual-plane outline", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.locator("#host button").focus();
  await follows(page, "#host button");
  await page.waitForFunction(() => document.querySelector("#host button").hasAttribute("data-global-focus-ring-target"));
  const outlines = await page.locator("#host button").evaluate(button => {
    const painted = pseudo => {
      const style = getComputedStyle(button, pseudo), canvas = document.createElement("canvas"), context = canvas.getContext("2d");
      context.fillStyle = style.outlineColor; context.fillRect(0, 0, 1, 1);
      return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && context.getImageData(0, 0, 1, 1).data[3] > 0;
    };
    return { native: painted(null), visual: painted("::before") };
  });
  assert.deepEqual(outlines, { native: false, visual: false });
});


test("the focus runtime delegates cues without allocating an independent audio graph", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  assert.deepEqual((await state(page)).cues, ["link", "native"]);
  assert.equal(await page.evaluate(() => audioContexts), 0);
});

test("a target clipped out of a nested scrollport does not leave a floating ring", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.locator("#scrolled").focus();
  await follows(page, "#scrolled");
  const geometry = await page.evaluate(() => {
    const target = document.querySelector("#scrolled"), scroll = document.querySelector("#scroll");
    scroll.scrollTop += target.getBoundingClientRect().bottom - scroll.getBoundingClientRect().top + 10;
    const box = target.getBoundingClientRect(), viewport = scroll.getBoundingClientRect();
    return { targetTop: box.top, targetBottom: box.bottom, scrollTop: viewport.top };
  });
  assert.ok(geometry.targetTop > 0 && geometry.targetBottom < geometry.scrollTop, "The target remains within the window but is outside its nested scrollport");
  await page.waitForFunction(() => {
    const ring = document.querySelector("[data-global-focus-ring]");
    return !ring || getComputedStyle(ring).display === "none" || getComputedStyle(ring).visibility === "hidden";
  });
  assert.equal((await state(page)).visible, false);
  assert.equal((await state(page)).marked, false);
});


test("tracking a moving target keeps one bounded animation-frame loop", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await follows(page, "#native");
  const result = await page.evaluate(async () => {
    const target = document.querySelector("#native"), original = target.getBoundingClientRect;
    let reads = 0;
    target.getBoundingClientRect = function () { reads++; return original.call(this); };
    const frames = 15;
    for (let frame = 0; frame < frames; frame++) {
      document.querySelector("#controls").style.transform = `translateX(${frame * 2}px)`;
      await new Promise(requestAnimationFrame);
    }
    target.getBoundingClientRect = original;
    return { reads, frames };
  });
  assert.ok(result.reads <= result.frames * 6, `Motion tracking must not multiply requestAnimationFrame loops: ${JSON.stringify(result)}`);
});

test("a document mount recovers its single ring after the application replaces body content", async t => {
  const page = await fixture(t);
  await page.keyboard.press("Tab");
  await follows(page, "#link");
  await page.evaluate(() => {
    document.addEventListener("focusin", event => {
      if (event.target.id !== "replacement") return;
      const style = getComputedStyle(event.target), canvas = document.createElement("canvas"), context = canvas.getContext("2d");
      context.fillStyle = style.outlineColor; context.fillRect(0, 0, 1, 1);
      const ring = document.querySelector("[data-global-focus-ring]");
      window.beforeReplacementPaint = {
        marked: event.target.hasAttribute("data-global-focus-ring-target"),
        localVisible: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && context.getImageData(0, 0, 1, 1).data[3] > 0,
        ringPainted: Boolean(ring?.isConnected && !ring.hidden && ring.style.visibility === "visible"),
      };
    }, true);
    document.body.innerHTML = '<button id="replacement" type="button">New application content</button>';
  });
  assert.equal((await state(page)).ringCount, 0, "The application detached the original decoration with its old body content");
  await page.keyboard.press("Tab");
  await follows(page, "#replacement");
  // One ring at a time: the replacement hands over its outline only together
  // with the reattached ring that is painted for it.
  assert.deepEqual(await page.evaluate(() => beforeReplacementPaint), { marked: true, localVisible: false, ringPainted: true });
  await page.waitForFunction(() => document.querySelector("#replacement").hasAttribute("data-global-focus-ring-target"));
  assert.equal((await state(page)).ringCount, 1);
  assert.deepEqual((await state(page)).cues, ["link", "replacement"]);
  await page.evaluate(() => release());
  assert.equal((await state(page)).ringCount, 0);
  assert.equal((await state(page)).marked, false);
});
