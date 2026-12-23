import { chromium } from 'playwright-core';
const BASE = 'http://localhost:3100';
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
const shot = async (name, path, full = false) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.screenshot({ path: '../shots/' + name + '.png', fullPage: full });
  console.log('shot', name);
};
await shot('01-home-desktop', '/');
await shot('02-shop', '/products');
await shot('03-product', '/products/ear-muff-mxm486g8');
await shot('04-category', '/category/winter-items');
// quick order modal
await page.goto(BASE + '/', { waitUntil: 'networkidle' }).catch(() => {});
await page.waitForTimeout(800);
await page.getByRole('button', { name: /Buy Now/ }).first().click();
await page.waitForTimeout(700);
await page.screenshot({ path: '../shots/05-quick-order.png' }); console.log('shot quick-order');
// admin login + dashboard
await page.goto(BASE + '/admin/login', { waitUntil: 'networkidle' }).catch(() => {});
await page.fill('input[type=email]', process.env.ADMIN_EMAIL);
await page.fill('input[type=password]', process.env.ADMIN_PASSWORD);
await page.click('button.btn');
await page.waitForTimeout(2000);
await page.screenshot({ path: '../shots/06-admin-dashboard.png' }); console.log('shot admin', page.url());
await shot('07-admin-products', '/admin/products');
await shot('08-admin-payments', '/admin/payments');
// mobile home
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mob.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
await mob.waitForTimeout(1200);
await mob.screenshot({ path: '../shots/09-home-mobile.png' }); console.log('shot mobile');
await browser.close();
