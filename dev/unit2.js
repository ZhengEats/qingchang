const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=1&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  const res = {};
  // A 绝对零度碎冰
  await p.evaluate(() => {
    const D = window.__GB.dbg; window.__GB.grant('skill','frost',1); window.__GB.grant('sup','frost',4); window.__GB.grant('rune','breakice',1); window.__GB.grant('evo','frost',1);
    D.clear();
    for (let i = 0; i < 8; i++) D.spawn('grunt', 500 + (i % 4) * 30, 500 + Math.floor(i / 4) * 30);
    D.chill(0, 2); D.chill(1, 2);
    D.hit(0, 9999);
  });
  await p.waitForTimeout(500);
  res.shatter = await p.evaluate(() => { const es = window.__GB.dbg.enemies(); return { alive: es.filter(e => !e.dead).length, chilled: es.filter(e => (e.chill || 0) > 0).length, frozen: es.filter(e => e.freezeT > 0).length, react: window.__GB.T.reactions }; });
  // B 充能核心 → 过载电爆
  await p.evaluate(() => {
    const D = window.__GB.dbg; D.clear(); window.__GB.grant('rune','core',1);
    for (let i = 0; i < 140; i++) D.spawn('grunt', 300 + (i % 14) * 40, 300 + Math.floor(i / 14) * 30);
    D.killAll();
  });
  await p.waitForTimeout(300);
  res.nova = await p.evaluate(() => ({ coreNova: window.__GB.T.coreNova, energy: Math.round(window.__GB.energy), zones: window.__GB.dbg.st() }));
  // C 天陨
  await p.evaluate(() => {
    const D = window.__GB.dbg; D.clear(); window.__GB.grant('skill','meteor',1); window.__GB.grant('sup','meteor',4); window.__GB.grant('evo','meteor',1);
    for (let i = 0; i < 130; i++) D.spawn('grunt', 320 + (i % 13) * 36, 320 + Math.floor(i / 13) * 32);
    D.killAll();
  });
  await p.waitForTimeout(120);
  res.meteor = await p.evaluate(() => ({ coreMeteor: window.__GB.T.coreMeteor, warns: window.__GB.dbg.st().meteorWarns, energy: Math.round(window.__GB.energy) }));
  await p.waitForTimeout(900);
  res.meteorAfter = await p.evaluate(() => ({ alive: window.__GB.dbg.enemies().filter(e => !e.dead).length, warns: window.__GB.dbg.st().meteorWarns, zones: window.__GB.dbg.st().zones, react: window.__GB.T.reactions }));
  console.log(JSON.stringify({ errs, res }, null, 1));
  await b.close();
})();
