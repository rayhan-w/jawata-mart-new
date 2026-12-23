import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getGroups } from '../../../lib/data';
import { ProductCard } from '../../../components/store';
export const dynamic = 'force-dynamic';
export default async function GroupPage({ params }) {
  const { slug } = await params;
  const group = (await getGroups()).find(g => g.slug === slug);
  if (!group) notFound();
  return (<main className="container">
    <div className="breadcrumb"><Link href="/">Home</Link> / Collection</div>
    <h1 className="page-title">{group.name}</h1>
    {group.description && <p style={{ color: '#666' }}>{group.description}</p>}
    <p style={{ color: '#777' }}>{group.products.length} styles available</p>
    <div className="grid">{group.products.map(p => <ProductCard key={p.id} p={p} />)}</div>
  </main>);
}
