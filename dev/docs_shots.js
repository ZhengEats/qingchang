// README 截图：手机竖屏 390×844 dpr2。开局 / 反应瞬间 / 进化卡 / 围杀圈 / 清屏瞬间 / 第 2 关 / 结算 / 桌面横屏
// 用法：node docs_shots.js [stage: A|B|C]   不带参数跑全部
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const OUT = path.join(__dirname, '..', 'docs', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const FILE = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const only = (process.argv[2] || 'ABC').toUpperCase();

async function info(p) {
  return p.evaluate(() => ({ state: __GB.state, t: __GB.t, stage: __GB.stage, kills: __GB.kills, hp: Math.round(__GB.hp), rev: { ...__GB.T.reactions }, big: __GB.T.bigClears.length }));
}
async function until(p, cond, tMax, poll = 80) { // cond 是页内函数
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    if (await p.evaluate(cond)) return true;
    await p.waitForTimeout(poll);
  }
  return false;
}

/* ---------------- A：手机竖屏主流程（god 模式，只做演出抓拍） ---------------- */
async function stageA(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto(FILE + '?god=1');
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(OUT, '01-start.png') });
  // 点开始
  const sb = await p.locator('[data-act="start"]').boundingBox();
  await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.waitForTimeout(350);
  // 初始 build：主武器 2 级 + 环绕刃 + 落雷；自动驾驶负责走位与自动选卡
  await p.evaluate(() => {
    __GB.autopilot(1);
    __GB.grant('main', null, 1);
    __GB.grant('skill', 'orbit');
    __GB.grant('skill', 'bolt');
  });
  await until(p, () => __GB.t >= 20, 60);
  await p.screenshot({ path: path.join(OUT, '02-early.png') });
  console.log('02', JSON.stringify(await info(p)));

  // 补 build：霜环 Lv3 + 烬火 Lv3 + 主武器 Lv3 + 符印一套（充能核心开电爆）
  await p.evaluate(() => {
    __GB.grant('main', null, 1);
    __GB.grant('skill', 'frost'); __GB.grant('sup', 'frost', 2);
    __GB.grant('skill', 'ember'); __GB.grant('sup', 'ember', 2);
    for (const id of ['sharp', 'rapid', 'breakice', 'core', 'gale', 'ward', 'storm', 'conduct']) __GB.grant('rune', id, 1);
    __GB.grant('rune', 'burnheart', 2);
  });
  await p.waitForTimeout(500);

  // 抓「元素反应」瞬间（反应飘字寿命 0.95s）
  const r0 = await p.evaluate(() => { const r = __GB.T.reactions; return r.melt + r.overload + r.super; });
  let gotReact = false;
  for (let i = 0; i < 1200; i++) {
    const s = await p.evaluate(() => { const r = __GB.T.reactions; return { sum: r.melt + r.overload + r.super, t: __GB.t, m: r.melt, o: r.overload, s: r.super }; });
    if (s.sum > r0) {
      await p.screenshot({ path: path.join(OUT, '03-reaction.png') });
      gotReact = true; console.log('03 reaction at', s.t.toFixed(1), 'melt/overload/super', s.m, s.o, s.s);
      break;
    }
    if (s.t > 62) break;
    await p.waitForTimeout(28);
  }
  if (!gotReact) console.log('!! 03 no reaction captured, skip');
  await until(p, () => __GB.t >= 54, 150);
  await p.screenshot({ path: path.join(OUT, '04-midgame.png') });
  console.log('04', JSON.stringify(await info(p)));

  // 进化卡：把环绕刃顶到 Lv5（锋刃已持有）→ 下一次升级必出金色进化卡
  await p.evaluate(() => {
    __GB.autopilot(0);
    const cur = __GB.build.sk.orbit || 0;
    if (cur < 5) __GB.grant('sup', 'orbit', 5 - cur);
    if (!(__GB.build.rune.sharp > 0)) __GB.grant('rune', 'sharp', 1);
    __GB.grant('rune', 'rapid', 1);
  });
  await until(p, () => __GB.state === 'upgrade', 200, 50);
  await p.waitForTimeout(420);
  const hasEvo = await p.evaluate(() => !!document.querySelector('.card.evo'));
  await p.screenshot({ path: path.join(OUT, '05-evolution.png') });
  console.log('05 evo card in offer:', hasEvo);
  // 选掉这张（自动随机选），然后补齐三条进化让后面的画面更满
  await p.evaluate(() => __GB.autopilot(2)); await p.waitForTimeout(180); await p.evaluate(() => __GB.autopilot(0));
  await p.evaluate(() => {
    if (!__GB.build.evo.orbit) __GB.grant('evo', 'orbit');
    for (const [id, rune] of [['ember', 'burnheart'], ['frost', 'breakice']]) {
      const cur = __GB.build.sk[id] || 0;
      if (cur < 5) __GB.grant('sup', id, 5 - cur);
      if (!(__GB.build.rune[rune] > 0)) __GB.grant('rune', rune, 1);
      __GB.grant('evo', id);
    }
    __GB.autopilot(1);
  });
  await p.waitForTimeout(300);

  // 围杀圈（1:26 起，400 只环形齐刷）
  await until(p, () => __GB.t >= 91, 120, 50);
  await p.screenshot({ path: path.join(OUT, '06-surge.png') });
  console.log('06', JSON.stringify(await info(p)));
  // 抓第一次大判据清屏（白闪 + 慢动作，约 0.3s 窗口）
  const b0 = await p.evaluate(() => __GB.T.bigClears.length);
  let gotBig = false;
  for (let i = 0; i < 2000; i++) {
    const s = await p.evaluate(() => ({ big: __GB.T.bigClears.length, t: __GB.t, st: __GB.state }));
    if (s.big > b0) {
      await p.screenshot({ path: path.join(OUT, '07-bigclear.png') });
      gotBig = true; console.log('07 big clear at', s.t.toFixed(1)); break;
    }
    if (s.t > 122 || s.st === 'result') break;
    await p.waitForTimeout(25);
  }
  if (!gotBig) console.log('!! 07 big clear not captured');

  // 第 2 关（t=120 起，裂虫加入怪谱；抓 2:38 附近，第 2 关第一次怪潮后）
  await until(p, () => __GB.t >= 158, 220, 100);
  await p.screenshot({ path: path.join(OUT, '08-stage2.png') });
  console.log('08', JSON.stringify(await info(p)));
  console.log('A errs', JSON.stringify(errs));
  await ctx.close();
}

/* ---------------- B：非无敌真打一局到结算 ---------------- */
async function stageB(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto(FILE + '?speed=4');
  await p.waitForTimeout(500);
  const sb = await p.locator('[data-act="start"]').boundingBox();
  await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.waitForTimeout(300);
  await p.evaluate(() => { __GB.autopilot(1); });
  const t0 = Date.now();
  while (Date.now() - t0 < 150000) {
    const st = await p.evaluate(() => __GB.state);
    if (st === 'result') break;
    await p.waitForTimeout(300);
  }
  console.log('B', JSON.stringify(await info(p)));
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, '09-result.png') });
  // 整张结算面板（可能比一屏长）：用元素截图
  try {
    const panel = p.locator('#overlay .panel');
    const bb = await panel.boundingBox();
    await panel.screenshot({ path: path.join(OUT, '10-result-full.png') });
    console.log('B panel box', JSON.stringify(bb));
  } catch (e) { console.log('!! panel shot fail', e.message); }
  console.log('B errs', JSON.stringify(errs));
  await ctx.close();
}

/* ---------------- C：桌面横屏 1280×800 ---------------- */
async function stageC(b) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto(FILE + '?god=1&speed=2');
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(OUT, '11-desktop-start.png') });
  await p.click('[data-act="start"]');
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    __GB.autopilot(1);
    __GB.grant('main', null, 2);
    __GB.grant('skill', 'boom'); __GB.grant('sup', 'boom', 1);
    __GB.grant('skill', 'meteor'); __GB.grant('sup', 'meteor', 2);
    __GB.grant('skill', 'orbit'); __GB.grant('sup', 'orbit', 1);
    __GB.grant('skill', 'ember'); __GB.grant('sup', 'ember', 1);
    for (const id of ['sharp', 'rapid', 'core', 'gale', 'ward', 'storm', 'burnheart']) __GB.grant('rune', id, 1);
  });
  // 等到 1:26 之前（t≈52 压力段 / t≈78 围杀前夜 较密）各抓一张
  await until(p, () => __GB.t >= 54, 60, 80);
  await p.screenshot({ path: path.join(OUT, '12-desktop.png') });
  console.log('C', JSON.stringify(await info(p)));
  await until(p, () => __GB.t >= 100, 60, 80);
  await p.screenshot({ path: path.join(OUT, '13-desktop-surge.png') });
  console.log('C2', JSON.stringify(await info(p)));
  console.log('C errs', JSON.stringify(errs));
  await ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  try {
    if (only.includes('A')) await stageA(b);
    if (only.includes('B')) await stageB(b);
    if (only.includes('C')) await stageC(b);
  } finally {
    await b.close();
  }
  console.log('DONE');
})().catch(e => { console.error('FAIL', e.stack || e.message); process.exit(1); });
