import { getSettings } from '../../lib/data';
import Icon, { WhatsAppIcon } from '../../components/icons';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Contact Us' };
export default async function Page() {
  const s = await getSettings();
  return (<main className="container narrow">
    <h1 className="page-title">Contact Us</h1>
    <div className="box contact">
      <p><Icon name="phone" /><span><small>Hotline</small><a href={`tel:${s.phone}`}>{s.phone}</a></span></p>
      <p><Icon name="mail" /><span><small>Email</small><a href={`mailto:${s.email}`}>{s.email}</a></span></p>
      <p><Icon name="pin" /><span><small>Address</small>{s.address}</span></p>
      <div className="foot-btns"><a className="btn big" href={`tel:${s.phone}`}><Icon name="phone" size={18} />Call Now</a>
        <a className="btn big wa" href={`https://wa.me/880${s.phone.slice(1)}`} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} />WhatsApp</a></div>
    </div>
  </main>);
}
