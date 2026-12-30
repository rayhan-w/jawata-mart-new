import Link from 'next/link';
import { taka } from '../../lib/util';
import { getSettings } from '../../lib/data';
import Icon from '../../components/icons';
export const metadata = { title: 'Order Placed' };
export default async function Page({ searchParams }) {
  const [sp, s] = await Promise.all([searchParams, getSettings()]);
  const total = Number(sp.total);
  return (<main className="container narrow placed">
    <span className="placed-ic"><Icon name="check" size={38} /></span>
    <h1>Thank you! Your order is placed</h1>
    <p>Our team will call you shortly to confirm it. For Cash on Delivery, pay when you receive your product.</p>
    <div className="box">
      <div className="row"><span>Order Number</span><b className="hot">{sp.order || '—'}</b></div>
      {total > 0 && <div className="row"><span>Total Payable</span><b>{taka(total)}</b></div>}
      <div className="row"><span>Hotline</span><b><a href={`tel:${s.phone}`}>{s.phone}</a></b></div>
    </div>
    <div className="foot-btns"><Link className="btn ghost big" href="/track-order">Track Order</Link><Link className="btn big" href="/products">Continue Shopping</Link></div>
  </main>);
}
