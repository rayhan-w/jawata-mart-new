import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:3105';
const widths = [320, 390, 768, 1024, 1440];
const pages = [
  ['home', '/'], ['shop', '/products'], ['product', '/products/ear-muff-mxm486g8'],
  ['category', '/category/winter-items'], ['cart', '/cart'], ['checkout', '/checkout'],
  ['admin-login', '/admin/login'],
];
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  for (const [name, path] of pages) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      title: document.title.slice(0, 40),
    }));
    console.log(`${w} ${name} scrollW=${m.sw} innerW=${m.iw} ${m.sw > m.iw + 1 ? 'OVERFLOW +' + (m.sw - m.iw) : 'ok'}`);
    if (['home', 'product', 'checkout'].includes(name)) {
      await page.screenshot({ path: `../shots/responsive-${name}-${w}.png` });
    }
  }
  await page.close();
}
// admin dashboard/products at mobile + desktop (login)
for (const w of [390, 1440]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(BASE + '/admin/login', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.fill('input[type=email]', process.env.ADMIN_EMAIL || 'admin@jawatamart.com');
  await page.fill('input[type=password]', process.env.ADMIN_PASSWORD || '');
  await page.click('button.btn');
  await page.waitForTimeout(2200);
  for (const [name, path] of [['admin', '/admin'], ['admin-products', '/admin/products']]) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    console.log(`${w} ${name} scrollW=${m.sw} innerW=${m.iw} ${m.sw > m.iw + 1 ? 'OVERFLOW +' + (m.sw - m.iw) : 'ok'} url=${page.url()}`);
    await page.screenshot({ path: `../shots/responsive-${name}-${w}.png` });
  }
  await page.close();
}
await browser.close();
