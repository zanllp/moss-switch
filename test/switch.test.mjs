import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createSSRApp, h } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { MossSwitch as ReactSwitch } from 'moss-switch/react';
import { MossSwitch as VueSwitch } from 'moss-switch/vue';

let browser, client;

before(async () => {
  const result = await build({
    entryPoints: ['test/client.jsx'],
    bundle: true,
    write: false,
    define: {
      'process.env.NODE_ENV': '"development"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  });
  client = result.outputFiles[0].text;
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
});

after(async () => browser?.close());

async function open(t) {
  const page = await browser.newPage({ viewport: { width: 900, height: 580 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (['warning', 'error'].includes(m.type()) && !/GPU stall|software WebGL/i.test(m.text())) {
      errors.push(m.text());
    }
  });
  page.setDefaultTimeout(7000);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

async function markup(framework, value) {
  const attrs = { 'aria-label': 'Garden' };
  if (framework === 'react') {
    return renderToString(createElement(ReactSwitch, { ...attrs, className: 'example', checked: value }));
  }
  return renderVue(createSSRApp({ render: () => h(VueSwitch, { ...attrs, class: 'example', modelValue: value }) }));
}

test('native demo: click, drag, keys, disabled and event counts', async t => {
  const page = await open(t);
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const el = page.getByRole('switch');
  const area = await el.boundingBox();
  await el.evaluate(node => {
    window.events = [];
    for (const type of ['input', 'change']) node.addEventListener(type, () => window.events.push(type));
  });
  await el.click();
  assert.equal(await el.isChecked(), false);
  await el.press('ArrowRight');
  assert.equal(await el.isChecked(), true);
  const y = area.y + area.height / 2;
  await page.mouse.move(area.x + area.width * .75, y);
  await page.mouse.down();
  await page.mouse.move(area.x - 10, y, { steps: 9 });
  await page.mouse.up();
  assert.equal(await el.isChecked(), false);
  await el.evaluate(node => { node.disabled = true; node.click(); });
  assert.equal(await el.isChecked(), false);
  assert.deepEqual(await page.evaluate(() => window.events), Array(3).fill(['input', 'change']).flat());
  assert.equal(await el.evaluate(node => node.shadowRoot.querySelector('canvas').getContext('webgl2').getError()), 0);
});

for (const framework of ['react', 'vue']) {
  test(framework + ' server markup preserves false booleans', async () => {
    const html = await markup(framework, false);
    assert.match(html, /aria-checked="false"/);
    assert.doesNotMatch(html, /\s(checked|disabled)[\s=>]/);
  });

  for (const mode of ['controlled', 'uncontrolled', 'readonly', 'disabled']) {
    test(framework + ' ' + mode, async t => {
      const page = await open(t);
      const hydrate = mode === 'controlled';
      await page.setContent('<main id="app">' + (hydrate ? await markup(framework, true) : '') + '</main>');
      await page.addScriptTag({ content: client });
      await page.evaluate(args => window.mount(...args), [framework, mode, hydrate]);
      const el = page.getByRole('switch', { name: 'Garden' });
      await el.waitFor();
      await page.waitForFunction(() => typeof window.setValue === 'function');
      assert.equal(await el.isChecked(), true);
      assert.equal(await el.getAttribute('class'), 'example');
      if (framework === 'react') {
        await page.waitForFunction(() => window.element === document.querySelector('moss-switch'));
      }
      if (mode === 'disabled') {
        assert.equal(await el.getAttribute('aria-disabled'), 'true');
        await el.evaluate(node => node.click());
        assert.equal(await el.isChecked(), true);
        assert.deepEqual(await page.evaluate(() => window.events), []);
        return;
      }
      await el.click();
      assert.deepEqual(await page.evaluate(() => window.events), [[false, 'change']]);
      assert.equal(await el.isChecked(), mode === 'readonly');
      if (mode === 'controlled') {
        await page.evaluate(() => window.setValue(true));
        await page.waitForFunction(() => document.querySelector('moss-switch').checked);
        assert.deepEqual(await page.evaluate(() => window.events), [[false, 'change']]);
      }
    });
  }
}
