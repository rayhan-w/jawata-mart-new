import Link from 'next/link';
import { prisma } from '../lib/db';
import { getSettings, getCategories, getProducts, getGroups } from '../lib/data';
import { Hero, HomeFilter, TrustStrip, FlashSale } from '../components/home';
import { ProductCard } from '../components/store';
import { taka } from '../lib/util';
import Icon from '../components/icons';
export const dynamic = 'force-dynamic';
const REVIEWS = [
  ['Tasnim Akter', 'Dhanmondi, Dhaka', 'Super fast delivery to Dhaka! Got the Pampers diapers and Aveeno wash within 24 hours. Well packaged and 100% original.'],
  ['Roksana Begum', 'Chattogram City', 'Ordered Pure Organic Honey and Mustard Oil for my family. The aroma and purity are outstanding, exactly as displayed on the website.'],
  ['Mahmud Hossain', 'Sylhet Sadar', 'Bought the U-shaped pregnancy pillow for my wife. It relieved her back pain immediately. Customer support via hotline was exceptionally polite!'],
  ['Karim Uddin', 'Uttara, Dhaka', 'Paid with bKash Send Money. The verification was confirmed within 15 minutes and the parcel arrived the next morning. Highly recommended!'],
];
const CAT_ICON = {
  'bag': 'bag', 'organic-food': 'leaf', 'fashion': 'tag', 'kids-toys': 'star',
  'baby-dress': 'heart', 'baby-shoes': 'heart', 'baby-items': 'heart',
  'cosmetics-items': 'sparkle', 'home-tex': 'home', 'bed-sheet': 'home',
  'kitchen-items': 'box', 'winter-items': 'shield', 'gadget-items': 'bolt',
  'educational-items': 'doc', 'islamic-items': 'book', 'health-skin-care': 'shield',
  'weather-items': 'truck',
};
export default async function Home() {
  const [settings, categories, products, groups, slides] = await Promise.all([
    getSettings(), getCategories(), getProducts({ take: 100 }), getGroups(),
    prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })]);
  const inStock = products.filter(p => p.stock > 0);
  const cats = categories.filter(c => c.count > 0);
  const topSelling = [...inStock].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 12);
  const flashDeals = [...inStock].filter(p => p.regularPrice > p.price).sort((a,b)=>(1-b.price/b.regularPrice)-(1-a.price/a.regularPrice)).slice(0,10);
  const maxOff = flashDeals.length ? Math.round((1 - flashDeals[0].price / flashDeals[0].regularPrice) * 100) : 0;
  const promoCat = cats.find(c => c.slug === 'baby-items') || cats[0];
  return (<main className="container">
    {/* AliExpress-style hero zone: category menu | banner | promo panel */}
    <section className="hero-zone">
      <aside className="hero-cats" aria-label="Categories">
        <div className="hero-cats-head"><Icon name="menu" size={16} /> Categories</div>
        {cats.slice(0, 10).map(c => {
          const subs = (c.children || []).filter(s => s.count > 0);
          return (<div key={c.id} className="hero-cat-item">
            <Link href={`/category/${c.slug}`} className="hero-cat-row">
              <span className="hero-cat-ic"><Icon name={CAT_ICON[c.slug] || 'grid'} size={17} /></span>
              <span className="hero-cat-name">{c.name}</span>
              <Icon name="chevR" size={14} />
            </Link>
            <div className="hero-cat-fly">
              <Link href={`/category/${c.slug}`} className="fly-head">{c.name} <small>{c.count} products</small></Link>
              {subs.length > 0
                ? subs.slice(0, 12).map(s => (
                    <Link key={s.id} href={`/category/${c.slug}?sub=${s.slug}`}>{s.name} <small>({s.count})</small></Link>))
                : <Link href={`/category/${c.slug}`}>Shop all {c.name} →</Link>}
            </div>
          </div>);
        })}
        <Link href="/products" className="hero-cats-all">View All Categories <Icon name="chevR" size={14} /></Link>
      </aside>

      <div className="hero-center">
        <Hero slides={slides} />
        <div className="hero-mini-row">
          <Link href="/products?offer=1" className="hero-mini hot">
            <Icon name="flame" size={20} /><span><b>Hot Deals</b><small>Up to {maxOff}% OFF today</small></span>
          </Link>
          <Link href="/products" className="hero-mini">
            <Icon name="truck" size={20} /><span><b>Free Delivery</b><small>On {taka(settings.freeDeliveryThreshold)}+ orders</small></span>
          </Link>
          <Link href="/track-order" className="hero-mini">
            <Icon name="box" size={20} /><span><b>Track Order</b><small>Check your parcel status</small></span>
          </Link>
        </div>
      </div>

      <aside className="hero-promo">
        <div className="welcome-card">
          <b>Welcome to Jawata Mart</b>
          <span><Icon name="truck" size={15} /> FREE Delivery on {taka(settings.freeDeliveryThreshold)}+</span>
          <span><Icon name="cash" size={15} /> Cash on Delivery nationwide</span>
          <span><Icon name="shield" size={15} /> 100% Authentic products</span>
          <a href={`tel:${settings.phone}`} className="welcome-call"><Icon name="phone" size={15} /> Hotline: {settings.phone}</a>
        </div>
        <Link href="/products?offer=1" className="promo-tile deal">
          <span className="promo-tile-tag">Flash Deals</span>
          <b>Up to {maxOff}% OFF</b>
          <small>Ends tonight — shop now →</small>
        </Link>
        {promoCat && <Link href={`/category/${promoCat.slug}`} className="promo-tile cat">
          {promoCat.image && <img src={promoCat.image} alt="" loading="lazy" />}
          <span><b>{promoCat.name}</b><small>{promoCat.count} products in stock →</small></span>
        </Link>}
      </aside>
    </section>

    <div className="service-strip">
      <span><Icon name="cash" size={16} /> Cash on Delivery</span>
      <span><Icon name="truck" size={16} /> Home Delivery All Over Bangladesh</span>
      <span><Icon name="refresh" size={16} /> Easy 7-Day Replacement</span>
      <span><Icon name="shield" size={16} /> 100% Authentic</span>
      <a href={`tel:${settings.phone}`}><Icon name="phone" size={15} /> Hotline: {settings.phone}</a>
    </div>

    <section>
      <div className="sec-head"><h2>Shop by Category</h2><Link href="/products">VIEW ALL →</Link></div>
      <div className="cat-strip">
        {cats.slice(0, 8).map(c => (
          <Link key={c.id} href={`/category/${c.slug}`} className="cat-tile">
            {c.image ? <img src={c.image} alt={c.name} loading="lazy" /> : <span className="cat-icon">{c.name.charAt(0)}</span>}<span className="cat-name">{c.name}</span><small>{c.count} products</small>
          </Link>))}
      </div>
    </section>

    {flashDeals.length > 0 && <section className="flash-panel"><FlashSale />
      <div className="flash-row">{flashDeals.map(p => <ProductCard key={p.id} p={p} />)}</div></section>}

    <div className="sec-head"><h2>Top Selling</h2><Link href="/products">VIEW ALL →</Link></div>
    <div className="grid grid6">{topSelling.map(p => <ProductCard key={p.id} p={p} />)}</div>

    {groups.length > 0 && <>
      <div className="sec-head"><h2>Combo &amp; Collection Deals</h2><Link href="/products">VIEW ALL →</Link></div>
      <div className="group-grid">
        {groups.map(g => (
          <Link key={g.id} href={`/group/${g.slug}`} className="group-card">
            <img src={g.products[0]?.image || g.image || '/placeholder.svg'} alt={g.name} loading="lazy" />
            <div><b>{g.name}</b><span>{g.products.length} styles available</span></div>
          </Link>))}
      </div>
    </>}

    <div className="sec-head"><h2>More to Love</h2><Link href="/products">VIEW ALL →</Link></div>
    <HomeFilter products={products} categories={categories} />

    <div className="promo">
      <div><h2>FREE Delivery on {taka(settings.freeDeliveryThreshold)}+ Orders</h2>
      <p>Cash on Delivery all over Bangladesh · Hotline: {settings.phone}</p></div>
      <Link href="/products?offer=1" className="btn">View Offer Zone →</Link>
    </div>
    <TrustStrip />
    <div className="sec-head"><h2>Delivery Across Bangladesh</h2></div>
    <div className="delivery">
      <div><b>Inside Dhaka</b><div className="amt">{taka(settings.insideDhakaFee)}</div><span>Same Day / Next Day Delivery</span></div>
      <div><b>Nearby Dhaka</b><div className="amt">{taka(settings.suburbsDhakaFee)}</div><span>1–2 Business Days</span></div>
      <div><b>Outside Dhaka</b><div className="amt">{taka(settings.outsideDhakaFee)}</div><span>2–3 Business Days · Free over {taka(settings.freeDeliveryThreshold)}</span></div>
    </div>
    <section>
    <div className="sec-head"><h2>Trusted by Bangladeshi Families</h2></div>
    <div className="reviews">{REVIEWS.map(([name, area, text]) => (
      <div className="review" key={name}><div className="stars">★★★★★</div><p>“{text}”</p><b>{name}</b><span>{area}</span></div>))}</div>
    </section>
  </main>);
}
