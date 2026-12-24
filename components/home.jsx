'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from './icons';
import { ProductCard, taka } from './store';

// Native widths of HD banner variants in /images/hd (regenerated q90 WebP from
// original JPG/PNG assets, mild sharpening, never upscaled beyond source).
const HD_WIDTH = {
  'banner-jawata-main-cover': 1024, 'banner-tumbler-collection': 1024,
  'banner-tumbler-pink-giftbox': 901, 'banner-umbrella-blue': 1024,
  'banner-kids-bunny-earmuff': 1024, 'banner-umbrella-purple': 935,
  'banner-winter-earmuff-adult': 811, 'banner-backpack-kekemi': 800,
  'banner-backpack-mint': 679, 'banner-kids-duck-bag': 872,
};
function heroSrc(image) {
  const m = /^\/images\/(banner-[a-z0-9-]+)\.webp$/.exec(image || '');
  if (!m || !HD_WIDTH[m[1]]) return { src: image };
  const w = HD_WIDTH[m[1]];
  return {
    src: `/images/hd/${m[1]}-${w}w.webp`,
    srcSet: `/images/hd/${m[1]}-640w.webp 640w, /images/hd/${m[1]}-${w}w.webp ${w}w`,
    sizes: '(max-width: 768px) 100vw, 760px',
  };
}
export function Hero({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [resumeAt, setResumeAt] = useState(0);
  const go = (j) => { setI(((j % slides.length) + slides.length) % slides.length); setResumeAt(Date.now() + 8000); };
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = Math.max(4000, resumeAt - Date.now());
    const t = setTimeout(() => setI(v => (v + 1) % slides.length), wait);
    return () => clearTimeout(t);
  }, [i, paused, resumeAt, slides.length]);
  if (!slides.length) return null;
  const s = slides[i];
  return (<section className="hero" aria-roledescription="carousel" aria-label="Featured offers"
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onTouchStart={() => setPaused(true)} onTouchEnd={() => { setPaused(false); setResumeAt(Date.now() + 8000); }}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    {slides.map((x, j) => {
      const img = heroSrc(x.image);
      return (<div key={x.id} className={'hero-slide' + (j === i ? ' on' : '')} aria-hidden={j !== i}>
        <img className="hero-bg" src={img.src} alt="" aria-hidden="true" loading={j === 0 ? 'eager' : 'lazy'} />
        <img className="hero-img" src={img.src} srcSet={img.srcSet} sizes={img.sizes}
          alt={x.title || 'Jawata Mart'} fetchPriority={j === 0 ? 'high' : 'auto'} loading={j === 0 ? 'eager' : 'lazy'} />
      </div>);
    })}
    <button type="button" className="hero-arrow left" aria-label="Previous banner" onClick={() => go(i - 1)}>
      <Icon name="chevL" size={20} /></button>
    <button type="button" className="hero-arrow right" aria-label="Next banner" onClick={() => go(i + 1)}>
      <Icon name="chevR" size={20} /></button>
    <div className="hero-dots">{slides.map((x, j) => <button key={x.id} className={j === i ? 'on' : ''} aria-label={'Slide ' + (j + 1)} onClick={() => go(j)} />)}</div>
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
  const [cat, setCat] = useState('all'); const [sub, setSub] = useState(''); const [shown, setShown] = useState(18);
  const active = categories.find(c => c.slug === cat);
  const list = useMemo(() => products.filter(p => {
    if (p.stock <= 0) return false;
    if (sub) return p.categoryLinks?.includes(sub);
    if (cat !== 'all') return p.categoryLinks?.includes(cat);
    return true;
  }), [products, cat, sub]);
  return (<>
    <div className="filterbar">
      <button className={cat === 'all' ? 'on' : ''} onClick={() => { setCat('all'); setSub(''); setShown(18); }}>All Products</button>
      {categories.filter(c => c.count > 0).map(c => (
        <button key={c.id} className={cat === c.slug ? 'on' : ''} onClick={() => { setCat(c.slug); setSub(''); setShown(18); }}>{c.name} ({c.count})</button>))}
    </div>
    {active && active.children.filter(s => s.count > 0).length > 0 && (
      <div className="filterbar">
        <button className={!sub ? 'on' : ''} onClick={() => setSub('')}>All {active.name}</button>
        {active.children.filter(s => s.count > 0).map(s => (
          <button key={s.id} className={sub === s.slug ? 'on' : ''} onClick={() => setSub(s.slug)}>{s.name} ({s.count})</button>))}
      </div>)}
    <p style={{ color: '#777', fontSize: 14 }}>Showing {Math.min(shown, list.length)} of {list.length} products</p>
    <div className="grid grid6">{list.slice(0, shown).map(p => <ProductCard key={p.id} p={p} />)}</div>
    {shown < list.length && <div style={{ textAlign: 'center', marginTop: 20 }}>
      <button className="btn outline" onClick={() => setShown(s => s + 18)}>Load More Products</button></div>}
    {list.length === 0 && <p style={{ textAlign: 'center', color: '#888', padding: 30 }}>No products in this category yet.</p>}
  </>);
}
export function TrustStrip() {
  const items = [['shield', '100% Authentic', 'Premium quality verified products'], ['truck', 'Fast Home Delivery', 'Dhaka and nationwide delivery'],
    ['cash', 'Cash on Delivery', 'Inspect parcel and pay upon arrival'], ['refresh', 'Easy Return Policy', 'Hassle-free 7-day replacement']];
  return (<div className="trust">{items.map(([icon, h, s]) => (
    <div key={h}><span className="trust-ic"><Icon name={icon} size={25} /></span><span><b>{h}</b><span>{s}</span></span></div>))}</div>);
}
