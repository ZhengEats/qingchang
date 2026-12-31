const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=1&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  const out = await p.evaluate(() => {
    const D = window.__GB.dbg, R = [];
    const step = (label, setup, check) => {
      D.clear(); setup && setup();
      // 让 tick 跑一点：直接调用状态函数
      const before = JSON.parse(JSON.stringify(window.__GB.T.reactions));
      D[check[0]](0, check[1]);
      const after = JSON.parse(JSON.stringify(window.__GB.T.reactions));
      R.push({ label, before, after, stats: D.st() });
    };
    // 1 融化：火 -> 冰
    D.clear(); D.spawn('grunt', 500, 500); D.burn(0, 1); D.chill(0, 2);
    R.push({ label: '火+冰→融化', react: JSON.parse(JSON.stringify(window.__GB.T.reactions)) });
    // 2 超载：火+雷
    D.clear(); D.spawn('grunt', 500, 500); D.burn(0, 1); D.shock(0, 2.6);
    R.push({ label: '火+雷→超载', react: JSON.parse(JSON.stringify(window.__GB.T.reactions)) });
    // 3 超导：冰+雷
    D.clear(); D.spawn('grunt', 500, 500); D.chill(0, 1); D.shock(0, 2.6);
    R.push({ label: '冰+雷→超导', react: JSON.parse(JSON.stringify(window.__GB.T.reactions)) });
    // 4 未反应：单独冰
    D.clear(); D.spawn('grunt', 500, 500); D.chill(0, 1); D.chill(0, 1);
    R.push({ label: '单冰叠两层冻结', react: JSON.parse(JSON.stringify(window.__GB.T.reactions)), frozen: D.enemies()[0].freezeT });
    // 5 进化：绝对零度 冻结击杀连锁
    D.clear(); window.__GB.grant('skill', 'frost', 1); window.__GB.grant('sup', 'frost', 4); window.__GB.grant('rune', 'breakice', 1); window.__GB.grant('evo', 'frost', 1);
    for (let i = 0; i < 5; i++) D.spawn('grunt', 500 + i * 20, 500);
    D.chill(0, 2); D.chill(1, 2); D.hit(0, 999);
    R.push({ label: '绝对零度碎冰', enemiesAlive: D.enemies().filter(e => !e.dead).length, chilledNeighbors: D.enemies().slice(1).map(e => ({ chill: e.chill, hp: e.hp })) });
    // 6 天陨：充能满召陨星
    D.clear(); window.__GB.grant('skill', 'meteor', 1); window.__GB.grant('sup', 'meteor', 4); window.__GB.grant('rune', 'core', 1); window.__GB.grant('evo', 'meteor', 1);
    for (let i = 0; i < 6; i++) D.spawn('grunt', 600 + i * 15, 500);
    const e0 = window.__GB.energy;
    D.hit(0, 5);
    R.push({ label: '充能积累', energy: window.__GB.energy, warnings: D.st().meteorWarns, T: window.__GB.T.coreMeteor });
    // 7 直接压满能量看天陨触发
    window.__GB.dbg.enemies().forEach(e => { e.hp = 99999; });
    for (let k = 0; k < 120; k++) { D.spawn('grunt', 300 + (k % 20) * 30, 300 + Math.floor(k / 20) * 40); D.hit(D.enemies().length - 1 - 0, 5); }
    R.push({ label: '能量/天陨', energy: Math.round(window.__GB.energy), coreMeteor: window.__GB.T.coreMeteor, warnings: D.st().meteorWarns });
    return { R, errs: [] };
  });
  console.log(JSON.stringify({ errs, out: out.R }, null, 1));
  await b.close();
})();
