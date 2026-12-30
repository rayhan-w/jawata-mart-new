import Link from 'next/link';
import Icon from './icons';
import { taka } from '../lib/util';

export default function Footer({ settings: s, categories }) {
  return (<footer className="footer"><div className="container">
    <div className="foot-cols">
      <div className="foot-brand">
        <img src="/logo-wide.webp" alt="Jawata Mart" width="144" height="48" loading="lazy" />
        <p>{s.tagline || 'Authentic Lifestyle, Organic & Household Products Across Bangladesh'}</p>
        <h3>We Accept</h3>
        <div className="pays"><span>Cash on Delivery</span><span>bKash</span><span>Nagad</span><span>Bank Transfer</span></div>
      </div>
      <div className="foot-cats"><h3>Categories</h3><div>{categories.slice(0, 14).map(c => <Link key={c.id} href={`/category/${c.slug}`} prefetch={false}>{c.name}</Link>)}</div></div>
      <div><h3>Customer Service</h3>
        <Link href="/track-order">Track Your Order</Link><Link href="/contact">Contact Us</Link><Link href="/about">About Us</Link>
        <Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link></div>
      <div className="foot-contact"><h3>Contact</h3>
        <a href={`tel:${s.phone}`}><Icon name="phone" size={16} />{s.phone}</a>
        <a href={`mailto:${s.email}`}><Icon name="mail" size={16} />{s.email}</a>
        <span><Icon name="pin" size={16} />{s.address}</span>
        <span><Icon name="truck" size={16} />Inside Dhaka {taka(s.insideDhakaFee)}, Nearby {taka(s.suburbsDhakaFee)}, Outside {taka(s.outsideDhakaFee)}. Free on {taka(s.freeDeliveryThreshold)}+</span></div>
    </div>
    <div className="foot-end">© {new Date().getFullYear()} Jawata Mart. All rights reserved.</div>
  </div></footer>);
}
