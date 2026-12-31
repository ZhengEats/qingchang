const { chromium } = require('playwright-core');
const path = require('path');
const PRIO = ['锋刃', '爆裂', '连锁', '双发', '速射', '穿甲', '长弓'];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=2&god=1');
  await p.waitForTimeout(400);
  await p.click('[data-act="start"]');
  await p.evaluate(() => {
    let last = performance.now(), n = 0; window.__fps = [];
    (function loop() { const now = performance.now(); n++; if (now - last >= 500) { window.__fps.push([Math.round(window.__GB.t), Math.round(n * 1000 / (now - last))]); n = 0; last = now; } requestAnimationFrame(loop); })();
  });
  const held = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  const setKeys = async (w) => { for (const k of Object.keys(held)) { if (w[k] && !held[k]) { await p.keyboard.down(k); held[k] = true; } else if (!w[k] && held[k]) { await p.keyboard.up(k); held[k] = false; } } };
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    const st = await p.evaluate(() => ({ s: window.__GB.state, t: window.__GB.t, n: window.__GB.enemies }));
    if (st.t > 264) break;
    if (st.s === 'upgrade') {
      await setKeys({});
      const names = await p.$$eval('.card .nm', els => els.map(e => e.textContent));
      let pick = 0, best = 99; names.forEach((nm, i) => { const k = PRIO.indexOf(nm); if (k >= 0 && k < best) { best = k; pick = i; } });
      const box = await p.locator('.card').nth(pick).boundingBox();
      if (box) await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await p.waitForTimeout(60); continue;
    }
    const dir = await p.evaluate(() => window.__GB.steer());
    await setKeys({ KeyD: dir.x > 0.38, KeyA: dir.x < -0.38, KeyS: dir.y > 0.38, KeyW: dir.y < -0.38 });
    await p.waitForTimeout(60);
  }
  await setKeys({});
  const fps = await p.evaluate(() => window.__fps);
  const fin = await p.evaluate(() => ({ t: window.__GB.t, stage: window.__GB.stage, mods: window.__GB.mods }));
  const surge = fps.filter(f => f[0] >= 240 && f[0] <= 278);
  const worst = fps.reduce((a, c) => c[1] < a[1] ? c : a, [0, 999]);
  const low = fps.filter(f => f[1] < 55).map(f => f[0] + 's:' + f[1]);
  console.log(JSON.stringify({ errs, fin, worst, low, surge, nFrames: fps.length }));
  await b.close();
})();
