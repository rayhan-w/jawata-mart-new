// Smoke test against a running server: BASE=http://localhost:3100 node scripts/smoke.mjs
const BASE = process.env.BASE || 'http://localhost:3100';
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' — ' + extra : '')); ok ? pass++ : fail++; };
const get = async (path, opts = {}) => { const r = await fetch(BASE + path, opts); return { r, text: await r.text() }; };

for (const [path, needle] of [['/', 'Top Selling Products'], ['/products', 'All Products'],
  ['/category/winter-items', 'Winter Items'], ['/group/ear-muff-collection', 'Ear Muff Collection'],
  ['/cart', 'Shopping Cart'], ['/checkout', 'Checkout'], ['/track-order', 'Track Your Order'],
  ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/contact', 'Contact Us'],
  ['/admin/login', 'Admin Login']]) {
  const { r, text } = await get(path);
  check(`GET ${path}`, r.status === 200 && text.includes(needle), 'status ' + r.status);
}
const { text: home } = await get('/');
check('Homepage shows real product + price', home.includes('Ear Muff') && home.includes('৳'));
check('Homepage hero banner local image', home.includes('/images/banner-'));
const search = await (await fetch(BASE + '/api/products?search=ear%20muff')).json();
check('Live search API', search.products.length > 0, search.products.length + ' results');
const prod = search.products.find(p => p.stock > 5);
const page = await get('/products/' + prod.slug);
check('Product page', page.r.status === 200 && page.text.includes('Buy Now'));
const badOrder = await fetch(BASE + '/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Test', phone: '123', address: 'Dhaka', items: [{ productId: prod.id, qty: 1 }] }) });
check('Invalid mobile rejected', badOrder.status === 400);
const orderRes = await fetch(BASE + '/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Smoke Test', phone: '01712345678', address: 'House 1, Road 2, Uttara, Dhaka',
    district: 'Dhaka', zone: 'INSIDE_DHAKA', paymentMethod: 'BKASH', trxId: 'SMOKE12345', senderNumber: '01712345678',
    items: [{ productId: prod.id, qty: 1 }] }) });
const order = await orderRes.json();
check('COD/bKash order created', orderRes.status === 200 && /^JM-\d+$/.test(order.orderNumber || ''), JSON.stringify(order));
check('Server-side total = price + 70 delivery', order.total === prod.price + 70, `expected ${prod.price + 70}`);
const track = await (await fetch(`${BASE}/api/track?order=${order.orderNumber}&phone=01712345678`)).json();
check('Track order', track.status === 'PENDING' && track.paymentMethod === 'BKASH');
const noAuth = await fetch(BASE + '/api/admin/dashboard');
check('Admin API blocked without login', noAuth.status === 401);
const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
const cookie = login.headers.get('set-cookie') || '';
check('Admin login', login.status === 200 && cookie.includes('jm_admin'), 'status ' + login.status);
const dash = await (await fetch(BASE + '/api/admin/dashboard', { headers: { cookie } })).json();
check('Admin dashboard counts', dash.totalOrders >= 144 && dash.pendingPayments >= 1, JSON.stringify({ totalOrders: dash.totalOrders, pendingPayments: dash.pendingPayments }));
const pays = await (await fetch(BASE + '/api/admin/payments', { headers: { cookie } })).json();
check('Payment verification queue has TrxID', pays.payments.some(p => p.trxId === 'SMOKE12345'));
const backup = await fetch(BASE + '/api/admin/backup', { headers: { cookie } });
const backupJson = await backup.json();
check('Backup export', backup.status === 200 && backupJson.counts.products === 56, JSON.stringify(backupJson.counts));
console.log(`\nSMOKE: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
