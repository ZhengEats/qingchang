// 多尺寸竖屏适配检查：360×640 / 390×844 / 430×932 / 横屏手机 844×390
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const sizes = [
    { n: '360x640', w: 360, h: 640 },
    { n: '430x932', w: 430, h: 932 },
    { n: '844x390', w: 844, h: 390 },
  ];
  for (const sz of sizes) {
    const ctx = await b.newContext({ viewport: { width: sz.w, height: sz.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
    await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=2&god=1');
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(__dirname, 'sz-' + sz.n + '-start.png') });
    await p.locator('[data-act="start"]').scrollIntoViewIfNeeded();
    let bx = await p.locator('[data-act="start"]').boundingBox();
    if (bx) await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2);
    // 等到第一次升级
    let up = false;
    for (let i = 0; i < 100; i++) { await p.waitForTimeout(200); const st = await p.evaluate(() => window.__GB.state); if (st === 'upgrade') { up = true; break; } if (st === 'result') break; }
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(__dirname, 'sz-' + sz.n + '-upgrade.png') });
    const geo = await p.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const card = document.querySelector('.card'); let cr = null;
      if (card) { const b = card.getBoundingClientRect(); cr = [Math.round(b.top), Math.round(b.bottom), Math.round(b.width)]; }
      return { st: window.__GB.state, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, panel: r('.panel:last-child'), card: cr, rot: getComputedStyle(document.getElementById('rotHint')).display };
    });
    // 点第一张卡后进对局截图
    if (up) { await p.locator('[data-act="card"]').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(120); const c = await p.locator('[data-act="card"]').first().boundingBox(); await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(__dirname, 'sz-' + sz.n + '-play.png') }); }
    console.log(sz.n, JSON.stringify({ errs, geo }));
    await ctx.close();
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
