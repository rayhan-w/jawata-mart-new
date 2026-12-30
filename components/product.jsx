'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Icon, { WhatsAppIcon } from './icons';
import { useCart, taka, Price, Qty, Rating, Row, Dialog, ProductCard, VariantPicker, waLink } from './store';

function Gallery({ shots, name, off }) {
  const [i, setI] = useState(0); const [big, setBig] = useState(false); const track = useRef(null);
  const show = (j) => { const t = track.current; t.scrollTo({ left: j * t.clientWidth, behavior: 'instant' }); setI(j); };
  useEffect(() => { show(0); }, [shots]);
  useEffect(() => { // swiping on a phone moves the active thumbnail
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setI(Number(e.target.dataset.i)); }), { root: track.current, threshold: 0.6 });
    [...track.current.children].forEach(c => io.observe(c));
    return () => io.disconnect();
  }, [shots]);
  const zoom = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    e.currentTarget.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  };
  return (<div className="gal">
    {shots.length > 1 && <div className="gal-thumbs">{shots.map((s, j) => (
      <button type="button" key={s.src} className={j === i ? 'on' : ''} aria-label={`Photo ${j + 1}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') show(j); }} onClick={() => show(j)}><img src={s.thumb} alt="" width="64" height="64" /></button>))}</div>}
    <div className="gal-main">
      <div className="gal-track" ref={track}>{shots.map((s, j) => (
        <button type="button" key={s.src} data-i={j} className="gal-shot" aria-label={`Enlarge photo ${j + 1}`} onPointerMove={zoom} onClick={() => setBig(true)}>
          <img src={s.src} alt={j === 0 ? name : ''} width="600" height="600" loading={j === 0 ? 'eager' : 'lazy'} fetchPriority={j === 0 ? 'high' : 'auto'} /></button>))}</div>
      {off > 0 && <span className="tag-off">-{off}% OFF</span>}
      <span className="gal-n">{shots.length > 1 ? `${i + 1} / ${shots.length}` : <Icon name="zoom" size={15} />}</span>
    </div>
    {big && <Dialog kind="full" label={name} onClose={() => setBig(false)}>
      <button type="button" className="icon-btn full-x" aria-label="Close photo" onClick={() => setBig(false)}><Icon name="x" size={24} /></button>
      <img src={shots[i].src} alt={name} />
      {shots.length > 1 && <><button type="button" className="hero-arrow l" aria-label="Previous photo" onClick={() => show((i - 1 + shots.length) % shots.length)}><Icon name="chevL" size={22} /></button>
        <button type="button" className="hero-arrow r" aria-label="Next photo" onClick={() => show((i + 1) % shots.length)}><Icon name="chevR" size={22} /></button></>}
    </Dialog>}
  </div>);
}

export function ProductDetail({ p, related }) {
  const { add, setQuick, settings: s, wishlist, toggleWish } = useCart(); const wanted = useSearchParams().get('variant');
  const [variant, setVariant] = useState(p.variants.find(v => wanted && v.sku === wanted) || p.variants.find(v => v.stock > 0) || p.variants[0] || null);
  const [qty, setQty] = useState(1); const [tab, setTab] = useState('desc');
  const price = variant?.price ?? p.price, regular = variant?.regularPrice ?? p.regularPrice, stock = variant?.stock ?? p.stock;
  const off = regular > price ? Math.round((1 - price / regular) * 100) : 0, out = stock <= 0;
  const shots = useMemo(() => { const seen = new Set(); return [...(variant?.gallery || []), ...p.gallery].filter(x => !seen.has(x.src) && seen.add(x.src)); }, [variant, p]);
  const specs = Object.entries(p.specifications || {}).filter(([k, v]) => !k.startsWith('_') && v !== '' && v != null);
  const wished = wishlist.some(w => w.id === p.id), sku = variant?.sku || p.sku;
  const pick = (v) => {
    setVariant(v); setQty(q => Math.max(1, Math.min(q, v.stock || 1)));
    if (v.sku) window.history.replaceState(null, '', `?variant=${encodeURIComponent(v.sku)}`);
  };
  const buy = () => setQuick(p, { variantId: variant?.id, quantity: qty });
  const facts = [...specs, ...(p.brand && p.brand !== 'Brand' ? [['Brand', p.brand]] : []), ...(p.categoryName ? [['Category', p.categoryName]] : []), ...(sku ? [['SKU', sku]] : [])]
    .filter(([k], i, a) => a.findIndex(([x]) => x.toLowerCase() === k.toLowerCase()) === i);
  const tabs = [['desc', 'Description'], ['spec', 'Specifications'], ['rev', `Reviews (${p.reviewCount})`]];
  return (<main className="container pdp">
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link>{p.categorySlug && <span><Icon name="chevR" size={13} /><Link href={`/category/${p.categorySlug}`}>{p.categoryName}</Link></span>}<span className="crumb-last"><Icon name="chevR" size={13} />{p.name}</span></nav>
    <div className="pd">
      <Gallery shots={shots} name={p.name} off={off} />
      <div className="pd-info">
        <div className="pd-price"><Price value={price} />{off > 0 && <><s>{taka(regular)}</s><span className="tag-off">-{off}%</span><span className="tag-save">Save {taka(regular - price)}</span></>}</div>
        <h1>{p.name}</h1>
        <div className="pd-meta"><Rating p={p} /><span className={'stock' + (out ? ' no' : stock <= 10 ? ' low' : '')}>{out ? 'Out of Stock' : `In Stock (${stock} pcs)`}</span>{sku && <span>SKU: {sku}</span>}</div>
        {p.variants.length > 0 && <VariantPicker variants={p.variants} value={variant} onChange={pick} />}
        {specs.length > 0 && <dl className="pd-facts">{specs.slice(0, 5).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>}
      </div>
      <aside className="buybox">
        <h2>Delivery</h2>
        <p><Icon name="truck" size={18} /><span><b>{price * qty >= s.freeDeliveryThreshold ? 'FREE delivery on this order' : `Free delivery on ${taka(s.freeDeliveryThreshold)}+`}</b>
          <small>Inside Dhaka {taka(s.insideDhakaFee)}, Nearby {taka(s.suburbsDhakaFee)}, Outside {taka(s.outsideDhakaFee)}</small></span></p>
        <p><Icon name="cash" size={18} /><span><b>Cash on Delivery</b><small>bKash and Nagad also accepted</small></span></p>
        <p><Icon name="refresh" size={18} /><span><b>7-day replacement</b><small>Easy replacement support</small></span></p>
        <div className="buy-qty"><span>Quantity</span><Qty value={qty} max={Math.max(1, stock)} min={1} onChange={setQty} /></div>
        {qty > 1 && <Row label="Total">{taka(price * qty)}</Row>}
        <button type="button" className="btn big" disabled={out} onClick={buy}><Icon name="bag" size={18} />{out ? 'Out of Stock' : 'Buy Now'}</button>
        <button type="button" className="btn big soft" disabled={out} onClick={() => add(p, variant, qty)}><Icon name="cart" size={18} />Add to Cart</button>
        <a className="btn big wa" target="_blank" rel="noreferrer" href={waLink(s.phone, `I want to order this product: ${p.name}${variant ? ' - ' + variant.name : ''} (${taka(price)}) x ${qty}`)}><WhatsAppIcon size={19} />Order on WhatsApp</a>
        <button type="button" className="link-btn wish-link" aria-pressed={wished} onClick={() => toggleWish(p)}><Icon name="heart" size={17} />{wished ? 'Saved to Wishlist' : 'Add to Wishlist'}</button>
      </aside>
    </div>

    <div className="tabs" role="tablist">{tabs.map(([k, t]) => <button type="button" key={k} role="tab" id={'t-' + k} aria-controls="pd-panel" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
    <div className="tab-panel" role="tabpanel" id="pd-panel" aria-labelledby={'t-' + tab}>
      {tab === 'desc' && (p.description ? <div className="prose" dangerouslySetInnerHTML={{ __html: p.description }} />
        : <div className="prose">For full details about {p.name}, call our hotline: <a href={`tel:${s.phone}`}>{s.phone}</a></div>)}
      {tab === 'spec' && <table className="spec"><tbody>{facts.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{String(v)}</td></tr>)}</tbody></table>}
      {tab === 'rev' && (p.reviewCount > 0
        ? <div className="score"><strong>{Number(p.rating).toFixed(1)}</strong><span><span className="stars" style={{ '--r': p.rating }} aria-hidden="true">★★★★★</span><small>{p.reviewCount} customer ratings</small></span></div>
        : <p className="none">No reviews for this product yet.</p>)}
    </div>

    {related.length > 0 && <section><div className="sec-head"><h2>You May Also Like</h2><Link href={p.categorySlug ? `/category/${p.categorySlug}` : '/products'}>View All<Icon name="chevR" size={15} /></Link></div>
      <div className="grid">{related.map(r => <ProductCard key={r.id} p={r} />)}</div></section>}

    <div className="buybar">
      <div><Price value={price} />{off > 0 && <s>{taka(regular)}</s>}</div>
      <button type="button" className="btn soft" disabled={out} aria-label="Add to cart" onClick={() => add(p, variant, qty)}><Icon name="cart" size={20} /></button>
      <button type="button" className="btn" disabled={out} onClick={buy}><Icon name="bag" size={18} />{out ? 'Out of Stock' : 'Buy Now'}</button>
    </div>
  </main>);
}
