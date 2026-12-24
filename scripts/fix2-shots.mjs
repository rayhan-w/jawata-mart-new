import { chromium } from 'playwright-core';
const BASE = 'http://localhost:3100';
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--no-sandbox'] });

// overflow audit
const widths = process.env.SKIP_AUDIT ? [] : [320, 390, 768, 1024, 1440];
const paths = ['/', '/products', '/category/bag', '/cart', '/checkout', '/track-order'];
let bad = 0, total = 0;
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  for (const p of paths) {
    total++;
    await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(600);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) { bad++; console.log('OVERFLOW', w, p, over); }
  }
  await page.close();
}
console.log(`overflow audit: ${total - bad}/${total} ok`);

// screenshots; fulfil external images via node fetch (VM chromium proxy issue)
async function shotPage(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route('**images.unsplash.com**', async (route) => {
    try {
      const r = await fetch(route.request().url());
      const buf = Buffer.from(await r.arrayBuffer());
      await route.fulfill({ status: 200, contentType: r.headers.get('content-type') || 'image/jpeg', body: buf });
    } catch { await route.abort(); }
  });
  return page;
}
const d = await shotPage(1440, 1000);
await d.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await d.waitForTimeout(1500);
await d.screenshot({ path: '../shots/fix2-home-1440-top.png' });
// hero slides 2 and 3 via dots
const dots = d.locator('.hero-dots button');
await dots.nth(1).click(); await d.waitForTimeout(900);
await d.screenshot({ path: '../shots/fix2-hero-slide2-1440.png', clip: { x: 0, y: 0, width: 1440, height: 640 } });
await dots.nth(2).click(); await d.waitForTimeout(900);
await d.screenshot({ path: '../shots/fix2-hero-slide3-1440.png', clip: { x: 0, y: 0, width: 1440, height: 640 } });
// category + trust close-ups
await d.evaluate(() => window.scrollTo(0, 0));
const cat = d.locator('.cat-strip');
await cat.scrollIntoViewIfNeeded(); await d.waitForTimeout(600);
await cat.screenshot({ path: '../shots/fix2-category-1440.png' });
const trust = d.locator('.trust');
await trust.scrollIntoViewIfNeeded(); await d.waitForTimeout(600);
await trust.screenshot({ path: '../shots/fix2-trust-1440.png' });
const card = d.locator('.card').first();
await card.scrollIntoViewIfNeeded(); await d.waitForTimeout(800);
const box = await card.boundingBox();
await d.mouse.move(box.x + box.width * 0.82, box.y + box.height * 0.25, { steps: 12 });
await d.waitForTimeout(600);
const transform = await card.evaluate(el => getComputedStyle(el).transform);
console.log('card hover transform:', transform);
await d.screenshot({ path: '../shots/fix2-card-hover-1440.png' });
console.log('desktop shots done');

const m = await shotPage(390, 844);
await m.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await m.waitForTimeout(1500);
await m.screenshot({ path: '../shots/fix2-home-390-top.png' });
const mcat = m.locator('.cat-strip');
await mcat.scrollIntoViewIfNeeded(); await m.waitForTimeout(600);
await m.screenshot({ path: '../shots/fix2-category-390.png' });
await m.goto(BASE + '/products/aveeno-baby-daily-moisture-wash-shampoo', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await m.waitForTimeout(1200);
await m.evaluate(() => window.scrollTo(0, 700));
await m.waitForTimeout(500);
await m.screenshot({ path: '../shots/fix2-product-390.png' });
console.log('mobile shots done');
await browser.close();
