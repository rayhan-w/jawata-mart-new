import { prisma } from './db';
import { unstable_cache } from 'next/cache';
import { serializeProduct, parseJson, isStockPhoto, STOCK_PHOTO } from './util';

const IN_STORE = { isActive: true, NOT: { image: { startsWith: STOCK_PHOTO } } };
const inStore = (p) => p.isActive && !isStockPhoto(p.image);

async function getSettingsUncached() {
  const rows = await prisma.setting.findMany();
  const s = Object.fromEntries(rows.map(r => [r.key, r.value]));
  return { storeName: 'Jawata Mart', phone: '01915210799', email: 'support@jawatamart.com', address: 'Sector-12, Uttara, Dhaka-1230',
    insideDhakaFee: 70, suburbsDhakaFee: 100, outsideDhakaFee: 130, freeDeliveryThreshold: 2000, ...s,
    insideDhakaFee: Number(s.insideDhakaFee ?? 70), suburbsDhakaFee: Number(s.suburbsDhakaFee ?? 100),
    outsideDhakaFee: Number(s.outsideDhakaFee ?? 130), freeDeliveryThreshold: Number(s.freeDeliveryThreshold ?? 2000) };
}
async function getCategoriesUncached() {
  const cats = await prisma.category.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } } });
  // Same rule as the category page, which also lists sold-out products, so the number shown always matches the page.
  const counts = await prisma.productCategory.groupBy({ by: ['categoryId'], _count: { productId: true },
    where: { product: IN_STORE } });
  const cmap = Object.fromEntries(counts.map(c => [c.categoryId, c._count.productId]));
  // Category tile photo: hand-picked correct local product photo per slug;
  // '' = clean icon+text tile (no suitable local photo, avoid wrong/stock images)
  const TILE = {
    'bag': '/uploads/cat-bag.jpg',
    'organic-food': '/uploads/cat-organic-food.jpg',
    'fashion': '/uploads/cat-fashion.jpg',
    'kids-toys': '/uploads/cat-kids-toys.jpg',
    'baby-shoes': '/uploads/cat-baby-shoes.jpg',
    'baby-items': '/uploads/cat-baby-items.jpg',
    'cosmetics-items': '/uploads/category-cosmetics.jpg',
    'home-tex': '', 'health-skin-care': '', 'islamic-items': '',
    'bed-sheet': '/uploads/1792349175248-Premium_Quality__Bed_Sheet.jpeg.webp',
    'educational-items': '/uploads/1792084804283-DIigital_LCD_Writing_Tab.jpeg.webp',
    'kitchen-items': '/uploads/clean/1789051394139.jpg',
    'winter-items': '/uploads/1796237618612-2.jfif.webp',
    'weather-items': '/uploads/clean/1789051394617.jpg',
    'gadget-items': '/uploads/1792077921362-Tracking_Device.jpeg.webp',
  };
  const links = await prisma.productCategory.findMany({ where: { product: { ...IN_STORE, stock: { gt: 0 } } },
    include: { product: { select: { image: true, categoryId: true, reviewCount: true } } } });
  const imgMap = {};
  for (const l of links) {
    if (!l.product.image || !l.product.image.startsWith('/')) continue;
    const score = (l.product.categoryId === l.categoryId ? 100000 : 0) + (l.product.reviewCount || 0);
    if (!imgMap[l.categoryId] || score > imgMap[l.categoryId].score) imgMap[l.categoryId] = { image: l.product.image, score };
  }
  return cats.filter(c => !c.parentId).map(c => ({ ...c,
    image: c.slug in TILE ? TILE[c.slug] : (imgMap[c.id]?.image || (c.image?.startsWith('/') ? c.image : '')),
    count: cmap[c.id] || 0,
    children: c.children.map(ch => ({ ...ch, count: cmap[ch.id] || 0 })) }));
}
async function getProductsUncached({ search = '', categorySlug = '', subSlug = '', offer = false, sort = '', take = 100 } = {}) {
  const where = { ...IN_STORE };
  if (search) {
    // Postgres `contains` is case-sensitive ("bag" would miss "Bag"); SQLite already ignores case and rejects `mode`.
    const like = { contains: search.trim(), ...(/^postgres/.test(process.env.DATABASE_URL || '') ? { mode: 'insensitive' } : {}) };
    where.OR = [{ name: like }, { sku: like }, { category: { name: like } }];
  }
  if (offer) where.regularPrice = { gt: 0 };
  if (categorySlug || subSlug) {
    const slug = subSlug || categorySlug;
    where.categoryLinks = { some: { category: { slug } } };
  }
  const orderBy = sort === 'price-asc' ? { price: 'asc' } : sort === 'price-desc' ? { price: 'desc' }
    : sort === 'rating' ? { rating: 'desc' } : [{ isBestSeller: 'desc' }, { reviewCount: 'desc' }, { createdAt: 'desc' }];
  let rows = await prisma.product.findMany({ where, orderBy, take, include: { variants: { orderBy: { sortOrder: 'asc' } }, category: true, categoryLinks: { include: { category: { select: { slug: true } } } } } });
  if (offer) rows = rows.filter(p => p.regularPrice > p.price);
  return rows.map(p => ({ ...serializeProduct(p), categoryLinks: (p.categoryLinks || []).map(l => l.category.slug) }));
}
export async function getProductBySlug(slug) {
  const p = await prisma.product.findUnique({ where: { slug }, include: { variants: { orderBy: { sortOrder: 'asc' } }, category: true } });
  return p && inStore(p) ? serializeProduct(p) : null;
}
async function getGroupsUncached() {
  const gs = await prisma.group.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' },
    include: { members: { orderBy: { sortOrder: 'asc' }, include: { product: { include: { variants: true, category: true } } } } } });
  return gs.map(g => ({ ...g, images: parseJson(g.images, []), products: g.members.filter(m => inStore(m.product)).map(m => serializeProduct(m.product)).filter(p => p.stock > 0) }));
}

// Catalog/settings cache 60s: thousands of ad visitors share DB results;
// order API still re-checks live price/stock in its transaction.
export const getSettings = unstable_cache(getSettingsUncached, ['jm-settings'], { revalidate: 60, tags: ['catalog'] });
export const getCategories = unstable_cache(getCategoriesUncached, ['jm-categories'], { revalidate: 60, tags: ['catalog'] });
export const getProducts = unstable_cache(getProductsUncached, ['jm-products'], { revalidate: 60, tags: ['catalog'] });
export const getGroups = unstable_cache(getGroupsUncached, ['jm-groups'], { revalidate: 60, tags: ['catalog'] });
