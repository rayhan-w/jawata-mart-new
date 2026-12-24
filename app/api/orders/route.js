import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/db';
import { getSettings } from '../../../lib/data';
import { normPhone, isBdMobile } from '../../../lib/util';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const name = String(body.name || '').trim();
  const phone = normPhone(body.phone);
  const address = String(body.address || '').trim();
  const district = String(body.district || '').trim();
  const zone = ['INSIDE_DHAKA', 'NEARBY_DHAKA', 'OUTSIDE_DHAKA'].includes(body.zone) ? body.zone : 'OUTSIDE_DHAKA';
  const method = ['COD', 'BKASH', 'NAGAD', 'BANK'].includes(body.paymentMethod) ? body.paymentMethod : 'COD';
  const trxId = String(body.trxId || '').trim(), senderNumber = normPhone(body.senderNumber);
  if (name.length < 2) return NextResponse.json({ error: 'Please enter your full name' }, { status: 400 });
  if (!isBdMobile(phone)) return NextResponse.json({ error: 'Please enter a valid 11-digit mobile number (01XXXXXXXXX)' }, { status: 400 });
  if (address.length < 8) return NextResponse.json({ error: 'Please enter your full address' }, { status: 400 });
  if (method !== 'COD' && (!trxId || !isBdMobile(senderNumber)))
    return NextResponse.json({ error: 'Please enter Sender Number and TrxID' }, { status: 400 });
  const items = Array.isArray(body.items) ? body.items.filter(i => i.productId && i.qty > 0) : [];
  if (!items.length) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
  const settings = await getSettings();
  try {
    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0; const lines = [];
      for (const item of items) {
        const qty = Math.min(Math.max(1, parseInt(item.qty) || 1), 100);
        const product = await tx.product.findUnique({ where: { id: item.productId }, include: { variants: true } });
        if (!product || !product.isActive) throw new Error('A product was not found');
        const variant = item.variantId ? product.variants.find(v => v.id === item.variantId) : null;
        if (item.variantId && !variant) throw new Error('Variant not found: ' + product.name);
        const stock = variant ? variant.stock : product.stock;
        if (stock < qty) throw new Error(`Out of stock: ${product.name}${variant ? ' — ' + variant.name : ''} (available ${stock})`);
        const price = variant ? variant.price : product.price; // server-side price, never trust client
        subtotal += price * qty;
        lines.push({ product, variant, qty, price });
      }
      let discount = 0, couponCode = '';
      if (body.couponCode) {
        const c = await tx.coupon.findUnique({ where: { code: String(body.couponCode).trim().toUpperCase() } });
        if (c && c.isActive && subtotal >= c.minSubtotal && (!c.expiresAt || c.expiresAt > new Date())) {
          discount = c.type === 'PERCENT' ? Math.floor(subtotal * c.value / 100) : c.value;
          if (c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
          discount = Math.min(discount, subtotal); couponCode = c.code;
          await tx.coupon.update({ where: { id: c.id }, data: { usedCount: { increment: 1 } } });
        }
      }
      const fee = zone === 'INSIDE_DHAKA' ? settings.insideDhakaFee : zone === 'NEARBY_DHAKA' ? settings.suburbsDhakaFee : settings.outsideDhakaFee;
      const deliveryCharge = subtotal >= settings.freeDeliveryThreshold ? 0 : fee;
      const total = subtotal - discount + deliveryCharge;
      const last = await tx.order.findFirst({ orderBy: { createdAt: 'desc' }, select: { orderNumber: true } });
      const lastNum = Math.max(1143, parseInt(String(last?.orderNumber || '').replace(/\D/g, '')) || 1143);
      const orderNumber = 'JM-' + (lastNum + 1);
      const customer = await tx.customer.upsert({ where: { phone },
        update: { name, address }, create: { name, phone, address } });
      const created = await tx.order.create({ data: {
        id: 'ord_' + Date.now(), orderNumber, customerId: customer.id, customerName: name, customerPhone: phone,
        address, district, deliveryZone: zone, deliveryCharge, subtotal, discount, total, couponCode,
        paymentMethod: method, paymentStatus: method === 'COD' ? 'PENDING_VERIFICATION' : 'PENDING_VERIFICATION', status: 'PENDING',
        items: { create: lines.map(l => ({ productId: l.product.id, variantId: l.variant?.id || '',
          productName: l.product.name + (l.variant ? ' — ' + l.variant.name : ''),
          productImage: l.variant?.image || l.product.image, sku: l.variant?.sku || l.product.sku || '',
          price: l.price, quantity: l.qty, total: l.price * l.qty })) },
        payments: method !== 'COD' ? { create: [{ method, trxId, senderNumber, amount: total, status: 'PENDING' }] } : undefined,
      } });
      for (const l of lines) {
        if (l.variant) await tx.variant.update({ where: { id: l.variant.id }, data: { stock: { decrement: l.qty } } });
        else await tx.product.update({ where: { id: l.product.id }, data: { stock: { decrement: l.qty } } });
      }
      return created;
    });
    // Tracking (Meta Pixel/CAPI, GA4) is settings-controlled and OFF in demo.
    return NextResponse.json({ orderNumber: order.orderNumber, total: order.total });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Order failed' }, { status: 400 });
  }
}
