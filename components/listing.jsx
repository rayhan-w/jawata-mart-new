import Link from 'next/link';
import Icon from './icons';
import { ProductCard, Empty } from './store';
import { categoryIcon } from '../lib/category-icons';
import { toCard, ownPhotosFirst } from '../lib/catalog';

export const RANGES = [['', 'All prices'], ['500', 'Under ৳500'], ['1000', '৳500 – ৳1,000'], ['2000', '৳1,000 – ৳2,000'], ['5000', '৳2,000 – ৳5,000'], ['99999', 'Above ৳5,000']];
const FLOOR = { 500: 0, 1000: 500, 2000: 1000, 5000: 2000, 99999: 5000 };
const SORTS = [['', 'Best Match'], ['price-asc', 'Price: Low to High'], ['price-desc', 'Price: High to Low'], ['rating', 'Top Rated']];
export const inRange = (max) => (p) => !FLOOR.hasOwnProperty(max) || (p.price <= Number(max) && p.price > FLOOR[max]);

/** Shop, category and search results: left filters, sort bar, dense grid. Filters are plain links, so they work before JS loads. */
export function Listing({ title, crumbs, base, sp, products, categories, active, sub, intro }) {
  const max = FLOOR.hasOwnProperty(sp.max) ? sp.max : '';
  const found = products.filter(inRange(max)), list = sp.sort ? found : ownPhotosFirst(found);
  const href = (extra) => {
    const q = new URLSearchParams(Object.entries({ search: sp.search, offer: sp.offer, sub: sp.sub, sort: sp.sort, max: sp.max, ...extra }).filter(([, v]) => v));
    return base + (q.size ? '?' + q : '');
  };
  const cat = categories.find(c => c.slug === active);
  const Filters = () => (<>
    <h3>Categories</h3>
    <ul className="side-cats">
      <li><Link href="/products" className={!active ? 'on' : ''}><Icon name="grid" size={17} /><span>All Products</span></Link></li>
      {categories.map(c => (<li key={c.id}><Link href={`/category/${c.slug}`} prefetch={false} className={active === c.slug ? 'on' : ''}><Icon name={categoryIcon(c.slug)} size={17} /><span>{c.name}</span><small>{c.count}</small></Link>
        {active === c.slug && c.children.length > 0 && <ul>{c.children.map(s => <li key={s.id}><Link href={`/category/${c.slug}?sub=${s.slug}`} className={sub === s.slug ? 'on' : ''}><span>{s.name}</span><small>{s.count}</small></Link></li>)}</ul>}</li>))}
    </ul>
    <h3>Price</h3>
    <ul className="side-price">{RANGES.map(([v, label]) => <li key={v}><Link href={href({ max: v })} scroll={false} aria-current={max === v ? 'true' : undefined} className={max === v ? 'on' : ''}><i />{label}</Link></li>)}</ul>
  </>);
  return (<main className="container">
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link>{(crumbs || []).map(([t, h]) => <span key={t}><Icon name="chevR" size={13} />{h ? <Link href={h}>{t}</Link> : t}</span>)}</nav>
    <div className="shop">
      <aside className="side" aria-label="Filters"><Filters /></aside>
      <section>
        <div className="shop-head"><h1>{title}</h1><span>{list.length} {list.length === 1 ? 'product' : 'products'}</span></div>
        {intro && <p className="shop-intro">{intro}</p>}
        {cat?.children.length > 0 && <div className="chips">
          <Link href={`/category/${cat.slug}`} aria-current={!sub ? 'true' : undefined}>All {cat.name}</Link>
          {cat.children.map(s => <Link key={s.id} href={`/category/${cat.slug}?sub=${s.slug}`} aria-current={sub === s.slug ? 'true' : undefined}>{s.name}</Link>)}</div>}
        <div className="sortbar">
          <span className="sort-l">Sort by</span>
          {SORTS.map(([v, label]) => <Link key={v} href={href({ sort: v })} scroll={false} aria-current={(sp.sort || '') === v ? 'true' : undefined}>{label}</Link>)}
        </div>
        <details className="filters-m"><summary><Icon name="filter" size={17} />Filter by category and price{max && <em>1</em>}</summary><div><Filters /></div></details>
        <div className="grid g5">{list.map((p, i) => <ProductCard key={p.id} p={toCard(p)} eager={i < 4} />)}</div>
        {!list.length && <Empty icon="search" title="No products found" text="Try another category, price range or search word." href="/products" cta="View All Products" />}
      </section>
    </div>
  </main>);
}
