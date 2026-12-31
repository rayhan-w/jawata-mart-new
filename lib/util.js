export const imgUrl = (p) => {
  if (!p) return '/placeholder.svg';
  if (p.startsWith('http')) return p;
  // /uploads and /images are local files copied from jawatamart-assets.zip
  return p;
};
/** Stock photos do not show the real item, so a product whose main photo is one stays out of the store until it gets its own. */
export const STOCK_PHOTO = 'https://images.unsplash.com/';
export const isStockPhoto = (src) => String(src || '').startsWith(STOCK_PHOTO);
export const taka = (n) => '৳' + Number(n || 0).toLocaleString('en-IN');
export const parseJson = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
export const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
export const normPhone = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('880')) d = '0' + d.slice(3); return d; };
export const isBdMobile = (p) => /^01[3-9]\d{8}$/.test(normPhone(p));
export function serializeProduct(p) {
  if (!p) return null;
  const variants = (p.variants || []).filter(v => v.isActive).map(v => ({ ...v, image: imgUrl(v.image), images: parseJson(v.images, []).map(imgUrl) }));
  const stock = variants.length ? variants.reduce((a, v) => a + v.stock, 0) : p.stock;
  return { ...p, image: imgUrl(p.image), images: parseJson(p.images, []).map(imgUrl), specifications: parseJson(p.specifications, {}), variants, stock,
    categoryName: p.category?.name || '', categorySlug: p.category?.slug || '' };
}
