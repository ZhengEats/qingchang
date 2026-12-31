const { chromium } = require('playwright-core');
const path = require('path');
const MODE = process.argv[2] || 'random';
const GOD = process.argv[3] === 'god';
const TAG = (MODE === 'dps' ? 'dps' : 'rnd') + (GOD ? '-god' : '');
const PRIO = ['剑轮', '雷暴', '绝对零度', '炼狱', '千刃', '天陨', '陨星', '落雷', '环绕刃', '回旋刃', '烬火', '霜环', '追猎弩', '引雷', '破冰', '灼心', '充能核心', '锋刃', '速射', '磁暴', '壁垒', '疾风'];

(async () => {
  const exec = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ executablePath: exec, headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });

  const url = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/') + '?speed=6' + (GOD ? '&god=1' : '');
  await page.goto(url);
  await page.waitForTimeout(600);

  const nonBlank = async () => page.evaluate(() => {
    const cv = document.getElementById('cv');
    const c = cv.getContext('2d');
    const d = c.getImageData(0, 0, cv.width, cv.height).data;
    const set = new Set();
    for (let i = 0; i < d.length; i += 4 * 997) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return set.size;
  });
  const blankStart = await nonBlank();
  await page.screenshot({ path: path.join(__dirname, 'shot-start-'+TAG+'.png') });

  await page.click('[data-act="start"]');
  // 记录每 0.5s 的 rAF 帧率，用于看围杀圈峰值帧
  await page.evaluate(() => {
    let last = performance.now(), n = 0;
    window.__fpsLog = [];
    (function loop() {
      const now = performance.now(); n++;
      if (now - last >= 500) { window.__fpsLog.push([Math.round(window.__GB.t), Math.round(n * 1000 / (now - last))]); n = 0; last = now; }
      requestAnimationFrame(loop);
    })();
  });

  const t0 = Date.now();
  let cardsClicked = 0, revived = false, shot100 = false, shot245 = false, joyTested = false, joyDelta = null, lastState = '';
  let midBlank = null, surgeBlank = null;
  const held = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  const setKeys = async (want) => {
    for (const k of Object.keys(held)) {
      if (want[k] && !held[k]) { await page.keyboard.down(k); held[k] = true; }
      else if (!want[k] && held[k]) { await page.keyboard.up(k); held[k] = false; }
    }
  };

  while (Date.now() - t0 < 180000) {
    const st = await page.evaluate(() => ({ state: window.__GB.state, t: window.__GB.t, hp: window.__GB.hp, enemies: window.__GB.enemies, stage: window.__GB.stage }));
    lastState = st.state;
    if (st.state === 'result') break;
    if (GOD && st.t > 400) break;
    if (st.state === 'upgrade') {
      await setKeys({});
      const names = await page.$$eval('.card .nm', els => els.map(e => e.textContent));
      let pick = 0;
      if (MODE === 'dps') { let best = 99; names.forEach((n, i) => { const k = PRIO.findIndex(p => n.indexOf(p) >= 0); if (k >= 0 && k < best) { best = k; pick = i; } }); }
      const box = await page.locator('.card').nth(pick).boundingBox();
      if (box) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); cardsClicked++; }
      else await page.keyboard.press('Digit1');
      await page.waitForTimeout(100);
      continue;
    }
    if (st.state === 'revive') { await page.click('[data-act="revive"]'); revived = true; await page.waitForTimeout(100); continue; }
    if (st.state === 'paused') { await page.keyboard.press('KeyP'); continue; }

    // 真实键盘输入：按转向向量按住 1~2 个方向键
    const dir = await page.evaluate(() => window.__GB.steer());
    await setKeys({
      KeyD: dir.x > 0.38, KeyA: dir.x < -0.38,
      KeyS: dir.y > 0.38, KeyW: dir.y < -0.38
    });

    if (!joyTested && st.t > 5) {
      await setKeys({});
      const before = await page.evaluate(() => ({ x: Math.round(window.__GB.player.x), y: Math.round(window.__GB.player.y) }));
      await page.mouse.move(640, 400); await page.mouse.down(); await page.mouse.move(704, 400, { steps: 5 });
      await page.waitForTimeout(200); await page.mouse.up();
      const after = await page.evaluate(() => ({ x: Math.round(window.__GB.player.x), y: Math.round(window.__GB.player.y) }));
      joyDelta = { before, after }; joyTested = true;
    }
    if (!shot100 && st.t > 100) { await page.screenshot({ path: path.join(__dirname, 'shot-100s-'+TAG+'.png') }); midBlank = await nonBlank(); shot100 = true; }
    if (!shot245 && st.t > 252) { await page.screenshot({ path: path.join(__dirname, 'shot-surge-'+TAG+'.png') }); surgeBlank = await nonBlank(); shot245 = true; }
    await page.waitForTimeout(80);
  }

  await setKeys({});
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'shot-result-'+TAG+'.png') });
  const T = await page.evaluate(() => JSON.parse(JSON.stringify(window.__GB.T)));
  const fps = await page.evaluate(() => window.__fpsLog);
  const final = await page.evaluate(() => ({ state: window.__GB.state, t: window.__GB.t, stage: window.__GB.stage, kills: window.__GB.kills, hp: window.__GB.hp, mods: window.__GB.mods, enemies: window.__GB.enemies }));
  const minFps = fps.reduce((a, b) => (b[1] < a[1] ? b : a), [0, 999]);
  console.log(JSON.stringify({ errs, blankStart, midBlank, surgeBlank, cardsClicked, revived, joyDelta, lastState, final, T, fpsLate: fps.filter(f => f[0] > 150), minFps }, null, 1));
  await browser.close();
})().catch(e => { console.error('VERIFY FAILED', e); process.exit(1); });
