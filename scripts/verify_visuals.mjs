import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

async function run() {
  const errors = [];
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'}),
    headless: true,
  });
  const server = await preview({root: ROOT, preview: {host: '127.0.0.1', port: 0}});
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;

  try {
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await dCtx.newPage();
    page.on('pageerror', (e) => errors.push(`desktop:pageerror:${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`desktop:console:${m.text()}`);
    });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(SHOTS, '01_desktop_hero.png') });
    console.log('[SHOT] 01_desktop_hero.png');

    assert.equal(await page.locator('.product').count(), 8);
    assert.equal(await page.locator('.product .cook-button').count(), 8);
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('.glb'))), false);
    await page.locator('.hero a[href="#menu"]').click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#menu').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    await page.locator('.products img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await page.screenshot({ path: path.join(SHOTS, '02_desktop_catalog.png') });
    console.log('[SHOT] 02_desktop_catalog.png');

    await page.locator('.filters').getByRole('button', {name: 'Икра'}).click();
    assert.equal(await page.locator('.product').count(), 1);
    const name = await page.locator('.product h3').innerText();
    await page.locator('.product .cook-button').click();
    await page.waitForFunction(() => window.__ainusha3d?.ready);
    assert.equal(await page.locator('.theater-title-pill strong').innerText(), name);
    await page.locator('.theater-step-pill').nth(2).click();
    assert.equal(await page.locator('.theater-step-pill[aria-current]').innerText(), '3');
    await page.locator('.theater-close').click();
    await page.locator('.product h3 button').click();
    await page.locator('.detail-buy button').click();
    await page.locator('.detail-copy > button.primary').click();
    const order = new URL(await page.locator('.cart-bottom a').getAttribute('href'));
    assert.equal(order.hostname, 'wa.me');
    assert.ok(order.searchParams.get('text').includes(name));
    assert.ok(order.searchParams.get('text').includes('Астана'));
    await page.screenshot({path: path.join(SHOTS, 'cart.png')});
    await page.keyboard.press('Escape');
    await page.locator('#visit').evaluate(section => section.scrollIntoView({behavior:'instant'}));
    await page.screenshot({ path: path.join(SHOTS, '03_desktop_map.png') });
    console.log('[SHOT] 03_desktop_map.png');

    for (const [fname, dish, stage] of [
      ['04_3d_forel_plated.png', 'forel', 'plated'],
      ['05_3d_semga_plated.png', 'semga-box', 'plated'],
      ['06_3d_ikra_plated.png', 'ikra-kety', 'plated'],
      ['07_3d_krevetki_plated.png', 'krevetki', 'plated'],
      ['08_3d_midii_plated.png', 'midii', 'plated'],
      ['09_3d_okun_plated.png', 'okun', 'plated'],
    ]) {
      await page.goto(`${url}/?3d=${dish}&stage=${stage}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 45000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SHOTS, fname) });
      console.log(`[SHOT] ${fname}`);
    }
    await dCtx.close();

    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    const mPage = await mCtx.newPage();
    mPage.on('pageerror', (e) => errors.push(`mobile:pageerror:${e.message}`));
    await mPage.goto(url, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    await mPage.waitForTimeout(450);
    await mPage.screenshot({ path: path.join(SHOTS, '10_iphone_hero.png') });
    const overflowX = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(`[SHOT] 10_iphone_hero.png | overflowX=${overflowX}`);

    assert.equal(overflowX, false);
    const cook = mPage.locator('.hero-feature .cook-button');
    const rect = await cook.boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= mPage.viewportSize().height);
    await cook.tap();
    await mPage.waitForFunction(() => window.__ainusha3d?.ready);
    await mPage.locator('.theater-play').tap();
    assert.equal(await mPage.locator('.theater-play').innerText(), 'Продолжить');
    await mPage.locator('.theater-step-pill').first().tap();
    await mPage.screenshot({ path: path.join(SHOTS, 'ingredients.png') });
    for (let step = 2; step <= 4; step++) {
      await mPage.locator('.theater-navigation button:last-child').tap();
      assert.equal(await mPage.locator('.theater-step-pill[aria-current]').innerText(), String(step));
    }
    await mPage.locator('.theater-product').tap();
    await mPage.locator('.detail .cook-button').tap();
    await mPage.waitForFunction(() => window.__ainusha3d?.ready);
    await mPage.locator('.theater-close').tap();
    assert.ok(await mPage.locator('.detail[open]').isVisible());
    await mPage.locator('.detail .dismiss').tap();
    await mPage.locator('.feature').click();
    await mPage.locator('.detail .text-link').click();
    await mPage.locator('#recipes').waitFor();

    const t0 = Date.now();
    await mPage.goto(`${url}/?3d=forel&stage=plated`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 45000 });
    const loadMs = Date.now() - t0;
    const avgFrameMs = await mPage.evaluate(() => new Promise((resolve) => {
      const times = [];
      let last = performance.now();
      function tick(now) {
        times.push(now - last);
        last = now;
        if (times.length >= 25) resolve(Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10);
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    await mPage.waitForTimeout(400);
    await mPage.screenshot({ path: path.join(SHOTS, '11_iphone_3d_forel.png') });
    console.log(`[SHOT] 11_iphone_3d_forel.png | loadMs=${loadMs} avgFrameMs=${avgFrameMs}`);
    await mCtx.close();
  } finally {
    await browser.close();
    await server.close();
  }

  console.log(`[VERIFY] Errors: ${errors.length}`);
  if (errors.length) {
    console.error(errors);
    process.exitCode = 1;
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
