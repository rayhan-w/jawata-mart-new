'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from './icons';
import { ProductCard, taka } from './store';

export function Hero({ slides }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(v => (v + 1) % slides.length), 5000); return () => clearInterval(t); }, [slides.length]);
  if (!slides.length) return null;
  const s = slides[i];
  return (<section className="hero">
    <img src={s.image} alt={s.title || 'Jawata Mart'} fetchPriority="high" />
    <div className="hero-dots">{slides.map((x, j) => <button key={x.id} className={j === i ? 'on' : ''} aria-label={'Slide ' + (j + 1)} onClick={() => setI(j)} />)}</div>
    {(s.title || s.ctaText) && <div className={'hero-cap' + (s.title ? '' : ' only-cta')}>
      <div>{s.title && <h2>{s.title}</h2>}{s.subtitle && <p>{s.subtitle}</p>}</div>
      {s.ctaText && <Link className="btn" href={s.link || '/products'}>{s.ctaText} →</Link>}
    </div>}
  </section>);
}
export function FlashSale() {
  const [left, setLeft] = useState('');
  useEffect(() => {
    const tick = () => {
      const end = new Date(); end.setHours(23, 59, 59, 999);
      const ms = end - Date.now(); const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), sec = Math.floor(ms % 60000 / 1000);
      setLeft(`${String(h).padStart(2, '0')} : ${String(m).padStart(2, '0')} : ${String(sec).padStart(2, '0')}`);
    };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, []);
  return (<div className="flash"><span className="flash-title"><Icon name="flame" size={20} /> Flash Deals</span><span className="timer">Ends in {left}</span>
    <Link href="/products?offer=1" style={{ color: '#fc6e02', fontWeight: 800 }}>VIEW ALL →</Link></div>);
}
export function HomeFilter({ products, categories }) {
  const [cat, setCat] = useState('all'); const [sub, setSub] = useState(''); const [shown, setShown] = useState(15);
  const active = categories.find(c => c.slug === cat);
  const list = useMemo(() => products.filter(p => {
    if (p.stock <= 0) return false;
    if (sub) return p.categoryLinks?.includes(sub);
    if (cat !== 'all') return p.categoryLinks?.includes(cat);
    return true;
  }), [products, cat, sub]);
  return (<>
    <div className="filterbar">
      <button className={cat === 'all' ? 'on' : ''} onClick={() => { setCat('all'); setSub(''); setShown(15); }}>All Products</button>
      {categories.filter(c => c.count > 0).map(c => (
        <button key={c.id} className={cat === c.slug ? 'on' : ''} onClick={() => { setCat(c.slug); setSub(''); setShown(15); }}>{c.name} ({c.count})</button>))}
    </div>
    {active && active.children.filter(s => s.count > 0).length > 0 && (
      <div className="filterbar">
        <button className={!sub ? 'on' : ''} onClick={() => setSub('')}>All {active.name}</button>
        {active.children.filter(s => s.count > 0).map(s => (
          <button key={s.id} className={sub === s.slug ? 'on' : ''} onClick={() => setSub(s.slug)}>{s.name} ({s.count})</button>))}
      </div>)}
    <p style={{ color: '#777', fontSize: 14 }}>Showing {Math.min(shown, list.length)} of {list.length} products</p>
    <div className="grid">{list.slice(0, shown).map(p => <ProductCard key={p.id} p={p} />)}</div>
    {shown < list.length && <div style={{ textAlign: 'center', marginTop: 20 }}>
      <button className="btn outline" onClick={() => setShown(s => s + 15)}>Load More Products</button></div>}
    {list.length === 0 && <p style={{ textAlign: 'center', color: '#888', padding: 30 }}>No products in this category yet.</p>}
  </>);
}
export function TrustStrip() {
  const items = [['shield', '100% Authentic', 'Premium quality verified products'], ['truck', 'Fast Home Delivery', 'Dhaka and nationwide delivery'],
    ['cash', 'Cash on Delivery', 'Inspect parcel and pay upon arrival'], ['refresh', 'Easy Return Policy', 'Hassle-free 7-day replacement']];
  return (<div className="trust">{items.map(([icon, h, s]) => (
    <div key={h}><span className="trust-ic"><Icon name={icon} size={25} /></span><span><b>{h}</b><span>{s}</span></span></div>))}</div>);
}
