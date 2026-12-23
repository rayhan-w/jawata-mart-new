import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '../../../lib/db';
import { getProducts, getCategories } from '../../../lib/data';
import { ProductCard } from '../../../components/store';
export const dynamic = 'force-dynamic';
export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params; const sp = await searchParams;
  if (slug === 'all') return (<main className="container"><h1 className="page-title">All Products</h1>
    <div className="grid">{(await getProducts({ take: 100 })).map(p => <ProductCard key={p.id} p={p} />)}</div></main>);
  const cat = await prisma.category.findFirst({ where: { slug, parentId: null }, include: { children: { orderBy: { sortOrder: 'asc' } } } });
  if (!cat) notFound();
  const products = await getProducts({ categorySlug: slug, subSlug: sp.sub || '', sort: sp.sort || '', take: 100 });
  const categories = await getCategories(); const full = categories.find(c => c.slug === slug);
  return (<main className="container">
    <div className="breadcrumb"><Link href="/">Home</Link> / {cat.name}</div>
    <h1 className="page-title">{cat.name}</h1>
    {cat.description && <p style={{ color: '#666', maxWidth: 760 }}>{cat.description}</p>}
    <div className="filterbar">
      <Link href={`/category/${slug}`}><button className={!sp.sub ? 'on' : ''}>All {cat.name}</button></Link>
      {(full?.children || []).filter(s => s.count > 0).map(s => (
        <Link key={s.id} href={`/category/${slug}?sub=${s.slug}`}><button className={sp.sub === s.slug ? 'on' : ''}>{s.name} ({s.count})</button></Link>))}
      <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
        <Link href={`/category/${slug}?sort=price-asc`}><button>Price: Low → High</button></Link>
        <Link href={`/category/${slug}?sort=price-desc`}><button>Price: High → Low</button></Link>
      </span>
    </div>
    <p style={{ color: '#777' }}>Showing {products.length} products</p>
    <div className="grid">{products.map(p => <ProductCard key={p.id} p={p} />)}</div>
    {products.length === 0 && <div className="prose" style={{ textAlign: 'center' }}>এই ক্যাটাগরিতে এখন কোনো পণ্য নেই।</div>}
  </main>);
}
