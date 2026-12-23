import { prisma } from '../../lib/db';
import { getSettings } from '../../lib/data';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const [page, s] = await Promise.all([prisma.page.findUnique({ where: { slug: 'about' } }), getSettings()]);
  return (<main className="container" style={{ maxWidth: 860 }}>
    <h1 className="page-title">{page?.title || 'About Us — Jawata Mart'}</h1>
    <div className="prose">{page?.content}</div>
    {s.aboutStory && <><div className="sec-head"><h2>Our Story</h2></div><div className="prose">{s.aboutStory}</div></>}
    {s.ownerName && <div className="summary" style={{ marginTop: 20, display: 'flex', gap: 18, alignItems: 'center' }}>
      <img src="/abdur-rahim-owner.jpg" alt={s.ownerName} style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: '50%' }} />
      <div><b style={{ fontSize: 18 }}>{s.ownerName}</b><div style={{ color: '#777' }}>{s.ownerTitle}</div><p style={{ margin: '6px 0 0' }}>{s.ownerBio}</p></div>
    </div>}
  </main>);
}
