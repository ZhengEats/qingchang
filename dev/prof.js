const { chromium } = require('playwright-core');
const path = require('path');
const SPEED = process.argv[2] || '2';
const SPEC = process.argv[3] || 'all';
const MAXT = parseFloat(process.argv[4] || '110');
const BUILDS = {
  all: [['skill','orbit',1],['skill','bolt',1],['skill','frost',1],['skill','ember',1],['skill','boom',1],['skill','meteor',1],['sup','bolt',4],['sup','ember',4],['rune','sharp',2],['rune','conduct',1],['rune','burnheart',1],['rune','core',1],['rune','rapid',1],['rune','gale',1],['rune','ward',2]],
  fireice: [['skill','frost',1],['sup','frost',4],['rune','breakice',1],['skill','ember',1],['sup','ember',4],['rune','burnheart',1]],
  orbit: [['skill','orbit',1],['sup','orbit',4],['rune','sharp',1]],
};
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=' + SPEED + '&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  await p.evaluate((steps) => { for (const [t, id, n] of steps) window.__GB.grant(t, id, n); }, BUILDS[SPEC]);
  await p.evaluate(() => { let last = performance.now(), n = 0; window.__fp = []; (function loop() { const now = performance.now(); n++; if (now - last >= 500) { window.__fp.push(Math.round(n * 1000 / (now - last))); n = 0; last = now; } requestAnimationFrame(loop); })(); });
  const held = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  const setKeys = async (w) => { for (const k of Object.keys(held)) { if (w[k] && !held[k]) { await p.keyboard.down(k); held[k] = true; } else if (!w[k] && held[k]) { await p.keyboard.up(k); held[k] = false; } } };
  const samples = []; let lastT = 0; let frames0 = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    const st = await p.evaluate(() => ({ s: window.__GB.state, t: window.__GB.t, pr: window.__GB.prof, n: window.__GB.enemies, z: window.__GB.dbg.st() }));
    if (st.t > MAXT) break;
    if (st.s === 'result') break;
    if (st.s === 'upgrade') { await setKeys({}); const bx = await p.locator('.card').first().boundingBox(); if (bx) await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(50); continue; }
    if (st.s === 'revive') { await p.click('[data-act="revive"]'); continue; }
    await p.evaluate(() => window.__GB.auto());
    if (st.t - lastT >= 10) { lastT = st.t; samples.push({ t: Math.round(st.t), up: +st.pr.up.toFixed(1), draw: +st.pr.draw.toFixed(1), n: st.n, z: st.z, bolts: st.z.bolts, sparks: st.z.sparks, warn: st.z.meteorWarns }); }
    await p.waitForTimeout(40);
  }
  const fp = await p.evaluate(() => window.__fp);
  console.log(JSON.stringify({ SPEED, SPEC, errs, fpMin: Math.min.apply(null, fp), fpAvg: Math.round(fp.reduce((a, c) => a + c, 0) / Math.max(1, fp.length)), samples: samples.slice(0, 8) }, null, 0));
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
