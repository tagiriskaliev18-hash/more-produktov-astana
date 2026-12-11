import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'file:///C:/Users/user/Desktop/ainusha-3d/node_modules/playwright-core/index.mjs';

const ROOT = path.resolve('c:/Users/user/Desktop/more-produktov-astana-3d');
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.join(DIST, rel);
      if (!full.startsWith(DIST) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const LOCAL = process.env.LOCALAPPDATA || '';
const CHROME_EXE = [
  path.join(LOCAL, 'ms-playwright', 'chromium-1254', 'chrome-win64', 'chrome.exe'),
  path.join(LOCAL, 'ms-playwright', 'chromium-1243', 'chrome-win64', 'chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p));

async function run() {
  const { server, url } = await startServer();
  const errors = [];
  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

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

    await page.locator('#menu').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOTS, '02_desktop_catalog.png') });
    console.log('[SHOT] 02_desktop_catalog.png');

    await page.locator('#visit').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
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
      await page.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 25000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SHOTS, fname) });
      console.log(`[SHOT] ${fname}`);
    }
    await dCtx.close();

    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const mPage = await mCtx.newPage();
    mPage.on('pageerror', (e) => errors.push(`mobile:pageerror:${e.message}`));
    await mPage.goto(url, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    await mPage.waitForTimeout(450);
    await mPage.screenshot({ path: path.join(SHOTS, '10_iphone_hero.png') });
    const overflowX = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(`[SHOT] 10_iphone_hero.png | overflowX=${overflowX}`);

    const t0 = Date.now();
    await mPage.goto(`${url}/?3d=forel&stage=plated`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForFunction(() => window.__ainusha3d?.ready === true, null, { timeout: 25000 });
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
    server.close();
  }

  console.log(`[VERIFY] Errors: ${errors.length}`);
  if (errors.length) {
    console.error(errors);
    process.exitCode = 1;
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
