import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { compile } from 'sass';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
let browser, server, origin;

before(async () => {
  // Compile the authored source in memory: the test never needs to regenerate
  // shared output, and a stale generated stylesheet cannot hide a regression.
  const css = compile(resolve(root, 'src/index.scss'), { logger: { warn() {} } }).css;
  server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    try {
      if (path === '/style.css') {
        response.setHeader('Content-Type', 'text/css');
        response.end(css);
      } else if (path.startsWith('/packages/web-components/') && path.endsWith('.js')) {
        response.setHeader('Content-Type', 'text/javascript');
        response.end(await readFile(resolve(root, `.${path}`)));
      } else {
        response.setHeader('Content-Type', 'text/html');
        response.end(`<!doctype html><link rel="stylesheet" href="/style.css"><script type="module">
          import { defineCustomElement as list } from '/packages/web-components/n-list.js';
          import { defineCustomElement as hoverCard } from '/packages/web-components/n-hover-card.js';
          list(); hoverCard(); window.ready = true;
        </script>`);
      }
    } catch (error) {
      response.statusCode = 500;
      response.end(String(error));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function fixture(t, theme, opacity, divider = 'solid') {
  const page = await browser.newPage({ viewport: { width: 960, height: 700 }, colorScheme: theme, reducedMotion: 'reduce' });
  t.after(() => page.close());
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  await page.evaluate(({ theme, opacity, divider }) => {
    document.documentElement.dataset.theme = theme;
    document.body.innerHTML = `
      <n-list id="outer" dim-siblings="${opacity}" hover-effects="" surface="transparent" divider-style="${divider}" size="16">
        <a id="first" class="list__item" href="#first">First direct row</a>
        <n-hover-card delay="50000" close-delay="0">
          <button id="wrapped" class="list__item" slot="trigger">Wrapped button</button><p>Supplemental preview</p>
        </n-hover-card>
        <a id="last" class="list__item" href="#last">Last direct row</a>
        <n-list id="nested" dim-siblings="30" hover-effects="" surface="transparent" size="16">
          <a id="inner-first" class="list__item" href="#inner-first">Nested first</a>
          <a id="inner-last" class="list__item" href="#inner-last">Nested last</a>
        </n-list>
      </n-list>`;
  }, { theme, opacity, divider });
  await page.waitForFunction(() => document.querySelector('#wrapped')?.parentElement.classList.contains('hover-card') && document.querySelector('#outer > .list'));
  return page;
}

const values = page => page.evaluate(() => Object.fromEntries(
  ['first', 'wrapped', 'last', 'inner-first', 'inner-last'].map(id => [id, getComputedStyle(document.getElementById(id)).opacity]),
));
const settle = page => page.waitForTimeout(40);

for (const theme of ['light', 'dark']) {
  for (const opacity of ['50', '30']) {
    test(`wrapped and direct rows share ${opacity}% dimming in ${theme}`, async t => {
      const page = await fixture(t, theme, opacity);
      const dim = String(Number(opacity) / 100);
      await page.locator('#wrapped').hover();
      await settle(page);
      assert.deepEqual(await values(page), { first: dim, wrapped: '1', last: dim, 'inner-first': '1', 'inner-last': '1' });
      assert.equal(await page.locator('n-hover-card').getAttribute('open'), null, 'Dimming starts before the preview opens.');

      await page.mouse.move(950, 690);
      await page.locator('#first').focus();
      await page.keyboard.press('Tab');
      await settle(page);
      assert.equal(await page.locator('#wrapped').evaluate(e => e.matches(':focus-visible')), true);
      assert.deepEqual(await values(page), { first: dim, wrapped: '1', last: dim, 'inner-first': '1', 'inner-last': '1' });

      await page.locator('#first').hover();
      await settle(page);
      assert.deepEqual(await values(page), { first: '1', wrapped: '1', last: dim, 'inner-first': '1', 'inner-last': '1' }, 'Pointer and keyboard rows both stay fully visible.');

      await page.mouse.move(950, 690);
      await page.locator('#wrapped').evaluate(e => e.blur());
      await page.locator('#inner-first').hover();
      await settle(page);
      assert.deepEqual(await values(page), { first: '1', wrapped: '1', last: '1', 'inner-first': '1', 'inner-last': '0.3' }, 'The nested List controls only its own rows.');
    });
  }

  test(`wrapped divider handoff and disabled triggers in ${theme}`, async t => {
    const page = await fixture(t, theme, '50');
    await page.locator('#wrapped').hover();
    await settle(page);
    const divider = await page.locator('#wrapped').evaluate(e => ({
      copy: getComputedStyle(e, '::after').borderTopColor,
      next: getComputedStyle(document.querySelector('#last')).borderTopColor,
      content: getComputedStyle(e, '::after').content,
    }));
    assert.equal(divider.content, '""');
    assert.notEqual(divider.copy, 'rgba(0, 0, 0, 0)', 'The live wrapped row paints its lower divider.');
    assert.equal(divider.next, 'rgba(0, 0, 0, 0)', 'The following direct row yields that divider.');

    await page.locator('#first').hover();
    await settle(page);
    assert.equal(await page.locator('#wrapped').evaluate(e => getComputedStyle(e).borderTopColor), 'rgba(0, 0, 0, 0)', 'A direct row hands off to the following wrapped row.');
    await page.locator('#wrapped').evaluate(e => { e.disabled = true; });
    await page.locator('#wrapped').hover();
    await settle(page);
    assert.deepEqual(await values(page), { first: '1', wrapped: '1', last: '1', 'inner-first': '1', 'inner-last': '1' });
  });
}
