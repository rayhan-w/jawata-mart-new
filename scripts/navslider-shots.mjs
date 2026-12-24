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
// overflow audit
let bad = 0, total = 0;
for (const w of [320, 390, 768, 1024, 1440]) {
  const p = await page(w, 900);
  for (const path of ['/', '/products', '/category/bag', '/cart', '/checkout', '/track-order']) {
    total++;
    await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(500);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) { bad++; console.log('OVERFLOW', w, path, over); }
  }
  await p.close();
}
console.log(`overflow audit: ${total - bad}/${total} ok`);

// desktop navbar + slider drag + dropdown
const d = await page(1440, 900);
await d.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await d.waitForTimeout(1200);
const navInfo = await d.evaluate(() => {
  const s = document.querySelector('.nav-scroll');
  const t = document.querySelector('.nav-thumb');
  return { scrollW: s.scrollWidth, clientW: s.clientWidth, items: s.children.length,
    thumbW: t.getBoundingClientRect().width, trackW: document.querySelector('.nav-track').getBoundingClientRect().width,
    text: s.innerText.replace(/\n/g, ' | ') };
});
console.log('NAV', JSON.stringify(navInfo));
await d.screenshot({ path: '../shots/navslider-home-1440.png' });
await d.locator('.navslider').screenshot({ path: '../shots/navslider-bar-1440.png' });
// drag track to ~70%
const track = await d.locator('.nav-track').boundingBox();
await d.mouse.move(track.x + track.width * 0.2, track.y + 3);
await d.mouse.down();
await d.mouse.move(track.x + track.width * 0.7, track.y + 3, { steps: 12 });
await d.mouse.up();
await d.waitForTimeout(500);
console.log('after drag scrollLeft=', await d.evaluate(() => document.querySelector('.nav-scroll').scrollLeft));
await d.locator('.navslider').screenshot({ path: '../shots/navslider-bar-1440-scrolled.png' });
// back to start, hover a category with subcategories for dropdown
await d.evaluate(() => { document.querySelector('.nav-scroll').scrollLeft = 0; });
await d.waitForTimeout(400);
const chev = d.locator('.nav-chev').first();
console.log('chevrons:', await d.locator('.nav-chev').count());
await chev.hover();
await d.waitForTimeout(700);
console.log('dropdown visible:', await d.locator('.nav-drop').count(),
  await d.locator('.nav-drop').innerText().catch(() => 'none'));
await d.screenshot({ path: '../shots/navslider-dropdown-1440.png', clip: { x: 0, y: 0, width: 1440, height: 560 } });
await d.close();

// mobile navbar + swipe scroll + dropdown via chevron tap
const m = await page(390, 844);
await m.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await m.waitForTimeout(1200);
await m.screenshot({ path: '../shots/navslider-home-390.png' });
await m.locator('.navslider').screenshot({ path: '../shots/navslider-bar-390.png' });
await m.evaluate(() => { document.querySelector('.nav-scroll').scrollLeft = 420; });
await m.waitForTimeout(400);
console.log('mobile scrollLeft=', await m.evaluate(() => document.querySelector('.nav-scroll').scrollLeft));
await m.locator('.navslider').screenshot({ path: '../shots/navslider-bar-390-scrolled.png' });
await m.evaluate(() => { document.querySelector('.nav-scroll').scrollLeft = 0; });
await m.waitForTimeout(300);
await m.locator('.nav-chev').first().click();
await m.waitForTimeout(600);
console.log('mobile dropdown:', await m.locator('.nav-drop').count());
await m.screenshot({ path: '../shots/navslider-dropdown-390.png', clip: { x: 0, y: 0, width: 390, height: 620 } });
await m.close();
console.log('nav done');

// beauty shots
const b = await page(1440, 1000);
await b.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await b.waitForTimeout(1500);
await b.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 180)); } window.scrollTo(0, 0); });
await b.waitForTimeout(900);
await b.screenshot({ path: '../shots/beauty-home-1440.png', fullPage: true });
const firstProduct = await b.locator('.card .name').first().getAttribute('href');
await b.goto(BASE + firstProduct, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await b.waitForTimeout(1000);
await b.screenshot({ path: '../shots/beauty-product-1440.png' });
await b.goto(BASE + '/products', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await b.waitForTimeout(1000);
await b.screenshot({ path: '../shots/beauty-shop-1440.png' });
await b.close();
const bm = await page(390, 844);
await bm.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await bm.waitForTimeout(1300);
await bm.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } window.scrollTo(0, 0); });
await bm.waitForTimeout(800);
await bm.screenshot({ path: '../shots/beauty-home-390.png', fullPage: true });
await bm.close();
console.log('beauty done');

await browser.close();
