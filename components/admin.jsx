'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from './icons';
import { taka } from './store';
import { isStockPhoto } from '../lib/util';
const api = async (url, opts = {}) => {
  const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
};
export const Badge = ({ v }) => <span className={'badge ' + v}>{String(v || '').replace(/_/g, ' ')}</span>;
const fmtDate = (d) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/api/admin/dashboard').then(setD).catch(() => {}); }, []);
  if (!d) return <p>Loading…</p>;
  const stats = [['Total Order Value', taka(d.totalOrderValue)], ['Collected Sales', taka(d.collectedSales)],
    ["Today's Orders (24h)", d.todayOrders], ['Total Orders', d.totalOrders], ['Pending Orders', d.pendingOrders],
    ['Pending Payments', d.pendingPayments], ['Active Products', d.activeProducts], ['Low Stock Products', d.lowStockProducts]];
  return (<><h1>Dashboard</h1>
    <div className="stat-grid">{stats.map(([k, v]) => <div className="stat" key={k}><small>{k}</small><b>{v}</b></div>)}</div>
    <div className="panel"><h3 style={{ marginTop: 0 }}>Recent Orders</h3>
      <table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Phone</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead>
      <tbody>{d.recentOrders.map(o => <tr key={o.id}>
        <td><Link href={`/admin/orders/${o.id}`} style={{ color: '#0f3c7d', fontWeight: 800 }}>{o.orderNumber}</Link></td>
        <td>{o.customerName}</td><td>{o.customerPhone}</td><td><b>{taka(o.total)}</b></td>
        <td>{o.paymentMethod}</td><td><Badge v={o.status} /></td><td>{fmtDate(o.createdAt)}</td></tr>)}</tbody></table>
    </div></>);
}

export function OrdersManager() {
  const [orders, setOrders] = useState([]); const [q, setQ] = useState(''); const [status, setStatus] = useState('');
  const load = () => api(`/api/admin/orders?search=${encodeURIComponent(q)}&status=${status}`).then(d => setOrders(d.orders));
  useEffect(() => { load(); }, [status]);
  const setStatusOf = async (o, s) => {
    if (s === 'CANCELLED' && !confirm(`Cancel ${o.orderNumber}? Stock will be restored.`)) return;
    await api('/api/admin/orders/' + o.id, { method: 'PATCH', body: JSON.stringify({ status: s }) }); load();
  };
  return (<><h1>Orders</h1>
    <div className="toolbar">
      <input placeholder="Search order / name / phone" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
      <button className="abtn primary" onClick={load}><Icon name="search" size={16} /> Search</button>
      <select value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All Status</option>{['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s => <option key={s}>{s}</option>)}
      </select>
      <a className="abtn navy" href="/api/admin/orders/export.csv"><Icon name="doc" size={16} /> Excel / CSV Export</a>
      <span style={{ color: '#777' }}>{orders.length} orders</span>
    </div>
    <div className="panel"><table className="tbl">
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Update Status</th><th>Date</th></tr></thead>
      <tbody>{orders.map(o => <tr key={o.id}>
        <td><Link href={`/admin/orders/${o.id}`} style={{ color: '#0f3c7d', fontWeight: 800 }}>{o.orderNumber}</Link></td>
        <td>{o.customerName}<br /><small>{o.customerPhone}</small></td>
        <td>{o.items.map(i => `${i.productName} ×${i.quantity}`).join(', ')}</td>
        <td><b>{taka(o.total)}</b></td>
        <td>{o.paymentMethod}<br /><Badge v={o.paymentStatus} /></td>
        <td><Badge v={o.status} /></td>
        <td><select value={o.status} onChange={e => setStatusOf(o, e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1.5px solid #d5dae1' }}>
          {['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s => <option key={s}>{s}</option>)}</select></td>
        <td>{fmtDate(o.createdAt)}</td></tr>)}</tbody></table></div></>);
}

export function OrderDetail({ id }) {
  const [o, setO] = useState(null);
  const load = () => api('/api/admin/orders/' + id).then(d => setO(d.order));
  useEffect(() => { load(); }, []);
  if (!o) return <p>Loading…</p>;
  const setStatusOf = async (s) => { await api('/api/admin/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status: s }) }); load(); };
  return (<><h1>Order {o.orderNumber}</h1>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }} className="cart-layout">
      <div className="panel"><h3 style={{ marginTop: 0 }}>Customer</h3>
        <p><b>{o.customerName}</b><br />{o.customerPhone}<br />{o.address}{o.district ? ', ' + o.district : ''}</p>
        <p>Zone: {o.deliveryZone.replace(/_/g, ' ')} · {fmtDate(o.createdAt)}</p>
        <p>Status: <Badge v={o.status} /> Payment: {o.paymentMethod} <Badge v={o.paymentStatus} /></p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s =>
            <button key={s} className={'abtn' + (o.status === s ? ' primary' : '')} onClick={() => setStatusOf(s)}>{s}</button>)}
        </div>
        {o.payments?.length > 0 && <><h4>Payments</h4>{o.payments.map(p =>
          <p key={p.id}>{p.method} · TrxID: {p.trxId} · Sender: {p.senderNumber} · {taka(p.amount)} <Badge v={p.status} /></p>)}</>}
      </div>
      <div className="panel"><h3 style={{ marginTop: 0 }}>Items</h3>
        <table className="tbl"><tbody>
          {o.items.map(i => <tr key={i.id}><td><img src={i.productImage || '/placeholder.svg'} alt="" style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 5 }} /></td>
            <td>{i.productName}<br /><small>{i.sku}</small></td><td>{taka(i.price)} × {i.quantity}</td><td><b>{taka(i.total)}</b></td></tr>)}
        </tbody></table>
        <div className="row" style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10 }}><span>Subtotal</span><b>{taka(o.subtotal)}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6 }}><span>Delivery</span><b>{taka(o.deliveryCharge)}</b></div>
        {o.discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6 }}><span>Discount ({o.couponCode})</span><b>−{taka(o.discount)}</b></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, fontSize: 18, fontWeight: 800 }}><span>Total</span><span>{taka(o.total)}</span></div>
      </div>
    </div></>);
}

export function PaymentsManager() {
  const [payments, setPayments] = useState([]); const [cod, setCod] = useState([]); const [notes, setNotes] = useState({});
  const load = () => api('/api/admin/payments').then(d => { setPayments(d.payments); setCod(d.codOrders); });
  useEffect(() => { load(); }, []);
  const act = async (p, status) => {
    await api('/api/admin/payments/' + p.id, { method: 'PATCH', body: JSON.stringify({ status, note: notes[p.id] || p.note || '' }) }); load();
  };
  return (<><h1>Payment Verification</h1>
    <div className="panel"><h3 style={{ marginTop: 0 }}>bKash / Nagad / Bank / Stripe — TrxID Verification Queue</h3>
      {payments.length === 0 && <p style={{ color: '#777' }}>No prepaid payments yet. When a customer orders via bKash/Nagad/Bank, it will appear here with the TrxID.</p>}
      <table className="tbl"><thead><tr><th>Order</th><th>Method</th><th>TrxID</th><th>Sender Number</th><th>Amount</th><th>Status</th><th>Internal Note</th><th>Action</th></tr></thead>
      <tbody>{payments.map(p => <tr key={p.id}>
        <td><Link href={`/admin/orders/${p.order.id}`} style={{ color: '#0f3c7d', fontWeight: 800 }}>{p.order.orderNumber}</Link><br /><small>{p.order.customerName} · {p.order.customerPhone}</small></td>
        <td><b>{p.method}</b></td><td>{p.trxId}</td><td>{p.senderNumber}</td><td><b>{taka(p.amount)}</b></td>
        <td><Badge v={p.status} /></td>
        <td><input defaultValue={p.note} placeholder="Note" onChange={e => setNotes({ ...notes, [p.id]: e.target.value })}
          style={{ border: '1.5px solid #d5dae1', borderRadius: 6, padding: '7px 9px', width: 130 }} /></td>
        <td><span style={{ display: 'flex', gap: 6 }}>
          <button className="abtn green" onClick={() => act(p, 'PAID')}><Icon name="check" size={15} /> Verify (Paid)</button>
          <button className="abtn danger" onClick={() => act(p, 'REJECTED')}>Reject</button></span></td>
      </tr>)}</tbody></table></div>
    <div className="panel"><h3 style={{ marginTop: 0 }}>Cash on Delivery — Reconciliation</h3>
      <table className="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Order Status</th><th>Collected?</th></tr></thead>
      <tbody>{cod.map(o => <tr key={o.id}>
        <td><Link href={`/admin/orders/${o.id}`} style={{ color: '#0f3c7d', fontWeight: 800 }}>{o.orderNumber}</Link></td>
        <td>{o.customerName}<br /><small>{o.customerPhone}</small></td><td><b>{taka(o.total)}</b></td>
        <td><Badge v={o.status} /></td><td><Badge v={o.paymentStatus} /></td></tr>)}</tbody></table></div></>);
}

const parseArr = (s) => { try { return JSON.parse(s || '[]'); } catch { return []; } };
async function uploadFile(file) {
  const fd = new FormData(); fd.append('file', file);
  const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Upload failed'); return d.url;
}
function ImagePicker({ images, setImages, label = 'Product Images' }) {
  const [url, setUrl] = useState('');
  return (<div className="field full"><label>{label} (first image = main)</label>
    <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginBottom: 9 }}>
      {images.map((im, i) => <span key={i} style={{ position: 'relative' }}>
        <img src={im} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 6, border: '1px solid #ddd' }} />
        <button type="button" className="xbtn" style={{ position: 'absolute', top: -8, right: -8, background: '#d32f2f', color: '#fff', borderRadius: '50%', width: 22, height: 22, fontSize: 14 }}
          onClick={() => setImages(images.filter((_, j) => j !== i))}>×</button></span>)}
    </div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <label className="abtn primary" style={{ cursor: 'pointer' }}>Upload from Device
        <input type="file" accept="image/*" multiple hidden onChange={async (e) => {
          const urls = []; for (const f of e.target.files) urls.push(await uploadFile(f));
          setImages([...images, ...urls]); }} /></label>
      <input value={url} onChange={e => setUrl(e.target.value)} placeholder="or paste image URL" style={{ flex: 1, minWidth: 200, border: '1.5px solid #d5dae1', borderRadius: 6, padding: '8px 11px' }} />
      <button type="button" className="abtn" onClick={() => { if (url.trim()) { setImages([...images, url.trim()]); setUrl(''); } }}>Add URL</button>
    </div></div>);
}

export function ProductsManager() {
  const [products, setProducts] = useState([]); const [cats, setCats] = useState([]);
  const [q, setQ] = useState(''); const [catFilter, setCatFilter] = useState(''); const [stockFilter, setStockFilter] = useState('');
  const [editing, setEditing] = useState(null); const [err, setErr] = useState('');
  const [mergeSel, setMergeSel] = useState([]);
  const load = () => api('/api/admin/products?search=' + encodeURIComponent(q)).then(d => setProducts(d.products));
  useEffect(() => { load(); api('/api/admin/categories').then(d => setCats(d.categories)); }, []);
  const parents = cats.filter(c => !c.parentId);
  const list = products.filter(p => (!catFilter || p.categoryId === catFilter) &&
    (!stockFilter || (stockFilter === 'in' ? p.stock > 0 : p.stock <= 0)));
  const stockByCat = parents.map(c => ({ name: c.name, products: products.filter(p => p.categoryId === c.id).length,
    units: products.filter(p => p.categoryId === c.id).reduce((a, p) => a + p.stock, 0) })).filter(c => c.products > 0);
  const blank = { name: '', slug: '', sku: '', brand: '', price: '', regularPrice: '', stock: '', images: [], description: '',
    categoryId: '', subCategoryId: '', rating: 0, reviewCount: 0, isActive: true, variants: [] };
  const openEdit = (p) => setEditing(p ? { ...p, images: parseArr(p.images), variants: (p.variants || []).map(v => ({ ...v, images: parseArr(v.images) })) } : { ...blank });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const payload = { ...editing, image: editing.images[0] || '', specifications: {} };
    try {
      if (editing.id) await api('/api/admin/products/' + editing.id, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      setEditing(null); load();
    } catch (e2) { setErr(e2.message); }
  };
  const stockAction = async (p, mode) => { await api(`/api/admin/products/${p.id}/stock`, { method: 'PATCH', body: JSON.stringify({ mode, delta: 50 }) }); load(); };
  const doMerge = async () => {
    if (mergeSel.length < 2) { alert('Select at least 2 products to merge (the first one will be kept)'); return; }
    if (!confirm(`${mergeSel.length} products will be merged. The first product will be kept, the rest will become variants.`)) return;
    await api('/api/admin/products/merge', { method: 'POST', body: JSON.stringify({ keepId: mergeSel[0], mergeIds: mergeSel.slice(1) }) });
    setMergeSel([]); load();
  };
  const F = ({ label, k, type = 'text', full }) => (
    <div className={'field' + (full ? ' full' : '')}><label>{label}</label>
      <input type={type} value={editing[k] ?? ''} onChange={e => setEditing({ ...editing, [k]: e.target.value })} /></div>);
  return (<><h1>Products</h1>
    <div className="toolbar">
      <input placeholder="Search product / SKU" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
      <button className="abtn primary" onClick={load}><Icon name="search" size={16} /> Search</button>
      <select value={catFilter} onChange={e => setCatFilter(e.target.value)}><option value="">All Categories</option>
        {parents.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
        <option value="">All Stock</option><option value="in">In Stock</option><option value="out">Out of Stock</option></select>
      <button className="abtn primary" onClick={() => openEdit(null)}>+ Add Product</button>
      <button className="abtn navy" onClick={doMerge}>Merge Selected ({mergeSel.length})</button>
      <a className="abtn" href="/api/admin/products/export.csv"><Icon name="doc" size={16} /> Excel Export</a>
    </div>
    <div className="panel" style={{ padding: '12px 18px' }}><b>Category-wise Stock:</b>{' '}
      {stockByCat.map(c => <span key={c.name} className="badge" style={{ marginRight: 7 }}>{c.name}: {c.products} products · {c.units} units</span>)}</div>
    {editing && <form className="panel aform" onSubmit={save}>
      <h3 className="full" style={{ marginTop: 0 }}>{editing.id ? 'Edit Product' : 'Add Product'}</h3>
      <F label="Product Name *" k="name" full />
      <F label="Slug (URL)" k="slug" /><F label="SKU" k="sku" />
      <F label="Price (৳) *" k="price" type="number" /><F label="Regular Price (৳)" k="regularPrice" type="number" />
      <F label="Stock" k="stock" type="number" /><F label="Brand" k="brand" />
      <div className="field"><label>Category</label>
        <select value={editing.categoryId || ''} onChange={e => setEditing({ ...editing, categoryId: e.target.value, subCategoryId: '' })}>
          <option value="">— Select —</option>{parents.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="field"><label>Subcategory</label>
        <select value={editing.subCategoryId || ''} onChange={e => setEditing({ ...editing, subCategoryId: e.target.value })}>
          <option value="">— Select —</option>
          {cats.filter(c => c.parentId === editing.categoryId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <ImagePicker images={editing.images} setImages={(imgs) => setEditing({ ...editing, images: imgs })} />
      <div className="field full"><label>Description (HTML allowed)</label>
        <textarea rows={4} value={editing.description || ''} onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
      <div className="field full"><label>Variants &amp; Colours (own SKU / price / stock / image)</label>
        {(editing.variants || []).map((v, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1.4fr 1fr 1fr 1fr auto', gap: 8, marginBottom: 8 }}>
            {[['name', 'Colour/Variant name'], ['sku', 'SKU'], ['price', 'Price'], ['regularPrice', 'Regular'], ['stock', 'Stock']].map(([k, ph]) => (
              <input key={k} placeholder={ph} value={v[k] ?? ''} style={{ border: '1.5px solid #d5dae1', borderRadius: 6, padding: '8px 10px' }}
                onChange={e => { const vs = [...editing.variants]; vs[i] = { ...vs[i], [k]: e.target.value }; setEditing({ ...editing, variants: vs }); }} />))}
            <button type="button" className="abtn danger" onClick={() => setEditing({ ...editing, variants: editing.variants.filter((_, j) => j !== i) })}>Delete</button>
            <span style={{ gridColumn: '1/-1', display: 'flex', gap: 8, alignItems: 'center' }}>
              {v.image && <img src={v.image} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 5 }} />}
              <input placeholder="Variant image URL" value={v.image || ''} style={{ flex: 1, border: '1.5px solid #d5dae1', borderRadius: 6, padding: '8px 10px' }}
                onChange={e => { const vs = [...editing.variants]; vs[i] = { ...vs[i], image: e.target.value }; setEditing({ ...editing, variants: vs }); }} />
              <label className="abtn" style={{ cursor: 'pointer' }}>Upload<input type="file" accept="image/*" hidden
                onChange={async (e) => { const url = await uploadFile(e.target.files[0]);
                  const vs = [...editing.variants]; vs[i] = { ...vs[i], image: url }; setEditing({ ...editing, variants: vs }); }} /></label>
            </span>
          </div>))}
        <button type="button" className="abtn" onClick={() => setEditing({ ...editing, variants: [...(editing.variants || []),
          { name: '', sku: '', price: editing.price, regularPrice: editing.regularPrice, stock: 0, image: '' }] })}>+ Add Variant / Colour</button>
      </div>
      <label className="field" style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
        <input type="checkbox" checked={editing.isActive !== false} style={{ width: 'auto' }}
          onChange={e => setEditing({ ...editing, isActive: e.target.checked })} /> Active (visible in store)</label>
      {err && <p className="err full">{err}</p>}
      <div className="full" style={{ display: 'flex', gap: 10 }}>
        <button className="btn">Save Product</button>
        <button type="button" className="btn outline" onClick={() => setEditing(null)}>Cancel</button>
      </div>
    </form>}
    <div className="panel"><table className="tbl">
      <thead><tr><th>Merge</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Variants</th><th>Actions</th></tr></thead>
      <tbody>{list.map(p => <tr key={p.id}>
        <td><input type="checkbox" checked={mergeSel.includes(p.id)}
          onChange={e => setMergeSel(e.target.checked ? [...mergeSel, p.id] : mergeSel.filter(x => x !== p.id))} /></td>
        <td><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <img src={parseArr(p.images)[0] || p.image || '/placeholder.svg'} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 5 }} />
          <span><b>{p.name}</b><br /><small>{p.sku} · /{p.slug}</small>
            {isStockPhoto(p.image) && <><br /><small style={{ color: '#b91c1c', fontWeight: 700 }}>Hidden from store: needs a real photo</small></>}</span></span></td>
        <td>{p.category?.name || '—'}</td>
        <td><b style={{ color: '#fc6e02' }}>{taka(p.price)}</b>{p.regularPrice > p.price && <><br /><s>{taka(p.regularPrice)}</s></>}</td>
        <td><b style={{ color: p.stock > 0 ? '#166534' : '#b91c1c' }}>{p.stock}</b></td>
        <td>{p.variants?.length || 0}</td>
        <td><span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="abtn" onClick={() => openEdit(p)}>Edit</button>
          <button className="abtn green" onClick={() => stockAction(p, 'in')}>Stock In +50</button>
          <button className="abtn" onClick={() => stockAction(p, 'out')}>Stock Out</button>
          <button className="abtn danger" onClick={async () => { if (confirm('Delete ' + p.name + '?')) { await api('/api/admin/products/' + p.id, { method: 'DELETE' }); load(); } }}>Delete</button>
        </span></td></tr>)}</tbody></table></div></>);
}

export function CategoriesManager() {
  const [cats, setCats] = useState([]); const [editing, setEditing] = useState(null); const [err, setErr] = useState('');
  const load = () => api('/api/admin/categories').then(d => setCats(d.categories));
  useEffect(() => { load(); }, []);
  const parents = cats.filter(c => !c.parentId);
  const save = async (e) => { e.preventDefault(); setErr('');
    try {
      if (editing.id) await api('/api/admin/categories/' + editing.id, { method: 'PUT', body: JSON.stringify(editing) });
      else await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(editing) });
      setEditing(null); load();
    } catch (e2) { setErr(e2.message); } };
  const move = async (c, dir) => {
    await api('/api/admin/categories/' + c.id, { method: 'PUT', body: JSON.stringify({ ...c, sortOrder: (c.sortOrder || 0) + dir }) }); load();
  };
  return (<><h1>Categories &amp; Subcategories</h1>
    <div className="toolbar">
      <button className="abtn primary" onClick={() => setEditing({ name: '', slug: '', parentId: '', image: '', description: '', sortOrder: 0 })}>+ Add Category</button>
      <button className="abtn navy" onClick={() => setEditing({ name: '', slug: '', parentId: parents[0]?.id || '', image: '', sortOrder: 0 })}>+ Add Subcategory</button>
    </div>
    {editing && <form className="panel aform" onSubmit={save}>
      <h3 className="full" style={{ marginTop: 0 }}>{editing.id ? 'Edit' : 'Add'} {editing.parentId ? 'Subcategory' : 'Category'}</h3>
      <div className="field"><label>Name *</label><input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} required /></div>
      <div className="field"><label>Slug</label><input value={editing.slug || ''} onChange={e => setEditing({ ...editing, slug: e.target.value })} /></div>
      <div className="field"><label>Parent Category (for subcategory)</label>
        <select value={editing.parentId || ''} onChange={e => setEditing({ ...editing, parentId: e.target.value })}>
          <option value="">— Top-level Category —</option>{parents.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="field"><label>Sort Order</label><input type="number" value={editing.sortOrder || 0}
        onChange={e => setEditing({ ...editing, sortOrder: e.target.value })} /></div>
      <ImagePicker label="Category Image" images={editing.image ? [editing.image] : []}
        setImages={(imgs) => setEditing({ ...editing, image: imgs[imgs.length - 1] || '' })} />
      {err && <p className="err full">{err}</p>}
      <div className="full" style={{ display: 'flex', gap: 10 }}><button className="btn">Save</button>
        <button type="button" className="btn outline" onClick={() => setEditing(null)}>Cancel</button></div>
    </form>}
    {parents.map(c => <div className="panel" key={c.id}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {c.image && <img src={c.image} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: '50%' }} />}
        <b style={{ fontSize: 17, flex: 1 }}>{c.name} <small style={{ color: '#888' }}>/{c.slug} · order {c.sortOrder}</small></b>
        <button className="abtn" onClick={() => move(c, -1)}>↑ Up</button>
        <button className="abtn" onClick={() => move(c, 1)}>↓ Down</button>
        <button className="abtn" onClick={() => setEditing(c)}>Edit / Rename</button>
        <button className="abtn danger" onClick={async () => { if (confirm('Delete category ' + c.name + ' and its subcategories?')) { await api('/api/admin/categories/' + c.id, { method: 'DELETE' }); load(); } }}>Delete</button>
      </div>
      {cats.filter(s => s.parentId === c.id).length > 0 && <table className="tbl" style={{ marginTop: 12 }}>
        <tbody>{cats.filter(s => s.parentId === c.id).map(s => <tr key={s.id}>
          <td style={{ paddingLeft: 30 }}>↳ {s.name} <small style={{ color: '#888' }}>/{s.slug}</small></td>
          <td style={{ textAlign: 'right' }}><span style={{ display: 'inline-flex', gap: 6 }}>
            <button className="abtn" onClick={() => move(s, -1)}>↑</button>
            <button className="abtn" onClick={() => move(s, 1)}>↓</button>
            <button className="abtn" onClick={() => setEditing(s)}>Edit</button>
            <button className="abtn danger" onClick={async () => { if (confirm('Delete ' + s.name + '?')) { await api('/api/admin/categories/' + s.id, { method: 'DELETE' }); load(); } }}>Delete</button>
          </span></td></tr>)}</tbody></table>}
    </div>)}</>);
}

export function GroupsManager() {
  const [groups, setGroups] = useState([]); const [products, setProducts] = useState([]); const [editing, setEditing] = useState(null);
  const load = () => { api('/api/admin/groups').then(d => setGroups(d.groups)); api('/api/admin/products').then(d => setProducts(d.products)); };
  useEffect(() => { load(); }, []);
  const save = async (e) => { e.preventDefault();
    if (editing.id) await api('/api/admin/groups/' + editing.id, { method: 'PUT', body: JSON.stringify(editing) });
    else await api('/api/admin/groups', { method: 'POST', body: JSON.stringify(editing) });
    setEditing(null); load(); };
  return (<><h1>Product Groups / Collections</h1>
    <div className="toolbar"><button className="abtn primary"
      onClick={() => setEditing({ name: '', slug: '', description: '', image: '', productIds: [] })}>+ Add Group</button></div>
    {editing && <form className="panel aform" onSubmit={save}>
      <div className="field"><label>Group Name *</label><input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} required /></div>
      <div className="field"><label>Slug</label><input value={editing.slug || ''} onChange={e => setEditing({ ...editing, slug: e.target.value })} /></div>
      <div className="field full"><label>Description</label><textarea rows={2} value={editing.description || ''}
        onChange={e => setEditing({ ...editing, description: e.target.value })} /></div>
      <div className="field full"><label>Member Products ({editing.productIds.length} selected)</label>
        <div style={{ maxHeight: 260, overflow: 'auto', border: '1px solid #e3e6ea', borderRadius: 7, padding: 10 }}>
          {products.map(p => <label key={p.id} style={{ display: 'flex', gap: 9, alignItems: 'center', padding: '5px 0', fontSize: 14 }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={editing.productIds.includes(p.id)}
              onChange={e => setEditing({ ...editing, productIds: e.target.checked
                ? [...editing.productIds, p.id] : editing.productIds.filter(x => x !== p.id) })} />
            <img src={p.image || '/placeholder.svg'} alt="" style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 4 }} />
            {p.name} · {taka(p.price)} · stock {p.stock}</label>)}
        </div></div>
      <div className="full" style={{ display: 'flex', gap: 10 }}><button className="btn">Save Group</button>
        <button type="button" className="btn outline" onClick={() => setEditing(null)}>Cancel</button></div>
    </form>}
    <div className="panel"><table className="tbl"><thead><tr><th>Group</th><th>Members</th><th>Actions</th></tr></thead>
      <tbody>{groups.map(g => <tr key={g.id}>
        <td><b>{g.name}</b><br /><small>/group/{g.slug}</small></td><td>{g.members.length} products</td>
        <td><span style={{ display: 'flex', gap: 6 }}>
          <button className="abtn" onClick={() => setEditing({ ...g, productIds: g.members.map(m => m.productId) })}>Edit Members</button>
          <button className="abtn danger" onClick={async () => { if (confirm('Delete group?')) { await api('/api/admin/groups/' + g.id, { method: 'DELETE' }); load(); } }}>Delete</button>
        </span></td></tr>)}</tbody></table></div></>);
}

export function CustomersManager() {
  const [customers, setCustomers] = useState([]); const [q, setQ] = useState('');
  useEffect(() => { api('/api/admin/customers').then(d => setCustomers(d.customers)); }, []);
  const list = customers.filter(c => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q));
  return (<><h1>Customers</h1>
    <div className="toolbar"><input placeholder="Search name / phone" value={q} onChange={e => setQ(e.target.value)} />
      <span style={{ color: '#777' }}>{list.length} customers</span></div>
    <div className="panel"><table className="tbl">
      <thead><tr><th>Name</th><th>Phone</th><th>Address</th><th>Orders</th><th>Total Spent</th><th>Order History</th></tr></thead>
      <tbody>{list.map(c => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.phone}</td><td>{c.address}</td>
        <td>{c.orderCount}</td><td><b>{taka(c.totalSpent)}</b></td>
        <td>{c.orders.slice(0, 5).map(o => <span key={o.id} style={{ marginRight: 8 }}>
          <Link href={`/admin/orders/${o.id}`} style={{ color: '#0f3c7d', fontWeight: 700 }}>{o.orderNumber}</Link> ({o.status})</span>)}</td>
      </tr>)}</tbody></table></div></>);
}

export function CouponsManager() {
  const [coupons, setCoupons] = useState([]); const [editing, setEditing] = useState(null); const [err, setErr] = useState('');
  const load = () => api('/api/admin/coupons').then(d => setCoupons(d.coupons));
  useEffect(() => { load(); }, []);
  const save = async (e) => { e.preventDefault(); setErr('');
    try {
      if (editing.id) await api('/api/admin/coupons/' + editing.id, { method: 'PUT', body: JSON.stringify(editing) });
      else await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(editing) });
      setEditing(null); load();
    } catch (e2) { setErr(e2.message); } };
  return (<><h1>Coupons</h1>
    <div className="toolbar"><button className="abtn primary"
      onClick={() => setEditing({ code: '', type: 'PERCENT', value: '', minSubtotal: 0, maxDiscount: 0, isActive: true })}>+ Create Coupon</button></div>
    {editing && <form className="panel aform" onSubmit={save}>
      <div className="field"><label>Coupon Code *</label><input value={editing.code} onChange={e => setEditing({ ...editing, code: e.target.value })} required /></div>
      <div className="field"><label>Type</label><select value={editing.type} onChange={e => setEditing({ ...editing, type: e.target.value })}>
        <option value="PERCENT">Percent (%)</option><option value="FIXED">Fixed (৳)</option></select></div>
      <div className="field"><label>Value *</label><input type="number" value={editing.value} onChange={e => setEditing({ ...editing, value: e.target.value })} required /></div>
      <div className="field"><label>Minimum Subtotal (৳)</label><input type="number" value={editing.minSubtotal} onChange={e => setEditing({ ...editing, minSubtotal: e.target.value })} /></div>
      <div className="field"><label>Max Discount (৳, 0 = no limit)</label><input type="number" value={editing.maxDiscount} onChange={e => setEditing({ ...editing, maxDiscount: e.target.value })} /></div>
      <label className="field" style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
        <input type="checkbox" style={{ width: 'auto' }} checked={editing.isActive !== false}
          onChange={e => setEditing({ ...editing, isActive: e.target.checked })} /> Active</label>
      {err && <p className="err full">{err}</p>}
      <div className="full" style={{ display: 'flex', gap: 10 }}><button className="btn">Save Coupon</button>
        <button type="button" className="btn outline" onClick={() => setEditing(null)}>Cancel</button></div>
    </form>}
    <div className="panel"><table className="tbl">
      <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Used</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{coupons.map(c => <tr key={c.id}><td><b>{c.code}</b></td>
        <td>{c.type === 'PERCENT' ? c.value + '%' : taka(c.value)}{c.maxDiscount ? ` (max ${taka(c.maxDiscount)})` : ''}</td>
        <td>{taka(c.minSubtotal)}</td><td>{c.usedCount}</td>
        <td><Badge v={c.isActive ? 'PAID' : 'CANCELLED'} /></td>
        <td><span style={{ display: 'flex', gap: 6 }}>
          <button className="abtn" onClick={() => setEditing(c)}>Edit</button>
          <button className="abtn danger" onClick={async () => { if (confirm('Delete coupon?')) { await api('/api/admin/coupons/' + c.id, { method: 'DELETE' }); load(); } }}>Delete</button>
        </span></td></tr>)}</tbody></table>
      {coupons.length === 0 && <p style={{ color: '#777' }}>No coupons yet.</p>}</div></>);
}

export function PagesManager() {
  const [pages, setPages] = useState([]); const [slug, setSlug] = useState('about'); const [msg, setMsg] = useState('');
  useEffect(() => { api('/api/admin/pages').then(d => setPages(d.pages)); }, []);
  const page = pages.find(p => p.slug === slug) || { slug, title: '', content: '' };
  const update = (k, v) => setPages(prev => {
    const ex = prev.find(p => p.slug === slug);
    return ex ? prev.map(p => p.slug === slug ? { ...p, [k]: v } : p) : [...prev, { slug, title: '', content: '', [k]: v }];
  });
  const save = async () => { await api('/api/admin/pages/' + slug, { method: 'PUT', body: JSON.stringify(page) }); setMsg('Saved ✓'); };
  return (<><h1>Pages Editor</h1>
    <div className="toolbar">{[['about', 'About Us'], ['privacy', 'Privacy Policy'], ['terms', 'Terms & Conditions']].map(([s, label]) =>
      <button key={s} className={'abtn' + (slug === s ? ' primary' : '')} onClick={() => { setSlug(s); setMsg(''); }}>{label}</button>)}</div>
    <div className="panel">
      <div className="field"><label>Page Title</label><input value={page.title} onChange={e => update('title', e.target.value)} /></div>
      <div className="field"><label>Content</label><textarea rows={18} value={page.content} onChange={e => update('content', e.target.value)} /></div>
      {msg && <p style={{ color: '#166534', fontWeight: 700 }}>{msg}</p>}
      <button className="btn" onClick={save}>Save Page</button>
    </div></>);
}

export function BackupManager() {
  const [msg, setMsg] = useState('');
  const restore = async (file) => {
    if (!confirm('Restoring will replace all current data with the backup file data. Are you sure?')) return;
    try {
      const data = JSON.parse(await file.text());
      const d = await api('/api/admin/backup', { method: 'POST', body: JSON.stringify(data) });
      setMsg(`Restore complete: ${d.restored.products} products, ${d.restored.orders} orders`);
    } catch (e) { setMsg('Restore failed: ' + e.message); }
  };
  return (<><h1>Backup &amp; Restore</h1>
    <div className="panel">
      <h3 style={{ marginTop: 0 }}>Full Store Backup</h3>
      <p style={{ color: '#666' }}>Products, variants, categories, groups, orders, customers, coupons, pages, settings, hero slides — all in one JSON file.</p>
      <a className="btn" href="/api/admin/backup"><Icon name="save" /> Download Backup JSON</a>
    </div>
    <div className="panel">
      <h3 style={{ marginTop: 0 }}>Restore from Backup</h3>
      <p style={{ color: '#b91c1c', fontWeight: 600 }}>Warning: restoring will erase current data and load the backup. Download a current backup first.</p>
      <label className="btn outline" style={{ cursor: 'pointer' }}>Upload Backup JSON
        <input type="file" accept="application/json" hidden onChange={e => e.target.files[0] && restore(e.target.files[0])} /></label>
      {msg && <p style={{ fontWeight: 700 }}>{msg}</p>}
    </div></>);
}

const SETTING_FIELDS = [
  ['storeName', 'Store Name'], ['tagline', 'Tagline'], ['phone', 'Hotline Number'], ['email', 'Store Email'],
  ['address', 'Store Address'], ['bkashMerchantNumber', 'bKash Number'], ['nagadMerchantNumber', 'Nagad Number'],
  ['insideDhakaFee', 'Delivery — Inside Dhaka (৳)'], ['suburbsDhakaFee', 'Delivery — Nearby/Suburbs (৳)'],
  ['outsideDhakaFee', 'Delivery — Outside Dhaka (৳)'], ['freeDeliveryThreshold', 'Free Delivery Threshold (৳)'],
  ['gtmId', 'GTM ID'], ['ga4MeasurementId', 'GA4 Measurement ID'], ['metaPixelId', 'Meta Pixel ID'],
  ['metaCapiToken', 'Meta CAPI Token (server only)'], ['ownerName', 'Owner Name'], ['ownerTitle', 'Owner Title'],
  ['ownerPhone', 'Owner Phone'], ['ownerEmail', 'Owner Email'],
];
export function SettingsManager() {
  const [s, setS] = useState(null); const [msg, setMsg] = useState('');
  useEffect(() => { api('/api/admin/settings').then(d => setS(d.settings)); }, []);
  if (!s) return <p>Loading…</p>;
  const save = async (e) => { e.preventDefault();
    await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ settings: s }) }); setMsg('Settings saved ✓'); };
  const Toggle = ({ k, label }) => (
    <label className="field" style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
      <input type="checkbox" style={{ width: 'auto' }} checked={s[k] === 'true' || s[k] === true}
        onChange={e => setS({ ...s, [k]: String(e.target.checked) })} /> {label}</label>);
  return (<><h1>Settings</h1>
    <form className="panel aform" onSubmit={save}>
      {SETTING_FIELDS.map(([k, label]) => (
        <div className="field" key={k}><label>{label}</label>
          <input value={s[k] || ''} onChange={e => setS({ ...s, [k]: e.target.value })} /></div>))}
      <div className="field full"><label>About Story</label>
        <textarea rows={3} value={s.aboutStory || ''} onChange={e => setS({ ...s, aboutStory: e.target.value })} /></div>
      <div className="field full"><label>Owner Bio</label>
        <textarea rows={2} value={s.ownerBio || ''} onChange={e => setS({ ...s, ownerBio: e.target.value })} /></div>
      <Toggle k="trackingEnabled" label="Tracking Enabled (Pixel/CAPI/GA4 — keep OFF in demo)" />
      <Toggle k="enableMetaPixel" label="Meta Pixel Enabled" />
      <Toggle k="enableMetaCapi" label="Meta CAPI Enabled" />
      <Toggle k="enableGTM" label="GTM Enabled" />
      <Toggle k="stripeEnabled" label="Stripe Enabled (OFF in demo)" />
      {msg && <p className="full" style={{ color: '#166534', fontWeight: 700 }}>{msg}</p>}
      <div className="full"><button className="btn">Save Settings</button></div>
    </form></>);
}
