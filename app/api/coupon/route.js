import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/db';
export async function POST(req) {
  const { code, subtotal } = await req.json().catch(() => ({}));
  if (!code) return NextResponse.json({ error: 'Coupon code required' }, { status: 400 });
  const c = await prisma.coupon.findUnique({ where: { code: String(code).trim().toUpperCase() } });
  if (!c || !c.isActive || (c.expiresAt && c.expiresAt < new Date()))
    return NextResponse.json({ error: 'Invalid or expired coupon' }, { status: 404 });
  if (subtotal < c.minSubtotal)
    return NextResponse.json({ error: `Minimum order ৳${c.minSubtotal} required for this coupon` }, { status: 400 });
  let discount = c.type === 'PERCENT' ? Math.floor(subtotal * c.value / 100) : c.value;
  if (c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
  return NextResponse.json({ discount: Math.min(discount, subtotal), code: c.code });
}
