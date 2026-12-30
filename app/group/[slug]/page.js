import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getGroups } from '../../../lib/data';
import { toCard } from '../../../lib/catalog';
import { ProductCard, Empty } from '../../../components/store';
import Icon from '../../../components/icons';
export const dynamic = 'force-dynamic';
const find = async (slug) => (await getGroups()).find(g => g.slug === slug);
export async function generateMetadata({ params }) { return { title: (await find((await params).slug))?.name }; }
export default async function GroupPage({ params }) {
  const group = await find((await params).slug);
  if (!group) notFound();
  return (<main className="container">
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span><Icon name="chevR" size={13} />Collections</span></nav>
    <div className="shop-head"><h1>{group.name}</h1><span>{group.products.length} styles</span></div>
    {group.description && <p className="shop-intro">{group.description}</p>}
    {group.products.length ? <div className="grid">{group.products.map(p => <ProductCard key={p.id} p={toCard(p)} />)}</div>
      : <Empty title="Out of stock" text="Every style in this collection is sold out right now." href="/products" cta="View All Products" />}
  </main>);
}
