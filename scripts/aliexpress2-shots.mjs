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

async function loadHome(w, h) {
  const p = await page(w, h);
  await p.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 110)); }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(600);
  return p;
}
// Desktop hero zone (slide 1), then auto-rotate check: wait for slide change
{
  const p = await loadHome(1440, 1150);
  const before = await p.evaluate(() => document.querySelector('.hero-slide.on .hero-img')?.getAttribute('src'));
  await p.screenshot({ path: '../shots/aliexpress2-home-1440.png' });
  console.log('shot aliexpress2-home-1440.png slide=', before);
  await p.mouse.move(20, 20); // away from hero so not paused
  await p.waitForTimeout(5200);
  const after = await p.evaluate(() => document.querySelector('.hero-slide.on .hero-img')?.getAttribute('src'));
  console.log('auto-rotate:', before, '->', after, before !== after ? 'CHANGED' : 'SAME (FAIL)');
  await p.screenshot({ path: '../shots/aliexpress2-home-1440-slide2.png' });
  // grid close-up: scroll to Top Selling
  await p.evaluate(() => {
    const els = [...document.querySelectorAll('.sec-head h2')];
    const t = els.find(e => e.textContent.includes('Top Selling'));
    if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 130);
  });
  await p.waitForTimeout(500);
  await p.screenshot({ path: '../shots/aliexpress2-grid-1440.png' });
  console.log('shot aliexpress2-grid-1440.png');
  // category flyout hover
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(300);
  const row = await p.$('.hero-cat-item:nth-child(3) .hero-cat-row');
  if (row) { await row.hover(); await p.waitForTimeout(450); }
  await p.screenshot({ path: '../shots/aliexpress2-flyout-1440.png' });
  console.log('shot aliexpress2-flyout-1440.png');
  await p.close();
}
{
  const p = await loadHome(390, 1000);
  await p.screenshot({ path: '../shots/aliexpress2-home-390.png' });
  console.log('shot aliexpress2-home-390.png');
  await p.close();
}
await browser.close();
console.log('done');
