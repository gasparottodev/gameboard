// Teste no navegador (Chrome headless): modo mouse e carregamento do MediaPipe com câmera falsa.
// Uso: node tests/browser.test.mjs  (sobe um servidor local sozinho)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const PORT = 8765, ROOT = new URL('..', import.meta.url).pathname;
const srv = spawn('npx', ['http-server', ROOT, '-p', String(PORT), '-s', '-c-1'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1500));
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const browser = await pw.chromium.launch({ executablePath: exe, args: [
  '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ignorable = (t) => /fonts\.g(oogleapis|static)|ERR_TUNNEL|ERR_PROXY|Failed to load resource/.test(t);
let failed = 0;
async function run(name, fn) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !ignorable(m.text())) errors.push(m.text()); });
  try {
    await fn(page);
    assert.deepEqual(errors, [], 'erros no console');
    console.log('ok -', name);
  } catch (e) { failed++; console.log('not ok -', name, '\n ', e.message, errors); }
  await page.close();
}

await run('modo mouse: começa, corta fruta, termina com resultado', async (page) => {
  await page.goto(`http://localhost:${PORT}/?entrada=mouse&dur=6`);
  await page.click('#inicio button');
  await page.waitForFunction(() => window.zas.state === 'menu');
  const b = await page.evaluate(() => window.zas.toClient(800, 900 * 0.68));
  await page.mouse.click(b.x, b.y);
  await page.waitForFunction(() => window.zas.state === 'playing', null, { timeout: 6000 });
  let score = 0;
  for (let i = 0; i < 60 && score === 0; i++) {
    const f = await page.evaluate(() => {
      const o = window.zas.game.objects.find((o) => o.kind === 'fruit' && !o.delay && o.y > 120 && o.y < 820);
      return o && { a: window.zas.toClient(o.x - 250, o.y), b: window.zas.toClient(o.x + 250, o.y) };
    });
    if (f) { await page.mouse.move(f.a.x, f.a.y); await page.mouse.move(f.b.x, f.b.y, { steps: 4 }); }
    await page.waitForTimeout(50);
    score = await page.evaluate(() => window.zas.game.players[0].score);
  }
  assert.ok(score > 0, 'pontuação deveria subir após o corte');
  await page.waitForFunction(() => window.zas.state === 'results', null, { timeout: 10000 });
  await page.screenshot({ path: '/tmp/zas-results.png' });
});

await run('mediapipe: carrega local e processa a câmera falsa', async (page) => {
  const external = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://localhost:${PORT}`) && !/fonts\.g/.test(u)) external.push(u); });
  await page.goto(`http://localhost:${PORT}/`);
  await page.click('#inicio button');
  await page.waitForFunction(() => window.zas.state === 'menu', null, { timeout: 60000 });
  assert.equal(await page.evaluate(() => window.zas.usingHands), true, 'deveria usar as mãos');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: '/tmp/zas-menu-camera.png' });
  assert.deepEqual(external, [], 'nada deve vir de CDN');
});

await browser.close();
srv.kill();
process.exit(failed ? 1 : 0);
