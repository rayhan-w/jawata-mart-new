import Link from 'next/link';
import { taka } from '../../lib/util';
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return (<main className="container" style={{ maxWidth: 620, textAlign: 'center', paddingTop: 40 }}>
    <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#2e7d32', color: '#fff', fontSize: 44,
      display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>✓</div>
    <h1 style={{ margin: '0 0 10px' }}>ধন্যবাদ! আপনার অর্ডার সফল হয়েছে</h1>
    <div className="summary" style={{ textAlign: 'left' }}>
      <div className="row"><span>Order Number</span><b style={{ color: '#fc6e02', fontSize: 19 }}>{sp.order || '—'}</b></div>
      {sp.total && <div className="row"><span>Total Payable</span><b>{taka(Number(sp.total))}</b></div>}
      <p style={{ color: '#666' }}>আমাদের টিম শীঘ্রই কল করে অর্ডারটি কনফার্ম করবে। পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন (Cash on Delivery)।</p>
    </div>
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 22 }}>
      <Link className="btn" href="/products">আরও কেনাকাটা করুন</Link>
      <Link className="btn outline" href="/track-order">Track Order</Link>
    </div>
  </main>);
}
