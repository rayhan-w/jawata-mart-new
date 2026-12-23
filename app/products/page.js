import Link from 'next/link';
import { getProducts, getCategories } from '../../lib/data';
import { ProductCard } from '../../components/store';
export const dynamic = 'force-dynamic';
const RANGES = [['', 'All Prices'], ['500', 'Under ৳500'], ['1000', '৳500 – ৳1,000'], ['2000', '৳1,000 – ৳2,000'], ['5000', '৳2,000 – ৳5,000'], ['99999', 'Above ৳5,000']];
export default async function Products({ searchParams }) {
  const sp = await searchParams;
  const [all, categories] = await Promise.all([
    getProducts({ search: sp.search || '', offer: sp.offer === '1', sort: sp.sort || '', take: 100 }), getCategories()]);
  const max = Number(sp.max) || 0;
  const products = max ? all.filter(p => p.price <= max && (max <= 500 || p.price > (max === 1000 ? 500 : max === 2000 ? 1000 : max === 5000 ? 2000 : 5000))) : all;
  const qs = (extra) => '/products?' + new URLSearchParams({ ...sp, ...extra }).toString();
  return (<main className="container">
    <div className="breadcrumb"><Link href="/">Home</Link> / Shop</div>
    <h1 className="page-title">{sp.offer === '1' ? 'Offer Zone' : sp.search ? `Search: “${sp.search}”` : 'Shop All Products'}</h1>
    <div className="shop-layout">
      <aside className="sidebar">
        <h3>Categories</h3>
        <Link href="/products"><span>All Products</span><span>{all.length}</span></Link>
        {categories.filter(c => c.count > 0).map(c => (
          <Link key={c.id} href={`/category/${c.slug}`}><span>{c.name}</span><span>{c.count}</span></Link>))}
        <h3 style={{ marginTop: 22 }}>Price Range</h3>
        {RANGES.map(([v, label]) => (
          <Link key={v} href={qs({ max: v })} style={{ color: (sp.max || '') === v ? '#fc6e02' : undefined, fontWeight: (sp.max || '') === v ? 800 : 400 }}>
            <span>{(sp.max || '') === v ? '● ' : '○ '}{label}</span></Link>))}
      </aside>
      <section>
        <div className="filterbar">
          <span style={{ color: '#777', fontSize: 14, alignSelf: 'center' }}>Showing {products.length} products</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link href={qs({ sort: '' })}><button className={!sp.sort ? 'on' : ''}>Popularity</button></Link>
            <Link href={qs({ sort: 'price-asc' })}><button className={sp.sort === 'price-asc' ? 'on' : ''}>Price: Low → High</button></Link>
            <Link href={qs({ sort: 'price-desc' })}><button className={sp.sort === 'price-desc' ? 'on' : ''}>Price: High → Low</button></Link>
            <Link href={qs({ sort: 'rating' })}><button className={sp.sort === 'rating' ? 'on' : ''}>Top Rated</button></Link>
          </span>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))' }}>
          {products.map(p => <ProductCard key={p.id} p={p} />)}</div>
        {products.length === 0 && <div className="prose" style={{ textAlign: 'center' }}>কোনো পণ্য পাওয়া যায়নি। <Link href="/products" style={{ color: '#fc6e02', fontWeight: 700 }}>সব পণ্য দেখুন</Link></div>}
      </section>
    </div>
  </main>);
}
