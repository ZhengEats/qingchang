// 竖屏真机触摸模拟：CDP 触摸拖动走位、点按开始、点按升级卡、点按暂停/继续
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const tapEl = async (sel) => {
    const bx = await p.locator(sel).first().boundingBox();
    await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2);
    return bx;
  };
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=1');
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'm2-start.png') });
  const geo = await p.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio }));
  await tapEl('[data-act="start"]');
  await p.waitForTimeout(500);
  const p0 = await p.evaluate(() => ({ x: Math.round(window.__GB.player.x), y: Math.round(window.__GB.player.y), st: window.__GB.state }));
  // 按住左下方向拖动 1.2s（向左上走）
  await touch('touchStart', 200, 520);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', 200 - i * 6, 520 - i * 5); await p.waitForTimeout(60); }
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(__dirname, 'm2-play.png') });
  await touch('touchEnd');
  await p.waitForTimeout(150);
  const p1 = await p.evaluate(() => ({ x: Math.round(window.__GB.player.x), y: Math.round(window.__GB.player.y) }));
  // 等升级 → 触摸点卡
  let up = null, cards = 0;
  for (let k = 0; k < 3; k++) {
    let st = '';
    for (let i = 0; i < 120; i++) { await p.waitForTimeout(150); st = await p.evaluate(() => window.__GB.state); if (st === 'upgrade' || st === 'result' || st === 'revive') break; }
    if (st !== 'upgrade') break;
    if (cards === 0) await p.screenshot({ path: path.join(__dirname, 'm2-upgrade.png') });
    const before = await p.evaluate(() => window.__GB.T.upgradeTimes.length);
    await tapEl('[data-act="card"]');
    await p.waitForTimeout(250);
    const after = await p.evaluate(() => ({ n: window.__GB.T.upgradeTimes.length, st: window.__GB.state }));
    if (after.n === before + 1) cards++;
    up = after;
    if (cards >= 1) break;
  }
  // 暂停 / 继续
  await tapEl('#btnPause'); await p.waitForTimeout(200);
  const paused = await p.evaluate(() => window.__GB.state);
  await p.screenshot({ path: path.join(__dirname, 'm2-pause.png') });
  await tapEl('[data-act="resume"]'); await p.waitForTimeout(200);
  const resumed = await p.evaluate(() => window.__GB.state);
  // 布局指标
  const ui = await p.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    return { scrollW: document.documentElement.scrollWidth, iw: innerWidth, pause: r('#btnPause'), skills: r('#hSkills'), hudBottom: r('#hudBottom'), top: r('#hudTop'), canvas: [document.getElementById('cv').width, document.getElementById('cv').height] };
  });
  console.log(JSON.stringify({ errs, geo, p0, p1, moved: Math.round(Math.hypot(p1.x - p0.x, p1.y - p0.y)), cards, up, paused, resumed, ui }));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
