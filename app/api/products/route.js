import { NextResponse } from 'next/server';
import { getProducts } from '../../../lib/data';
import { thumb } from '../../../lib/catalog';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const products = await getProducts({ search: sp.get('search') || '', categorySlug: sp.get('category') || '',
    offer: sp.get('offer') === '1', sort: sp.get('sort') || '', take: 50 });
  // ?suggest=1 is the header search box: only what the dropdown shows.
  if (sp.get('suggest') === '1') return NextResponse.json({ products: products.slice(0, 7)
    .map(p => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, image: thumb(p.image) })) });
  return NextResponse.json({ products });
}
