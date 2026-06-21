import puppeteer from 'puppeteer';
import { writeFileSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const out = process.argv[3] ?? '/tmp/rmxp-title.png';

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: '/snap/chromium/3458/usr/lib/chromium-browser/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-software-rasterizer'],
});

const page = await browser.newPage();
await page.setViewport({ width: 800, height: 600 });

const consoleErrors = [];
const pageErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(err.message));

try {
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
} catch (e) {
  console.log('goto warning:', e.message);
}

// 等 Phaser 画布出现并渲染
await new Promise((r) => setTimeout(r, 3000));

const info = await page.evaluate(() => {
  const canvas = document.querySelector('#game canvas');
  return {
    hasCanvas: !!canvas,
    canvasW: canvas?.width ?? 0,
    canvasH: canvas?.height ?? 0,
    gameDivChildren: document.getElementById('game')?.children.length ?? 0,
    bodyHTML: document.body.innerHTML.slice(0, 300),
  };
});

await page.screenshot({ path: out });
await browser.close();

writeFileSync('/tmp/browser-report.json', JSON.stringify({
  url, out,
  canvas: info,
  consoleErrors,
  pageErrors,
}, null, 2));

console.log('=== 浏览器验证报告 ===');
console.log(JSON.stringify({ canvas: info, consoleErrors, pageErrors }, null, 2));
console.log('截图已存:', out);
