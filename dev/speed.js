// 速率 ×1/×2/×3 验收：手机竖屏真实触摸点击按钮 + 桌面键盘 F
// 验证：按钮循环 ×1→×2→×3→×1、游戏时间推进倍率≈倍率值、暂停面板可选速率、每局重置为 ×1、布局不遮挡
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const ART = path.join(__dirname, 'artifacts'); fs.mkdirSync(ART, { recursive: true });
const URL = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/');

async function measure(p, ms) {
  const t0 = await p.evaluate(() => window.__GB.t);
  const w0 = Date.now();
  await p.waitForTimeout(ms);
  const t1 = await p.evaluate(() => window.__GB.t);
  const w1 = Date.now();
  return +(((t1 - t0) / ((w1 - w0) / 1000))).toFixed(2);
}
const btn = p => p.evaluate(() => {
  const b = document.getElementById('btnSpeed');
  const P = document.getElementById('btnPause').getBoundingClientRect();
  const S = b.getBoundingClientRect();
  return { txt: b.textContent, hot: b.classList.contains('hot'), disp: getComputedStyle(b).display, rate: window.__GB.rate, rect: [Math.round(S.left), Math.round(S.top), Math.round(S.right), Math.round(S.bottom)], pause: [Math.round(P.left), Math.round(P.top), Math.round(P.right), Math.round(P.bottom)] };
});

(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const out = { errs: [] };

  /* ---------- 手机竖屏 ---------- */
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => out.errs.push('pageerror:' + e.message));
  p.on('console', m => { if (m.type() === 'error') out.errs.push('console:' + m.text()); });
  await p.goto(URL); await p.waitForTimeout(400);
  out.mobileMenuBtn = await btn(p);           // 菜单界面按钮应隐藏
  const tap = async sel => { const bb = await p.locator(sel).first().boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); };

  await tap('[data-act="start"]'); await p.waitForTimeout(350);
  await p.evaluate(() => window.__GB.autopilot(1));
  out.m1 = await btn(p);                      // 初始 ×1
  out.ratio1 = await measure(p, 1500);

  await tap('#btnSpeed'); await p.waitForTimeout(120); out.m2 = await btn(p);
  out.ratio2 = await measure(p, 1500);
  await tap('#btnSpeed'); await p.waitForTimeout(120); out.m3 = await btn(p);
  out.ratio3 = await measure(p, 1500);
  await p.screenshot({ path: path.join(ART, 'speed-x3.png') });
  await tap('#btnSpeed'); await p.waitForTimeout(120); out.m4 = await btn(p);   // 回到 ×1
  out.ratioBack = await measure(p, 1200);

  await tap('#btnSpeed'); await p.waitForTimeout(100);   // ×2
  await p.evaluate(() => { window.__GB.autopilot(0); });
  await tap('#btnPause'); await p.waitForTimeout(200);
  out.pause = await p.evaluate(() => ({
    state: window.__GB.state,
    n: document.querySelectorAll('.rbtn').length,
    on: [...document.querySelectorAll('.rbtn.on')].map(e => e.textContent),
    txts: [...document.querySelectorAll('.rbtn')].map(e => e.textContent),
  }));
  await p.screenshot({ path: path.join(ART, 'speed-pause.png') });
  await tap('[data-act="rate"][data-rate="3"]'); await p.waitForTimeout(200);
  out.afterPick3 = { m: await btn(p), on: await p.evaluate(() => [...document.querySelectorAll('.rbtn.on')].map(e => e.textContent)), state: await p.evaluate(() => window.__GB.state) };
  await tap('[data-act="resume"]'); await p.waitForTimeout(150);
  out.resumed = await p.evaluate(() => ({ state: window.__GB.state, rate: window.__GB.rate }));
  // 暂停期间时间不应流逝
  await tap('#btnPause'); await p.waitForTimeout(100);
  const tp0 = await p.evaluate(() => window.__GB.t); await p.waitForTimeout(600);
  const tp1 = await p.evaluate(() => window.__GB.t);
  out.pauseFrozen = +(tp1 - tp0).toFixed(3);
  await tap('[data-act="resume"]'); await p.waitForTimeout(100);

  // 布局：速率按钮在暂停按钮左侧且不重叠；竖屏 HUD 行不与两按钮相交
  out.overlap = await p.evaluate(() => {
    const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const S = R('#btnSpeed'), P = R('#btnPause'), chips = [...document.querySelectorAll('#hRight .chip')].filter(e => getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
    const hit = (a, c) => a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
    return { speedPauseHit: hit(S, P), chipHit: chips.some(c => hit(c, S) || hit(c, P)), scrollW: document.documentElement.scrollWidth, iw: innerWidth };
  });

  // 每局重置为 ×1：把自己送掉两次（自动复活一次）→ 结算 → 再来一局
  await p.evaluate(() => window.__GB.autopilot(1));
  for (let i = 0; i < 40; i++) {
    await p.evaluate(() => { const g = window.__GB; for (let k = 0; k < 25; k++) g.dbg.spawn('grunt', g.player.x + (Math.random() - .5) * 20, g.player.y + (Math.random() - .5) * 20); g.player.inv = 0; });
    await p.waitForTimeout(120);
    const st = await p.evaluate(() => window.__GB.state);
    if (st === 'result') break;
  }
  out.dead = await p.evaluate(() => ({ state: window.__GB.state, rate: window.__GB.rate }));
  if (out.dead.state === 'result') {
    await p.locator('[data-act="again"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
    await tap('[data-act="again"]'); await p.waitForTimeout(300);
    out.afterAgain = { m: await btn(p), state: await p.evaluate(() => window.__GB.state) };
  }
  await ctx.close();

  /* ---------- 桌面横屏 ---------- */
  const ctx2 = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const d = await ctx2.newPage();
  d.on('pageerror', e => out.errs.push('desk-pageerror:' + e.message));
  await d.goto(URL); await d.waitForTimeout(400);
  await d.click('[data-act="start"]'); await d.waitForTimeout(300);
  out.desk1 = await btn(d);
  await d.keyboard.press('KeyF'); await d.waitForTimeout(120); out.deskF1 = await btn(d);
  await d.keyboard.press('KeyF'); await d.waitForTimeout(120); out.deskF2 = await btn(d);
  out.deskRatio3 = await measure(d, 1200);
  await d.keyboard.press('KeyF'); await d.waitForTimeout(120); out.deskF3 = await btn(d);
  out.deskHit = await d.evaluate(() => {
    const R = s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const S = R('#btnSpeed'), P = R('#btnPause');
    const chips = [...document.querySelectorAll('#hRight .chip')].filter(e => getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
    const hit = (a, c) => a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
    return { chipsRight: Math.max(...chips.map(c => Math.round(c.r))), speedLeft: Math.round(S.l), chipHit: chips.some(c => hit(c, S) || hit(c, P)), nChips: chips.length };
  });
  await d.screenshot({ path: path.join(ART, 'speed-desktop.png') });
  await ctx2.close();

  console.log(JSON.stringify(out, null, 1));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.stack); process.exit(1); });
