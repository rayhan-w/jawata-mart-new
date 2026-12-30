'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from './icons';
import { useCart, useCoupon, taka, post, feeFor, isBdMobile, CartLine, CouponField, FreeDelivery, Field, Choice, Row, Empty, PaymentFields, ProductCard } from './store';

export function CartPage() {
  const { items, ready, clear, subtotal, settings, count } = useCart();
  const [sure, setSure] = useState(false);
  const free = subtotal >= settings.freeDeliveryThreshold;
  if (!ready) return <main className="container"><h1 className="page-title">Shopping Cart</h1><div className="box wait" /></main>;
  if (!items.length) return (<main className="container"><h1 className="page-title">Shopping Cart</h1>
    <Empty icon="cart" title="Your cart is empty" text="Browse the shop and add what you like." href="/products" cta="Start Shopping" /></main>);
  return (<main className="container"><h1 className="page-title">Shopping Cart ({count})</h1>
    <div className="co">
      <div className="box">
        {items.map(i => <CartLine key={i.key} item={i} />)}
        <div className="cart-tools"><Link href="/products" className="link-btn"><Icon name="chevL" size={15} />Continue Shopping</Link>
          <button type="button" className="link-btn red" onBlur={() => setSure(false)} onClick={() => { if (sure) clear(); else setSure(true); }}><Icon name="trash" size={15} />{sure ? 'Tap again to clear cart' : 'Clear Cart'}</button></div>
      </div>
      <aside className="box sum">
        <h2>Summary</h2>
        <FreeDelivery subtotal={subtotal} settings={settings} />
        <Row label="Subtotal">{taka(subtotal)}</Row>
        <Row label="Delivery">{free ? 'FREE' : `${taka(settings.insideDhakaFee)} – ${taka(settings.outsideDhakaFee)}`}</Row>
        <Row label="Total before delivery" className="total">{taka(subtotal)}</Row>
        <Link href="/checkout" className="btn big">Proceed to Checkout</Link>
      </aside>
    </div></main>);
}

export function CheckoutPage() {
  const { items, ready, clear, subtotal, settings } = useCart(); const router = useRouter();
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [address, setAddress] = useState('');
  const [zone, setZone] = useState('INSIDE_DHAKA'); const [method, setMethod] = useState('COD');
  const [trx, setTrx] = useState(''); const [sender, setSender] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const coupon = useCoupon(subtotal);
  const free = subtotal >= settings.freeDeliveryThreshold, delivery = free ? 0 : feeFor(zone, settings);
  const total = subtotal - coupon.discount + delivery;
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!isBdMobile(phone)) { setErr('Please enter a valid 11-digit mobile number (01XXXXXXXXX)'); return; }
    setBusy(true);
    const { ok, data } = await post('/api/orders', { name, phone, address, zone, paymentMethod: method, trxId: trx, senderNumber: sender,
      couponCode: coupon.applied, items: items.map(i => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })) });
    if (!ok) { setBusy(false); setErr(data.error || 'Order failed'); return; }
    localStorage.removeItem('jm_coupon');
    router.push('/order-success?order=' + data.orderNumber + '&total=' + data.total);
    clear();
  };
  if (!ready || (busy && !items.length)) return <main className="container"><h1 className="page-title">Checkout</h1><div className="box wait" /></main>;
  if (!items.length) return (<main className="container"><h1 className="page-title">Checkout</h1>
    <Empty icon="cart" title="Your cart is empty" text="Add a product before checking out." href="/products" cta="Start Shopping" /></main>);
  return (<main className="container"><h1 className="page-title">Checkout</h1>
    <form onSubmit={submit} onChange={() => err && setErr('')} className="co">
      <div className="box">
        <h2><i>1</i>Delivery Details</h2>
        <div className="two-col">
          <Field label="Full Name"><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" minLength={2} required /></Field>
          <Field label="Mobile Number"><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" type="tel" inputMode="numeric" autoComplete="tel-national" required /></Field>
        </div>
        <Field label="Full Address"><textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} placeholder="House, road, area, thana, district" autoComplete="street-address" minLength={8} required /></Field>
        <fieldset className="fs"><legend className="lbl">Delivery Zone</legend>
          <div className="choices three">
            {[['INSIDE_DHAKA', 'Inside Dhaka'], ['NEARBY_DHAKA', 'Nearby Dhaka'], ['OUTSIDE_DHAKA', 'Outside Dhaka']].map(([v, t]) =>
              <Choice key={v} name="zone" checked={zone === v} onChange={() => setZone(v)} title={t} right={free ? 'FREE' : taka(feeFor(v, settings))} />)}
          </div></fieldset>
        <h2><i>2</i>Payment</h2>
        <PaymentFields {...{ method, setMethod, trx, setTrx, sender, setSender, settings }} />
      </div>
      <aside className="box sum">
        <h2><i>3</i>Your Order</h2>
        <div className="sum-lines">{items.map(i => <CartLine key={i.key} item={i} compact />)}</div>
        <CouponField coupon={coupon} />
        <Row label="Subtotal">{taka(subtotal)}</Row>
        {coupon.discount > 0 && <Row label="Coupon discount" className="good">−{taka(coupon.discount)}</Row>}
        <Row label="Delivery">{free ? 'FREE' : taka(delivery)}</Row>
        <Row label="Total" className="total">{taka(total)}</Row>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn big" disabled={busy}>{busy ? 'Placing Order…' : <><Icon name="check" size={18} />Place Order {taka(total)}</>}</button>
        <p className="help"><Icon name="phone" size={15} />Need help? Call <a href={`tel:${settings.phone}`}>{settings.phone}</a></p>
      </aside>
    </form></main>);
}

const STEPS = [['PENDING', 'Placed'], ['CONFIRMED', 'Confirmed'], ['PROCESSING', 'Packing'], ['SHIPPED', 'Shipped'], ['DELIVERED', 'Delivered']];
const words = (v) => String(v || '').replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
export function TrackOrder() {
  const [order, setOrder] = useState(''); const [phone, setPhone] = useState(''); const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setResult(null); setBusy(true);
    try {
      const r = await fetch(`/api/track?order=${encodeURIComponent(order)}&phone=${encodeURIComponent(phone)}`);
      const d = await r.json(); if (!r.ok) setErr(d.error || 'Order not found'); else setResult(d);
    } catch { setErr('No internet connection. Please try again.'); }
    setBusy(false);
  };
  const at = result ? STEPS.findIndex(([k]) => k === result.status) : -1;
  return (<main className="container narrow">
    <h1 className="page-title">Track Your Order</h1>
    <form className="box" onSubmit={submit}>
      <div className="two-col">
        <Field label="Order Number"><input value={order} onChange={e => setOrder(e.target.value)} placeholder="JM-1144" autoCapitalize="characters" required /></Field>
        <Field label="Mobile Number"><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" type="tel" inputMode="numeric" required /></Field>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn big" disabled={busy}><Icon name="track" size={18} />{busy ? 'Checking…' : 'Track Order'}</button>
    </form>
    {result && <div className="box">
      <h2>Order {result.orderNumber}</h2>
      {result.status === 'CANCELLED' ? <p className="err">This order was cancelled.</p>
        : <ol className="steps">{STEPS.map(([k, t], i) => <li key={k} className={i <= at ? 'on' : ''} aria-current={i === at ? 'step' : undefined}><i><Icon name="check" size={14} /></i>{t}</li>)}</ol>}
      {result.items?.map((it, i) => <Row key={i} label={`${it.productName} × ${it.quantity}`}>{taka(it.total)}</Row>)}
      <Row label="Payment">{result.paymentMethod === 'COD' ? 'Cash on Delivery' : result.paymentMethod}, {words(result.paymentStatus)}</Row>
      <Row label="Total" className="total">{taka(result.total)}</Row>
    </div>}
  </main>);
}

export function WishlistPage() {
  const { wishlist, ready } = useCart();
  return (<main className="container"><h1 className="page-title">My Wishlist{ready && wishlist.length > 0 ? ` (${wishlist.length})` : ''}</h1>
    {ready && (wishlist.length === 0
      ? <Empty icon="heart" title="Nothing saved yet" text="Tap the heart on any product to keep it here." href="/products" cta="Start Shopping" />
      : <div className="grid">{wishlist.map(p => <ProductCard key={p.id} p={p} />)}</div>)}
  </main>);
}
