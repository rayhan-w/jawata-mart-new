import { getSettings } from '../../lib/data';
import Icon, { WhatsAppIcon } from '../../components/icons';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const s = await getSettings();
  return (<main className="container" style={{ maxWidth: 760 }}>
    <h1 className="page-title">Contact Us</h1>
    <div className="summary" style={{ display: 'grid', gap: 16, fontSize: 16 }}>
      <div style={{ display: 'flex', gap: 12 }}><Icon name="pin" /><span><b>Address:</b> {s.address}</span></div>
      <div style={{ display: 'flex', gap: 12 }}><Icon name="phone" /><span><b>Hotline:</b> <a href={`tel:${s.phone}`} style={{ color: '#fc6e02', fontWeight: 700 }}>{s.phone}</a></span></div>
      <div style={{ display: 'flex', gap: 12 }}><Icon name="mail" /><span><b>Email:</b> {s.email}</span></div>
      <a className="btn green" href={`https://wa.me/880${s.phone.slice(1)}`} target="_blank" rel="noreferrer"><WhatsAppIcon /> WhatsApp এ মেসেজ করুন</a>
    </div>
  </main>);
}
