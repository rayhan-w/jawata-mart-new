import { notFound } from 'next/navigation';
import { getProductBySlug, getProducts } from '../../../lib/data';
import { ProductDetail } from '../../../components/pages-client';
export const dynamic = 'force-dynamic';
export default async function ProductPage({ params }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const related = (await getProducts({ categorySlug: p.categorySlug, take: 12 })).filter(r => r.id !== p.id && r.stock > 0).slice(0, 5);
  return <ProductDetail p={p} related={related} />;
}
