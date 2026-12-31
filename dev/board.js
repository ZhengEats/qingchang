// v0.10.0 验收：本地排行榜（结算前三可留名 / 榜单排序 / 持久化 / 键盘守卫 / 自动补登）
// 用法：node board.js
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FILE = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
const OUT = path.resolve(__dirname, 'artifacts', 'board');
fs.mkdirSync(OUT, { recursive: true });

async function newPage(b, keepStorageFrom) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console:' + m.text()); });
  await p.goto(FILE, { waitUntil: 'load' });
  await p.waitForTimeout(350);
  return { ctx, p, errs };
}
async function startGame(p) {
  await p.click('[data-act="start"]');
  await p.waitForTimeout(250);
}
// 真实流程走到结算：改 S.t / S.kills 后，第一次死亡 → 点复活 → 第二次死亡 → 结算页
async function endRunAt(p, t, k) {
  await p.evaluate(([t, k]) => { S.t = t; S.kills = k; __GB.player.inv = 0; __GB.player.hp = 0.01; const pl = __GB.player; __GB.dbg.spawn('tank', pl.x + 2, pl.y + 2); }, [t, k]);
  await p.waitForFunction(() => S.state === 'revive', null, { timeout: 6000 });
  await p.click('[data-act="revive"]');
  await p.waitForTimeout(150);
  await p.evaluate(([t, k]) => { S.t = t; S.kills = k; __GB.player.inv = 0; __GB.player.hp = 0.01; const pl = __GB.player; __GB.dbg.spawn('tank', pl.x + 2, pl.y + 2); }, [t, k]);
  await p.waitForFunction(() => S.state === 'result', null, { timeout: 6000 });
  await p.waitForTimeout(200);
}
const snap = async p => p.evaluate(() => ({
  state: S.state,
  board: __GB.board(),
  pend: __GB.lbPending() ? { t: __GB.lbPending().t, k: __GB.lbPending().k, rank: __GB.lbPending().rank, saved: __GB.lbPending().saved, name: __GB.lbPending().name } : null,
  hasInput: !!document.getElementById('lbName'),
  badge: (document.querySelector('#lbBlock .lbBadge') || {}).textContent || '',
  done: (document.querySelector('#lbBlock .lbDone') || {}).textContent || '',
  rows: [...document.querySelectorAll('#lbBlock .lbRow')].map(r => ({
    rk: r.querySelector('.rk').textContent, nm: r.querySelector('.nm').textContent,
    tm: r.querySelector('.tm').textContent, kl: r.querySelector('.kl').textContent,
    me: r.classList.contains('me'), cls: r.className,
  })),
  inputVal: document.getElementById('lbName') ? document.getElementById('lbName').value : null,
  nmInnerHTML: (document.querySelector('#lbBlock .lbRow.me .nm') || {}).innerHTML || '',
}));

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const R = {};

  // ---- A. 全新：空榜 → 首局进第 1 名 → 输入名称（含空格守卫）→ 回车留名 → 回开头看到榜单
  {
    const { ctx, p, errs } = await newPage(b);
    R.A_startEmpty = await p.evaluate(() => ({
      empty: (document.querySelector('#lbBlock .lbEmpty') || {}).textContent || '',
      rows: document.querySelectorAll('#lbBlock .lbRow').length,
      title: (document.querySelector('#lbBlock .lbTitle') || {}).textContent || '',
    }));
    await startGame(p);
    await endRunAt(p, 10.4, 5);
    const s1 = await snap(p);
    await p.screenshot({ path: path.join(OUT, 'result-form.png') });
    await p.fill('#lbName', '阿伟');
    await p.focus('#lbName');
    await p.keyboard.press('Space');   // 输入框里按空格不应触发重开
    await p.waitForTimeout(150);
    const afterSpace = await p.evaluate(() => ({ state: S.state, val: document.getElementById('lbName') ? document.getElementById('lbName').value : null }));
    await p.keyboard.press('Enter');   // 回车提交
    await p.waitForTimeout(200);
    const s2 = await snap(p);
    await p.screenshot({ path: path.join(OUT, 'result-saved.png') });
    await p.click('[data-act="home"]');
    await p.waitForTimeout(300);
    const s3 = await snap(p);
    await p.screenshot({ path: path.join(OUT, 'start-board.png') });
    R.A = { s1, afterSpace, s2, s3, errs };
    await ctx.close();
  }

  // ---- B. 新开一页（新上下文=空存储）：种子数据验证排序 / 并列 / 第 4 名不入榜 / 上限 10 / 转义
  {
    const { ctx, p, errs } = await newPage(b);
    await p.evaluate(() => {
      localStorage.setItem('qingchang.board.v1', JSON.stringify([
        { n: '阿伟', t: 20, k: 1 }, { n: '<i>x</i>', t: 15, k: 50 }, { n: '小李', t: 15, k: 9 },
      ]));
    });
    await p.reload({ waitUntil: 'load' });
    await p.waitForTimeout(350);
    const unit = await p.evaluate(() => ({
      tieRank: lbRankOf(10, 5, [{ t: 20, k: 1 }, { t: 10, k: 9 }, { t: 10, k: 5 }, { t: 5, k: 99 }]),
      topRank: lbRankOf(999, 0, [{ t: 20, k: 1 }]),
      names: [lbCleanName('  阿伟  '), lbCleanName('    '), lbCleanName('一二三四五六七八九十甲乙丙'), lbCleanName('a<b>&"c')],
    }));
    const seeded = await snap(p);
    // 同分 15、击杀 30 → 排在 15/50 之后、15/9 之前 = 第 3 名
    await startGame(p);
    await endRunAt(p, 18, 30);
    const tie = await snap(p);   // 第 3 名应有输入框
    await p.fill('#lbName', '  <b>坏名字</b>  ');   // 前后空格 + HTML 标签
    await p.click('[data-act="lbSave"]');
    await p.waitForTimeout(200);
    const afterSave = await snap(p);
    await p.screenshot({ path: path.join(OUT, 'result-board.png') });
    // 再打一局 5s → 第 5 名（3 条+本局=第 5？榜 4 条：20,15/50,15/30,15/9 → 5s 为第 5）不入榜
    await p.click('[data-act="again"]');
    await p.waitForTimeout(300);
    const againState = await p.evaluate(() => S.state);
    await endRunAt(p, 5, 999);
    const fourth = await snap(p);
    await p.click('[data-act="home"]');
    await p.waitForTimeout(300);
    const homeState = await snap(p);
    R.B = { unit, seeded, tie, afterSave, againState, fourth, homeState, errs };
    await ctx.close();
  }

  // ---- C. 未点留名直接「再来一局」→ 按输入框内容自动补登；未输入 → 记「无名英雄」；榜上限 10
  {
    const { ctx, p, errs } = await newPage(b);
    await startGame(p);
    await endRunAt(p, 33.3, 12);
    const form = await snap(p);
    await p.fill('#lbName', '小二');
    await p.click('[data-act="again"]');   // 不点留名直接重开
    await p.waitForTimeout(350);
    const afterAgain = await snap(p);
    await endRunAt(p, 44.4, 20);
    await p.click('[data-act="again"]');   // 这次不输入名称
    await p.waitForTimeout(350);
    const afterAgain2 = await snap(p);
    // 塞满 10 条再打一局第 11 名
    await p.evaluate(() => {
      const a = []; for (let i = 0; i < 10; i++) a.push({ n: '路人' + i, t: 100 + i, k: i });
      localStorage.setItem('qingchang.board.v1', JSON.stringify(a));
    });
    await endRunAt(p, 3, 77);
    const eleventh = await snap(p);
    R.C = { form, afterAgain, afterAgain2, eleventh, errs };
    await ctx.close();
  }

  // ---- D. 刷新后榜单仍在（持久化）+ 名字记忆
  {
    const { ctx, p, errs } = await newPage(b);
    await p.evaluate(() => {
      localStorage.setItem('qingchang.board.v1', JSON.stringify([{ n: '老张', t: 61, k: 88 }]));
      localStorage.setItem('qingchang.name.v1', '老张');
      localStorage.removeItem('qingchang.name.v1');
    });
    await p.reload({ waitUntil: 'load' });
    await p.waitForTimeout(300);
    const beforeRun = await snap(p);
    await startGame(p);
    await endRunAt(p, 12, 3);
    const formPrefill = await snap(p);   // 第一次没有历史名称 → 输入框应为空
    await p.fill('#lbName', '阿伟');
    await p.click('[data-act="lbSave"]');
    await p.waitForTimeout(150);
    await p.reload({ waitUntil: 'load' });
    await p.waitForTimeout(350);
    const afterReload = await snap(p);
    await startGame(p);
    await endRunAt(p, 13, 3);
    const prefill2 = await snap(p);      // 记住上次名称「阿伟」
    R.D = { beforeRun, formPrefill, afterReload, prefill2, errs };
    await ctx.close();
  }

  await b.close();
  fs.writeFileSync(path.join(OUT, 'out.json'), JSON.stringify(R, null, 1));
  // 摘要
  const line = (k, v) => console.log(k.padEnd(16), JSON.stringify(v));
  line('A_startEmpty', R.A_startEmpty);
  line('A_res', { hasInput: R.A.s1.hasInput, badge: R.A.s1.badge, pend: R.A.s1.pend, rows: R.A.s1.rows });
  line('A_space', R.A.afterSpace);
  line('A_saved', { hasInput: R.A.s2.hasInput, done: R.A.s2.done, rows: R.A.s2.rows, pend: R.A.s2.pend });
  line('A_home', { title: R.A.s3.rows.length, rows: R.A.s3.rows });
  line('B_unit', R.B.unit);
  line('B_seed', R.B.seeded.rows);
  line('B_tie', { hasInput: R.B.tie.hasInput, badge: R.B.tie.badge, rows: R.B.tie.rows });
  line('B_saved', { done: R.B.afterSave.done, rows: R.B.afterSave.rows, inner: R.B.afterSave.nmInnerHTML });
  line('B_4th', { hasInput: R.B.fourth.hasInput, done: R.B.fourth.done, rows: R.B.fourth.rows, againState: R.B.againState });
  line('B_home', R.B.homeState.board);
  line('C_auto1', { rows: R.C.afterAgain.rows, board: R.C.afterAgain.board, state: R.C.afterAgain.state });
  line('C_auto2', { board: R.C.afterAgain2.board, state: R.C.afterAgain2.state });
  line('C_11th', { hasInput: R.C.eleventh.hasInput, done: R.C.eleventh.done, n: R.C.eleventh.board.length, rows: R.C.eleventh.rows.length });
  line('D_before', R.D.beforeRun.rows);
  line('D_pre1', R.D.formPrefill.inputVal);
  line('D_reload', R.D.afterReload.rows);
  line('D_pre2', R.D.prefill2.inputVal);
  console.log('ERRS', JSON.stringify({ A: R.A.errs, B: R.B.errs, C: R.C.errs, D: R.D.errs }));
})().catch(e => { console.error(e); process.exit(1); });
