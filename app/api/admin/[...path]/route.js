import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { prisma } from '../../../../lib/db';
import { requireAdmin } from '../../../../lib/auth';
import { slugify, parseJson } from '../../../../lib/util';
export const dynamic = 'force-dynamic';
const json = (d, s = 200) => NextResponse.json(d, { status: s });
const csvEsc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
function toCsv(rows) { if (!rows.length) return ''; const keys = Object.keys(rows[0]);
  return keys.join(',') + '\n' + rows.map(r => keys.map(k => csvEsc(r[k])).join(',')).join('\n'); }
const csvRes = (name, rows) => new NextResponse(toCsv(rows), { headers: { 'Content-Type': 'text/csv',
  'Content-Disposition': `attachment; filename="${name}"` } });
const int = (v, d = 0) => { const n = parseInt(v); return Number.isFinite(n) ? n : d; };
const str = (v, d = '') => v === undefined || v === null ? d : String(v).trim();

async function handler(req, { params }) {
  try { await requireAdmin(); } catch { return json({ error: 'Unauthorized' }, 401); }
  const parts = (await params).path || [];
  const [resource, id, action] = parts;
  const method = req.method;
  const body = ['POST', 'PUT', 'PATCH'].includes(method) && !req.headers.get('content-type')?.includes('multipart')
    ? await req.json().catch(() => ({})) : {};

  if (resource === 'upload' && method === 'POST') {
    const form = await req.formData(); const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'No file' }, 400);
    const okTypes = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
    if (!okTypes[file.type]) return json({ error: 'Only JPG/PNG/WebP/GIF images allowed' }, 400);
    if (file.size > 5 * 1024 * 1024) return json({ error: 'Max 5MB' }, 400);
    const name = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + okTypes[file.type];
    const dir = path.join(process.cwd(), 'public', 'uploads'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    return json({ url: '/uploads/' + name });
  }

  if (resource === 'dashboard') {
    const dayAgo = new Date(Date.now() - 86400000);
    const [orders, today, pending, pendingPay, products, lowStock, recent] = await Promise.all([
      prisma.order.findMany({ select: { total: true, status: true, paymentStatus: true } }),
      prisma.order.count({ where: { createdAt: { gte: dayAgo } } }),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.payment.count({ where: { status: 'PENDING' } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, stock: { lte: 5 } } }),
      prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 10 })]);
    return json({ totalOrders: orders.length, todayOrders: today, pendingOrders: pending, pendingPayments: pendingPay,
      totalOrderValue: orders.filter(o => o.status !== 'CANCELLED').reduce((a, o) => a + o.total, 0),
      collectedSales: orders.filter(o => o.paymentStatus === 'PAID' || o.status === 'DELIVERED').reduce((a, o) => a + o.total, 0),
      activeProducts: products, lowStockProducts: lowStock, recentOrders: recent });
  }

  if (resource === 'orders') {
    if (id === 'export.csv') {
      const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, include: { items: true } });
      return csvRes('orders.csv', orders.map(o => ({ order: o.orderNumber, date: o.createdAt.toISOString(), customer: o.customerName,
        phone: o.customerPhone, address: o.address, zone: o.deliveryZone, items: o.items.map(i => `${i.productName} x${i.quantity}`).join('; '),
        subtotal: o.subtotal, delivery: o.deliveryCharge, discount: o.discount, total: o.total,
        payment: o.paymentMethod, paymentStatus: o.paymentStatus, status: o.status })));
    }
    if (method === 'GET' && !id) {
      const sp = new URL(req.url).searchParams; const q = sp.get('search') || ''; const status = sp.get('status') || '';
      const where = { ...(status ? { status } : {}),
        ...(q ? { OR: [{ orderNumber: { contains: q } }, { customerName: { contains: q } }, { customerPhone: { contains: q } }] } : {}) };
      return json({ orders: await prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, take: 300, include: { items: true, payments: true } }) });
    }
    if (method === 'GET' && id) {
      const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payments: true, customer: true } });
      return order ? json({ order }) : json({ error: 'Not found' }, 404);
    }
    if (method === 'PATCH' && id) {
      const status = str(body.status);
      if (!['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].includes(status)) return json({ error: 'Invalid status' }, 400);
      const order = await prisma.$transaction(async (tx) => {
        const cur = await tx.order.findUnique({ where: { id }, include: { items: true } });
        if (!cur) throw new Error('Not found');
        // Only the request that really changes the status returns the stock, however many times the button is clicked.
        const cancelledNow = status === 'CANCELLED'
          && (await tx.order.updateMany({ where: { id, status: { not: 'CANCELLED' } }, data: { status } })).count === 1;
        if (cancelledNow) {
          for (const it of cur.items) {
            if (it.variantId) await tx.variant.updateMany({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } });
            else if (it.productId) await tx.product.updateMany({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
          }
        }
        return tx.order.update({ where: { id }, data: { status,
          paymentStatus: status === 'DELIVERED' && cur.paymentMethod === 'COD' ? 'PAID' : cur.paymentStatus } });
      });
      return json({ order });
    }
  }

  if (resource === 'payments') {
    if (method === 'GET') {
      const payments = await prisma.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 300,
        include: { order: { select: { id: true, orderNumber: true, customerName: true, customerPhone: true, total: true, paymentMethod: true, status: true } } } });
      const codOrders = await prisma.order.findMany({ where: { paymentMethod: 'COD' }, orderBy: { createdAt: 'desc' }, take: 100 });
      return json({ payments, codOrders });
    }
    if (method === 'PATCH' && id) {
      const status = str(body.status);
      if (!['PAID', 'REJECTED', 'PENDING'].includes(status)) return json({ error: 'Invalid status' }, 400);
      const pay = await prisma.$transaction(async (tx) => {
        const p = await tx.payment.update({ where: { id }, data: { status, note: str(body.note) } });
        await tx.order.update({ where: { id: p.orderId }, data: { paymentStatus: status === 'PAID' ? 'PAID' : status === 'REJECTED' ? 'REJECTED' : 'PENDING_VERIFICATION' } });
        return p;
      });
      return json({ payment: pay });
    }
  }

  if (resource === 'products') {
    if (id === 'export.csv') {
      const ps = await prisma.product.findMany({ include: { category: true, variants: true }, orderBy: { name: 'asc' } });
      return csvRes('products.csv', ps.map(p => ({ name: p.name, slug: p.slug, sku: p.sku || '', category: p.category?.name || '',
        price: p.price, regularPrice: p.regularPrice, stock: p.stock, variants: p.variants.length, rating: p.rating, reviews: p.reviewCount, active: p.isActive })));
    }
    if (id === 'merge' && method === 'POST') {
      const { keepId, mergeIds } = body;
      if (!keepId || !Array.isArray(mergeIds) || !mergeIds.length) return json({ error: 'Select products to merge' }, 400);
      await prisma.$transaction(async (tx) => {
        for (const mid of mergeIds) {
          if (mid === keepId) continue;
          const mp = await tx.product.findUnique({ where: { id: mid }, include: { variants: true } });
          if (!mp) continue;
          for (const v of mp.variants) await tx.variant.update({ where: { id: v.id }, data: { productId: keepId } });
          if (!mp.variants.length) await tx.variant.create({ data: { id: 'var_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            productId: keepId, name: mp.name, sku: mp.sku, price: mp.price, regularPrice: mp.regularPrice, stock: mp.stock, image: mp.image, images: mp.images } });
          const links = await tx.productCategory.findMany({ where: { productId: mid } });
          for (const l of links) await tx.productCategory.upsert({ where: { productId_categoryId: { productId: keepId, categoryId: l.categoryId } },
            create: { productId: keepId, categoryId: l.categoryId }, update: {} });
          await tx.product.delete({ where: { id: mid } });
        }
      });
      return json({ ok: true });
    }
    if (method === 'GET' && !id) {
      const sp = new URL(req.url).searchParams; const q = sp.get('search') || '';
      const where = q ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }] } : {};
      return json({ products: await prisma.product.findMany({ where, orderBy: { name: 'asc' }, take: 300,
        include: { variants: { orderBy: { sortOrder: 'asc' } }, category: true, categoryLinks: true } }) });
    }
    const productData = () => ({
      name: str(body.name), slug: slugify(body.slug || body.name), sku: str(body.sku) || null, brand: str(body.brand),
      price: Math.max(0, int(body.price)), regularPrice: Math.max(0, int(body.regularPrice)), stock: Math.max(0, int(body.stock)),
      image: str(body.image), images: JSON.stringify(Array.isArray(body.images) ? body.images.filter(Boolean) : []),
      description: str(body.description), specifications: JSON.stringify(body.specifications || {}),
      badge: str(body.badge), rating: Math.min(5, Math.max(0, Number(body.rating) || 0)), reviewCount: Math.max(0, int(body.reviewCount)),
      isActive: body.isActive !== false, categoryId: str(body.categoryId) || null, subCategoryId: str(body.subCategoryId) || null });
    const saveVariants = async (tx, productId) => {
      if (!Array.isArray(body.variants)) return;
      await tx.variant.deleteMany({ where: { productId } });
      for (const [i, v] of body.variants.entries()) {
        if (!str(v.name)) continue;
        await tx.variant.create({ data: { id: str(v.id) || 'var_' + Date.now() + '_' + i, productId, name: str(v.name), value: str(v.value),
          sku: str(v.sku) || null, price: Math.max(0, int(v.price)), regularPrice: Math.max(0, int(v.regularPrice)),
          stock: Math.max(0, int(v.stock)), image: str(v.image), images: JSON.stringify(v.images || []), isActive: v.isActive !== false, sortOrder: i } });
      }
    };
    const saveLinks = async (tx, productId, data) => {
      await tx.productCategory.deleteMany({ where: { productId } });
      const ids = [...new Set([data.categoryId, data.subCategoryId].filter(Boolean))];
      for (const cid of ids) await tx.productCategory.create({ data: { productId, categoryId: cid } }).catch(() => {});
    };
    if (method === 'POST' && !id) {
      const data = productData();
      if (!data.name || data.price <= 0) return json({ error: 'Name and price required' }, 400);
      const dup = await prisma.product.findFirst({ where: { OR: [{ slug: data.slug }, ...(data.sku ? [{ sku: data.sku }] : [])] } });
      if (dup) return json({ error: 'Slug or SKU already exists' }, 409);
      const p = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({ data: { id: 'prod_' + Date.now(), ...data } });
        await saveVariants(tx, created.id); await saveLinks(tx, created.id, data); return created;
      });
      return json({ product: p });
    }
    if (method === 'PUT' && id) {
      const data = productData();
      const dup = await prisma.product.findFirst({ where: { id: { not: id }, OR: [{ slug: data.slug }, ...(data.sku ? [{ sku: data.sku }] : [])] } });
      if (dup) return json({ error: 'Slug or SKU already exists' }, 409);
      const p = await prisma.$transaction(async (tx) => {
        const updated = await tx.product.update({ where: { id }, data });
        await saveVariants(tx, id); await saveLinks(tx, id, data); return updated;
      });
      return json({ product: p });
    }
    if (method === 'PATCH' && id && action === 'stock') {
      const delta = int(body.delta); const mode = str(body.mode);
      const p = await prisma.product.findUnique({ where: { id } });
      if (!p) return json({ error: 'Not found' }, 404);
      const stock = mode === 'out' ? 0 : Math.max(0, p.stock + (delta || 50));
      return json({ product: await prisma.product.update({ where: { id }, data: { stock } }) });
    }
    if (method === 'DELETE' && id) { await prisma.product.delete({ where: { id } }); return json({ ok: true }); }
  }

  if (resource === 'categories') {
    if (method === 'GET') return json({ categories: await prisma.category.findMany({ orderBy: [{ parentId: 'asc' }, { sortOrder: 'asc' }] }) });
    const data = () => ({ name: str(body.name), slug: slugify(body.slug || body.name), image: str(body.image),
      description: str(body.description), icon: str(body.icon), isActive: body.isActive !== false,
      sortOrder: int(body.sortOrder), parentId: str(body.parentId) || null });
    if (method === 'POST') { const d = data(); if (!d.name) return json({ error: 'Name required' }, 400);
      return json({ category: await prisma.category.create({ data: { id: (d.parentId ? 'sub-' : 'cat-') + d.slug + '-' + Date.now().toString(36), ...d } }) }); }
    if (method === 'PUT' && id) return json({ category: await prisma.category.update({ where: { id }, data: data() }) });
    if (method === 'DELETE' && id) { await prisma.category.delete({ where: { id } }); return json({ ok: true }); }
  }

  if (resource === 'groups') {
    if (method === 'GET') return json({ groups: await prisma.group.findMany({ orderBy: { sortOrder: 'asc' },
      include: { members: { orderBy: { sortOrder: 'asc' } } } }) });
    const save = async (tx, gid) => {
      if (Array.isArray(body.productIds)) {
        await tx.groupProduct.deleteMany({ where: { groupId: gid } });
        for (const [i, pid] of body.productIds.entries())
          await tx.groupProduct.create({ data: { groupId: gid, productId: pid, sortOrder: i } }).catch(() => {});
      }
    };
    const data = () => ({ name: str(body.name), slug: slugify(body.slug || body.name), description: str(body.description),
      image: str(body.image), isActive: body.isActive !== false, sortOrder: int(body.sortOrder) });
    if (method === 'POST') { const g = await prisma.$transaction(async (tx) => {
      const created = await tx.group.create({ data: { id: 'group_' + Date.now(), ...data() } }); await save(tx, created.id); return created; });
      return json({ group: g }); }
    if (method === 'PUT' && id) { const g = await prisma.$transaction(async (tx) => {
      const u = await tx.group.update({ where: { id }, data: data() }); await save(tx, id); return u; }); return json({ group: g }); }
    if (method === 'DELETE' && id) { await prisma.group.delete({ where: { id } }); return json({ ok: true }); }
  }

  if (resource === 'customers' && method === 'GET') {
    const customers = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' }, take: 300,
      include: { orders: { orderBy: { createdAt: 'desc' }, select: { id: true, orderNumber: true, total: true, status: true, createdAt: true } } } });
    return json({ customers: customers.map(c => ({ ...c, orderCount: c.orders.length,
      totalSpent: c.orders.filter(o => o.status !== 'CANCELLED').reduce((a, o) => a + o.total, 0) })) });
  }

  if (resource === 'coupons') {
    if (method === 'GET') return json({ coupons: await prisma.coupon.findMany({ orderBy: { code: 'asc' } }) });
    const data = () => ({ code: str(body.code).toUpperCase(), type: body.type === 'FIXED' ? 'FIXED' : 'PERCENT',
      value: Math.max(0, int(body.value)), minSubtotal: Math.max(0, int(body.minSubtotal)),
      maxDiscount: Math.max(0, int(body.maxDiscount)), isActive: body.isActive !== false,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null });
    if (method === 'POST') { const d = data(); if (!d.code || !d.value) return json({ error: 'Code and value required' }, 400);
      return json({ coupon: await prisma.coupon.create({ data: d }) }); }
    if (method === 'PUT' && id) return json({ coupon: await prisma.coupon.update({ where: { id }, data: data() }) });
    if (method === 'DELETE' && id) { await prisma.coupon.delete({ where: { id } }); return json({ ok: true }); }
  }

  if (resource === 'pages') {
    if (method === 'GET') return json({ pages: await prisma.page.findMany() });
    if (method === 'PUT' && id) return json({ page: await prisma.page.upsert({ where: { slug: id },
      update: { title: str(body.title), content: str(body.content) },
      create: { slug: id, title: str(body.title), content: str(body.content) } }) });
  }

  if (resource === 'settings') {
    if (method === 'GET') { const rows = await prisma.setting.findMany();
      return json({ settings: Object.fromEntries(rows.map(r => [r.key, r.value])) }); }
    if (method === 'PUT') {
      for (const [k, v] of Object.entries(body.settings || {}))
        await prisma.setting.upsert({ where: { key: k }, update: { value: String(v ?? '') }, create: { key: k, value: String(v ?? '') } });
      return json({ ok: true });
    }
  }

  if (resource === 'backup') {
    if (method === 'GET') {
      const [products, categories, groups, orders, customers, coupons, pages, settings, slides] = await Promise.all([
        prisma.product.findMany({ include: { variants: true, categoryLinks: true } }), prisma.category.findMany(),
        prisma.group.findMany({ include: { members: true } }), prisma.order.findMany({ include: { items: true, payments: true } }),
        prisma.customer.findMany(), prisma.coupon.findMany(), prisma.page.findMany(), prisma.setting.findMany(), prisma.heroSlide.findMany()]);
      const payload = { version: '2.0', exportedAt: new Date().toISOString(),
        counts: { products: products.length, categories: categories.length, orders: orders.length, customers: customers.length },
        data: { products, categories, groups, orders, customers, coupons, pages, settings, heroSlides: slides } };
      return new NextResponse(JSON.stringify(payload, null, 2), { headers: { 'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="jawatamart-backup.json"' } });
    }
    if (method === 'POST') { // restore from backup JSON (same shape as export)
      const d = body.data || body;
      if (!d.products || !d.categories) return json({ error: 'Invalid backup file' }, 400);
      await prisma.$transaction(async (tx) => {
        await tx.payment.deleteMany(); await tx.orderItem.deleteMany(); await tx.order.deleteMany();
        await tx.customer.deleteMany(); await tx.groupProduct.deleteMany(); await tx.group.deleteMany();
        await tx.productCategory.deleteMany(); await tx.variant.deleteMany(); await tx.product.deleteMany();
        await tx.category.deleteMany(); await tx.coupon.deleteMany(); await tx.page.deleteMany();
        await tx.setting.deleteMany(); await tx.heroSlide.deleteMany();
        for (const c of d.categories.filter(c => !c.parentId)) await tx.category.create({ data: c });
        for (const c of d.categories.filter(c => c.parentId)) await tx.category.create({ data: c });
        for (const p of d.products) { const { variants, categoryLinks, category, ...rest } = p;
          await tx.product.create({ data: rest });
          for (const v of variants || []) await tx.variant.create({ data: v });
          for (const l of categoryLinks || []) await tx.productCategory.create({ data: l }).catch(() => {}); }
        for (const g of d.groups || []) { const { members, ...rest } = g; await tx.group.create({ data: rest });
          for (const m of members || []) await tx.groupProduct.create({ data: m }).catch(() => {}); }
        for (const c of d.customers || []) await tx.customer.create({ data: c });
        for (const o of d.orders || []) { const { items, payments, customer, ...rest } = o;
          await tx.order.create({ data: rest });
          for (const it of items || []) await tx.orderItem.create({ data: it });
          for (const pay of payments || []) await tx.payment.create({ data: pay }); }
        for (const c of d.coupons || []) await tx.coupon.create({ data: c });
        for (const p of d.pages || []) await tx.page.create({ data: p });
        for (const s of d.settings || []) await tx.setting.create({ data: s });
        for (const s of d.heroSlides || []) await tx.heroSlide.create({ data: s });
      }, { timeout: 60000 });
      return json({ ok: true, restored: { products: d.products.length, orders: (d.orders || []).length } });
    }
  }
  return json({ error: 'Not found' }, 404);
}
// Any successful admin change drops the cached catalog so the storefront shows it on the next request.
async function mutate(req, ctx) {
  const res = await handler(req, ctx);
  if (res.ok) revalidateTag('catalog');
  return res;
}
export const GET = handler, POST = mutate, PUT = mutate, PATCH = mutate, DELETE = mutate;
