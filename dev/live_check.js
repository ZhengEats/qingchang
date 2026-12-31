// 线上真机模拟：以 390×844 触屏手机打开公网 HTTPS 地址，验证加载、证书、图标/manifest、点击开始、触摸摇杆、升级点卡
// 用法：node live_check.js [url]
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const URL = process.argv[2] || 'https://wenpingan.online:37821/qingchang/';
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; const res = {};
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  p.on('response', r => { const u = r.url(); if (/index\.html\/?$|qingchang\/$|manifest|icon-/.test(u)) res[u.replace(/\?.*$/, '')] = r.status(); });
  const t0 = Date.now();
  const resp = await p.goto(URL, { waitUntil: 'load', timeout: 30000 });
  const loadMs = Date.now() - t0;
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await p.waitForTimeout(600);
  const head = await p.evaluate(() => ({
    title: document.title, proto: location.protocol, secure: isSecureContext,
    manifest: (document.querySelector('link[rel="manifest"]') || {}).href || null,
    appleIcon: (document.querySelector('link[rel="apple-touch-icon"]') || {}).href || null,
    geo: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
    state: window.__GB ? window.__GB.state : 'no __GB',
  }));
  await p.screenshot({ path: path.join(__dirname, 'artifacts/live-start.png') });
  // 点开始
  const sb = await p.locator('[data-act="start"]').first().boundingBox();
  await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.waitForTimeout(500);
  const s1 = await p.evaluate(() => ({ st: window.__GB.state, t: Math.round(window.__GB.t), px: Math.round(window.__GB.player.x), py: Math.round(window.__GB.player.y) }));
  // 触摸拖动走位
  await touch('touchStart', 195, 560);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', 195 - i * 8, 560 - i * 6); await p.waitForTimeout(70); }
  await p.waitForTimeout(900);
  await touch('touchEnd');
  const s2 = await p.evaluate(() => ({ st: window.__GB.state, t: Math.round(window.__GB.t), px: Math.round(window.__GB.player.x), py: Math.round(window.__GB.player.y), kills: window.__GB.kills }));
  // 等第一次升级 → 触摸点卡
  let cards = 0, firstUpT = null;
  for (let k = 0; k < 3; k++) {
    let st = '';
    for (let i = 0; i < 160; i++) {
      await p.waitForTimeout(150);
      st = await p.evaluate(() => window.__GB.state);
      if (st === 'upgrade' || st === 'result' || st === 'revive') break;
    }
    if (st !== 'upgrade') break;
    if (k === 0) { firstUpT = await p.evaluate(() => +window.__GB.t.toFixed(1)); await p.screenshot({ path: path.join(__dirname, 'artifacts/live-upgrade.png') }); }
    const bx = await p.locator('[data-act="card"]').first().boundingBox();
    await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2);
    await p.waitForTimeout(260);
    const after = await p.evaluate(() => ({ st: window.__GB.state, n: window.__GB.T.upgradeTimes.length }));
    if (after.st === 'play' || after.st === 'upgrade') cards++;
    if (after.st === 'play') break;
  }
  // 让它自己跑 12 秒，抓一张战斗画面（假设还在 play）
  await p.waitForTimeout(12000);
  const s3 = await p.evaluate(() => ({
    st: window.__GB.state, t: +window.__GB.t.toFixed(1), kills: window.__GB.kills, hp: Math.round(window.__GB.hp),
    build: window.__GB.build, peak: window.__GB.T.peakEnemies, upN: window.__GB.T.upgradeTimes.length,
  }));
  await p.screenshot({ path: path.join(__dirname, 'artifacts/live-play.png') });
  console.log(JSON.stringify({ URL, httpStatus: resp && resp.status(), loadMs, head, s1, s2, moved: Math.round(Math.hypot(s2.px - s1.px, s2.py - s1.py)), firstUpT, cards, s3, res, errs }, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
