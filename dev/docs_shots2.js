// 补充截图：围杀圈齐刷瞬间 / 大判据清屏白闪 / 结算页下半部分
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const OUT = path.join(__dirname, '..', 'docs', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const FILE = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });

  /* ---------- 1) 围杀圈 + 清屏（god 模式，中等 build 让怪群活着挤过来） ---------- */
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
    await p.goto(FILE + '?god=1');
    await p.waitForTimeout(500);
    const sb = await p.locator('[data-act="start"]').boundingBox();
    await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      __GB.autopilot(1);
      __GB.grant('main', null, 1);
      __GB.grant('skill', 'orbit'); __GB.grant('sup', 'orbit', 1);
      __GB.grant('skill', 'bolt');
      __GB.grant('skill', 'ember');
      __GB.grant('skill', 'frost');
      for (const id of ['sharp', 'rapid', 'core', 'gale', 'ward']) __GB.grant('rune', id, 1);
    });
    // 等到围杀预警（84s 起，持续 2.6s）中部
    while ((await p.evaluate(() => __GB.t)) < 84.9) await p.waitForTimeout(50);
    await p.screenshot({ path: path.join(OUT, '06-surge-warn.png') });
    // 等 86s 齐刷落地，怪数冲上 300 时抓
    let shot = false;
    while (true) {
      const s = await p.evaluate(() => ({ t: __GB.t, n: __GB.enemies, st: __GB.state }));
      if (s.n >= 300 || s.t >= 87.6) { await p.screenshot({ path: path.join(OUT, '06-surge.png') }); console.log('06 surge at t', s.t.toFixed(2), 'enemies', s.n); shot = true; break; }
      if (s.t > 90) break;
      await p.waitForTimeout(20);
    }
    if (!shot) console.log('!! no surge shot');
    // 大判据清屏：等下一条 bigClears 出现
    const b0 = await p.evaluate(() => __GB.T.bigClears.length);
    let big = false;
    for (let i = 0; i < 2500; i++) {
      const s = await p.evaluate(() => ({ big: __GB.T.bigClears.length, t: __GB.t, n: __GB.enemies, k: __GB.kills, st: __GB.state }));
      if (s.big > b0) {
        await p.screenshot({ path: path.join(OUT, '07-bigclear.png') });
        await p.waitForTimeout(260);
        await p.screenshot({ path: path.join(OUT, '07-bigclear-b.png') });
        big = true; console.log('07 big clear at t', s.t.toFixed(2), 'enemies', s.n, 'kills', s.k); break;
      }
      if (s.t > 124 || s.st === 'result') break;
      await p.waitForTimeout(15);
    }
    if (!big) console.log('!! no big clear shot');
    console.log('errs1', JSON.stringify(errs));
    await ctx.close();
  }

  /* ---------- 2) 结算页下半屏（非无敌，speed=6，自动打到死） ---------- */
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
    await p.goto(FILE + '?speed=6');
    await p.waitForTimeout(500);
    const sb = await p.locator('[data-act="start"]').boundingBox();
    await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await p.waitForTimeout(300);
    await p.evaluate(() => { __GB.autopilot(1); });
    const t0 = Date.now();
    while (Date.now() - t0 < 120000) {
      if ((await p.evaluate(() => __GB.state)) === 'result') break;
      await p.waitForTimeout(300);
    }
    const inf = await p.evaluate(() => ({ st: __GB.state, t: __GB.t, stage: __GB.stage, kills: __GB.kills }));
    console.log('res', JSON.stringify(inf));
    await p.waitForTimeout(400);
    await p.evaluate(() => { const o = document.getElementById('overlay'); o.scrollTop = o.scrollHeight; });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(OUT, '10-result-bottom.png') });
    console.log('errs2', JSON.stringify(errs));
    await ctx.close();
  }

  await b.close();
  console.log('DONE2');
})().catch(e => { console.error('FAIL', e.stack || e.message); process.exit(1); });
