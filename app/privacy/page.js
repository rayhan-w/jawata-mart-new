import { prisma } from '../../lib/db';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const page = await prisma.page.findUnique({ where: { slug: 'privacy' } });
  return (<main className="container" style={{ maxWidth: 860 }}><h1 className="page-title">{page?.title}</h1><div className="prose">{page?.content}</div></main>);
}
