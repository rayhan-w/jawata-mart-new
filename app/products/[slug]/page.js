import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getProductBySlug, getProducts } from '../../../lib/data';
import { toCard, toVariant, photo, thumb, ownPhotosFirst } from '../../../lib/catalog';
import { ProductDetail } from '../../../components/product';
export const dynamic = 'force-dynamic';
const load = cache(getProductBySlug);
export async function generateMetadata({ params }) {
  const p = await load((await params).slug);
  return p ? { title: p.name, description: `${p.name}. ৳${p.price.toLocaleString('en-IN')}, Cash on Delivery all over Bangladesh.` } : {};
}
const shots = (list) => [...new Set(list.filter(Boolean))].map(src => ({ src: photo(src), thumb: thumb(src) }));
export default async function ProductPage({ params }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const [same, all] = await Promise.all([getProducts({ categorySlug: p.categorySlug, take: 24 }), getProducts({ take: 100 })]);
  // Same category first, then popular products from other categories to fill two full rows.
  const seen = new Set([p.id]);
  const related = [...same, ...ownPhotosFirst(all)].filter(r => r.stock > 0 && !seen.has(r.id) && seen.add(r.id)).slice(0, 12).map(toCard);
  const product = { ...toCard(p), brand: p.brand, sku: p.sku, description: p.description, specifications: p.specifications,
    categoryName: p.categoryName, categorySlug: p.categorySlug, gallery: shots([p.image, ...p.images]),
    variants: p.variants.map(v => ({ ...toVariant(v), gallery: shots([v.image, ...v.images]) })) };
  return <ProductDetail p={product} related={related} />;
}
