import { NextResponse } from 'next/server';
import { getProducts } from '../../../lib/data';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const products = await getProducts({ search: sp.get('search') || '', categorySlug: sp.get('category') || '',
    offer: sp.get('offer') === '1', sort: sp.get('sort') || '', take: 50 });
  return NextResponse.json({ products });
}
