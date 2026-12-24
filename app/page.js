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
export default async function Home() {
  const [settings, categories, products, groups, slides] = await Promise.all([
    getSettings(), getCategories(), getProducts({ take: 100 }), getGroups(),
    prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })]);
  const inStock = products.filter(p => p.stock > 0);
  const topSelling = [...inStock].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 10);
  const flashDeals = [...inStock].filter(p => p.regularPrice > p.price).sort((a,b)=>(1-b.price/b.regularPrice)-(1-a.price/a.regularPrice)).slice(0,10);
  return (<main className="container">
    <Hero slides={slides} />
    <div className="offer-strip">
      <span><Icon name="cash" size={17} /> Cash on Delivery</span>
      <span><Icon name="truck" size={17} /> Home Delivery All Over Bangladesh</span>
      <span><Icon name="tag" size={17} /> FREE Delivery on {taka(settings.freeDeliveryThreshold)}+ Orders</span>
      <a href={`tel:${settings.phone}`}><Icon name="phone" size={16} /> Hotline: {settings.phone}</a>
    </div>
    <section>
    <div className="sec-head"><h2>Popular Categories</h2><Link href="/products">VIEW ALL →</Link></div>
    <div className="cat-strip">
      {categories.filter(c => c.count > 0).slice(0, 8).map(c => (
        <Link key={c.id} href={`/category/${c.slug}`} className="cat-tile">
          {c.image ? <img src={c.image} alt={c.name} loading="lazy" /> : <span className="cat-icon">{c.name.charAt(0)}</span>}<span className="cat-name">{c.name}</span><small>{c.count} products</small>
        </Link>))}
    </div>
    </section>
    {flashDeals.length > 0 && <section className="flash-panel"><FlashSale />
      <div className="flash-row">{flashDeals.map(p => <ProductCard key={p.id} p={p} />)}</div></section>}
    <div className="sec-head"><h2>Top Selling Products</h2><Link href="/products">VIEW ALL →</Link></div>
    <div className="grid">{topSelling.map(p => <ProductCard key={p.id} p={p} />)}</div>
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
    <div className="promo">
      <div><h2>FREE Delivery on {taka(settings.freeDeliveryThreshold)}+ Orders</h2>
      <p>Cash on Delivery all over Bangladesh · Hotline: {settings.phone}</p></div>
      <Link href="/products?offer=1" className="btn">View Offer Zone →</Link>
    </div>
    <div className="sec-head"><h2>All Categories &amp; Products</h2><Link href="/products">VIEW ALL →</Link></div>
    <HomeFilter products={products} categories={categories} />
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
