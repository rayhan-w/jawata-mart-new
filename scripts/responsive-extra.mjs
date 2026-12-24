import { chromium } from 'playwright-core';
const BASE = 'http://localhost:3105';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
// full page home desktop + mobile
for (const w of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `../shots/responsive-home-full-${w}.png`, fullPage: true });
  const secs = await page.evaluate(() => [...document.querySelectorAll('h2')].map(h => h.textContent.trim()));
  console.log(w, 'sections:', secs.join(' | '));
  await page.close();
}
// mobile menu drawer
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mob.goto(BASE + '/', { waitUntil: 'domcontentloaded' }).catch(() => {});
await mob.waitForTimeout(1000);
await mob.click('.menu-btn');
await mob.waitForTimeout(500);
await mob.screenshot({ path: '../shots/responsive-menu-390.png' });
const links = await mob.evaluate(() => [...document.querySelectorAll('.menu-links a')].length);
console.log('menu links:', links);
await mob.click('.menu-links a[href="/category/bag"]');
await mob.waitForTimeout(1200);
console.log('after menu click url:', mob.url());
await mob.close();
// admin login attempts
for (const pw of [process.env.ADMIN_PASSWORD, 'JawataDemo2026!']) {
  if (!pw) continue;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + '/admin/login', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.fill('input[type=email]', 'admin@jawatamart.com');
  await page.fill('input[type=password]', pw);
  await page.click('button.btn');
  await page.waitForTimeout(2200);
  console.log('admin login url:', page.url());
  if (page.url().includes('/admin') && !page.url().includes('login')) {
    for (const [name, path] of [['admin', '/admin'], ['admin-products', '/admin/products']]) {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(900);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      console.log(`390 ${name} scrollW=${m.sw} innerW=${m.iw}`);
      await page.screenshot({ path: `../shots/responsive-${name}-390.png` });
    }
    await page.close();
    break;
  }
  await page.close();
}
await browser.close();
