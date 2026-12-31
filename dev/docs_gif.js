// 生成 README 顶部演示动图 docs/screenshots/demo.gif
// 做法：CDP 屏幕录制（Page.startScreencast）抓真实对局帧 → 等间隔抽帧 → pngjs 解码 → gif-encoder-2 编码
// 用法：node docs_gif.js [startT] [seconds] [frames]
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { PNG } = require('pngjs');
const GIFEncoder = require('gif-encoder-2');

const OUT = path.join(__dirname, '..', 'docs', 'screenshots', 'demo.gif');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const START_T = Number(process.argv[2] || 44);
const SECONDS = Number(process.argv[3] || 6.5);
const NFR = Number(process.argv[4] || 54);
const W = 340, H = 736;

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '?god=1');
  await p.waitForTimeout(500);
  const sb = await p.locator('[data-act="start"]').boundingBox();
  await p.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    __GB.autopilot(1);
    __GB.grant('main', null, 2);
    __GB.grant('skill', 'orbit'); __GB.grant('sup', 'orbit', 2);
    __GB.grant('skill', 'frost'); __GB.grant('sup', 'frost', 2);
    __GB.grant('skill', 'ember'); __GB.grant('sup', 'ember', 2);
    __GB.grant('skill', 'bolt'); __GB.grant('sup', 'bolt', 2);
    for (const id of ['sharp', 'rapid', 'breakice', 'core', 'gale', 'ward', 'storm', 'conduct']) __GB.grant('rune', id, 1);
    __GB.grant('rune', 'burnheart', 2);
  });
  while ((await p.evaluate(() => __GB.t)) < START_T) await p.waitForTimeout(100);

  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ data: f.data, ts: f.metadata && f.metadata.timestamp || Date.now() / 1000 });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', quality: 100, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const t0 = Date.now();
  // 录制期间放一次充能电爆
  await p.waitForTimeout(1800);
  await p.evaluate(() => __GB.dbg.addEnergy(1));
  await p.waitForTimeout(Math.max(0, SECONDS * 1000 - (Date.now() - t0)));
  await cdp.send('Page.stopScreencast');
  await p.waitForTimeout(200);

  const total = frames.length;
  const span = frames[total - 1].ts - frames[0].ts;
  console.log('captured frames', total, 'span', span.toFixed(2) + 's', 'fps', (total / span).toFixed(1));
  // 等间隔抽 NFR 帧
  const pick = [];
  for (let i = 0; i < NFR; i++) pick.push(frames[Math.round(i * (total - 1) / (NFR - 1))]);
  const delay = Math.max(40, Math.round((span / (NFR - 1)) * 1000 / 10) * 10);
  const enc = new GIFEncoder(W, H);
  enc.setDelay(delay);
  enc.setRepeat(0);
  enc.setQuality(10);
  enc.start();
  let bad = 0;
  for (let i = 0; i < pick.length; i++) {
    const png = PNG.sync.read(Buffer.from(pick[i].data, 'base64'));
    if (png.width !== W || png.height !== H) { bad++; }
    let buf;
    if (png.width === W && png.height === H) buf = png.data;
    else { // 尺寸不一致时最近邻裁/补
      const c = Buffer.alloc(W * H * 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const sx = Math.min(png.width - 1, Math.floor(x * png.width / W)), sy = Math.min(png.height - 1, Math.floor(y * png.height / H));
        const si = (sy * png.width + sx) * 4, di = (y * W + x) * 4;
        c[di] = png.data[si]; c[di + 1] = png.data[si + 1]; c[di + 2] = png.data[si + 2]; c[di + 3] = 255;
      }
      buf = c;
    }
    enc.addFrame(buf);
    if ((i + 1) % 10 === 0) console.log(' frame', i + 1);
  }
  enc.finish();
  const out = enc.out.getData();
  fs.writeFileSync(OUT, out);
  console.log('gif', (out.length / 1024).toFixed(0) + 'KB', 'delay', delay + 'ms', 'frames', NFR, 'sizeMismatch', bad, 'errs', JSON.stringify(errs));
  await b.close();
})().catch(e => { console.error('FAIL', e.stack || e.message); process.exit(1); });
