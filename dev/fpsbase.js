const { chromium } = require('playwright-core');
const path = require('path');
const SPEC = process.argv[2] || 'none';
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=2&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  if (SPEC === 'all') await p.evaluate(() => { for (const [t, id, n] of [['skill','orbit',1],['skill','bolt',1],['skill','frost',1],['skill','ember',1],['skill','boom',1],['skill','meteor',1],['sup','bolt',4],['sup','ember',4],['rune','core',1]]) window.__GB.grant(t, id, n); });
  await p.evaluate(() => { let last = performance.now(), n = 0; window.__fp = []; (function loop() { const now = performance.now(); n++; if (now - last >= 500) { window.__fp.push(Math.round(n * 1000 / (now - last))); n = 0; last = now; } requestAnimationFrame(loop); })(); });
  await p.waitForTimeout(6000);
  const fp = await p.evaluate(() => window.__fp);
  console.log(JSON.stringify({ SPEC, errs, fp, up: await p.evaluate(() => window.__GB.prof), t: await p.evaluate(() => Math.round(window.__GB.t)) }));
  await b.close();
})();
