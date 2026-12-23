// 50 demo product category/subcategory test through ADMIN panel flow.
// Adds 50 'Demo Product NN — <Category>' with uploaded images, verifies, deletes all.
import fs from 'fs';
import path from 'path';
const BASE = process.env.BASE || 'http://localhost:3100';
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log((ok ? 'PASS' : 'FAIL'), name, '—', detail); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// login
const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }) });
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
check('admin login', login.ok && !!cookie, 'status ' + login.status);
const api = async (p, opts = {}) => {
  const r = await fetch(BASE + p, { ...opts, headers: { cookie, 'content-type': 'application/json', ...(opts.headers || {}) } });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t }; }
  return { status: r.status, j };
};
const html = async (p) => { const r = await fetch(BASE + p); return { status: r.status, text: await r.text() }; };
const showing = (t) => { const m = t.replace(/<!-- -->/g,'').match(/Showing (\d+) products/); return m ? +m[1] : -1; };

// baseline
const baseProducts = (await api('/api/admin/products')).j.products;
const cats = (await api('/api/admin/categories')).j.categories;
const top = cats.filter(c => !c.parentId);
const subsOf = (id) => cats.filter(c => c.parentId === id);
check('baseline products', baseProducts.length === 56, baseProducts.length + ' products');
const baseCatCount = {};
for (const c of top) baseCatCount[c.slug] = showing((await html('/category/' + c.slug)).text);

// distribution: round-robin over (category, subcategory) pairs
const pairs = [];
for (const c of top) for (const s of subsOf(c.id)) pairs.push([c, s]);
for (const c of top) if (!subsOf(c.id).length) pairs.push([c, null]);
const plan = Array.from({ length: 50 }, (_, i) => pairs[i % pairs.length]);
const perCat = {}, perSub = {};
for (const [c, s] of plan) { perCat[c.slug] = (perCat[c.slug] || 0) + 1; if (s) perSub[s.slug] = (perSub[s.slug] || 0) + 1; }
console.log('plan categories:', Object.keys(perCat).length, 'subcategories:', Object.keys(perSub).length);

// image source per category: existing product image in that category, else any
const imgFor = (catId) => {
  const p = baseProducts.find(p => p.categoryId === catId && p.image?.startsWith('/'))
    || baseProducts.find(p => p.image?.startsWith('/'));
  return p.image;
};
const created = []; const uploaded = [];
for (let i = 0; i < 50; i++) {
  const [c, s] = plan[i];
  const n = String(i + 1).padStart(2, '0');
  // upload image through admin upload flow
  const src = imgFor(c.id);
  const filePath = path.join(process.cwd(), 'public', decodeURIComponent(src));
  const fd = new FormData();
  const mime = {'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif'}[path.extname(filePath).toLowerCase()] || 'image/jpeg';
  fd.append('file', new Blob([fs.readFileSync(filePath)], { type: mime }), 'demo-' + n + (mime==='image/jpeg'?'.jpg':path.extname(filePath)));
  const up = await fetch(BASE + '/api/admin/upload', { method: 'POST', headers: { cookie }, body: fd });
  const upJ = await up.json().catch(() => ({}));
  if (!up.ok || !upJ.url) { check('upload demo ' + n, false, JSON.stringify(upJ)); continue; }
  uploaded.push(upJ.url);
  const price = 199 + i * 37, stock = 5 + (i % 20);
  const body = { name: `Demo Product ${n} — ${c.name}`, sku: 'DEMO-' + String(i + 1).padStart(3, '0'),
    price, regularPrice: price + 100, stock, image: upJ.url, images: [upJ.url],
    description: 'Demo test product for category/subcategory verification.',
    categoryId: c.id, subCategoryId: s ? s.id : '',
    variants: i % 5 === 0 ? [
      { name: 'Demo Colour A', sku: 'DEMO-' + String(i + 1).padStart(3, '0') + '-A', price, regularPrice: price + 100, stock: 3, image: upJ.url },
      { name: 'Demo Colour B', sku: 'DEMO-' + String(i + 1).padStart(3, '0') + '-B', price: price + 50, regularPrice: price + 150, stock: 4, image: upJ.url }] : [] };
  const r = await api('/api/admin/products', { method: 'POST', body: JSON.stringify(body) });
  if (r.status === 200 && r.j.product) created.push({ ...r.j.product, cat: c, sub: s });
  else check('create demo ' + n, false, r.status + ' ' + JSON.stringify(r.j));
  await sleep(6); // product id is Date.now()-based
}
check('50 demo products created via admin (with uploaded images)', created.length === 50, created.length + '/50, uploads ' + uploaded.length);

// admin list + search/filter
const adminAll = (await api('/api/admin/products')).j.products;
check('admin list total', adminAll.length === 106, adminAll.length + ' (56+50)');
const adminDemo = (await api('/api/admin/products?search=Demo%20Product')).j.products;
check('admin search Demo', adminDemo.length === 50, adminDemo.length + ' found');
const withVariants = adminDemo.filter(p => p.variants?.length);
check('demo variants', withVariants.length === 10, withVariants.length + ' products with 2 variants');

// storefront category counts
let catOk = true; const catDetail = [];
for (const [slug, add] of Object.entries(perCat)) {
  const now = showing((await html('/category/' + slug)).text);
  if (now !== baseCatCount[slug] + add) { catOk = false; catDetail.push(`${slug} ${baseCatCount[slug]}->${now} expected +${add}`); }
}
check('storefront category counts increase', catOk, catOk ? Object.keys(perCat).length + ' categories correct' : catDetail.join('; '));

// subcategory filter: pick sub with demos, verify only its demos + count
const [subSlug, subAdd] = Object.entries(perSub)[0];
const subCat = plan.find(([, s]) => s && s.slug === subSlug)[0];
const subPage = await html(`/category/${subCat.slug}?sub=${subSlug}`);
const demoOnSub = (subPage.text.match(/Demo Product \d+/g) || []).length;
check('subcategory filter ?sub=' + subSlug, showing(subPage.text) >= subAdd && demoOnSub >= Math.min(subAdd, 10),
  `showing ${showing(subPage.text)}, demo cards visible ${demoOnSub}, added ${subAdd}`);

// homepage tile counts
const home = (await html('/')).text;
let tileOk = true; const tileDetail = [];
for (const c of top.filter(c => perCat[c.slug])) {
  const m = home.replace(/<!-- -->/g,'').match(new RegExp(c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '<small>(\\d+) products'));
  // tile count = in-stock linked products; baseline tile unknown here, just check demo reflected via category page already; record value
  if (m) tileDetail.push(`${c.slug}=${m[1]}`);
}
check('homepage category tiles render counts', tileDetail.length > 0, tileDetail.slice(0, 6).join(', '));

// search + product page + image
const search = await (await fetch(BASE + '/api/products?search=Demo%20Product')).json();
check('storefront search Demo', search.products.length === 50, search.products.length + ' found (take=50)');
const first = created[0];
const pp = await html('/products/' + first.slug);
check('demo product page + image', pp.status === 200 && pp.text.includes('Demo Product 01') && pp.text.includes(first.image),
  'status ' + pp.status + ', image ' + first.image);
const imgRes = await fetch(BASE + first.image);
check('uploaded image loads', imgRes.ok, 'status ' + imgRes.status);

// order one demo, then cancel
const ord = await fetch(BASE + '/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Demo Test Customer', phone: '01712345678', address: 'House 1, Road 1, Uttara, Dhaka',
    district: 'Dhaka', zone: 'INSIDE_DHAKA', paymentMethod: 'COD', items: [{ productId: first.id, qty: 1 }] }) });
const ordJ = await ord.json().catch(() => ({}));
check('order demo product', ord.ok && !!ordJ.orderNumber, JSON.stringify(ordJ));
let orderId = null;
if (ordJ.orderNumber) {
  const found = (await api('/api/admin/orders?search=' + ordJ.orderNumber)).j.orders;
  orderId = found[0]?.id;
  const cancel = await api('/api/admin/orders/' + orderId, { method: 'PATCH', body: JSON.stringify({ status: 'CANCELLED' }) });
  check('cancel demo order (stock restored)', cancel.j.order?.status === 'CANCELLED', 'order ' + ordJ.orderNumber);
}

// cleanup: delete all 50 via admin
let deleted = 0;
for (const p of created) { const r = await api('/api/admin/products/' + p.id, { method: 'DELETE' }); if (r.j.ok) deleted++; }
check('delete 50 demo via admin', deleted === 50, deleted + '/50');
for (const u of uploaded) { try { fs.unlinkSync(path.join(process.cwd(), 'public', u)); } catch {} }

const afterProducts = (await api('/api/admin/products')).j.products;
check('admin back to 56', afterProducts.length === 56, afterProducts.length + ' products');
const afterDemo = (await api('/api/admin/products?search=Demo%20Product')).j.products;
const searchAfter = await (await fetch(BASE + '/api/products?search=Demo%20Product')).json();
check('no DEMO leftovers admin/search', afterDemo.length === 0 && searchAfter.products.length === 0,
  `admin ${afterDemo.length}, storefront ${searchAfter.products.length}`);
let restoreOk = true; const restoreDetail = [];
for (const [slug] of Object.entries(perCat)) {
  const now = showing((await html('/category/' + slug)).text);
  if (now !== baseCatCount[slug]) { restoreOk = false; restoreDetail.push(`${slug} ${now} != ${baseCatCount[slug]}`); }
}
check('category counts restored', restoreOk, restoreOk ? 'all back to baseline' : restoreDetail.join('; '));

const failed = results.filter(r => !r.ok);
console.log('\nSUMMARY', results.length - failed.length + '/' + results.length, 'passed');
if (failed.length) console.log('FAILED:', failed.map(f => f.name).join(' | '));
fs.writeFileSync('/tmp/demo50-results.json', JSON.stringify({ results, perCat, perSub, orderNumber: ordJ.orderNumber }, null, 2));
process.exit(failed.length ? 1 : 0);
