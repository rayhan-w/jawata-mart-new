// Import existing Jawata Mart data from the export ZIP into the local DB.
// Idempotent: clears store tables first. Prints reconciliation counts.
import AdmZip from 'adm-zip';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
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

const dbFile = (process.env.DATABASE_URL || 'file:./dev.db').replace('file:', '');
const db = new Database(path.isAbsolute(dbFile) ? dbFile : path.join(root, '..', dbFile.replace('./', '')));
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS AdminUser (id TEXT PRIMARY KEY, email TEXT UNIQUE, passwordHash TEXT, name TEXT DEFAULT 'Admin', createdAt DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS Category (id TEXT PRIMARY KEY, name TEXT, slug TEXT, image TEXT DEFAULT '', description TEXT DEFAULT '', icon TEXT DEFAULT '', isFeatured BOOLEAN DEFAULT 0, isActive BOOLEAN DEFAULT 1, sortOrder INTEGER DEFAULT 0, parentId TEXT REFERENCES Category(id) ON DELETE CASCADE, UNIQUE(parentId, slug));
CREATE TABLE IF NOT EXISTS Product (id TEXT PRIMARY KEY, name TEXT, slug TEXT UNIQUE, sku TEXT UNIQUE, brand TEXT DEFAULT '', price INTEGER, regularPrice INTEGER DEFAULT 0, stock INTEGER DEFAULT 0, image TEXT DEFAULT '', images TEXT DEFAULT '[]', description TEXT DEFAULT '', specifications TEXT DEFAULT '{}', badge TEXT DEFAULT '', rating REAL DEFAULT 0, reviewCount INTEGER DEFAULT 0, isFeatured BOOLEAN DEFAULT 0, isBestSeller BOOLEAN DEFAULT 0, isNew BOOLEAN DEFAULT 0, isActive BOOLEAN DEFAULT 1, categoryId TEXT REFERENCES Category(id) ON DELETE SET NULL, subCategoryId TEXT, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS Variant (id TEXT PRIMARY KEY, productId TEXT REFERENCES Product(id) ON DELETE CASCADE, name TEXT, value TEXT DEFAULT '', sku TEXT UNIQUE, price INTEGER, regularPrice INTEGER DEFAULT 0, stock INTEGER DEFAULT 0, image TEXT DEFAULT '', images TEXT DEFAULT '[]', isActive BOOLEAN DEFAULT 1, sortOrder INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS ProductCategory (productId TEXT REFERENCES Product(id) ON DELETE CASCADE, categoryId TEXT REFERENCES Category(id) ON DELETE CASCADE, PRIMARY KEY(productId, categoryId));
CREATE TABLE IF NOT EXISTS "Group" (id TEXT PRIMARY KEY, name TEXT, slug TEXT UNIQUE, description TEXT DEFAULT '', image TEXT DEFAULT '', images TEXT DEFAULT '[]', isActive BOOLEAN DEFAULT 1, sortOrder INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS GroupProduct (groupId TEXT REFERENCES "Group"(id) ON DELETE CASCADE, productId TEXT REFERENCES Product(id) ON DELETE CASCADE, sortOrder INTEGER DEFAULT 0, PRIMARY KEY(groupId, productId));
CREATE TABLE IF NOT EXISTS Customer (id TEXT PRIMARY KEY, name TEXT, phone TEXT UNIQUE, email TEXT DEFAULT '', address TEXT DEFAULT '', createdAt DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "Order" (id TEXT PRIMARY KEY, orderNumber TEXT UNIQUE, customerId TEXT REFERENCES Customer(id) ON DELETE SET NULL, customerName TEXT, customerPhone TEXT, customerEmail TEXT DEFAULT '', address TEXT, district TEXT DEFAULT '', deliveryZone TEXT DEFAULT 'OUTSIDE_DHAKA', deliveryCharge INTEGER DEFAULT 0, subtotal INTEGER, discount INTEGER DEFAULT 0, total INTEGER, couponCode TEXT DEFAULT '', paymentMethod TEXT DEFAULT 'COD', paymentStatus TEXT DEFAULT 'PENDING_VERIFICATION', status TEXT DEFAULT 'PENDING', createdAt DATETIME DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS OrderItem (id TEXT PRIMARY KEY, orderId TEXT REFERENCES "Order"(id) ON DELETE CASCADE, productId TEXT DEFAULT '', variantId TEXT DEFAULT '', productName TEXT, productImage TEXT DEFAULT '', sku TEXT DEFAULT '', price INTEGER, quantity INTEGER, total INTEGER);
CREATE TABLE IF NOT EXISTS Coupon (id TEXT PRIMARY KEY, code TEXT UNIQUE, type TEXT DEFAULT 'PERCENT', value INTEGER, minSubtotal INTEGER DEFAULT 0, maxDiscount INTEGER DEFAULT 0, isActive BOOLEAN DEFAULT 1, usedCount INTEGER DEFAULT 0, expiresAt DATETIME);
CREATE TABLE IF NOT EXISTS Page (slug TEXT PRIMARY KEY, title TEXT, content TEXT, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS Setting (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS HeroSlide (id TEXT PRIMARY KEY, title TEXT DEFAULT '', subtitle TEXT DEFAULT '', image TEXT, link TEXT DEFAULT '', ctaText TEXT DEFAULT '', sortOrder INTEGER DEFAULT 0, isActive BOOLEAN DEFAULT 1);
CREATE TABLE IF NOT EXISTS Payment (id TEXT PRIMARY KEY, orderId TEXT REFERENCES "Order"(id) ON DELETE CASCADE, method TEXT, trxId TEXT DEFAULT '', senderNumber TEXT DEFAULT '', amount INTEGER DEFAULT 0, status TEXT DEFAULT 'PENDING', note TEXT DEFAULT '', createdAt DATETIME DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP);
`);
const tables = ['Payment','OrderItem','Order','Customer','GroupProduct','Group','ProductCategory','Variant','Product','Category','Coupon','Page','Setting','HeroSlide'];
const tx = db.transaction(() => { for (const t of tables) db.prepare(`DELETE FROM "${t}"`).run(); });
tx();
const B = (v) => v ? 1 : 0;
const now = new Date().toISOString();
const insCat = db.prepare('INSERT INTO Category (id,name,slug,image,description,icon,isFeatured,isActive,sortOrder,parentId) VALUES (?,?,?,?,?,?,?,?,?,?)');
let subCount = 0;
for (const c of categories) {
  insCat.run(c.id, c.name, c.slug, c.image || '', c.description || '', c.icon || '', B(c.isFeatured), B(c.isActive !== false), c.order || 0, null);
  for (const s of c.subCategories || []) {
    // duplicate subcategory ids/slugs exist under different parents (socks, leggings)
    let sid = s.id;
    if (db.prepare('SELECT id FROM Category WHERE id=?').get(sid)) sid = s.id + '__' + c.slug;
    insCat.run(sid, s.name, s.slug, s.image || '', '', '', 0, 1, s.order || 0, c.id); subCount++;
  }
}
const catByName = {}; const catBySlug = {};
for (const r of db.prepare('SELECT id,name,slug,parentId FROM Category').all()) { (catByName[r.name] ||= []).push(r.id); catBySlug[r.slug] = r.id; }
const insProd = db.prepare(`INSERT INTO Product (id,name,slug,sku,brand,price,regularPrice,stock,image,images,description,specifications,badge,rating,reviewCount,isFeatured,isBestSeller,isNew,isActive,categoryId,subCategoryId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const insVar = db.prepare('INSERT INTO Variant (id,productId,name,value,sku,price,regularPrice,stock,image,images,isActive,sortOrder) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
const insPC = db.prepare('INSERT OR IGNORE INTO ProductCategory (productId,categoryId) VALUES (?,?)');
let variantCount = 0;
for (const p of products) {
  insProd.run(p.id, p.name, p.slug, p.sku || null, p.brand || '', Math.round(p.price || 0), Math.round(p.originalPrice || 0), p.stock || 0,
    p.image || '', JSON.stringify(p.images || []), p.description || '', JSON.stringify(p.specifications || {}), p.badge || '',
    p.rating || 0, p.reviewCount || 0, B(p.isFeatured), B(p.isBestSeller), B(p.isNew), B(p.isActive !== false),
    catBySlug[p.categorySlug] || p.categoryId || null, p.subCategoryId || null, now, now);
  const links = new Set();
  if (catBySlug[p.categorySlug]) links.add(catBySlug[p.categorySlug]);
  if (p.subCategoryId) links.add(p.subCategoryId);
  for (const name of p.categories || []) for (const id of catByName[name] || []) links.add(id);
  const validCats = new Set(db.prepare('SELECT id FROM Category').all().map(r => r.id));
  for (const id of links) if (validCats.has(id)) insPC.run(p.id, id);
  for (const v of p.variants || []) {
    insVar.run(v.id, p.id, v.name, v.value || '', v.sku || null, Math.round(v.price || p.price || 0), Math.round(v.regularPrice || 0),
      v.stock || 0, v.image || '', JSON.stringify(v.images || []), B(v.isActive !== false), v.order || 0); variantCount++;
  }
}
const productIds = new Set(products.map(p => p.id));
const insGroup = db.prepare('INSERT INTO "Group" (id,name,slug,description,image,images,isActive,sortOrder) VALUES (?,?,?,?,?,?,?,?)');
const insGP = db.prepare('INSERT OR IGNORE INTO GroupProduct (groupId,productId,sortOrder) VALUES (?,?,?)');
let skippedMembers = [];
for (const g of groups) {
  insGroup.run(g.id, g.name, g.slug, g.description || '', g.image || '', JSON.stringify(g.images || []), B(g.isActive !== false), g.order || 0);
  const members = g.memberProductIds?.length ? g.memberProductIds : (g.productIds || []);
  members.forEach((pid, i) => { if (productIds.has(pid)) insGP.run(g.id, pid, i); else skippedMembers.push(`${g.name}: ${pid}`); });
}
const normPhone = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('880')) d = '0' + d.slice(3); return d; };
const insCust = db.prepare('INSERT OR IGNORE INTO Customer (id,name,phone,email,address,createdAt) VALUES (?,?,?,?,?,?)');
const insOrder = db.prepare(`INSERT INTO "Order" (id,orderNumber,customerId,customerName,customerPhone,customerEmail,address,district,deliveryZone,deliveryCharge,subtotal,discount,total,couponCode,paymentMethod,paymentStatus,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const insItem = db.prepare('INSERT INTO OrderItem (id,orderId,productId,variantId,productName,productImage,sku,price,quantity,total) VALUES (?,?,?,?,?,?,?,?,?,?)');
const insPay = db.prepare('INSERT INTO Payment (id,orderId,method,trxId,senderNumber,amount,status,note,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?)');
let custSeq = 0;
for (const o of orders) {
  const phone = normPhone(o.customerPhone);
  insCust.run('cust_' + phone, o.customerName || 'Customer', phone, o.customerEmail || '', o.address || '', o.createdAt || now);
  insOrder.run(o.id, o.orderNumber, 'cust_' + phone, o.customerName || '', phone, o.customerEmail || '', o.address || '', o.district || '',
    o.deliveryZone || 'OUTSIDE_DHAKA', o.deliveryCharge || 0, o.subtotal || 0, o.discount || 0, o.total || 0, '',
    o.paymentMethod || 'COD', o.paymentStatus || 'PENDING_VERIFICATION', o.orderStatus || 'PENDING', o.createdAt || now, o.updatedAt || now);
  (o.items || []).forEach((it, i) => insItem.run(it.id || `${o.id}_item_${i}`, o.id, it.productId || '', it.variantId || '', it.productName || 'Product', it.productImage || '', it.sku || '', it.price || 0, it.quantity || 1, it.total || (it.price || 0) * (it.quantity || 1)));
  for (const pay of o.payments || []) insPay.run(pay.id || `${o.id}_pay_${custSeq++}`, o.id, pay.method || o.paymentMethod || 'COD', pay.trxId || pay.transactionId || '', pay.senderNumber || pay.sender || '', pay.amount || o.total || 0, pay.status || 'PENDING', pay.note || '', o.createdAt || now, now);
}
const insPage = db.prepare('INSERT INTO Page (slug,title,content,updatedAt) VALUES (?,?,?,?)');
for (const [slug, pg] of Object.entries(pages)) insPage.run(slug, pg.title || slug, pg.content || '', now);
const insSet = db.prepare('INSERT INTO Setting (key,value) VALUES (?,?)');
const flatSettings = { ...settings, trackingEnabled: 'false', stripeEnabled: 'false' };
for (const [k, v] of Object.entries(flatSettings)) insSet.run(k, String(v ?? ''));
const insSlide = db.prepare('INSERT INTO HeroSlide (id,title,subtitle,image,link,ctaText,sortOrder,isActive) VALUES (?,?,?,?,?,?,?,?)');
for (const s of slides) insSlide.run(s.id, s.title || '', s.subtitle || '', s.image, s.ctaLink || s.link || '', s.ctaText || '', s.order || 0, B(s.isActive !== false));
const adminEmail = process.env.ADMIN_EMAIL, adminPass = process.env.ADMIN_PASSWORD;
if (adminEmail && adminPass) {
  db.prepare('INSERT INTO AdminUser (id,email,passwordHash,name) VALUES (?,?,?,?) ON CONFLICT(email) DO UPDATE SET passwordHash=excluded.passwordHash')
    .run('admin_1', adminEmail, bcrypt.hashSync(adminPass, 10), 'Admin');
  console.log('Admin seeded from env:', adminEmail);
} else console.log('WARNING: ADMIN_EMAIL/ADMIN_PASSWORD not set, admin not seeded');
const count = (t) => db.prepare(`SELECT COUNT(*) c FROM "${t}"`).get().c;
const report = { products: count('Product'), categories: db.prepare('SELECT COUNT(*) c FROM Category WHERE parentId IS NULL').get().c,
  subcategories: db.prepare('SELECT COUNT(*) c FROM Category WHERE parentId IS NOT NULL').get().c, groups: count('Group'),
  orders: count('Order'), customers: count('Customer'), variants: variantCount, heroSlides: count('HeroSlide'),
  inStock: db.prepare('SELECT COUNT(*) c FROM Product WHERE stock>0').get().c,
  units: db.prepare('SELECT COALESCE(SUM(stock),0) c FROM Product').get().c };
console.log('RECONCILIATION', JSON.stringify(report));
console.log('EXPECTED      {"products":56,"categories":20,"subcategories":72,"groups":4,"orders":143,"customers":132}');
console.log('Note: customers 131 expected after phone normalization (+880/01 duplicate merged).');
console.log('Skipped group members (not in active products):', skippedMembers.length);
skippedMembers.forEach(s => console.log('  -', s));
db.close();
