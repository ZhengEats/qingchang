// v0.9 验收：主武器 Lv9 激光化 + 环绕刃 Lv5 击碎敌方弹幕
// 运行：node dev/v09.js
const { chromium } = require('playwright-core');
const path = require('path');

const FILE = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
const OUT = path.join(__dirname, 'artifacts', 'v09');

(async () => {
  const fs = require('fs');
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const res = {};

  async function newGame() {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(FILE, { waitUntil: 'load' });
    await p.waitForTimeout(350);
    // 触屏点开始
    const btn = await p.$('#btnStart');
    if (btn) await btn.tap(); else await p.evaluate(() => { const o = document.querySelector('[data-act="start"]'); if (o) o.click(); });
    await p.waitForTimeout(350);
    p._errs = errs;
    return p;
  }

  // A. Lv9 激光：等级 / 无弹丸 / 直线贯穿 / DPS
  {
    const p = await newGame();
    const a = await p.evaluate(() => {
      __GB.grant('main', null, 8);                    // Lv1 → Lv9
      __GB.dbg.clear();
      const pl = __GB.player;
      __GB.dbg.spawn('tank', pl.x + 130, pl.y);
      __GB.dbg.spawn('tank', pl.x + 230, pl.y + 6);
      __GB.dbg.spawn('tank', pl.x + 330, pl.y - 6);
      for (const e of __GB.dbg.enemies()) { e.sp = 0; e.dmg = 0; e.r = Math.max(e.r, 22); }
      return { main: __GB.build.main, laser: __GB.stats.mainLaser, atk: __GB.stats.atk, cdMul: __GB.stats.cdMul, bullets: __GB.bullets };
    });
    await p.waitForTimeout(180);
    const mid = await p.evaluate(() => ({
      bullets: __GB.bullets,
      laserOn: (() => { try { return laserOn; } catch (e) { return 'n/a'; } })(),
      hp: __GB.dbg.enemies().map(e => Math.round(e.hp)),
    }));
    await p.screenshot({ path: path.join(OUT, 'laser-line.png') });

    // DPS 实测：单个高血量目标，1.2s 游戏时间内的掉血
    const dps = await p.evaluate(async () => {
      __GB.dbg.clear();
      const pl = __GB.player;
      __GB.dbg.spawn('tank', pl.x + 260, pl.y);
      const e = __GB.dbg.enemies()[0];
      e.hp = 1e9; e.maxHp = 1e9; e.sp = 0; e.dmg = 0; e.atk = 9; e.r = 22;
      await new Promise(r => setTimeout(r, 100));
      const t0 = __GB.t, h0 = e.hp;
      await new Promise(r => setTimeout(r, 1200));
      const dt = __GB.t - t0, dhp = h0 - e.hp;
      return { dt: +dt.toFixed(2), dpsAtk: +(dhp / dt / __GB.stats.atk).toFixed(2), expect: +(26 / __GB.stats.cdMul).toFixed(2), laser: __GB.stats.mainLaser };
    });
    res.laser = { a, mid, dps, errs: p._errs };
    await p.context().close();
  }

  // B. Lv5 环绕刃击碎弹幕；Lv4 不击碎（对照）
  async function orbitTest(level) {
    const p = await newGame();
    const r = await p.evaluate(async (lv) => {
      __GB.grant('skill', 'orbit');
      if (lv >= 2) __GB.grant('sup', 'orbit', lv - 1);
      __GB.dbg.clear();
      ebullets.length = 0;
      const pl = __GB.player, R = lv >= 4 ? 86 : 76, n = [0, 2, 3, 4, 5, 6][lv];
      await new Promise(res => setTimeout(res, 60));
      // 在每把刃的当前角度放一颗静止敌弹
      for (let i = 0; i < n; i++) {
        const a = (sk.orbitA || 0) + i / n * Math.PI * 2;
        ebullets.push({ x: pl.x + Math.cos(a) * R, y: pl.y + Math.sin(a) * R, vx: 0, vy: 0, r: 6, life: 9, dmg: 1 });
      }
      const start = { ebullets: ebullets.length, level: __GB.build.sk.orbit, shatter: __GB.T.shatter };
      await new Promise(res => setTimeout(res, 500));
      const end = { ebullets: ebullets.length, shatter: __GB.T.shatter };
      return { start, end };
    }, level);
    res['orbitLv' + level] = { r, errs: p._errs };
    return p;
  }
  {
    const p5 = await orbitTest(5);
    // 再测一次 BOSS 弹幕（kind:'boss'）也能击碎 + 截图
    const bossBullet = await p5.evaluate(async () => {
      ebullets.length = 0; const pl = __GB.player, R = 86, a = (sk.orbitA || 0);
      ebullets.push({ x: pl.x + Math.cos(a) * R, y: pl.y + Math.sin(a) * R, vx: 0, vy: 0, r: 7, life: 9, dmg: 1, kind: 'boss' });
      await new Promise(res => setTimeout(res, 300));
      return { left: ebullets.length, shatter: __GB.T.shatter };
    });
    res.orbitLv5_boss = bossBullet;
    await p5.screenshot({ path: path.join(OUT, 'orbit-lv5.png') });
    await p5.context().close();
    const p4 = await orbitTest(4);
    await p4.context().close();
  }

  console.log(JSON.stringify(res, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
