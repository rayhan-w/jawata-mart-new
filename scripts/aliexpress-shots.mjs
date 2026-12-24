import { chromium } from 'playwright-core';
const BASE = 'http://localhost:3107';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
async function page(w, h) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.route('**images.unsplash.com**', async (route) => {
    try {
      const r = await fetch(route.request().url());
      await route.fulfill({ status: 200, contentType: r.headers.get('content-type') || 'image/jpeg', body: Buffer.from(await r.arrayBuffer()) });
    } catch { await route.abort(); }
  });
  return p;
}
// responsive audit
const widths = [320, 390, 768, 1024, 1440];
const pages = [['home','/'],['shop','/products'],['product','/products/aveeno-baby-daily-moisture-wash-shampoo'],
  ['category','/category/bag'],['cart','/cart'],['checkout','/checkout']];
let ok = 0, total = 0;
for (const w of widths) {
  const p = await page(w, 900);
  for (const [name, path] of pages) {
    total++;
    await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    const good = m.sw <= m.iw + 1; if (good) ok++;
    console.log(`${w} ${name} ${good ? 'ok' : 'OVERFLOW +' + (m.sw - m.iw)}`);
  }
  await p.close();
}
console.log(`AUDIT ${ok}/${total}`);
// screenshots
async function shot(path, w, h, file, scrollY = 0) {
  const p = await page(w, h);
  await p.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await p.evaluate(async () => { // trigger lazy images
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(700);
  if (scrollY) { await p.evaluate((y) => window.scrollTo(0, y), scrollY); await p.waitForTimeout(400); }
  await p.screenshot({ path: '../shots/' + file });
  console.log('shot', file);
  await p.close();
}
await shot('/', 1440, 1150, 'aliexpress-home-1440.png');
await shot('/', 1440, 1150, 'aliexpress-home-1440-flash.png', 780);
await shot('/', 390, 1000, 'aliexpress-home-390.png');
await shot('/products', 1440, 1150, 'aliexpress-shop-1440.png');
await shot('/products/aveeno-baby-daily-moisture-wash-shampoo', 1440, 1150, 'aliexpress-product-1440.png');
await shot('/products/aveeno-baby-daily-moisture-wash-shampoo', 390, 1000, 'aliexpress-product-390.png');
await browser.close();
console.log('done');
