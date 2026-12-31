const { chromium } = require('playwright-core');
const path = require('path');
const MODE = process.argv[2] || 'dps';        // dps | random
const GOD = process.argv[3] === 'god';
const SPEED = parseFloat(process.argv[4] || '2');
const MAXT = parseFloat(process.argv[5] || '280');
const BUILDS = {
  random: [], dps: [],
  orbit: [['skill','orbit',1],['sup','orbit',4],['rune','sharp',1],['skill','frost',1],['sup','frost',2]],
  bolt: [['skill','bolt',1],['sup','bolt',4],['rune','conduct',1],['skill','frost',1],['sup','frost',2],['rune','breakice',1]],
  fireice: [['skill','frost',1],['sup','frost',4],['rune','breakice',1],['skill','ember',1],['sup','ember',4],['rune','burnheart',1]],
  boom: [['skill','boom',1],['sup','boom',4],['rune','rapid',1]],
  meteor: [['skill','meteor',1],['sup','meteor',4],['rune','core',1],['rune','breakice',1]],
  all: [['skill','orbit',1],['skill','bolt',1],['skill','frost',1],['skill','ember',1],['rune','sharp',2],['rune','conduct',1],['rune','burnheart',1],['rune','core',1],['rune','gale',1],['rune','ward',2]],
};
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const PORTRAIT = process.argv[6] === 'portrait';
  const p = await b.newPage(PORTRAIT ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=' + SPEED + (GOD ? '&god=1' : ''));
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  await p.evaluate(([steps, mode]) => {
    for (const [t, id, n] of steps) window.__GB.grant(t, id, n);
    window.__GB.autopilot(mode);
    let last = performance.now(), n = 0; window.__fp = [];
    (function loop() { const now = performance.now(); n++; if (now - last >= 500) { window.__fp.push([Math.round(window.__GB.t), Math.round(n * 1000 / (now - last))]); n = 0; last = now; } requestAnimationFrame(loop); })();
  }, [BUILDS[MODE] || [], MODE === 'dps' || BUILDS[MODE] && BUILDS[MODE].length ? 1 : 2]);
  const waitMs = Math.min(280000, MAXT / SPEED * 1000 + 1500);
  const t0 = Date.now();
  while (Date.now() - t0 < waitMs) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => ({ s: window.__GB.state, t: window.__GB.t }));
    if (st.s === 'result' || st.t >= MAXT) break;
  }
  const out = await p.evaluate(() => ({ T: JSON.parse(JSON.stringify(window.__GB.T)), s: window.__GB.state, t: Math.round(window.__GB.t), stage: window.__GB.stage, kills: window.__GB.kills, hp: Math.round(window.__GB.hp), enemies: window.__GB.enemies, build: window.__GB.build, prof: window.__GB.prof, fp: window.__fp, xp: window.__GB.xp, used: window.__GB.T.upgradeTimes.length, cr: (window.__GB.dbg? window.__GB.dbg.st().zones : -1), auto: (function(){try{return window.__GB.state}catch(e){return 'x'}})() }));
  if (PORTRAIT) await p.screenshot({ path: path.join(__dirname, 'm2-result.png') });
  const fp = out.fp.slice(3); const fpMin = fp.reduce((a, c) => c[1] < a[1] ? c : a, [0, 999]); const fpAvg = Math.round(fp.reduce((a, c) => a + c[1], 0) / Math.max(1, fp.length));
  delete out.fp;
  console.log(JSON.stringify({ MODE, GOD, SPEED, MAXT, errs, out, fpMin, fpAvg }));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
