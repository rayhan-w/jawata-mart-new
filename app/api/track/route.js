import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/db';
import { normPhone } from '../../../lib/util';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const order = await prisma.order.findUnique({ where: { orderNumber: (sp.get('order') || '').trim().toUpperCase() },
    include: { items: true } });
  if (!order || normPhone(order.customerPhone) !== normPhone(sp.get('phone') || ''))
    return NextResponse.json({ error: 'Order not found. Check order number and mobile number.' }, { status: 404 });
  return NextResponse.json({ orderNumber: order.orderNumber, status: order.status, paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus, total: order.total, createdAt: order.createdAt, items: order.items });
}
