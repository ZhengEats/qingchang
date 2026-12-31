const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('https://wenpingan.online:37821/qingchang/', { waitUntil: 'load' });
  await p.waitForTimeout(500);
  const sb = await p.locator('[data-act="start"]').first().boundingBox();
  await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.waitForTimeout(400);
  await p.evaluate(() => { window.__GB.autopilot(1); });
  for (const want of [28, 70]) {
    while (true) { const t = await p.evaluate(() => window.__GB.t); if (t >= want) break; await p.waitForTimeout(150); }
    const info = await p.evaluate(() => ({ t: +window.__GB.t.toFixed(1), st: window.__GB.state, stage: window.__GB.stage, kills: window.__GB.kills, hp: Math.round(window.__GB.hp), build: window.__GB.build, peak: window.__GB.T.peakEnemies, up: window.__GB.T.upgradeTimes.length }));
    await p.screenshot({ path: path.join(__dirname, 'artifacts/live-t' + want + '.png') });
    console.log(JSON.stringify(info));
  }
  console.log('errs', JSON.stringify(errs));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
