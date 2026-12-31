// v0.9.1 验收：霜环范围默认全屏（覆盖可视视口四角）、等级冻结时长重排、屏外敌人不受影响
// 运行：node dev/frost.js
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const FILE = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
const OUT = path.join(__dirname, 'artifacts', 'frost');

(async () => {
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
    const btn = await p.$('#btnStart');
    if (btn) await btn.tap(); else await p.evaluate(() => { const o = document.querySelector('[data-act="start"]'); if (o) o.click(); });
    await p.waitForTimeout(350);
    p._errs = errs;
    return p;
  }

  // A. 全屏判定：屏内贴边 / 屏外敌人 + 冰环半径
  {
    const p = await newGame();
    await p.evaluate(() => {
      __GB.grant('skill', 'frost', 1);
      __GB.dbg.clear();
      const hw = view.vw / 2, hh = view.vh / 2;
      const pl = __GB.player;
      // 屏内左右/下贴边 2 个；屏外取 4 个世界角落（距玩家约 902 > 全屏半径 ~677）
      const pts = {
        inX: [clamp(cam.x + hw - 30, 30, W - 30), clamp(cam.y, 30, H - 30)],
        inY: [clamp(cam.x, 30, W - 30), clamp(cam.y + hh - 30, 30, H - 30)],
        outC1: [30, 30],
        outC2: [W - 30, 30],
        outC3: [30, H - 30],
        outC4: [W - 30, H - 30],
      };
      for (const k of Object.keys(pts)) {
        __GB.dbg.spawn('tank', pts[k][0], pts[k][1]);
        const e = enemies[enemies.length - 1];
        e.hp = e.maxHp = 99999; e.sp = 0; e.dmg = 0;
      }
    });
    // 等霜环施放（首次 0.6s）
    let ring = null;
    for (let i = 0; i < 40 && !ring; i++) {
      await p.waitForTimeout(40);
      ring = await p.evaluate(() => {
        const r = rings.find(r => r.kind === 'frost');
        return r ? { r: Math.round(r.r), life: +r.life.toFixed(2), x: Math.round(r.x), y: Math.round(r.y) } : null;
      });
    }
    if (ring) await p.screenshot({ path: path.join(OUT, 'frost-fullscreen.png') });
    const st = await p.evaluate(() => {
      const es = __GB.dbg.enemies();
      const pl = __GB.player, hw = view.vw / 2, hh = view.vh / 2;
      const corners = [[cam.x - hw, cam.y - hh], [cam.x + hw, cam.y - hh], [cam.x - hw, cam.y + hh], [cam.x + hw, cam.y + hh]];
      const far = Math.max(...corners.map(c => Math.hypot(c[0] - pl.x, c[1] - pl.y)));
      return {
        view: { vw: Math.round(view.vw), vh: Math.round(view.vh), follow: view.follow, vx0: Math.round(cam.x - hw), vx1: Math.round(cam.x + hw), vy0: Math.round(cam.y - hh), vy1: Math.round(cam.y + hh) },
        player: { x: Math.round(pl.x), y: Math.round(pl.y) },
        far: Math.round(far),
        res: es.map(e => ({ x: Math.round(e.x), y: Math.round(e.y), vis: e.x >= cam.x - hw && e.x <= cam.x + hw && e.y >= cam.y - hh && e.y <= cam.y + hh, chill: e.chill, freezeT: +e.freezeT.toFixed(2), hp: Math.round(e.hp) })),
      };
    });
    res.fullscreen = { ring, errs: p._errs, ...st };
    await p.context().close();
  }

  // B. 各等级冻结时长：Lv1 0.8 / Lv2 1.0 / Lv3 1.2 / 进化 1.4
  {
    res.freeze = {};
    for (const [lv, exp] of [[1, 0.8], [2, 1.0], [3, 1.2], [5, 1.2]]) {
      const p = await newGame();
      const r = await p.evaluate((n) => {
        __GB.grant('skill', 'frost', 1);
        if (n > 1) __GB.grant('sup', 'frost', n - 1);
        __GB.dbg.clear();
        const pl = __GB.player;
        __GB.dbg.spawn('tank', pl.x + 60, pl.y + 40);
        const e = enemies[enemies.length - 1];
        e.hp = e.maxHp = 99999; e.sp = 0; e.dmg = 0;
        __GB.dbg.chill(enemies.length - 1, 2);
        return { lv: skLv('frost'), freezeT: +e.freezeT.toFixed(2), chill: e.chill };
      }, lv);
      res.freeze['Lv' + lv] = { ...r, expect: exp, errs: p._errs };
      await p.context().close();
    }
  }

  // C. 升级卡文案不再出现半径
  {
    const p = await newGame();
    const cards = await p.evaluate(() => {
      const out = {};
      out['新术式'] = cardView({ type: 'skill', id: 'frost' }).desc;
      for (let lv = 1; lv <= 4; lv++) {
        build.sk.frost = lv;
        out['Lv' + lv + '→' + (lv + 1)] = cardView({ type: 'sup', id: 'frost' }).desc;
      }
      return out;
    });
    res.cards = cards;
    res.cardsErrs = p._errs;
    await p.context().close();
  }

  console.log(JSON.stringify(res, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
