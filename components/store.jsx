'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Icon, { WhatsAppIcon } from './icons';
import { DISTRICTS, zoneForDistrict } from '../lib/districts';
import { Header, MobileBar, SideRail } from './shell';

const num = (n) => Number(n || 0).toLocaleString('en-IN');
export const taka = (n) => '৳' + num(n);
export const Price = ({ value, className = '' }) => <span className={'money ' + className}><i>৳</i>{num(value)}</span>;
export const waLink = (phone, text) => `https://wa.me/880${String(phone).slice(1)}${text ? '?text=' + encodeURIComponent(text) : ''}`;
export const isBdMobile = (v) => /^01[3-9]\d{8}$/.test(String(v).replace(/\D/g, '').replace(/^880/, '0'));
export const feeFor = (zone, s) => zone === 'INSIDE_DHAKA' ? s.insideDhakaFee : zone === 'NEARBY_DHAKA' ? s.suburbsDhakaFee : s.outsideDhakaFee;

/** POST JSON and always resolve, so a dropped mobile connection never leaves a button stuck on "Placing order". */
export async function post(url, body) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, data };
  } catch { return { ok: false, data: { error: 'No internet connection. Please check your network and try again.' } }; }
}

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);
const load = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };

export function CartProvider({ settings, categories, footer, children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [quick, setQuickState] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  useEffect(() => { setItems(load('jm_cart')); setWishlist(load('jm_wishlist')); setReady(true); }, []);
  useEffect(() => { if (ready) localStorage.setItem('jm_cart', JSON.stringify(items)); }, [items, ready]);
  useEffect(() => { if (ready) localStorage.setItem('jm_wishlist', JSON.stringify(wishlist)); }, [wishlist, ready]);

  const toggleWish = (p) => setWishlist(prev => prev.some(w => w.id === p.id) ? prev.filter(w => w.id !== p.id)
    : [...prev, { id: p.id, slug: p.slug, name: p.name, image: p.image, price: p.price, regularPrice: p.regularPrice,
      stock: p.stock, rating: p.rating, reviewCount: p.reviewCount, variants: p.variants || [] }]);
  const add = (p, variant = null, qty = 1, openDrawer = true) => {
    const key = p.id + ':' + (variant?.id || '');
    setItems(prev => {
      const ex = prev.find(i => i.key === key);
      if (ex) return prev.map(i => i.key === key ? { ...i, qty: Math.min(i.qty + qty, i.stock || 999) } : i);
      return [...prev, { key, productId: p.id, variantId: variant?.id || '', slug: p.slug, name: p.name + (variant ? ' — ' + variant.name : ''),
        image: variant?.image || p.image, price: variant?.price ?? p.price, regularPrice: variant?.regularPrice ?? p.regularPrice,
        stock: variant?.stock ?? p.stock, qty }];
    });
    if (openDrawer) setOpen(true);
  };
  const setQty = (key, qty) => setItems(prev => qty <= 0 ? prev.filter(i => i.key !== key) : prev.map(i => i.key === key ? { ...i, qty: Math.min(qty, i.stock || 999) } : i));
  const remove = (key) => setItems(prev => prev.filter(i => i.key !== key));
  const clear = () => setItems([]);
  const setQuick = (product, preset = {}) => setQuickState(product ? { product, ...preset } : null);
  const count = items.reduce((a, i) => a + i.qty, 0);
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const value = { items, ready, add, setQty, remove, clear, count, subtotal, open, setOpen, setQuick, settings, wishlist, toggleWish };

  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
  return (<CartCtx.Provider value={value}>
    <Header settings={settings} categories={categories} />
    {children}
    {footer}
    <SideRail settings={settings} />
    <MobileBar settings={settings} />
    {open && <CartDrawer />}
    {quick && <QuickOrder {...quick} onClose={() => setQuickState(null)} />}
  </CartCtx.Provider>);
}

/** Native <dialog>: focus trap, Esc and inert background come from the browser. kind = 'center' | 'right' | 'left'. */
export function Dialog({ kind = 'center', label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (<dialog ref={ref} className={'dlg dlg-' + kind} aria-label={label}
    onCancel={(e) => { e.preventDefault(); onClose(); }}
    onClick={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="dlg-in">{children}</div>
  </dialog>);
}
export const DialogHead = ({ title, onClose, children }) => (<div className="dlg-head"><h2>{title}</h2>{children}
  <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" size={20} /></button></div>);

export function Qty({ value, onChange, max = 999, min = 0 }) {
  return (<span className="qty">
    <button type="button" aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" size={15} /></button>
    <span aria-live="polite">{value}</span>
    <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(Math.min(value + 1, max))}><Icon name="plus" size={15} /></button>
  </span>);
}

/** Coupon shared by the cart drawer and checkout. Re-checked on the server whenever the subtotal changes. */
export function useCoupon(subtotal) {
  const [code, setCode] = useState(''); const [applied, setApplied] = useState('');
  const [discount, setDiscount] = useState(0); const [msg, setMsg] = useState(null);
  useEffect(() => { const c = localStorage.getItem('jm_coupon'); if (c) { setCode(c); setApplied(c); } }, []);
  useEffect(() => {
    if (!applied || !subtotal) { setDiscount(0); return; }
    let live = true;
    post('/api/coupon', { code: applied, subtotal }).then(({ ok, data }) => {
      if (!live) return;
      setDiscount(ok ? data.discount : 0);
      setMsg(ok ? { ok, text: `Coupon ${data.code} applied: −${taka(data.discount)}` } : { ok, text: data.error || 'Invalid coupon' });
      if (ok) localStorage.setItem('jm_coupon', data.code);
    });
    return () => { live = false; };
  }, [applied, subtotal]);
  const apply = () => { const c = code.trim().toUpperCase(); setMsg(null); if (!c) localStorage.removeItem('jm_coupon'); setApplied(c); };
  return { code, setCode, apply, discount, applied: discount > 0 ? applied : '', msg };
}
export function CouponField({ coupon }) {
  return (<div className="coupon">
    <div className="coupon-row">
      <Icon name="ticket" size={18} />
      <input value={coupon.code} onChange={e => coupon.setCode(e.target.value)} placeholder="Coupon code" aria-label="Coupon code"
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); coupon.apply(); } }} />
      <button type="button" onClick={coupon.apply}>Apply</button>
    </div>
    {coupon.msg && <p className={coupon.msg.ok ? 'ok' : 'err'} role="status">{coupon.msg.text}</p>}
  </div>);
}
export const Row = ({ label, children, className = '' }) => <div className={'row ' + className}><span>{label}</span><b>{children}</b></div>;

export function CartLine({ item: i, compact }) {
  const { setQty, remove, setOpen } = useCart();
  return (<div className="line">
    <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="line-img" tabIndex={-1} aria-hidden="true"><img src={i.image} alt="" width="72" height="72" loading="lazy" /></Link>
    <div className="line-body">
      <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="line-name">{i.name}</Link>
      <div className="line-foot">
        <Price value={i.price * i.qty} className="hot" />
        <Qty value={i.qty} max={i.stock || 999} min={1} onChange={q => setQty(i.key, q)} />
      </div>
      {i.qty > 1 && !compact && <small>{taka(i.price)} each</small>}
    </div>
    <button type="button" className="icon-btn" aria-label={'Remove ' + i.name} onClick={() => remove(i.key)}><Icon name="trash" size={18} /></button>
  </div>);
}

/** How far the bag is from free delivery. */
export function FreeDelivery({ subtotal, settings }) {
  const left = settings.freeDeliveryThreshold - subtotal;
  return (<p className={'freebar' + (left <= 0 ? ' done' : '')}><Icon name="truck" size={17} />
    {left <= 0 ? <span>You have <b>FREE delivery</b> on this order</span> : <span>Add <b>{taka(left)}</b> more for <b>FREE delivery</b></span>}</p>);
}

function CartDrawer() {
  const { items, setOpen, clear, subtotal, settings, count } = useCart();
  const [sure, setSure] = useState(false);
  const coupon = useCoupon(subtotal);
  const close = () => setOpen(false);
  const free = subtotal >= settings.freeDeliveryThreshold;
  return (<Dialog kind="right" label="Shopping bag" onClose={close}>
    <DialogHead title={`Shopping Bag (${count})`} onClose={close}>
      {items.length > 0 && <button type="button" className="link-btn" onBlur={() => setSure(false)}
        onClick={() => { if (sure) { clear(); setSure(false); } else setSure(true); }}>{sure ? 'Tap again to clear' : 'Clear'}</button>}
    </DialogHead>
    <div className="dlg-body">
      {items.length === 0
        ? <Empty icon="bag" title="Your bag is empty" text="Add a product and it will show up here." href="/products" cta="Start Shopping" onClick={close} />
        : <><FreeDelivery subtotal={subtotal} settings={settings} />{items.map(i => <CartLine key={i.key} item={i} compact />)}</>}
    </div>
    {items.length > 0 && <div className="dlg-foot">
      <CouponField coupon={coupon} />
      <Row label="Subtotal">{taka(subtotal)}</Row>
      {coupon.discount > 0 && <Row label="Coupon discount" className="good">−{taka(coupon.discount)}</Row>}
      <Row label="Delivery">{free ? 'FREE' : `From ${taka(settings.insideDhakaFee)}, by zone`}</Row>
      <div className="foot-btns">
        <Link href="/cart" className="btn ghost" onClick={close}>View Cart</Link>
        <Link href="/checkout" className="btn" onClick={close}>Checkout {taka(subtotal - coupon.discount)}</Link>
      </div>
    </div>}
  </Dialog>);
}

export function Empty({ icon = 'box', title, text, href, cta, onClick }) {
  return (<div className="empty"><span><Icon name={icon} size={30} /></span><b>{title}</b>{text && <p>{text}</p>}
    {href && <Link className="btn" href={href} onClick={onClick}>{cta}</Link>}</div>);
}

function LinkSpinner() { const { pending } = useLinkStatus(); return pending ? <span className="spin" aria-hidden="true" /> : null; }
const offOf = (p) => p.regularPrice > p.price ? Math.round((1 - p.price / p.regularPrice) * 100) : 0;
export const Rating = ({ p }) => p.reviewCount > 0
  ? <span className="rating"><Icon name="star" size={13} />{Number(p.rating).toFixed(1)}<small>({num(p.reviewCount)})</small></span>
  : <span className="rating new">New</span>;

/** mini = flash-deal rail: one button and a one-line name. */
export function ProductCard({ p, mini = false, eager = false }) {
  const { add, setQuick, wishlist, toggleWish } = useCart(); const router = useRouter();
  const wished = wishlist.some(w => w.id === p.id);
  const off = offOf(p), out = p.stock <= 0, options = p.variants?.length > 0;
  return (<article className={'card' + (mini ? ' mini' : '') + (out ? ' out' : '')}>
    <div className="card-img">
      <Link href={`/products/${p.slug}`} prefetch={false} tabIndex={-1} aria-hidden="true">
        <img src={p.image} alt="" width="240" height="240" loading={eager ? 'eager' : 'lazy'} decoding="async" /><LinkSpinner /></Link>
      {off > 0 && <span className="tag-off">-{off}% OFF</span>}
      {out && <span className="tag-out">Out of Stock</span>}
      <button type="button" aria-label={(wished ? 'Remove from' : 'Add to') + ' wishlist: ' + p.name} aria-pressed={wished}
        className={'wish' + (wished ? ' on' : '')} onClick={() => toggleWish(p)}><Icon name="heart" size={17} /></button>
    </div>
    <div className="card-body">
      <div className="card-price"><Price value={p.price} />{off > 0 && <s>{taka(p.regularPrice)}</s>}</div>
      {!mini && <div className="card-tags">{off > 0 && <span className="tag-save">Save {taka(p.regularPrice - p.price)}</span>}</div>}
      <Link href={`/products/${p.slug}`} prefetch={false} className="card-name">{p.name}</Link>
      {!mini && <div className="card-meta"><Rating p={p} />
        <span className={'stock' + (out ? ' no' : p.stock <= 10 ? ' low' : '')}>{out ? 'Sold out' : p.stock <= 10 ? `Only ${p.stock} left` : 'In Stock'}</span></div>}
      <div className="card-btns">
        <button type="button" className="btn" disabled={out} onClick={() => setQuick(p)}><Icon name="bag" size={16} />Buy Now</button>
        {!mini && <button type="button" className="btn ghost" disabled={out}
          onClick={() => options ? router.push(`/products/${p.slug}`) : add(p)}><Icon name="cart" size={16} />{options ? 'Choose Colour' : 'Add to Bag'}</button>}
      </div>
    </div>
  </article>);
}

export function Field({ label, hint, children }) {
  return (<label className="field"><span className="lbl">{label}</span>{children}{hint && <small>{hint}</small>}</label>);
}
export function Choice({ name, checked, onChange, title, sub, right }) {
  return (<label className={'choice' + (checked ? ' on' : '')}>
    <input type="radio" name={name} checked={checked} onChange={onChange} />
    <span className="choice-t"><b>{title}</b>{sub && <small>{sub}</small>}</span>{right && <em>{right}</em>}
  </label>);
}
export function PaymentFields({ method, setMethod, trx, setTrx, sender, setSender, settings }) {
  const bkash = settings.bkashMerchantNumber || settings.phone, nagad = settings.nagadMerchantNumber || settings.phone;
  const methods = [
    ['COD', 'Cash on Delivery', 'Pay when you receive'],
    ['BKASH', 'bKash', `Send Money: ${bkash}`],
    ['NAGAD', 'Nagad', `Send Money: ${nagad}`],
    ['BANK', 'Bank Transfer (UCB)', `Call ${settings.phone} for account details`],
  ];
  return (<fieldset className="fs"><legend className="lbl">Payment Method</legend>
    <div className="choices two">{methods.map(([v, t, s]) => <Choice key={v} name="pay" checked={method === v} onChange={() => setMethod(v)} title={t} sub={s} />)}</div>
    {method !== 'COD' && <div className="trx">
      <p>Send the total amount first, then enter the number you paid from and the TrxID.</p>
      <div className="two-col">
        <Field label="Sender Number"><input value={sender} onChange={e => setSender(e.target.value)} placeholder="01XXXXXXXXX" inputMode="numeric" required /></Field>
        <Field label="TrxID"><input value={trx} onChange={e => setTrx(e.target.value)} placeholder="Transaction ID" autoCapitalize="characters" required /></Field>
      </div></div>}
  </fieldset>);
}

function QuickOrder({ product, variantId, quantity = 1, onClose }) {
  const { settings } = useCart(); const router = useRouter();
  const [variant, setVariant] = useState(product.variants?.find(v => v.id === variantId) || product.variants?.find(v => v.stock > 0) || product.variants?.[0] || null);
  const [qty, setQty] = useState(quantity); const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka'); const [address, setAddress] = useState('');
  const [method, setMethod] = useState('COD'); const [trx, setTrx] = useState(''); const [sender, setSender] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const price = variant?.price ?? product.price, regular = variant?.regularPrice ?? product.regularPrice, stock = variant?.stock ?? product.stock;
  const zone = zoneForDistrict(district);
  const subtotal = price * qty, delivery = subtotal >= settings.freeDeliveryThreshold ? 0 : feeFor(zone, settings);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!isBdMobile(phone)) { setErr('Please enter a valid 11-digit mobile number (01XXXXXXXXX)'); return; }
    setBusy(true);
    const { ok, data } = await post('/api/orders', { name, phone, address, district, zone, paymentMethod: method, trxId: trx, senderNumber: sender,
      items: [{ productId: product.id, variantId: variant?.id || '', qty }] });
    if (!ok) { setBusy(false); setErr(data.error || 'Order failed'); return; }
    onClose(); router.push('/order-success?order=' + data.orderNumber + '&total=' + data.total);
  };
  return (<Dialog label="Quick order" onClose={onClose}><form className="quick" onSubmit={submit} onChange={() => err && setErr('')}>
    <DialogHead title="Quick Order" onClose={onClose} />
    <div className="dlg-body">
      <div className="quick-item">
        <img src={variant?.image || product.image} alt="" width="76" height="76" />
        <div><p>{product.name}</p><div className="card-price"><Price value={price} />{regular > price && <s>{taka(regular)}</s>}</div></div>
        <Qty value={qty} max={stock} min={1} onChange={setQty} />
      </div>
      {product.variants?.length > 0 && <VariantPicker variants={product.variants} value={variant} onChange={(v) => { setVariant(v); setQty(q => Math.max(1, Math.min(q, v.stock || 1))); }} />}
      <div className="two-col">
        <Field label="Full Name"><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" minLength={2} required /></Field>
        <Field label="Mobile Number"><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" type="tel" inputMode="numeric" autoComplete="tel-national" required /></Field>
      </div>
      <Field label="Full Address"><textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} placeholder="House, road, area, thana" autoComplete="street-address" minLength={8} required /></Field>
      <Field label="District" hint={`Delivery: Inside Dhaka ${taka(settings.insideDhakaFee)}, Nearby ${taka(settings.suburbsDhakaFee)}, Outside ${taka(settings.outsideDhakaFee)}. Free on ${taka(settings.freeDeliveryThreshold)}+`}>
        <select value={district} onChange={e => setDistrict(e.target.value)}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></Field>
      <PaymentFields {...{ method, setMethod, trx, setTrx, sender, setSender, settings }} />
    </div>
    <div className="dlg-foot">
      <div className="quick-sum"><span>Subtotal {taka(subtotal)}</span><span>Delivery {delivery === 0 ? 'FREE' : taka(delivery)}</span><b>Total {taka(subtotal + delivery)}</b></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn big" disabled={busy || stock <= 0}>{busy ? 'Placing Order…' : stock <= 0 ? 'Out of Stock' : <><Icon name="check" size={18} />Confirm Order {taka(subtotal + delivery)}</>}</button>
    </div>
  </form></Dialog>);
}

export function VariantPicker({ variants, value, onChange }) {
  return (<fieldset className="fs"><legend className="lbl">Colour: <b>{value?.name}</b></legend>
    <div className="variants">{variants.map(v => (
      <button type="button" key={v.id} title={v.name} aria-pressed={value?.id === v.id} aria-label={v.name + (v.stock <= 0 ? ' (out of stock)' : '')}
        className={'variant' + (value?.id === v.id ? ' on' : '') + (v.stock <= 0 ? ' none' : '')} onClick={() => onChange(v)}>
        {v.image ? <img src={v.image} alt="" width="56" height="56" /> : null}<span>{v.name}</span>
      </button>))}</div></fieldset>);
}
export { WhatsAppIcon };
