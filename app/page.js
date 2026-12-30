import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import { prisma } from '../lib/db';
import { getSettings, getCategories, getProducts, getGroups } from '../lib/data';
import { toCard, toNavCategories, thumb, discount, ownPhotosFirst } from '../lib/catalog';
import { categoryIcon } from '../lib/category-icons';
import { Hero, HomeFilter, Countdown, Rail } from '../components/home';
import { ProductCard } from '../components/store';
import { taka } from '../lib/util';
import Icon from '../components/icons';
export const dynamic = 'force-dynamic';

const getSlides = unstable_cache(() => prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' },
  select: { id: true, title: true, subtitle: true, image: true, link: true, ctaText: true } }), ['jm-slides'], { revalidate: 60, tags: ['catalog'] });

const Head = ({ title, href, children }) => (<div className="sec-head"><h2>{title}</h2>{children}{href && <Link href={href}>View All<Icon name="chevR" size={15} /></Link>}</div>);
const DealTile = ({ title, note, href, items, hot }) => (<Link href={href} className={'deal' + (hot ? ' hot' : '')}>
  <span className="deal-head"><b>{title}</b><small>{note}</small></span>
  <span className="deal-items">{items.slice(0, 3).map(p => <span key={p.id}><img src={p.image} alt="" width="76" height="76" /><b>{taka(p.price)}</b></span>)}</span>
</Link>);

export default async function Home() {
  const [settings, allCats, products, groups, slides] = await Promise.all([getSettings(), getCategories(), getProducts({ take: 100 }), getGroups(), getSlides()]);
  const cats = toNavCategories(allCats);
  const inStock = ownPhotosFirst(products.filter(p => p.stock > 0)).map(toCard);
  const deals = inStock.filter(p => discount(p) > 0).sort((a, b) => discount(b) - discount(a)).slice(0, 14);
  const maxOff = deals.length ? discount(deals[0]) : 0;
  const under500 = inStock.filter(p => p.price <= 500);
  const featured = cats.find(c => c.slug === 'winter-items') || [...cats].sort((a, b) => b.count - a.count)[0];
  const inCat = (slug) => inStock.filter(p => p.links.includes(slug));
  // One product per category first, so the small tiles don't show four colours of the same bag.
  const mixed = (list) => { const first = new Set(), a = [], b = []; for (const p of list) (first.has(p.links[0]) ? b : (first.add(p.links[0]), a)).push(p); return [...a, ...b]; };
  const hotTile = mixed(deals).slice(0, 3), flashTile = mixed(deals.filter(p => !hotTile.includes(p))).slice(0, 2), budgetTile = mixed(under500).slice(0, 3);
  const popular = inStock.slice(0, 12);
  const more = [...inStock.slice(12), ...popular];
  const rated = ownPhotosFirst(inStock.filter(p => p.reviewCount > 0 && p.rating >= 4.5).sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)).slice(0, 4);
  const combos = groups.filter(g => g.products.length > 0);
  const services = [['cash', 'Cash on Delivery'], ['truck', 'Home Delivery Nationwide'], ['refresh', '7-Day Replacement'], ['shield', '100% Authentic']];

  return (<main className="container home">
    <h1 className="sr">Jawata Mart online shopping</h1>
    <section className="zone">
      <aside className="vcat" aria-label="Shop by category">
        <h2><Icon name="menu" size={17} />Categories</h2>
        <ul>{cats.slice(0, 12).map(c => (<li key={c.id}>
          <Link href={`/category/${c.slug}`} prefetch={false}><Icon name={categoryIcon(c.slug)} size={18} /><span>{c.name}</span><Icon name="chevR" size={14} /></Link>
          <div className="fly">
            <Link href={`/category/${c.slug}`} prefetch={false} className="fly-head">{c.name}<small>{c.count} {c.count === 1 ? 'product' : 'products'}</small></Link>
            {c.children.length > 0 && <div className="fly-subs">{c.children.map(s => <Link key={s.id} href={`/category/${c.slug}?sub=${s.slug}`} prefetch={false}>{s.name}<small>{s.count}</small></Link>)}</div>}
            <div className="fly-items">{inCat(c.slug).slice(0, 4).map(p => (<Link key={p.id} href={`/products/${p.slug}`} prefetch={false}>
              <img src={p.image} alt="" width="96" height="96" loading="lazy" /><span>{p.name}</span><b>{taka(p.price)}</b></Link>))}</div>
          </div></li>))}</ul>
        <Link href="/products" className="vcat-all">All Products<Icon name="chevR" size={14} /></Link>
      </aside>
      <div className="zone-mid">
        <Hero slides={slides} />
        <div className="deals">
          <DealTile hot title="Hot Deals" note={`Up to ${maxOff}% OFF`} href="/products?offer=1" items={hotTile} />
          <DealTile title="Under ৳500" note={`${products.filter(p => p.price <= 500).length} products`} href="/products?max=500" items={budgetTile} />
          {featured && <DealTile title={featured.name} note={`${featured.count} ${featured.count === 1 ? 'product' : 'products'}`} href={`/category/${featured.slug}`} items={inCat(featured.slug).filter(p => !budgetTile.includes(p))} />}
        </div>
      </div>
      <aside className="zone-side">
        <div className="welcome">
          <h2>Welcome to Jawata Mart</h2>
          <p><Icon name="truck" size={18} /><span><b>FREE Delivery</b> on {taka(settings.freeDeliveryThreshold)}+</span></p>
          <p><Icon name="cash" size={18} /><span><b>Cash on Delivery</b> nationwide</span></p>
          <p><Icon name="shield" size={18} /><span><b>100% Authentic</b> products</span></p>
          <a href={`tel:${settings.phone}`} className="btn"><Icon name="phone" size={16} />{settings.phone}</a>
        </div>
        {deals.length > 1 && <Link href="/products?offer=1" className="flash-tile">
          <span className="flash-tile-h"><b><Icon name="bolt" size={17} />Flash Deals</b><Countdown /></span>
          <span className="flash-tile-i">{flashTile.map(p => <span key={p.id}><img src={p.image} alt="" width="100" height="100" /><b>{taka(p.price)}</b><em>-{discount(p)}%</em></span>)}</span>
        </Link>}
      </aside>
    </section>

    <div className="services">{services.map(([ic, t]) => <span key={t}><Icon name={ic} size={18} />{t}</span>)}
      <a href={`tel:${settings.phone}`}><Icon name="phone" size={17} />Hotline {settings.phone}</a></div>

    <section className="sec-cats">
      <Head title="Shop by Category" href="/products" />
      <div className="cats">{cats.map(c => (<Link key={c.id} href={`/category/${c.slug}`} prefetch={false} className="cat">
        <span className="cat-ph">{c.image ? <img src={c.image} alt="" width="84" height="84" loading="lazy" /> : <Icon name={categoryIcon(c.slug)} size={32} />}</span>
        <b>{c.name}</b><small>{c.count} {c.count === 1 ? 'product' : 'products'}</small></Link>))}
        <Link href="/products" className="cat"><span className="cat-ph all"><Icon name="grid" size={30} /></span><b>All Products</b><small>{products.length} products</small></Link>
      </div>
    </section>

    {deals.length > 0 && <section className="flash">
      <div className="sec-head"><h2><Icon name="bolt" size={22} />Flash Deals</h2><span className="ends"><span>Ends in</span><Countdown /></span><Link href="/products?offer=1">View All<Icon name="chevR" size={15} /></Link></div>
      <Rail>{deals.map(p => <ProductCard key={p.id} p={p} mini />)}</Rail>
    </section>}

    <section><Head title="Popular Products" href="/products" />
      <div className="grid">{popular.map(p => <ProductCard key={p.id} p={p} />)}</div></section>

    {combos.length > 0 && <section><Head title="Combo & Collection Deals" />
      <div className="combos">{combos.map(g => (<Link key={g.id} href={`/group/${g.slug}`} className="combo">
        <span className="combo-ph">{g.products.slice(0, 4).map(p => <img key={p.id} src={thumb(p.image)} alt="" width="120" height="120" loading="lazy" />)}</span>
        <b>{g.name}</b><small>{g.products.length} styles, from <em>{taka(Math.min(...g.products.map(p => p.price)))}</em></small></Link>))}</div></section>}

    <section><Head title="More to Love" href="/products" /><HomeFilter products={more} categories={cats} /></section>

    {rated.length > 0 && <section><Head title="Top Rated by Customers" href="/products?sort=rating" />
      <div className="rated">{rated.map(p => (<Link key={p.id} href={`/products/${p.slug}`} prefetch={false}>
        <img src={p.image} alt="" width="72" height="72" loading="lazy" />
        <span><span className="rating"><Icon name="star" size={15} />{Number(p.rating).toFixed(1)}<small>{p.reviewCount} ratings</small></span><b>{p.name}</b><em>{taka(p.price)}</em></span></Link>))}</div></section>}

    <section><Head title="Delivery Across Bangladesh" />
      <div className="zones">
        {[['Inside Dhaka', settings.insideDhakaFee, 'Same day / next day'], ['Nearby Dhaka', settings.suburbsDhakaFee, '1–2 business days'], ['Outside Dhaka', settings.outsideDhakaFee, '2–3 business days']].map(([t, f, d]) => (
          <div key={t}><Icon name="truck" size={24} /><span><b>{t}</b><small>{d}</small></span><strong>{taka(f)}</strong></div>))}
        <div className="free"><Icon name="gift" size={24} /><span><b>Free Delivery</b><small>All over Bangladesh</small></span><strong>{taka(settings.freeDeliveryThreshold)}+</strong></div>
      </div></section>
  </main>);
}
