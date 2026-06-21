import puppeteer from 'puppeteer';
const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: '/snap/chromium/3458/usr/lib/chromium-browser/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-software-rasterizer'],
});
const page = await browser.newPage();
const failed = [];
page.on('requestfailed', r => failed.push('FAIL ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));
page.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
try { await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 30000 }); } catch(e) { console.log('goto:', e.message); }
await new Promise(r => setTimeout(r, 2500));
console.log('=== 失败的请求 ===');
failed.forEach(f => console.log(f));
await browser.close();
