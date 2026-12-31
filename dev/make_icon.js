// 把 deploy/icon.svg 渲染成 180 / 192 / 512 三种尺寸的主屏幕图标
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '../deploy/icon.svg'), 'utf8');
  const html = '<!doctype html><html><body style="margin:0;background:#04060b">' + svg.replace('<svg ', '<svg style="display:block;width:100vw;height:100vh" ') + '</body></html>';
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--disable-gpu'] });
  for (const s of [512, 192, 180]) {
    const p = await b.newPage({ viewport: { width: s, height: s }, deviceScaleFactor: 1 });
    await p.setContent(html);
    await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(__dirname, '..', 'icon-' + s + '.png'), omitBackground: true });
    await p.close();
    console.log('icon', s);
  }
  await b.close();
})();
