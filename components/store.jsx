'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Icon, { WhatsAppIcon } from './icons';
import { DISTRICTS, zoneForDistrict } from '../lib/districts';

export const taka = (n) => '৳' + Number(n || 0).toLocaleString('en-IN');
const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

export function CartProvider({ settings, categories, children }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [quick, setQuick] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  useEffect(() => { try { setWishlist(JSON.parse(localStorage.getItem('jm_wishlist') || '[]')); } catch {} }, []);
  const toggleWish = (p) => setWishlist(prev => {
    const next = prev.some(w => w.id === p.id) ? prev.filter(w => w.id !== p.id)
      : [...prev, { id: p.id, slug: p.slug, name: p.name, image: p.image, price: p.price, regularPrice: p.regularPrice, stock: p.stock, rating: p.rating, reviewCount: p.reviewCount, variants: [] }];
    localStorage.setItem('jm_wishlist', JSON.stringify(next)); return next;
  });
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem('jm_cart') || '[]')); } catch {} }, []);
  useEffect(() => { localStorage.setItem('jm_cart', JSON.stringify(items)); }, [items]);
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
  const count = items.reduce((a, i) => a + i.qty, 0);
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const value = { items, add, setQty, remove, clear, count, subtotal, open, setOpen, quick, setQuick, settings, wishlist, toggleWish };
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
  return (<CartCtx.Provider value={value}>
    <Header settings={settings} categories={categories} />
    {children}
    <Footer settings={settings} categories={categories} />
    <CartDrawer />
    {quick && <QuickOrder product={quick} onClose={() => setQuick(null)} />}
    <MobileBar settings={settings} />
    <div className="float-btns">
      <a href={`https://wa.me/880${settings.phone.slice(1)}`} target="_blank" rel="noreferrer" style={{ background: '#1faa55' }}><WhatsAppIcon size={20} /> <span>WhatsApp Order</span></a>
      <a href={`tel:${settings.phone}`} style={{ background: '#0f3c7d' }}><Icon name="phone" size={19} /> <span>Call: {settings.phone}</span></a>
    </div>
  </CartCtx.Provider>);
}

function NavSlider({ categories, onAllCategories }) {
  const pathname = usePathname();
  const scrollRef = useRef(null);
  const trackRef = useRef(null);
  const closeTimer = useRef();
  const openedAt = useRef(0);
  const [thumb, setThumb] = useState({ left: 0, width: 100, can: false, atStart: true, atEnd: false });
  const [drop, setDrop] = useState(null); // {cat, x, y}
  const [offer, setOffer] = useState(false);
  const cats = categories.filter(c => c.count > 0);

  const update = () => {
    const el = scrollRef.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 4) { setThumb({ left: 0, width: 100, can: false, atStart: true, atEnd: true }); return; }
    const width = Math.max(12, (el.clientWidth / el.scrollWidth) * 100);
    const left = (el.scrollLeft / max) * (100 - width);
    setThumb({ left, width, can: true, atStart: el.scrollLeft <= 4, atEnd: el.scrollLeft >= max - 4 });
  };
  useEffect(() => {
    update();
    setOffer(window.location.search.includes('offer=1'));
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [pathname, cats.length]);
  useEffect(() => { setDrop(null); }, [pathname]);

  const openDrop = (c, target) => {
    clearTimeout(closeTimer.current);
    const subs = (c.children || []).filter(s => s.count > 0);
    if (!subs.length) { setDrop(null); return; }
    const r = target.getBoundingClientRect();
    openedAt.current = Date.now();
    setDrop({ cat: c, subs, x: Math.max(8, Math.min(r.left, window.innerWidth - 252)), y: r.bottom + 2 });
  };
  const scheduleClose = () => { closeTimer.current = setTimeout(() => setDrop(null), 220); };

  // Draggable slider track under the nav row (screenshot style)
  const trackTo = (clientX) => {
    const el = scrollRef.current, tr = trackRef.current; if (!el || !tr) return;
    const r = tr.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
  };
  const onTrackDown = (e) => {
    e.preventDefault();
    trackTo(e.clientX);
    const move = (ev) => trackTo(ev.clientX);
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const nudge = (dir) => scrollRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  const activeCat = pathname?.startsWith('/category/') ? pathname.split('/')[2] : '';

  return (<nav className="nav navslider" onMouseLeave={scheduleClose}>
    <div className="container navslider-in">
      <button type="button" className="allcat" onClick={onAllCategories}>
        <Icon name="menu" size={17} /><span>All Categories</span>
      </button>
      <div className="nav-scroll-wrap">
        {thumb.can && !thumb.atStart && (
          <button type="button" className="nav-arrow left" aria-label="Scroll categories left" onClick={() => nudge(-1)}>
            <Icon name="chevL" size={18} /></button>)}
        <div className="nav-scroll" ref={scrollRef} onScroll={() => { update(); if (Date.now() - openedAt.current > 600) setDrop(null); }}>
          <Link href="/" className={pathname === '/' ? 'on' : ''}>Home</Link>
          <Link href="/products" className={pathname === '/products' && !offer ? 'on' : ''}>All Products</Link>
          <Link href="/products?offer=1" className={'hot' + (offer ? ' on' : '')}>
            <Icon name="flame" size={16} /> Hot Deals <Icon name="flame" size={16} /></Link>
          {cats.map(c => {
            const subs = (c.children || []).filter(s => s.count > 0);
            return (<span key={c.id} className="nav-item"
              onMouseEnter={(e) => openDrop(c, e.currentTarget)}>
              <Link href={`/category/${c.slug}`} className={activeCat === c.slug ? 'on' : ''}>
                {c.slug === 'organic-food' && <Icon name="leaf" size={15} />}{c.name}</Link>
              {subs.length > 0 && (
                <button type="button" className="nav-chev" aria-label={`${c.name} subcategories`}
                  onClick={(e) => (drop?.cat.id === c.id && Date.now() - openedAt.current > 450) ? setDrop(null) : openDrop(c, e.currentTarget.closest('.nav-item'))}>
                  <Icon name="chevD" size={15} /></button>)}
            </span>);
          })}
        </div>
        {thumb.can && !thumb.atEnd && (
          <button type="button" className="nav-arrow right" aria-label="Scroll categories right" onClick={() => nudge(1)}>
            <Icon name="chevR" size={18} /></button>)}
      </div>
      <div className="nav-track" ref={trackRef} onPointerDown={onTrackDown} role="scrollbar"
        aria-label="Category slider" aria-orientation="horizontal">
        <div className="nav-thumb" style={{ left: thumb.left + '%', width: thumb.width + '%' }} />
      </div>
    </div>
    {drop && (
      <div className="nav-drop" style={{ left: drop.x, top: drop.y }}
        onMouseEnter={() => clearTimeout(closeTimer.current)} onMouseLeave={scheduleClose}>
        <Link href={`/category/${drop.cat.slug}`} className="nav-drop-head"
          onClick={() => setDrop(null)}>All {drop.cat.name} <small>({drop.cat.count})</small></Link>
        {drop.subs.map(s => (
          <Link key={s.id} href={`/category/${drop.cat.slug}?sub=${s.slug}`} onClick={() => setDrop(null)}>
            {s.name} <small>({s.count})</small></Link>))}
      </div>)}
  </nav>);
}

function Header({ settings, categories }) {
  const { count, subtotal, setOpen, wishlist } = useCart();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState(''); const [sug, setSug] = useState([]); const router = useRouter(); const timer = useRef();
  const onSearch = (v) => {
    setQ(v); clearTimeout(timer.current);
    if (v.trim().length < 2) { setSug([]); return; }
    timer.current = setTimeout(async () => {
      const r = await fetch('/api/products?search=' + encodeURIComponent(v)); const d = await r.json(); setSug(d.products || []);
    }, 250);
  };
  return (<>
    <div className="topbar"><div className="container">
      <span>Home Delivery All Over Bangladesh · Cash on Delivery</span>
      <span style={{ display: 'flex', gap: 18 }}>
        <a href={`tel:${settings.phone}`}>Hotline: {settings.phone}</a>
        <Link href="/track-order">Track Order</Link><Link href="/about">About Us</Link>
      </span>
    </div></div>
    <header className="header"><div className="container header-in">
      <button type="button" className="menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><Icon name="menu" size={22} /></button>
      <Link href="/" className="logo"><img src="/jawata-mart-logo.jpg" alt="Jawata Mart" /></Link>
      <form className="searchbox" onSubmit={(e) => { e.preventDefault(); setSug([]); router.push('/products?search=' + encodeURIComponent(q)); }}>
        <div className="searchrow">
          <input value={q} onChange={e => onSearch(e.target.value)} placeholder="Search products… e.g. Ear Muff, School Bag" aria-label="Search products" />
          <button type="submit"><Icon name="search" size={18} /> Search</button>
        </div>
        {sug.length > 0 && <div className="suggest">{sug.slice(0, 6).map(p => (
          <Link key={p.id} href={`/products/${p.slug}`} onClick={() => setSug([])}><img src={p.image} alt="" /><span style={{ flex: 1 }}>{p.name}</span><b style={{ color: '#fc6e02' }}>{taka(p.price)}</b></Link>))}
        </div>}
      </form>
      <div className="head-actions">
        <Link href="/track-order" className="head-btn"><span className="head-ic"><Icon name="box" size={21} /></span><span className="lbl">Track<small>Order</small></span></Link>
        <Link href="/wishlist" className="head-btn"><span className="head-ic pink"><Icon name="heart" size={21} /></span><span className="lbl">Wishlist<small>{wishlist.length} items</small></span></Link>
        <button className="head-btn" onClick={() => setOpen(true)}><span className="head-ic"><Icon name="cart" size={21} /></span><span className="lbl">Cart<small>{taka(subtotal)}</small></span>{count > 0 && <span className="cart-count">{count}</span>}</button>
      </div>
    </div>
    <NavSlider categories={categories} onAllCategories={() => setMenu(true)} /></header>
    {menu && <div className="drawer-wrap" onClick={() => setMenu(false)}>
      <aside className="menu-drawer" onClick={e => e.stopPropagation()}>
        <div className="drawer-head"><b>All Categories</b>
          <button className="xbtn" aria-label="Close menu" onClick={() => setMenu(false)}>×</button></div>
        <nav className="menu-links">
          <Link href="/" onClick={() => setMenu(false)}>Home</Link>
          <Link href="/products" onClick={() => setMenu(false)}>Shop All Products</Link>
          {categories.filter(c => c.count > 0).map(c => (
            <Link key={c.id} href={`/category/${c.slug}`} onClick={() => setMenu(false)}>{c.name} <small>({c.count})</small></Link>))}
          <Link href="/products?offer=1" onClick={() => setMenu(false)}>Offer Zone</Link>
          <Link href="/track-order" onClick={() => setMenu(false)}>Track Order</Link>
          <Link href="/about" onClick={() => setMenu(false)}>About Us</Link>
          <Link href="/contact" onClick={() => setMenu(false)}>Contact Us</Link>
        </nav>
      </aside>
    </div>}
  </>);
}

function Footer({ settings, categories }) {
  return (<footer className="footer"><div className="container">
    <div className="cols">
      <div>
        <img src="/jawata-mart-logo.jpg" alt="Jawata Mart" style={{ width: 158, height: 54, objectFit: 'cover', objectPosition: 'center', background: '#fff', borderRadius: 8, padding: 2 }} />
        <p style={{ fontSize: 14, lineHeight: 1.65 }}>{settings.tagline || 'Authentic Lifestyle, Organic & Household Products Across Bangladesh'}</p>
        <div className="pay-chips"><span>bKash</span><span>Nagad</span><span>Cash on Delivery</span><span>Bank Transfer</span></div>
      </div>
      <div><h3>Categories</h3>{categories.filter(c => c.count > 0).slice(0, 7).map(c => <Link key={c.id} href={`/category/${c.slug}`}>{c.name}</Link>)}</div>
      <div><h3>Customer Service</h3>
        <Link href="/track-order">Track Your Order</Link><Link href="/about">About Us</Link>
        <Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link><Link href="/contact">Contact Us</Link>
      </div>
      <div className="contact"><h3>Contact Us</h3>
        <div><Icon name="pin" size={18} /><span>{settings.address}</span></div>
        <div><Icon name="phone" size={18} /><span>Hotline: {settings.phone}</span></div>
        <div><Icon name="mail" size={18} /><span>{settings.email}</span></div>
        <div><Icon name="truck" size={18} /><span>Delivery: Dhaka {taka(settings.insideDhakaFee)} · Nearby {taka(settings.suburbsDhakaFee)} · Outside {taka(settings.outsideDhakaFee)} · Free over {taka(settings.freeDeliveryThreshold)}</span></div>
      </div>
    </div>
    <div className="bottom"><span>© {new Date().getFullYear()} Jawata Mart. All rights reserved.</span><span>Cash on Delivery available all over Bangladesh</span></div>
  </div></footer>);
}

function MobileBar({ settings }) {
  const { count, setOpen } = useCart();
  return (<nav className="mobile-bar">
    <Link href="/"><Icon name="home" size={22} />Home</Link>
    <Link href="/products"><Icon name="grid" size={22} />Shop</Link>
    <button onClick={() => setOpen(true)}><Icon name="cart" size={22} />Cart{count > 0 && <span className="cart-count" style={{ position: 'absolute', top: -4, right: '22%' }}>{count}</span>}</button>
    <a href={`tel:${settings.phone}`}><Icon name="phone" size={22} />Call</a>
    <a href={`https://wa.me/880${settings.phone.slice(1)}`} target="_blank" rel="noreferrer"><WhatsAppIcon size={22} />WhatsApp</a>
  </nav>);
}

export function Qty({ value, onChange, max = 999 }) {
  return (<span className="qty">
    <button type="button" aria-label="Decrease quantity" onClick={() => onChange(value - 1)}>−</button>
    <span>{value}</span>
    <button type="button" aria-label="Increase quantity" onClick={() => onChange(Math.min(value + 1, max))}>+</button>
  </span>);
}

function CartDrawer() {
  const { items, open, setOpen, setQty, remove, clear, subtotal, settings } = useCart();
  const [coupon, setCoupon] = useState(''); const [discount, setDiscount] = useState(0); const [msg, setMsg] = useState('');
  if (!open) return null;
  const delivery = subtotal >= settings.freeDeliveryThreshold || subtotal === 0 ? 0 : settings.outsideDhakaFee;
  const applyCoupon = async () => {
    const r = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: coupon, subtotal }) });
    const d = await r.json();
    if (r.ok) { setDiscount(d.discount); setMsg('Coupon applied: −' + taka(d.discount)); localStorage.setItem('jm_coupon', coupon.trim().toUpperCase()); }
    else { setDiscount(0); setMsg(d.error || 'Invalid coupon'); }
  };
  return (<div className="drawer-wrap" onClick={() => setOpen(false)}>
    <aside className="drawer" onClick={e => e.stopPropagation()}>
      <div className="drawer-head"><b>Shopping Bag ({items.length})</b>
        <span style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {items.length > 0 && <button className="xbtn" style={{ fontSize: 13, fontWeight: 700, color: '#d32f2f' }} onClick={() => { if (confirm('Clear all items?')) clear(); }}>Clear</button>}
          <button className="xbtn" aria-label="Close cart" onClick={() => setOpen(false)}>×</button>
        </span></div>
      <div className="cart-items">
        {items.length === 0 && <p style={{ color: '#777', textAlign: 'center', marginTop: 40 }}>Your bag is empty.<br /><Link href="/products" onClick={() => setOpen(false)} style={{ color: '#fc6e02', fontWeight: 700 }}>Continue Shopping</Link></p>}
        {items.map(i => (<div className="cart-item" key={i.key}>
          <img src={i.image} alt="" />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{i.name}</div>
            <div style={{ color: '#fc6e02', fontWeight: 800, margin: '4px 0' }}>{taka(i.price)} × {i.qty} = {taka(i.price * i.qty)}</div>
            <Qty value={i.qty} max={i.stock} onChange={q => setQty(i.key, q)} />
          </div>
          <button className="xbtn" aria-label="Remove item" onClick={() => remove(i.key)}>×</button>
        </div>))}
      </div>
      {items.length > 0 && <div className="drawer-foot">
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="Coupon code" style={{ flex: 1, border: '1.5px solid #d8d2c4', borderRadius: 6, padding: '10px 12px' }} />
          <button className="btn outline" onClick={applyCoupon}>Apply Coupon</button>
        </div>
        {msg && <div style={{ fontSize: 13.5, fontWeight: 600 }}>{msg}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><b>{taka(subtotal)}</b></div>
        {discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2e7d32' }}><span>Coupon Discount</span><b>−{taka(discount)}</b></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery Charge</span><b>{delivery === 0 ? 'FREE' : taka(delivery) + ' (zone at checkout)'}</b></div>
        <Link href="/checkout" className="btn" onClick={() => setOpen(false)} style={{ width: '100%', padding: 14 }}>Checkout — {taka(subtotal - discount + delivery)}</Link>
        <Link href="/cart" onClick={() => setOpen(false)} style={{ textAlign: 'center', fontWeight: 700, color: '#0f3c7d' }}>View Full Cart</Link>
      </div>}
    </aside>
  </div>);
}

export function ProductCard({ p }) {
  const { add, setQuick, wishlist, toggleWish } = useCart();
  const wished = wishlist.some(w => w.id === p.id);
  const off = p.regularPrice > p.price ? Math.round((1 - p.price / p.regularPrice) * 100) : 0;
  const save = p.regularPrice > p.price ? p.regularPrice - p.price : 0;
  const tilt = (e) => {
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
    e.currentTarget.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
  };
  const untilt = (e) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };
  return (<div className="card" onMouseMove={tilt} onMouseLeave={untilt}>
    <Link href={`/products/${p.slug}`} className="thumb">
      <img src={p.image} alt="" loading="lazy" />
      {off > 0 && <span className="off-badge">-{off}% OFF</span>}
      {save > 0 && <span className="save-badge">Save {taka(save)}</span>}
      <button type="button" aria-label="Add to wishlist" className={'heart-btn' + (wished ? ' on' : '')}
        onClick={(e) => { e.preventDefault(); toggleWish(p); }}><Icon name="heart" size={17} /></button>
    </Link>
    <div className="body">
      <div className="price">{taka(p.price)}{p.regularPrice > p.price && <s>{taka(p.regularPrice)}</s>}</div>
      <Link href={`/products/${p.slug}`} className="name">{p.name}</Link>
      <div className="card-meta">
        {p.reviewCount > 0
          ? <span className="rating"><Icon name="star" size={12} /> {Number(p.rating).toFixed(1)} <span>({p.reviewCount})</span></span>
          : <span className="rating" style={{ color: '#aaa' }}>New</span>}
        <span className={'stockline ' + (p.stock > 0 ? 'in' : 'out')}>{p.stock > 0 ? 'In Stock' : 'Out of Stock'}</span>
      </div>
      <div className="actions">
        <button className="btn" disabled={p.stock <= 0} onClick={() => setQuick(p)}><Icon name="bag" size={18} /> Buy Now</button>
        <button className="btn outline" disabled={p.stock <= 0} onClick={() => add(p)}><Icon name="cart" size={18} /> Add to Bag</button>
      </div>
    </div>
  </div>);
}

export function PaymentFields({ method, setMethod, trx, setTrx, sender, setSender, settings }) {
  const methods = [
    ['COD', 'Cash on Delivery', 'Pay when you receive your product'],
    ['BKASH', 'bKash', `Send Money: ${settings.bkashMerchantNumber || settings.phone}`],
    ['NAGAD', 'Nagad', `Send Money: ${settings.nagadMerchantNumber || settings.phone}`],
    ['BANK', 'Bank Transfer (UCB)', 'Transfer to our bank account and enter the TrxID'],
  ];
  return (<div className="field"><label>Payment Method *</label>
    <div className="radio-row">{methods.map(([v, label, sub]) => (
      <label key={v} className={method === v ? 'sel' : ''}>
        <input type="radio" name="pay" checked={method === v} onChange={() => setMethod(v)} style={{ width: 'auto' }} />
        <span><b>{label}</b><br /><small style={{ color: '#777' }}>{sub}</small></span>
      </label>))}
    </div>
    {method !== 'COD' && <div className="two-col" style={{ marginTop: 12 }}>
      <div className="field"><label>Sender Number *</label><input value={sender} onChange={e => setSender(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" /></div>
      <div className="field"><label>TrxID *</label><input value={trx} onChange={e => setTrx(e.target.value)} placeholder="Transaction ID" /></div>
    </div>}
  </div>);
}

function QuickOrder({ product, onClose }) {
  const { settings, clear } = useCart(); const router = useRouter();
  const [variant, setVariant] = useState(product.variants?.find(v => v.stock > 0) || product.variants?.[0] || null);
  const [qty, setQty] = useState(1); const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka'); const [address, setAddress] = useState('');
  const [method, setMethod] = useState('COD'); const [trx, setTrx] = useState(''); const [sender, setSender] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const price = variant?.price ?? product.price; const stock = variant?.stock ?? product.stock;
  const zone = zoneForDistrict(district);
  const fee = zone === 'INSIDE_DHAKA' ? settings.insideDhakaFee : zone === 'NEARBY_DHAKA' ? settings.suburbsDhakaFee : settings.outsideDhakaFee;
  const subtotal = price * qty; const delivery = subtotal >= settings.freeDeliveryThreshold ? 0 : fee;
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, address, district, zone, paymentMethod: method, trxId: trx, senderNumber: sender,
        items: [{ productId: product.id, variantId: variant?.id || '', qty }] }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { setErr(d.error || 'Order failed'); return; }
    onClose(); router.push('/order-success?order=' + d.orderNumber + '&total=' + d.total);
  };
  return (<div className="modal-wrap" onClick={onClose}><form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 style={{ margin: 0, fontSize: 21 }}>Quick Order</h2><button type="button" className="xbtn" onClick={onClose}>×</button>
    </div>
    <div style={{ display: 'flex', gap: 13, margin: '16px 0', alignItems: 'center' }}>
      <img src={variant?.image || product.image} alt="" style={{ width: 76, height: 76, objectFit: 'cover', borderRadius: 7 }} />
      <div><b>{product.name}</b><div style={{ color: '#fc6e02', fontWeight: 800, fontSize: 19 }}>{taka(price)}</div>
      <div className={'stockline ' + (stock > 0 ? 'in' : 'out')}>{stock > 0 ? `In Stock (${stock} pcs)` : 'Out of Stock'}</div></div>
    </div>
    {product.variants?.length > 0 && <div className="field"><label>Colour / Variant *</label>
      <div className="var-row">{product.variants.map(v => (
        <button type="button" key={v.id} className={'var-btn' + (variant?.id === v.id ? ' on' : '')} onClick={() => setVariant(v)}>
          {v.image && <img src={v.image} alt="" />}{v.name} · {taka(v.price)}{v.stock <= 0 ? ' (Stock Out)' : ''}
        </button>))}</div></div>}
    <div className="field"><label>Quantity</label><Qty value={qty} max={stock} onChange={q => setQty(Math.max(1, q))} /></div>
    <div className="field"><label>Full Name *</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
    <div className="two-col">
      <div className="field"><label>Mobile Number *</label><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required /></div>
      <div className="field"><label>District *</label>
        <input list="districts" value={district} onChange={e => setDistrict(e.target.value)} required />
        <datalist id="districts">{DISTRICTS.map(d => <option key={d} value={d} />)}</datalist></div>
    </div>
    <div className="field"><label>Full Address *</label><textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} required /></div>
    <PaymentFields method={method} setMethod={setMethod} trx={trx} setTrx={setTrx} sender={sender} setSender={setSender} settings={settings} />
    <div className="summary" style={{ marginBottom: 14 }}>
      <div className="row"><span>Subtotal</span><b>{taka(subtotal)}</b></div>
      <div className="row"><span>Delivery ({district})</span><b>{delivery === 0 ? 'FREE' : taka(delivery)}</b></div>
      <div className="row total"><span>Total Payable</span><span>{taka(subtotal + delivery)}</span></div>
    </div>
    {err && <p className="err">{err}</p>}
    <button className="btn" style={{ width: '100%', padding: 15, fontSize: 16 }} disabled={busy || stock <= 0}>
      <Icon name="check" /> {busy ? 'Placing Order…' : `Confirm Order — ${taka(subtotal + delivery)}`}
    </button>
  </form></div>);
}
