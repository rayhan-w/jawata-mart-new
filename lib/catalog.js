// Server-only helpers that shape DB rows into the small objects the storefront ships to the browser.
import THUMBS from './thumbs.json';

const unsplash = (src, size) => {
  const u = new URL(src);
  u.searchParams.set('w', size); u.searchParams.set('h', size); u.searchParams.set('fit', 'crop');
  u.searchParams.set('q', '70'); u.searchParams.set('auto', 'format');
  return u.toString();
};
const isStock = (src) => String(src || '').startsWith('https://images.unsplash.com/');

/** 480px copy for cards and thumbnails; falls back to the original for photos uploaded after the last `npm run thumbs`. */
export const thumb = (src) => isStock(src) ? unsplash(src, 480)
  : THUMBS[src] ? `/thumbs/${THUMBS[src].replace('L', '')}.webp` : src;
/** Up to 1000px copy for the product gallery. */
export const photo = (src) => isStock(src) ? unsplash(src, 1000)
  : THUMBS[src]?.endsWith('L') ? `/thumbs/${THUMBS[src].slice(0, -1)}-l.webp` : src;

export const toCard = (p) => ({
  id: p.id, slug: p.slug, name: p.name, image: thumb(p.image), price: p.price, regularPrice: p.regularPrice,
  stock: p.stock, rating: p.rating, reviewCount: p.reviewCount, links: p.categoryLinks || [],
  variants: (p.variants || []).map(toVariant),
});
export const toVariant = (v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price, regularPrice: v.regularPrice, stock: v.stock, image: v.image ? thumb(v.image) : '' });

export const discount = (p) => p.regularPrice > p.price ? Math.round((1 - p.price / p.regularPrice) * 100) : 0;

/** Own photography first: a few old listings still use stock photos that don't show the real item. Order is otherwise kept. */
export const ownPhotosFirst = (list) => [...list.filter(p => !isStock(p.image)), ...list.filter(p => isStock(p.image))];

export const toNavCategories = (categories) => categories.filter(c => c.count > 0).map(c => ({
  id: c.id, slug: c.slug, name: c.name, count: c.count, image: c.image ? thumb(c.image) : '',
  children: c.children.filter(s => s.count > 0).map(s => ({ id: s.id, slug: s.slug, name: s.name, count: s.count })),
}));

// Settings are a free-form admin table that also holds server-only values (CAPI token, gateway ids).
// Only these keys may reach the browser.
const PUBLIC_SETTINGS = ['storeName', 'phone', 'email', 'address', 'tagline', 'insideDhakaFee', 'suburbsDhakaFee', 'outsideDhakaFee',
  'freeDeliveryThreshold', 'bkashMerchantNumber', 'nagadMerchantNumber'];
export const publicSettings = (s) => Object.fromEntries(PUBLIC_SETTINGS.filter(k => s[k] !== undefined).map(k => [k, s[k]]));
