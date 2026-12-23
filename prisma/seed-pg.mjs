// Seed Neon Postgres (demo) from the export ZIP. Run AFTER `prisma db push`:
//   DATABASE_URL=postgresql://... ADMIN_EMAIL=... ADMIN_PASSWORD=... node prisma/seed-pg.mjs
import AdmZip from 'adm-zip';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '../generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';

const root = path.dirname(fileURLToPath(import.meta.url));
const zipPath = process.env.IMPORT_ZIP || path.join(root, '../../import/jawatamart-existing-data.zip');
const zip = new AdmZip(zipPath);
const read = (name) => {
  const e = zip.getEntries().find(e => e.entryName.replace(/\\/g, '/').endsWith(name));
  if (!e) throw new Error('Missing in ZIP: ' + name);
  return JSON.parse(e.getData().toString('utf8'));
};
const products = read('data-files/products.json');
const categories = read('data-files/categories.json');
const groups = read('data-files/groups.json');
const orders = read('data-files/orders.json');
const pages = read('data-files/pages.json');
const settings = read('data-files/settings.json');
const slides = JSON.parse(fs.readFileSync(path.join(root, 'hero-slides.json'), 'utf8'));

if (!/^postgres/.test(process.env.DATABASE_URL || '')) throw new Error('DATABASE_URL must be postgresql://');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const B = (v) => !!v;
const now = new Date();

await prisma.payment.deleteMany(); await prisma.orderItem.deleteMany(); await prisma.order.deleteMany();
await prisma.customer.deleteMany(); await prisma.groupProduct.deleteMany(); await prisma.group.deleteMany();
await prisma.productCategory.deleteMany(); await prisma.variant.deleteMany(); await prisma.product.deleteMany();
await prisma.category.deleteMany(); await prisma.coupon.deleteMany(); await prisma.page.deleteMany();
await prisma.setting.deleteMany(); await prisma.heroSlide.deleteMany();

const catRows = []; const seenCat = new Set();
for (const c of categories) {
  catRows.push({ id: c.id, name: c.name, slug: c.slug, image: c.image || '', description: c.description || '',
    icon: c.icon || '', isFeatured: B(c.isFeatured), isActive: c.isActive !== false, sortOrder: c.order || 0, parentId: null });
  seenCat.add(c.id);
  for (const s of c.subCategories || []) {
    let sid = s.id; if (seenCat.has(sid)) sid = s.id + '__' + c.slug;
    seenCat.add(sid);
    catRows.push({ id: sid, name: s.name, slug: s.slug, image: s.image || '', isActive: true, sortOrder: s.order || 0, parentId: c.id });
  }
}
await prisma.category.createMany({ data: catRows });
const catByName = {}; const catBySlug = {};
for (const r of catRows) { (catByName[r.name] ||= []).push(r.id); catBySlug[r.slug] = r.id; }
const validCats = new Set(catRows.map(r => r.id));

await prisma.product.createMany({ data: products.map(p => ({
  id: p.id, name: p.name, slug: p.slug, sku: p.sku || null, brand: p.brand || '',
  price: Math.round(p.price || 0), regularPrice: Math.round(p.originalPrice || 0), stock: p.stock || 0,
  image: p.image || '', images: JSON.stringify(p.images || []), description: p.description || '',
  specifications: JSON.stringify(p.specifications || {}), badge: p.badge || '', rating: p.rating || 0,
  reviewCount: p.reviewCount || 0, isFeatured: B(p.isFeatured), isBestSeller: B(p.isBestSeller),
  isNew: B(p.isNew), isActive: p.isActive !== false,
  categoryId: catBySlug[p.categorySlug] || (validCats.has(p.categoryId) ? p.categoryId : null),
  subCategoryId: p.subCategoryId || null, createdAt: now, updatedAt: now })) });

const pcRows = []; const varRows = [];
for (const p of products) {
  const links = new Set();
  if (catBySlug[p.categorySlug]) links.add(catBySlug[p.categorySlug]);
  if (p.subCategoryId) links.add(p.subCategoryId);
  for (const name of p.categories || []) for (const id of catByName[name] || []) links.add(id);
  for (const id of links) if (validCats.has(id)) pcRows.push({ productId: p.id, categoryId: id });
  for (const v of p.variants || []) varRows.push({ id: v.id, productId: p.id, name: v.name, value: v.value || '',
    sku: v.sku || null, price: Math.round(v.price || p.price || 0), regularPrice: Math.round(v.regularPrice || 0),
    stock: v.stock || 0, image: v.image || '', images: JSON.stringify(v.images || []),
    isActive: v.isActive !== false, sortOrder: v.order || 0 });
}
await prisma.productCategory.createMany({ data: pcRows, skipDuplicates: true });
if (varRows.length) await prisma.variant.createMany({ data: varRows });

const productIds = new Set(products.map(p => p.id));
await prisma.group.createMany({ data: groups.map(g => ({ id: g.id, name: g.name, slug: g.slug,
  description: g.description || '', image: g.image || '', images: JSON.stringify(g.images || []),
  isActive: g.isActive !== false, sortOrder: g.order || 0 })) });
const gpRows = []; const skipped = [];
for (const g of groups) {
  const members = g.memberProductIds?.length ? g.memberProductIds : (g.productIds || []);
  members.forEach((pid, i) => { if (productIds.has(pid)) gpRows.push({ groupId: g.id, productId: pid, sortOrder: i }); else skipped.push(`${g.name}: ${pid}`); });
}
if (gpRows.length) await prisma.groupProduct.createMany({ data: gpRows, skipDuplicates: true });

const normPhone = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('880')) d = '0' + d.slice(3); return d; };
const custMap = new Map();
for (const o of orders) {
  const phone = normPhone(o.customerPhone);
  if (!custMap.has(phone)) custMap.set(phone, { id: 'cust_' + phone, name: o.customerName || 'Customer', phone,
    email: o.customerEmail || '', address: o.address || '', createdAt: o.createdAt ? new Date(o.createdAt) : now });
}
await prisma.customer.createMany({ data: [...custMap.values()], skipDuplicates: true });
await prisma.order.createMany({ data: orders.map(o => { const phone = normPhone(o.customerPhone); return {
  id: o.id, orderNumber: o.orderNumber, customerId: 'cust_' + phone, customerName: o.customerName || '',
  customerPhone: phone, customerEmail: o.customerEmail || '', address: o.address || '', district: o.district || '',
  deliveryZone: o.deliveryZone || 'OUTSIDE_DHAKA', deliveryCharge: o.deliveryCharge || 0, subtotal: o.subtotal || 0,
  discount: o.discount || 0, total: o.total || 0, couponCode: '', paymentMethod: o.paymentMethod || 'COD',
  paymentStatus: o.paymentStatus || 'PENDING_VERIFICATION', status: o.orderStatus || 'PENDING',
  createdAt: o.createdAt ? new Date(o.createdAt) : now, updatedAt: o.updatedAt ? new Date(o.updatedAt) : now }; }) });
const itemRows = []; const payRows = []; let seq = 0;
for (const o of orders) {
  (o.items || []).forEach((it, i) => itemRows.push({ id: it.id || `${o.id}_item_${i}`, orderId: o.id,
    productId: it.productId || '', variantId: it.variantId || '', productName: it.productName || 'Product',
    productImage: it.productImage || '', sku: it.sku || '', price: it.price || 0, quantity: it.quantity || 1,
    total: it.total || (it.price || 0) * (it.quantity || 1) }));
  for (const pay of o.payments || []) payRows.push({ id: pay.id || `${o.id}_pay_${seq++}`, orderId: o.id,
    method: pay.method || o.paymentMethod || 'COD', trxId: pay.trxId || pay.transactionId || '',
    senderNumber: pay.senderNumber || pay.sender || '', amount: pay.amount || o.total || 0,
    status: pay.status || 'PENDING', note: pay.note || '',
    createdAt: o.createdAt ? new Date(o.createdAt) : now, updatedAt: now });
}
if (itemRows.length) await prisma.orderItem.createMany({ data: itemRows, skipDuplicates: true });
if (payRows.length) await prisma.payment.createMany({ data: payRows, skipDuplicates: true });

await prisma.page.createMany({ data: Object.entries(pages).map(([slug, pg]) =>
  ({ slug, title: pg.title || slug, content: pg.content || '', updatedAt: now })) });
const flat = { ...settings, trackingEnabled: 'false', stripeEnabled: 'false' };
await prisma.setting.createMany({ data: Object.entries(flat).map(([key, v]) => ({ key, value: String(v ?? '') })) });
await prisma.heroSlide.createMany({ data: slides.map(s => ({ id: s.id, title: s.title || '', subtitle: s.subtitle || '',
  image: s.image, link: s.ctaLink || s.link || '', ctaText: s.ctaText || '', sortOrder: s.order || 0,
  isActive: s.isActive !== false })) });

const adminEmail = process.env.ADMIN_EMAIL, adminPass = process.env.ADMIN_PASSWORD;
if (adminEmail && adminPass) {
  await prisma.adminUser.upsert({ where: { email: adminEmail },
    update: { passwordHash: bcrypt.hashSync(adminPass, 10) },
    create: { id: 'admin_1', email: adminEmail, passwordHash: bcrypt.hashSync(adminPass, 10), name: 'Admin' } });
  console.log('Admin seeded:', adminEmail);
} else console.log('WARNING: ADMIN_EMAIL/ADMIN_PASSWORD not set');

const report = {
  products: await prisma.product.count(),
  categories: await prisma.category.count({ where: { parentId: null } }),
  subcategories: await prisma.category.count({ where: { parentId: { not: null } } }),
  groups: await prisma.group.count(), orders: await prisma.order.count(),
  customers: await prisma.customer.count(), variants: await prisma.variant.count(),
  heroSlides: await prisma.heroSlide.count(),
  inStock: await prisma.product.count({ where: { stock: { gt: 0 } } }),
};
console.log('RECONCILIATION', JSON.stringify(report));
console.log('EXPECTED {"products":56,"categories":20,"subcategories":72,"groups":4,"orders":143,"customers":131}');
console.log('Skipped group members:', skipped.length);
await prisma.$disconnect();
