// 竖屏中段与围杀圈截图（带完整 build），并检查镜头跟随与 HUD
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=3&god=1');
  await p.waitForTimeout(400);
  const bx = await p.locator('[data-act="start"]').boundingBox();
  await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2);
  await p.evaluate(() => {
    const G = window.__GB;
    for (const [t, id, n] of [['skill','orbit',1],['sup','orbit',3],['skill','frost',1],['sup','frost',2],['skill','ember',1],['sup','ember',2],['skill','meteor',1],['sup','meteor',2],['rune','core',1]]) G.grant(t, id, n);
    G.autopilot(1);
  });
  const marks = [{ t: 60, n: 't60' }, { t: 88, n: 't88' }, { t: 90.5, n: 't90' }, { t: 93, n: 't93' }, { t: 208, n: 't208' }];
  for (const m of marks) {
    while (true) { const t = await p.evaluate(() => window.__GB.t); if (t >= m.t) break; await p.waitForTimeout(80); }
    const info = await p.evaluate(() => ({ t: +window.__GB.t.toFixed(1), stage: window.__GB.stage, phase: document.getElementById('hPhase').textContent, en: window.__GB.enemies, big: window.__GB.T.bigClears.length }));
    await p.screenshot({ path: path.join(__dirname, 'm2-' + m.n + '.png') });
    console.log(m.n, JSON.stringify(info));
  }
  console.log('errs', JSON.stringify(errs));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
