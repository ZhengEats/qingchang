// 对照基准：node bench.js <html路径> [秒] [speed]
const { chromium } = require('playwright-core');
const path = require('path');
const FILE = process.argv[2] || '../index.html';
const SECS = parseFloat(process.argv[3] || '40');
const SPEED = parseFloat(process.argv[4] || '2');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto('file:///' + path.resolve(__dirname, FILE).replace(/\\/g, '/') + '?speed=' + SPEED + '&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  await p.evaluate(() => {
    const G = window.__GB; G.autopilot(1);
    window.__f = [];
    let last = performance.now(), n = 0, maxE = 0;
    (function loop() { const now = performance.now(); n++; maxE = Math.max(maxE, G.enemies); window.__maxE = maxE;
      if (now - last >= 1000) { window.__f.push(Math.round(n * 1000 / (now - last))); n = 0; last = now; } requestAnimationFrame(loop); })();
  });
  await p.waitForTimeout(SECS * 1000);
  const out = await p.evaluate(() => ({ f: window.__f, maxE: window.__maxE, prof: window.__GB.prof, t: Math.round(window.__GB.t), kills: window.__GB.kills, peak: window.__GB.T.peakEnemies }));
  const f = out.f.slice(2);
  out.avg = Math.round(f.reduce((a, c) => a + c, 0) / Math.max(1, f.length)); out.min = Math.min.apply(null, f);
  console.log(JSON.stringify({ FILE, errs, avg: out.avg, min: out.min, f, maxE: out.maxE, peak: out.peak, t: out.t, kills: out.kills, up: +out.prof.up.toFixed(2), draw: +out.prof.draw.toFixed(2), n: out.prof.n }));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
