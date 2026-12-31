// 主武器加强 A/B：node mainbuff.js <html相对dev的路径> <标签> [speed] [maxt]
// 策略：autopilot(1) + AP_PRIO 把「追猎弩」置顶（副本里改过），模拟主武器优先的玩家；god=1 只比输出与成长
const { chromium } = require('playwright-core');
const path = require('path');
const FILE = process.argv[2] || 'artifacts/main_new.html';
const TAG = process.argv[3] || 'new';
const SPEED = parseFloat(process.argv[4] || '4');
const MAXT = parseFloat(process.argv[5] || '240');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file:///' + path.resolve(__dirname, FILE).replace(/\\/g, '/') + '?speed=' + SPEED + '&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  await p.evaluate(() => { window.__GB.autopilot(1); });
  const snaps = [], marks = [30, 60, 120, 240];
  let mi = 0; const t0 = Date.now();
  while (Date.now() - t0 < MAXT / SPEED * 1000 + 20000) {
    await p.waitForTimeout(500);
    const st = await p.evaluate(() => ({ s: window.__GB.state, t: window.__GB.t, kills: window.__GB.kills, main: window.__GB.build.main, sk: window.__GB.build.sk, evo: window.__GB.build.evo, xp: window.__GB.xp, up: window.__GB.T.upgradeTimes.length, boss: window.__GB.dbg.boss() }));
    while (mi < marks.length && (st.t >= marks[mi] || st.s === 'result')) { snaps.push(Object.assign({ mark: marks[mi] }, st)); mi++; }
    if (st.s === 'result' || st.t >= MAXT) break;
  }
  const out = await p.evaluate(() => ({ T: JSON.parse(JSON.stringify(window.__GB.T)), s: window.__GB.state, t: Math.round(window.__GB.t), stage: window.__GB.stage, kills: window.__GB.kills, hp: Math.round(window.__GB.hp), build: window.__GB.build, stats: { atk: +window.__GB.stats.atk.toFixed(2), mainDmg: window.__GB.stats.mainDmg, mainN: window.__GB.stats.mainN, mainPierce: window.__GB.stats.mainPierce, mainEx: window.__GB.stats.mainEx, cdMul: +window.__GB.stats.cdMul.toFixed(3) } }));
  console.log(JSON.stringify({ TAG, FILE, errs, snaps: snaps.map(s => ({ at: Math.round(s.t), state: s.s, kills: s.kills, main: s.main, up: s.up, boss: s.boss ? { hp: Math.round(s.boss.hp), state: s.boss.state } : null })), end: { t: out.t, state: out.s, stage: out.stage, kills: out.kills, main: out.build.main, sk: out.build.sk, evo: out.build.evo, stats: out.stats, bossKillT: out.T.bossKillT, bossFightT: out.T.bossFightT, bigClears: out.T.bigClears.length, peak: out.T.peakEnemies } }));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
