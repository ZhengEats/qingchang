// 第 2 关守关小 boss「二总」验收：竖屏真机模拟（触摸点开始），跑到 1:45 看登台 → 血条 / 预警 / 破防 / 时钟卡 4:00 → 击杀 → 第 3 关
// 用法：node boss.js [speed] [god|nogod] [portrait|desktop]
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs');
const SPEED = parseFloat(process.argv[2] || '5');
const GOD = (process.argv[3] || 'god') === 'god';
const PORT = (process.argv[4] || 'portrait') === 'portrait';
const ART = path.join(__dirname, 'artifacts', 'boss'); fs.mkdirSync(ART, { recursive: true });
const URL = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=' + SPEED + (GOD ? '&god=1' : '');

(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext(PORT ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto(URL); await p.waitForTimeout(400);
  if (PORT) { const sb = await p.locator('[data-act="start"]').boundingBox(); await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2); }
  else await p.click('[data-act="start"]');
  await p.waitForTimeout(300);
  // 给一套成型 build（验证 boss 机制，不是验证发育）
  await p.evaluate(() => {
    const g = window.__GB;
    [['skill', 'orbit', 5], ['rune', 'sharp', 2], ['skill', 'bolt', 5], ['skill', 'frost', 3], ['skill', 'ember', 3], ['rune', 'gale', 2], ['rune', 'ward', 3], ['main', null, 4]].forEach(([t, id, n]) => g.grant(t, id, n));
    g.autopilot(1);
  });

  const log = []; let last = '', shots = 0, sawBoss = false;
  const t0 = Date.now(); let lastBoss = null;
  while (Date.now() - t0 < 260000) {
    await p.waitForTimeout(140);
    const st = await p.evaluate(() => {
      const g = window.__GB, T = g.T, boss = g.dbg.boss();
      const bb = document.getElementById('bossBar').getBoundingClientRect();
      const chips = [...document.querySelectorAll('#hRight .chip')].filter(e => getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { b: r.bottom, r: r.right, l: r.left, t: r.top }; });
      return {
        s: g.state, t: +g.t.toFixed(2), stage: g.stage, hp: Math.round(g.hp), maxHp: g.player.maxHp, kills: g.kills, en: g.enemies, eb: g.dbg.st().energy,
        boss, spawnT: T.bossSpawnT, killT: T.bossKillT, enrT: T.bossEnrT,
        bar: { on: document.getElementById('bossBar').classList.contains('on'), enr: document.getElementById('bossBar').classList.contains('enr'), pct: document.getElementById('bossPct').textContent, w: Math.round(bb.width), top: Math.round(bb.top), bottom: Math.round(bb.bottom), left: Math.round(bb.left), right: Math.round(bb.right) },
        phase: document.getElementById('hPhase').textContent, time: document.getElementById('hTime').textContent, banner: document.getElementById('banner').classList.contains('on') ? document.getElementById('banner').textContent : '',
        chips, scrollW: document.documentElement.scrollWidth, iw: innerWidth,
      };
    });
    const key = (st.boss ? st.boss.state : (st.killT ? 'dead' : 'none'));
    if (key !== last) { log.push({ t: st.t, ev: key, hpPct: st.boss ? Math.round(st.boss.hp / st.boss.maxHp * 100) : (st.killT ? 0 : null), stage: st.stage, time: st.time, phase: st.phase }); last = key; }
    if (st.boss || st.spawnT) {
      if (!sawBoss) { sawBoss = true; log.push({ ev: 'SPAWN_SEEN', t: st.t, spawnT: st.spawnT, stage: st.stage, phase: st.phase, bar: st.bar, banner: st.banner, chips: st.chips.length, chipBottom: Math.max(...st.chips.map(c => c.b)), scrollW: st.scrollW, iw: st.iw }); }
      if (st.boss && st.boss.state === 'tch' && shots === 0) { await p.screenshot({ path: path.join(ART, 'boss-charge.png') }); shots = 1; }
      if (st.boss && st.boss.state === 'tvo' && shots === 1) { await p.screenshot({ path: path.join(ART, 'boss-volley.png') }); shots = 2; }
      if (st.boss && st.boss.enr && shots === 2) { await p.screenshot({ path: path.join(ART, 'boss-enraged.png') }); shots = 3; }
      if (st.boss && st.bar.enr && shots === 2) { await p.screenshot({ path: path.join(ART, 'boss-enraged.png') }); shots = 3; }
      lastBoss = { t: st.t, hp: st.boss ? Math.round(st.boss.hp) : null, bar: st.bar, eb: st.eb, en: st.en };
    }
    if (st.spawnT && !st.killT && st.t >= 239.5 && st.t <= 240 && shots < 4 && st.boss && st.boss.state === 'idle') { await p.screenshot({ path: path.join(ART, 'boss-fight.png') }); shots = 4; }
    if (st.killT && st.killT > 0 && shots < 5) { await p.screenshot({ path: path.join(ART, 'boss-after-kill.png') }); shots = 5; log.push({ ev: 'KILLED', t: st.t, killT: st.killT, spawnT: st.spawnT, dur: +(st.killT - st.spawnT).toFixed(1), enrT: st.enrT, stage: st.stage, hp: st.hp, maxHp: st.maxHp, banner: st.banner, time: st.time }); }
    if (st.killT && st.t > st.killT + 2.5) break;
    if (st.s === 'result') break;
  }
  const fin = await p.evaluate(() => ({ s: window.__GB.state, t: +window.__GB.t.toFixed(2), stage: window.__GB.stage, hp: Math.round(window.__GB.hp), kills: window.__GB.kills, T: JSON.parse(JSON.stringify(window.__GB.T)), build: window.__GB.build, prof: window.__GB.prof }));
  if (PORT) await p.screenshot({ path: path.join(ART, 'boss-end.png') });
  console.log(JSON.stringify({ SPEED, GOD, PORT, errs, log, lastBoss, fin }, null, 1));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.stack); process.exit(1); });
