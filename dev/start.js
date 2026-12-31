// v0.10.1 验收：开始页改版（先榜单 → 再 logo/名称 → 按钮），规则独立成页
// 用法：node start.js
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
const OUT = path.resolve(__dirname, 'artifacts', 'start');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console:' + m.text()); });
  await p.goto(FILE, { waitUntil: 'load' });
  await p.waitForTimeout(350);
  const R = {};

  // 1) 开始页顺序：排行榜在标题之前，规则列表不在开始页
  R.layout = await p.evaluate(() => {
    const panel = document.querySelector('#overlay .panel');
    const kids = [...panel.children].map(el => el.id || el.className.split(' ')[0] || el.tagName);
    const lb = document.getElementById('lbBlock').getBoundingClientRect();
    const h1 = panel.querySelector('h1').getBoundingClientRect();
    const btn = panel.querySelector('[data-act="start"]').getBoundingClientRect();
    return {
      children: kids,
      lbFirst: panel.firstElementChild.id === 'lbBlock',
      lbAboveH1: lb.top < h1.top, h1AboveStart: h1.top < btn.top,
      tipsInStart: document.querySelectorAll('#overlay .tips').length,
      hasRulesBtn: !!panel.querySelector('[data-act="rules"]'),
      rulesBtnText: (panel.querySelector('[data-act="rules"]') || {}).textContent || '',
      startVisibleInFirstScreen: btn.top + btn.height <= innerHeight,
      lbBottom: Math.round(lb.bottom), startBottom: Math.round(btn.bottom), innerH: innerHeight,
    };
  });
  await p.screenshot({ path: path.join(OUT, 'start-empty.png') });

  // 2) 点「游戏规则」→ 独立规则页（10 条规则 + 返回按钮，无榜单）
  await p.click('[data-act="rules"]');
  await p.waitForTimeout(200);
  R.rules = await p.evaluate(() => ({
    state: S.state,
    tips: document.querySelectorAll('#overlay .tips li').length,
    tipTitles: [...document.querySelectorAll('#overlay .tips b')].map(x => x.textContent),
    hasBoard: !!document.getElementById('lbBlock'),
    hasStartBtn: !!document.querySelector('[data-act="start"]'),
    backText: (document.querySelector('[data-act="back"]') || {}).textContent || '',
    h2: (document.querySelector('#overlay h2') || {}).textContent || '',
    scrollH: document.querySelector('#overlay .panel').getBoundingClientRect().height,
  }));
  await p.screenshot({ path: path.join(OUT, 'rules.png') });

  // 3) 返回按钮
  await p.click('[data-act="back"]'); await p.waitForTimeout(150);
  R.backBtn = await p.evaluate(() => ({ state: S.state, onStart: !!document.querySelector('[data-act="start"]') }));

  // 4) 规则页按空格 / 回车 / Esc 只返回开始页，不会开一局
  const keys = {};
  for (const k of ['Space', 'Enter', 'Escape']) {
    await p.click('[data-act="rules"]'); await p.waitForTimeout(120);
    await p.keyboard.press(k); await p.waitForTimeout(150);
    keys[k] = await p.evaluate(() => ({ state: S.state, onStart: !!document.querySelector('[data-act="start"]'), boardBack: !!document.querySelector('#lbBlock .lbRow, #lbBlock .lbEmpty') }));
  }
  R.keys = keys;

  // 5) 写入 3 条种子成绩，刷新后开始页首屏直接看到榜单
  await p.evaluate(() => {
    localStorage.setItem('qingchang.board.v1', JSON.stringify([
      { n: '阿伟', t: 128.4, k: 412, st: 2, d: Date.now() - 3000 },
      { n: '小陈', t: 96.2, k: 301, st: 1, d: Date.now() - 2000 },
      { n: '老周', t: 74.8, k: 255, st: 1, d: Date.now() - 1000 },
    ]));
  });
  await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(350);
  R.seeded = await p.evaluate(() => ({
    rows: [...document.querySelectorAll('#lbBlock .lbRow')].map(r => r.querySelector('.rk').textContent + ' ' + r.querySelector('.nm').textContent + ' ' + r.querySelector('.tm').textContent),
    lbBottom: Math.round(document.getElementById('lbBlock').getBoundingClientRect().bottom),
    h1Bottom: Math.round(document.querySelector('#overlay h1').getBoundingClientRect().bottom),
    startBottom: Math.round(document.querySelector('[data-act="start"]').getBoundingClientRect().bottom),
    innerH: innerHeight,
    docScroll: document.getElementById('overlay').scrollHeight,
  }));
  await p.screenshot({ path: path.join(OUT, 'start-board.png') });

  // 6) 开始页按回车正常开局；暂停/结算状态不受影响
  await p.keyboard.press('Enter');
  await p.waitForTimeout(250);
  R.enterStart = await p.evaluate(() => ({ state: S.state, overlayOn: document.getElementById('overlay').classList.contains('on') }));
  await p.keyboard.press('KeyP');
  await p.waitForTimeout(150);
  R.pause = await p.evaluate(() => ({ state: S.state, kicker: (document.querySelector('#overlay .kicker') || {}).textContent || '' }));

  R.errs = errs;
  console.log(JSON.stringify(R, null, 1));
  await b.close();
})();
