import { getProducts, getCategories } from '../../lib/data';
import { toNavCategories } from '../../lib/catalog';
import { Listing } from '../../components/listing';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop All Products' };
const one = (sp) => Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
export default async function Products({ searchParams }) {
  const sp = one(await searchParams);
  const [products, categories] = await Promise.all([
    getProducts({ search: sp.search || '', offer: sp.offer === '1', sort: sp.sort || '', take: 100 }), getCategories()]);
  const title = sp.offer === '1' ? 'Hot Deals' : sp.search ? `Results for “${sp.search}”` : 'All Products';
  return <Listing title={title} crumbs={[[sp.offer === '1' ? 'Hot Deals' : sp.search ? 'Search' : 'All Products']]} base="/products" sp={sp} products={products} categories={toNavCategories(categories)} />;
}
