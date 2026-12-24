'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Icon, { WhatsAppIcon } from './icons';
import { useCart, taka, Qty, PaymentFields } from './store';

export function ProductDetail({ p, related }) {
  const { add, setQuick, settings } = useCart(); const router = useRouter(); const sp = useSearchParams();
  const initial = p.variants.find(v => v.sku === sp.get('variant')) || p.variants.find(v => v.stock > 0) || p.variants[0] || null;
  const [variant, setVariant] = useState(initial);
  const [img, setImg] = useState(variant?.image || p.image);
  const [qty, setQty] = useState(1); const [tab, setTab] = useState('desc');
  const price = variant?.price ?? p.price, regular = variant?.regularPrice ?? p.regularPrice, stock = variant?.stock ?? p.stock;
  const gallery = [...new Set([variant?.image, ...(variant?.images || []), p.image, ...p.images].filter(Boolean))];
  const specs = Object.entries(p.specifications || {}).filter(([k]) => !k.startsWith('_'));
  return (<main className="container">
    <div className="breadcrumb"><Link href="/">Home</Link> / {p.categorySlug && <><Link href={`/category/${p.categorySlug}`}>{p.categoryName}</Link> / </>}{p.name}</div>
    <div className="pd">
      <div>
        <div className="pd-main"><img src={img} alt={p.name} /></div>
        <div className="thumbs">{gallery.map(g => (
          <button key={g} className={img === g ? 'on' : ''} onClick={() => setImg(g)}><img src={g} alt="" /></button>))}</div>
      </div>
      <div className="pd-info">
        <h1>{p.name}</h1>
        {p.reviewCount > 0
          ? <div className="rating" style={{ fontSize: 14, justifyContent: 'flex-start' }}><Icon name="star" size={14} /> {Number(p.rating).toFixed(1)} <span>({p.reviewCount} reviews)</span></div>
          : <div style={{ color: '#999' }}>No reviews yet</div>}
        <p style={{ color: '#666', fontSize: 14 }}>SKU: {variant?.sku || p.sku || '—'}{p.brand && p.brand !== 'Brand' ? ' · Brand: ' + p.brand : ''}</p>
        <div className="price pd-price">{taka(price)}{regular > price && <s>{taka(regular)}</s>}
          {regular > price && <span className="save-badge" style={{ position: 'static', marginLeft: 10, verticalAlign: 'middle' }}>Save {taka(regular - price)}</span>}</div>
        <div className={'stockline ' + (stock > 0 ? 'in' : 'out')} style={{ fontSize: 15 }}>{stock > 0 ? `In Stock (${stock} pcs available)` : 'Out of Stock'}</div>
        {p.variants.length > 0 && <><p style={{ fontWeight: 700, marginBottom: 4 }}>Colour / Variant:</p>
          <div className="var-row">{p.variants.map(v => (
            <button key={v.id} className={'var-btn' + (variant?.id === v.id ? ' on' : '')}
              onClick={() => { setVariant(v); setImg(v.image || p.image); router.replace(`/products/${p.slug}?variant=${encodeURIComponent(v.sku || '')}`, { scroll: false }); }}>
              {v.image && <img src={v.image} alt="" />}{v.name} · {taka(v.price)}{v.stock <= 0 ? ' (Stock Out)' : ''}
            </button>))}</div></>}
        <p style={{ fontWeight: 700, marginBottom: 6 }}>Quantity:</p>
        <Qty value={qty} max={stock} onChange={q => setQty(Math.max(1, q))} />
        <ul className="tick-list">
          <li><Icon name="check" size={18} /> Cash on Delivery — Pay when you receive your product</li>
          <li><Icon name="check" size={18} /> Home Delivery All Over Bangladesh</li>
          <li><Icon name="check" size={18} /> 7-day easy replacement</li>
        </ul>
        <div style={{ display: 'grid', gap: 10, marginTop: 8, maxWidth: 460 }}>
          <button className="btn" style={{ padding: 15, fontSize: 16 }} disabled={stock <= 0} onClick={() => add(p, variant, qty)}>
            <Icon name="cart" /> Add to Cart</button>
          <button className="btn navy" style={{ padding: 15, fontSize: 16 }} disabled={stock <= 0} onClick={() => setQuick({ ...p, variants: p.variants })}>
            <Icon name="bag" /> Buy Now — Order Now</button>
          <a className="btn green" style={{ padding: 14 }} target="_blank" rel="noreferrer"
            href={`https://wa.me/880${settings.phone.slice(1)}?text=${encodeURIComponent('I want to order this product: ' + p.name + ' (' + taka(price) + ')')}`}>
            <WhatsAppIcon /> Order on WhatsApp</a>
        </div>
        <div className="pd-trust">
          <span><Icon name="truck" size={19} /> Fast Delivery</span>
          <span><Icon name="refresh" size={19} /> 7 Days Return</span>
          <span><Icon name="shield" size={19} /> Secure Payment</span>
        </div>
        <div className="summary" style={{ marginTop: 18, maxWidth: 460 }}>
          <div className="row"><span>Delivery Charge</span><b>Dhaka {taka(settings.insideDhakaFee)} · Outside {taka(settings.outsideDhakaFee)}</b></div>
          <div className="row"><span>Free Delivery</span><b>{taka(settings.freeDeliveryThreshold)}+ orders</b></div>
          <div className="row"><span>Payment</span><b>Cash on Delivery / bKash / Nagad</b></div>
        </div>
      </div>
    </div>
    <div className="tabs">
      <button className={tab === 'desc' ? 'on' : ''} onClick={() => setTab('desc')}>Description</button>
      <button className={tab === 'spec' ? 'on' : ''} onClick={() => setTab('spec')}>Specifications</button>
      <button className={tab === 'rev' ? 'on' : ''} onClick={() => setTab('rev')}>Reviews ({p.reviewCount})</button>
    </div>
    {tab === 'desc' && (p.description
      ? <div className="prose" dangerouslySetInnerHTML={{ __html: p.description }} />
      : <div className="prose">{p.name} — Order from Jawata Mart with Cash on Delivery all over Bangladesh. For details, call: {settings.phone}</div>)}
    {tab === 'spec' && (specs.length > 0
      ? <table className="spec-table"><tbody>{specs.map(([k, v]) => <tr key={k}><td>{k}</td><td>{String(v)}</td></tr>)}</tbody></table>
      : <div className="prose">SKU: {variant?.sku || p.sku || '—'}{p.categoryName ? ' · Category: ' + p.categoryName : ''}</div>)}
    {tab === 'rev' && <div className="prose">{p.reviewCount > 0
      ? <>★ {Number(p.rating).toFixed(1)} / 5 — {p.reviewCount} customer ratings.</>
      : 'No reviews for this product yet.'}</div>}
    <div className="pd-sticky">
      <div className="pd-sticky-price">{taka(price)}{regular > price && <s>{taka(regular)}</s>}</div>
      <button className="btn" disabled={stock <= 0} onClick={() => setQuick({ ...p, variants: p.variants })}>
        <Icon name="bag" size={17} /> Buy Now — Order Now</button>
    </div>
    {related.length > 0 && <><div className="sec-head"><h2>Related Products</h2></div>
      <div className="grid">{related.map(r => <RelatedCard key={r.id} p={r} />)}</div></>}
  </main>);
}
import { ProductCard } from './store';
function RelatedCard({ p }) { return <ProductCard p={p} />; }

export function CartPage() {
  const { items, setQty, remove, clear, subtotal, settings } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  if (!items.length) return (<main className="container"><h1 className="page-title">Shopping Cart</h1>
    <div className="prose" style={{ textAlign: 'center' }}>Your cart is empty.<br /><br /><Link className="btn" href="/products">Continue Shopping</Link></div></main>);
  return (<main className="container"><h1 className="page-title">Shopping Cart</h1>
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 22, alignItems: 'start' }} className="cart-layout">
      <div className="summary">
        {items.map(i => (<div className="cart-item" key={i.key}>
          <img src={i.image} alt="" style={{ width: 80, height: 80 }} />
          <div style={{ flex: 1 }}><Link href={`/products/${i.slug}`} style={{ fontWeight: 700 }}>{i.name}</Link>
            <div style={{ color: '#fc6e02', fontWeight: 800, margin: '5px 0' }}>{taka(i.price)}</div>
            <Qty value={i.qty} max={i.stock} onChange={q => setQty(i.key, q)} /></div>
          <div style={{ textAlign: 'right' }}><b>{taka(i.price * i.qty)}</b><br />
            <button className="xbtn" style={{ fontSize: 13, color: '#d32f2f', fontWeight: 700 }} onClick={() => remove(i.key)}>Remove</button></div>
        </div>))}
        {!confirmClear
          ? <button className="btn outline" style={{ marginTop: 14 }} onClick={() => setConfirmClear(true)}>Clear Cart</button>
          : <span style={{ display: 'inline-flex', gap: 8, marginTop: 14, alignItems: 'center' }}>Clear all?
              <button className="btn" onClick={() => { clear(); setConfirmClear(false); }}>Yes, Clear</button>
              <button className="btn outline" onClick={() => setConfirmClear(false)}>Cancel</button></span>}
      </div>
      <div className="summary">
        <div className="row"><span>Subtotal</span><b>{taka(subtotal)}</b></div>
        <div className="row"><span>Delivery</span><b>{subtotal >= settings.freeDeliveryThreshold ? 'FREE' : 'Calculated by zone at checkout'}</b></div>
        <div className="row total"><span>Total</span><span>{taka(subtotal)}</span></div>
        <Link href="/checkout" className="btn" style={{ width: '100%', padding: 14, marginTop: 12 }}>Proceed to Checkout</Link>
      </div>
    </div></main>);
}

export function CheckoutPage() {
  const { items, setQty, remove, clear, subtotal, settings } = useCart(); const router = useRouter();
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [address, setAddress] = useState('');
  const [zone, setZone] = useState('INSIDE_DHAKA'); const [method, setMethod] = useState('COD');
  const [trx, setTrx] = useState(''); const [sender, setSender] = useState('');
  const [coupon, setCoupon] = useState(''); const [discount, setDiscount] = useState(0);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { const c = localStorage.getItem('jm_coupon'); if (c) setCoupon(c); }, []);
  const fee = zone === 'INSIDE_DHAKA' ? settings.insideDhakaFee : zone === 'NEARBY_DHAKA' ? settings.suburbsDhakaFee : settings.outsideDhakaFee;
  const delivery = subtotal >= settings.freeDeliveryThreshold ? 0 : fee;
  const total = subtotal - discount + delivery;
  const applyCoupon = async () => {
    const r = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: coupon, subtotal }) });
    const d = await r.json(); if (r.ok) setDiscount(d.discount); else { setDiscount(0); setErr(d.error || 'Invalid coupon'); }
  };
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!/^01[3-9]\d{8}$/.test(phone.replace(/\D/g, '').replace(/^880/, '0'))) { setErr('Please enter a valid 11-digit mobile number (01XXXXXXXXX)'); return; }
    setBusy(true);
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, address, zone, paymentMethod: method, trxId: trx, senderNumber: sender, couponCode: discount ? coupon : '',
        items: items.map(i => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })) }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { setErr(d.error || 'Order failed'); return; }
    clear(); localStorage.removeItem('jm_coupon');
    router.push('/order-success?order=' + d.orderNumber + '&total=' + d.total);
  };
  if (!items.length) return (<main className="container"><h1 className="page-title">Checkout</h1>
    <div className="prose" style={{ textAlign: 'center' }}>Your cart is empty.<br /><br /><Link className="btn" href="/products">Shop Now</Link></div></main>);
  return (<main className="container"><h1 className="page-title">Checkout</h1>
    <form onSubmit={submit} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 22, alignItems: 'start' }} className="cart-layout">
      <div className="summary">
        <h3 style={{ marginTop: 0 }}>Delivery Information</h3>
        <div className="field"><label>Full Name *</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
        <div className="field"><label>Mobile Number *</label><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required /></div>
        <div className="field"><label>Full Address *</label><textarea rows={3} value={address} onChange={e => setAddress(e.target.value)} placeholder="House/Holding, Road, Area, Thana, District" required /></div>
        <div className="field"><label>Delivery Zone *</label>
          <div className="radio-row">
            {[['INSIDE_DHAKA', 'Inside Dhaka', settings.insideDhakaFee],
              ['NEARBY_DHAKA', 'Nearby Dhaka', settings.suburbsDhakaFee],
              ['OUTSIDE_DHAKA', 'Outside Dhaka', settings.outsideDhakaFee]].map(([v, label, f]) => (
              <label key={v} className={zone === v ? 'sel' : ''}>
                <input type="radio" name="zone" checked={zone === v} onChange={() => setZone(v)} style={{ width: 'auto' }} />
                <span style={{ flex: 1 }}>{label}</span><b>{delivery === 0 ? 'FREE' : taka(f)}</b>
              </label>))}
          </div>
          {delivery === 0 && <p style={{ color: '#2e7d32', fontWeight: 700 }}>You are getting FREE delivery ({taka(settings.freeDeliveryThreshold)}+ orders)</p>}
        </div>
        <PaymentFields method={method} setMethod={setMethod} trx={trx} setTrx={setTrx} sender={sender} setSender={setSender} settings={settings} />
      </div>
      <div className="summary">
        <h3 style={{ marginTop: 0 }}>Order Summary</h3>
        {items.map(i => (<div className="cart-item" key={i.key}>
          <img src={i.image} alt="" />
          <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 14 }}>{i.name}</div>
            <div style={{ color: '#fc6e02', fontWeight: 800 }}>{taka(i.price * i.qty)}</div>
            <Qty value={i.qty} max={i.stock} onChange={q => setQty(i.key, q)} /></div>
          <button type="button" className="xbtn" onClick={() => remove(i.key)}>×</button>
        </div>))}
        <div style={{ display: 'flex', gap: 8, margin: '14px 0' }}>
          <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="Coupon code" style={{ flex: 1, border: '1.5px solid #d8d2c4', borderRadius: 6, padding: '10px 12px' }} />
          <button type="button" className="btn outline" onClick={applyCoupon}>Apply</button>
        </div>
        <div className="row"><span>Subtotal</span><b>{taka(subtotal)}</b></div>
        {discount > 0 && <div className="row" style={{ color: '#2e7d32' }}><span>Coupon Discount</span><b>−{taka(discount)}</b></div>}
        <div className="row"><span>Delivery Charge</span><b>{delivery === 0 ? 'FREE' : taka(delivery)}</b></div>
        <div className="row total"><span>Total Payable</span><span>{taka(total)}</span></div>
        {err && <p className="err">{err}</p>}
        <button className="btn" style={{ width: '100%', padding: 15, fontSize: 16, marginTop: 10 }} disabled={busy}>
          <Icon name="check" /> {busy ? 'Placing Order…' : `Place Order — ${taka(total)}`}</button>
        <p style={{ fontSize: 13, color: '#888', textAlign: 'center' }}>Cash on Delivery available · Hotline: {settings.phone}</p>
      </div>
    </form></main>);
}

export function TrackOrder() {
  const [order, setOrder] = useState(''); const [phone, setPhone] = useState(''); const [result, setResult] = useState(null); const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setResult(null);
    const r = await fetch(`/api/track?order=${encodeURIComponent(order)}&phone=${encodeURIComponent(phone)}`);
    const d = await r.json(); if (!r.ok) setErr(d.error || 'Order not found'); else setResult(d);
  };
  const steps = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  return (<main className="container" style={{ maxWidth: 640 }}>
    <h1 className="page-title">Track Your Order</h1>
    <form className="summary" onSubmit={submit}>
      <div className="field"><label>Order Number *</label><input value={order} onChange={e => setOrder(e.target.value)} placeholder="JM-1144" required /></div>
      <div className="field"><label>Mobile Number *</label><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" required /></div>
      {err && <p className="err">{err}</p>}
      <button className="btn" style={{ width: '100%', padding: 14 }}><Icon name="box" /> Track Order</button>
    </form>
    {result && <div className="summary" style={{ marginTop: 18 }}>
      <div className="row"><span>Order</span><b>{result.orderNumber}</b></div>
      <div className="row"><span>Status</span><b style={{ color: '#fc6e02' }}>{result.status}</b></div>
      <div className="row"><span>Payment</span><b>{result.paymentMethod} · {result.paymentStatus}</b></div>
      <div className="row"><span>Total</span><b>{taka(result.total)}</b></div>
      {result.status !== 'CANCELLED' && <div style={{ display: 'flex', gap: 4, marginTop: 16 }}>
        {steps.map((s, i) => <div key={s} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: 700,
          color: i <= steps.indexOf(result.status) ? '#fff' : '#888', background: i <= steps.indexOf(result.status) ? '#2e7d32' : '#eee',
          padding: '8px 2px', borderRadius: 5 }}>{s}</div>)}
      </div>}
      {result.items?.map((it, i) => <div className="row" key={i}><span>{it.productName} × {it.quantity}</span><b>{taka(it.total)}</b></div>)}
    </div>}
  </main>);
}

export function WishlistPage() {
  const { wishlist } = useCart();
  return (<main className="container"><h1 className="page-title">My Wishlist ({wishlist.length})</h1>
    {wishlist.length === 0
      ? <div className="prose" style={{ textAlign: 'center' }}>Your wishlist is empty. Tap the heart on a product card to save it here.<br /><br />
          <Link className="btn" href="/products">Shop Now</Link></div>
      : <div className="grid">{wishlist.map(p => <ProductCard key={p.id} p={p} />)}</div>}
  </main>);
}
