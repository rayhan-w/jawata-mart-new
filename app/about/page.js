import { prisma } from '../../lib/db';
import { getSettings } from '../../lib/data';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'About Us' };
export default async function Page() {
  const [page, s] = await Promise.all([prisma.page.findUnique({ where: { slug: 'about' } }), getSettings()]);
  return (<main className="container article">
    <h1 className="page-title">{page?.title || 'About Us'}</h1>
    <div className="prose">{page?.content}</div>
    {s.aboutStory && <><h2>Our Story</h2><div className="prose">{s.aboutStory}</div></>}
    {s.ownerName && <div className="box owner"><img src="/abdur-rahim-owner.jpg" alt={s.ownerName} width="88" height="88" loading="lazy" />
      <div><b>{s.ownerName}</b><small>{s.ownerTitle}</small><p>{s.ownerBio}</p></div></div>}
  </main>);
}
