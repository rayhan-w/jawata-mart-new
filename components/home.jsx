'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from './icons';
import { ProductCard } from './store';

// Native sizes of the banner files in /images/hd, plus a flat backdrop picked from each photo.
// Files are never drawn above their own size: wide banners fill the frame, the rest sit beside their text.
const HD = {
  'banner-jawata-main-cover': [1024, 393, '#ffffff'], 'banner-tumbler-collection': [1024, 737, '#eadff0'],
  'banner-tumbler-pink-giftbox': [901, 1024, '#f8e1ec'], 'banner-umbrella-blue': [1024, 1024, '#dceafc'],
  'banner-kids-bunny-earmuff': [1024, 900, '#f0dcfb'], 'banner-umbrella-purple': [935, 1024, '#e6def8'],
  'banner-winter-earmuff-adult': [811, 806, '#fae3e1'], 'banner-backpack-kekemi': [800, 712, '#e9e8e6'],
  'banner-backpack-mint': [679, 679, '#dfe9dd'], 'banner-kids-duck-bag': [872, 1024, '#fbeec2'],
};
function banner(image) {
  const key = /^\/images\/(banner-[a-z0-9-]+)\.(?:webp|jpe?g|png)$/.exec(image || '')?.[1];
  if (!HD[key]) return { src: image, bg: '#eef2f7' };
  const [w, h, bg] = HD[key], wide = w / h > 2;
  return { src: `/images/hd/${key}-${w}w.webp`, srcSet: `/images/hd/${key}-640w.webp 640w, /images/hd/${key}-${w}w.webp ${w}w`,
    sizes: wide ? '(max-width: 767px) 100vw, 780px' : '(max-width: 767px) 50vw, 380px', bg, wide, w, h };
}

export function Hero({ slides }) {
  const n = slides.length;
  const [i, setI] = useState(0); const [seen, setSeen] = useState(1); // slides 0..seen have been given their image
  const [held, setHeld] = useState(false); const touch = useRef(null);
  const go = (j) => setI((j + n) % n);
  useEffect(() => {
    if (n < 2 || held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setI(v => (v + 1) % n), 4000);
    return () => clearTimeout(t);
  }, [i, held, n]);
  useEffect(() => { setSeen(s => Math.max(s, i + 1)); }, [i]);
  if (!n) return null;
  return (<section className="hero" aria-roledescription="carousel" aria-label="Featured offers"
    onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
    onTouchStart={(e) => { touch.current = e.touches[0].clientX; setHeld(true); }}
    onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; setHeld(false); if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); }}>
    {slides.map((s, j) => {
      const b = banner(s.image), on = j === i, show = j <= seen || (i === 0 && j === n - 1 && seen > 1) || on;
      const img = show && <img src={b.src} srcSet={b.srcSet} sizes={b.sizes} width={b.w} height={b.h} alt={s.title || s.ctaText || 'Jawata Mart'}
        fetchPriority={j === 0 ? 'high' : 'low'} decoding={j === 0 ? 'sync' : 'async'} />;
      return (<Link key={s.id} href={s.link || '/products'} className={'slide' + (on ? ' on' : '') + (b.wide ? ' wide' : '')}
        style={{ background: b.bg }} aria-hidden={!on} tabIndex={on ? 0 : -1}>
        {!b.wide && <span className="slide-text"><b>{s.title || s.ctaText}</b>{s.subtitle && <span>{s.subtitle}</span>}<em>{s.title ? s.ctaText || 'Shop Now' : 'Shop Now'}<Icon name="chevR" size={15} /></em></span>}
        <span className="slide-img">{img}</span>
        {b.wide && s.ctaText && <em className="slide-cta">{s.ctaText}<Icon name="chevR" size={15} /></em>}
      </Link>);
    })}
    {n > 1 && <>
      <button type="button" className="hero-arrow l" aria-label="Previous banner" onClick={() => go(i - 1)}><Icon name="chevL" size={20} /></button>
      <button type="button" className="hero-arrow r" aria-label="Next banner" onClick={() => go(i + 1)}><Icon name="chevR" size={20} /></button>
      <div className="hero-dots">{slides.map((s, j) => <button type="button" key={s.id} className={j === i ? 'on' : ''} aria-label={`Banner ${j + 1} of ${n}`} onClick={() => go(j)} />)}</div>
    </>}
  </section>);
}

/** Time left until midnight in Bangladesh (UTC+6), whatever the visitor's own clock is set to. */
export function Countdown() {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => {
      const s = 86400 - Math.floor((Date.now() / 1000 + 6 * 3600) % 86400);
      setLeft([Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(v => String(v).padStart(2, '0')));
    };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, []);
  const [h, m, s] = left || ['--', '--', '--'];
  return <span className="timer" role="timer" aria-label="Time left today"><b>{h}</b>:<b>{m}</b>:<b>{s}</b></span>;
}

/** Horizontal row with desktop arrows; touch devices just swipe. */
export function Rail({ children, className = '' }) {
  const row = useRef(null);
  const nudge = (d) => row.current.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (<div className="hrail">
    <button type="button" className="hero-arrow l" aria-label="Scroll left" onClick={() => nudge(-1)}><Icon name="chevL" size={20} /></button>
    <div className={'hrow ' + className} ref={row}>{children}</div>
    <button type="button" className="hero-arrow r" aria-label="Scroll right" onClick={() => nudge(1)}><Icon name="chevR" size={20} /></button>
  </div>);
}

const STEP = 18;
export function HomeFilter({ products, categories }) {
  const [cat, setCat] = useState(''); const [sub, setSub] = useState(''); const [shown, setShown] = useState(STEP);
  const active = categories.find(c => c.slug === cat);
  const list = useMemo(() => { const k = sub || cat; return k ? products.filter(p => p.links.includes(k)) : products; }, [products, cat, sub]);
  const pick = (c, s = '') => { setCat(c); setSub(s); setShown(STEP); };
  return (<>
    <div className="chips" role="group" aria-label="Filter by category">
      <button type="button" aria-pressed={!cat} onClick={() => pick('')}>All</button>
      {categories.map(c => <button type="button" key={c.id} aria-pressed={cat === c.slug} onClick={() => pick(c.slug)}>{c.name}</button>)}
    </div>
    {active?.children.length > 0 && <div className="chips sub" role="group" aria-label="Filter by subcategory">
      <button type="button" aria-pressed={!sub} onClick={() => pick(cat)}>All {active.name}</button>
      {active.children.map(s => <button type="button" key={s.id} aria-pressed={sub === s.slug} onClick={() => pick(cat, s.slug)}>{s.name}</button>)}
    </div>}
    <div className="grid">{list.slice(0, shown).map(p => <ProductCard key={p.id} p={p} />)}</div>
    {!list.length && <p className="none">These products are out of stock right now.</p>}
    {shown < list.length && <div className="more"><button type="button" className="btn ghost big" onClick={() => setShown(s => s + STEP)}>Load More</button><small>Showing {shown} of {list.length} products</small></div>}
  </>);
}
