'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Icon, { WhatsAppIcon } from './icons';
import { categoryIcon } from '../lib/category-icons';
import { useCart, taka, waLink, Dialog, DialogHead } from './store';

function SearchBox() {
  const [q, setQ] = useState(''); const [sug, setSug] = useState([]); const [open, setOpen] = useState(false);
  const router = useRouter(); const timer = useRef(); const seq = useRef(0); const box = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onType = (v) => {
    setQ(v); clearTimeout(timer.current); const id = ++seq.current;
    if (v.trim().length < 2) { setSug([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const d = await (await fetch('/api/products?suggest=1&search=' + encodeURIComponent(v.trim()))).json();
        if (id === seq.current) { setSug(d.products || []); setOpen(true); }
      } catch {}
    }, 220);
  };
  const close = () => setOpen(false);
  return (<form className="search" role="search" ref={box} onSubmit={(e) => { e.preventDefault(); close(); clearTimeout(timer.current); seq.current++;
      e.currentTarget.querySelector('input').blur(); router.push('/products' + (q.trim() ? '?search=' + encodeURIComponent(q.trim()) : '')); }}
    onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
    onBlur={(e) => { if (!box.current.contains(e.relatedTarget)) close(); }}>
    <input type="search" value={q} onChange={e => onType(e.target.value)} onFocus={() => setOpen(true)} placeholder="Search bags, ear muffs, umbrellas…"
      aria-label="Search products" autoComplete="off" enterKeyHint="search" />
    <button type="submit" aria-label="Search"><Icon name="search" size={19} /><span>Search</span></button>
    {open && sug.length > 0 && <div className="suggest">{sug.map(p => (
      <Link key={p.id} href={`/products/${p.slug}`} prefetch={false} onClick={close}>
        <img src={p.image} alt="" width="42" height="42" /><span>{p.name}</span><b>{taka(p.price)}</b></Link>))}</div>}
  </form>);
}

export function Header({ settings, categories }) {
  const { count, subtotal, setOpen, wishlist, ready } = useCart();
  const [menu, setMenu] = useState(false);
  return (<>
    <div className="topbar"><div className="container">
      <span><Icon name="cash" size={14} />Cash on Delivery<span className="wide"> all over Bangladesh</span></span>
      <span className="topbar-r">
        <a href={`tel:${settings.phone}`}><Icon name="phone" size={13} />Hotline: <b>{settings.phone}</b></a>
        <Link href="/track-order" className="wide">Track Order</Link><Link href="/about" className="wide">About Us</Link><Link href="/contact" className="wide">Contact</Link>
      </span>
    </div></div>
    <header className="header">
      <div className="container header-in">
        <button type="button" className="icon-btn menu-btn" aria-label="Open categories" onClick={() => setMenu(true)}><Icon name="menu" size={24} /></button>
        <Link href="/" className="logo" aria-label="Jawata Mart home"><img src="/logo-wide.webp" alt="Jawata Mart" width="144" height="48" /></Link>
        <SearchBox />
        <div className="head-acts">
          <Link href="/track-order" className="head-act"><Icon name="track" size={24} /><span>Track<small>Your order</small></span></Link>
          <Link href="/wishlist" className="head-act"><Icon name="heart" size={24} /><span>Wishlist<small>{ready ? wishlist.length : 0} saved</small></span></Link>
          <button type="button" className="head-act" onClick={() => setOpen(true)}><span className="act-ic"><Icon name="cart" size={24} />{count > 0 && <em className="count">{count}</em>}</span><span>Cart<small>{taka(subtotal)}</small></span></button>
        </div>
      </div>
      <NavSlider categories={categories} onAll={() => setMenu(true)} />
    </header>
    {menu && <Dialog kind="left" label="All categories" onClose={() => setMenu(false)}>
      <DialogHead title="All Categories" onClose={() => setMenu(false)} />
      <nav className="menu-links" onClick={(e) => { if (e.target.closest('a')) setMenu(false); }}>
        <Link href="/products"><Icon name="grid" size={20} />All Products</Link>
        <Link href="/products?offer=1" className="hot"><Icon name="flame" size={20} />Hot Deals</Link>
        {categories.map(c => c.children.length
          ? <details key={c.id}><summary><Icon name={categoryIcon(c.slug)} size={20} />{c.name}<small>{c.count}</small><Icon name="chevD" size={16} /></summary>
            <Link href={`/category/${c.slug}`}>All {c.name}</Link>
            {c.children.map(s => <Link key={s.id} href={`/category/${c.slug}?sub=${s.slug}`}>{s.name}<small>{s.count}</small></Link>)}</details>
          : <Link key={c.id} href={`/category/${c.slug}`}><Icon name={categoryIcon(c.slug)} size={20} />{c.name}<small>{c.count}</small></Link>)}
        <hr />
        <Link href="/track-order"><Icon name="track" size={20} />Track Order</Link>
        <Link href="/about"><Icon name="info" size={20} />About Us</Link>
        <Link href="/contact"><Icon name="mail" size={20} />Contact Us</Link>
      </nav>
    </Dialog>}
  </>);
}

function NavSlider({ categories, onAll }) {
  const pathname = usePathname(); const offer = useSearchParams().get('offer') === '1';
  const wrap = useRef(null), scroller = useRef(null), track = useRef(null), closeTimer = useRef(), openedAt = useRef(0);
  const [drop, setDrop] = useState(null); // { cat, x, y }

  // The thumb and arrows follow the scroll position through CSS variables, without re-rendering the row.
  const sync = () => {
    const el = scroller.current, w = wrap.current; if (!el || !w) return;
    const max = el.scrollWidth - el.clientWidth, width = Math.max(14, Math.min(100, (el.clientWidth / el.scrollWidth) * 100));
    w.style.setProperty('--w', width + '%');
    w.style.setProperty('--l', (max > 4 ? (el.scrollLeft / max) * (100 - width) : 0) + '%');
    w.dataset.start = String(el.scrollLeft <= 4); w.dataset.end = String(el.scrollLeft >= max - 4);
  };
  useEffect(() => {
    sync(); const ro = new ResizeObserver(sync); ro.observe(scroller.current);
    return () => { ro.disconnect(); clearTimeout(closeTimer.current); };
  }, []);
  useEffect(() => { setDrop(null); }, [pathname]);

  const openDrop = (c, target) => {
    clearTimeout(closeTimer.current);
    if (!c.children.length) { setDrop(null); return; }
    const r = target.getBoundingClientRect(); openedAt.current = Date.now();
    setDrop({ cat: c, x: Math.max(8, Math.min(r.left, window.innerWidth - 252)), y: r.bottom });
  };
  const closeSoon = () => { closeTimer.current = setTimeout(() => setDrop(null), 200); };
  const trackTo = (x) => {
    const el = scroller.current, r = track.current.getBoundingClientRect();
    el.scrollLeft = Math.min(1, Math.max(0, (x - r.left) / r.width)) * (el.scrollWidth - el.clientWidth);
  };
  const drag = (e) => { if (e.buttons) trackTo(e.clientX); };
  const nudge = (d) => scroller.current?.scrollBy({ left: d * 340, behavior: 'smooth' });
  const active = pathname?.startsWith('/category/') ? pathname.split('/')[2] : '';

  return (<nav className="nav" aria-label="Categories" ref={wrap} data-start="true" onMouseLeave={closeSoon} onKeyDown={(e) => { if (e.key === 'Escape') setDrop(null); }}>
    <div className="container nav-in">
      <button type="button" className="nav-all" onClick={onAll}><Icon name="menu" size={18} /><span>All Categories</span></button>
      <div className="nav-slide">
        <button type="button" className="nav-arrow l" aria-label="Scroll categories left" onClick={() => nudge(-1)}><Icon name="chevL" size={18} /></button>
        <div className="nav-row" ref={scroller} onScroll={() => { sync(); if (Date.now() - openedAt.current > 600) setDrop(null); }}>
          <Link href="/" className={pathname === '/' ? 'on' : ''}>Home</Link>
          <Link href="/products" className={pathname === '/products' && !offer ? 'on' : ''}>All Products</Link>
          <Link href="/products?offer=1" className={'hot' + (offer ? ' on' : '')}><Icon name="flame" size={16} />Hot Deals</Link>
          {categories.map(c => (<span key={c.id} className="nav-item" onPointerEnter={(e) => { if (e.pointerType === 'mouse') openDrop(c, e.currentTarget); }}>
            <Link href={`/category/${c.slug}`} prefetch={false} className={active === c.slug ? 'on' : ''}>{c.name}</Link>
            {c.children.length > 0 && <button type="button" aria-label={`${c.name} subcategories`} aria-expanded={drop?.cat.id === c.id}
              onClick={(e) => drop?.cat.id === c.id && Date.now() - openedAt.current > 450 ? setDrop(null) : openDrop(c, e.currentTarget.parentElement)}><Icon name="chevD" size={15} /></button>}
          </span>))}
        </div>
        <button type="button" className="nav-arrow r" aria-label="Scroll categories right" onClick={() => nudge(1)}><Icon name="chevR" size={18} /></button>
        <div className="nav-track" ref={track} aria-hidden="true" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); trackTo(e.clientX); }} onPointerMove={drag}><i /></div>
      </div>
    </div>
    {drop && <div className="nav-drop" style={{ left: drop.x, top: drop.y }} onPointerEnter={() => clearTimeout(closeTimer.current)}
      onClick={(e) => { if (e.target.closest('a')) setDrop(null); }}>
      <Link href={`/category/${drop.cat.slug}`}><b>All {drop.cat.name}</b><small>{drop.cat.count}</small></Link>
      {drop.cat.children.map(s => <Link key={s.id} href={`/category/${drop.cat.slug}?sub=${s.slug}`}>{s.name}<small>{s.count}</small></Link>)}
    </div>}
  </nav>);
}

/** Desktop contact rail in the page gutter; it never sits on top of products. */
export function SideRail({ settings }) {
  return (<aside className="rail" aria-label="Contact">
    <a href={waLink(settings.phone)} target="_blank" rel="noreferrer" className="wa"><WhatsAppIcon size={22} />WhatsApp</a>
    <a href={`tel:${settings.phone}`}><Icon name="phone" size={20} />Call</a>
    <a href="#top"><Icon name="up" size={20} />Top</a>
  </aside>);
}

export function MobileBar({ settings }) {
  const { count, setOpen } = useCart(); const pathname = usePathname();
  return (<nav className="mobile-bar" aria-label="Main">
    <Link href="/" className={pathname === '/' ? 'on' : ''}><Icon name="home" size={22} />Home</Link>
    <Link href="/products" className={pathname === '/products' ? 'on' : ''}><Icon name="grid" size={22} />Shop</Link>
    <button type="button" onClick={() => setOpen(true)}><span className="act-ic"><Icon name="cart" size={22} />{count > 0 && <em className="count">{count}</em>}</span>Cart</button>
    <a href={`tel:${settings.phone}`}><Icon name="phone" size={22} />Call</a>
    <a href={waLink(settings.phone)} target="_blank" rel="noreferrer" className="wa"><WhatsAppIcon size={22} />WhatsApp</a>
  </nav>);
}
