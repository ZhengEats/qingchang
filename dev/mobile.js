const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=2');
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'm-start.png') });
  await p.click('[data-act="start"]');
  await p.waitForTimeout(1500);
  // 模拟按住拖动走位（虚拟摇杆）
  await p.mouse.move(195, 500); await p.mouse.down(); await p.mouse.move(240, 470, { steps: 4 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(__dirname, 'm-play.png') });
  await p.mouse.up();
  // 等到升级弹窗
  let gotCard = false;
  for (let i = 0; i < 90; i++) {
    await p.waitForTimeout(200);
    const st = await p.evaluate(() => window.__GB.state);
    if (st === 'upgrade') { gotCard = true; break; }
    if (st === 'result' || st === 'revive') break;
  }
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(__dirname, 'm-upgrade.png') });
  const info = await p.evaluate(() => ({ st: window.__GB.state, t: window.__GB.t, kills: window.__GB.kills, hp: window.__GB.hp, sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  console.log(JSON.stringify({ errs, gotCard, info }));
  await b.close();
})();
