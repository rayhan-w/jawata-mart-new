import { notFound } from 'next/navigation';
import { getProducts, getCategories } from '../../../lib/data';
import { toNavCategories } from '../../../lib/catalog';
import { Listing } from '../../../components/listing';
export const dynamic = 'force-dynamic';
const find = async (slug) => (await getCategories()).find(c => c.slug === slug);
export async function generateMetadata({ params }) {
  const { slug } = await params; const cat = await find(slug);
  return { title: slug === 'all' ? 'All Products' : cat?.name, ...(cat?.description ? { description: cat.description } : {}) };
}
export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params; const raw = await searchParams;
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const categories = await getCategories(), nav = toNavCategories(categories);
  if (slug === 'all') return <Listing title="All Products" crumbs={[['All Products']]} base="/category/all" sp={sp}
    products={await getProducts({ sort: sp.sort || '', take: 100 })} categories={nav} />;
  const cat = categories.find(c => c.slug === slug);
  if (!cat) notFound();
  const sub = cat.children.find(s => s.slug === sp.sub);
  const products = await getProducts({ categorySlug: slug, subSlug: sub?.slug || '', sort: sp.sort || '', take: 100 });
  return <Listing title={sub ? sub.name : cat.name} crumbs={sub ? [[cat.name, `/category/${slug}`], [sub.name]] : [[cat.name]]}
    base={`/category/${slug}`} sp={sp} products={products} categories={nav} active={slug} sub={sub?.slug} intro={cat.description} />;
}
