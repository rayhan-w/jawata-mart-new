'use client';
import './admin.css';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Icon from '../../components/icons';
const NAV = [
  ['/admin', 'chart', 'Dashboard'], ['/admin/payments', 'wallet', 'Payment Verification'],
  ['/admin/orders', 'box', 'Orders'], ['/admin/products', 'tag', 'Products'],
  ['/admin/groups', 'layers', 'Product Groups'], ['/admin/categories', 'grid', 'Categories'],
  ['/admin/customers', 'users', 'Customers'], ['/admin/coupons', 'ticket', 'Coupons'],
  ['/admin/pages', 'doc', 'Pages Editor'], ['/admin/backup', 'save', 'Backup & Restore'],
  ['/admin/settings', 'settings', 'Settings'],
];
export default function AdminLayout({ children }) {
  const pathname = usePathname(); const router = useRouter();
  if (pathname === '/admin/login') return children;
  const logout = async () => { await fetch('/api/admin/login', { method: 'DELETE' }); router.push('/admin/login'); };
  return (<div className="admin-shell">
    <aside className="admin-side">
      <div className="brand"><img src="/jawata-mart-logo.jpg" alt="Jawata Mart" />
        <div style={{ fontSize: 13, marginTop: 8, fontWeight: 700 }}>Admin Panel</div></div>
      {NAV.map(([href, icon, label]) => (
        <Link key={href} href={href} className={pathname === href || (href !== '/admin' && pathname.startsWith(href)) ? 'on' : ''}>
          <Icon name={icon} size={19} /> {label}</Link>))}
      <Link href="/"><Icon name="home" size={19} /> View Store</Link>
      <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}><Icon name="refresh" size={19} /> Logout</a>
    </aside>
    <main className="admin-main">{children}</main>
  </div>);
}
