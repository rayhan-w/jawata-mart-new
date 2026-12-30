import { prisma } from '../../lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Terms & Conditions' };
export default async function Page() {
  const page = await prisma.page.findUnique({ where: { slug: 'terms' } });
  return (<main className="container article"><h1 className="page-title">{page?.title}</h1><div className="prose">{page?.content}</div></main>);
}
