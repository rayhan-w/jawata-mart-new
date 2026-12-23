import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '../../../../lib/db';
import { signAdmin } from '../../../../lib/auth';
const attempts = new Map(); // ip -> {count, until}
export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rec = attempts.get(ip);
  if (rec && rec.until > Date.now()) return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
  const { email, password } = await req.json().catch(() => ({}));
  const user = email ? await prisma.adminUser.findUnique({ where: { email: String(email).trim().toLowerCase() } }) : null;
  const ok = user && password && await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    const r = rec && rec.until > Date.now() - 900000 ? rec : { count: 0, until: 0 };
    r.count++; if (r.count >= 5) { r.until = Date.now() + 900000; r.count = 0; }
    attempts.set(ip, r);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }
  attempts.delete(ip);
  const token = await signAdmin(user);
  const res = NextResponse.json({ ok: true });
  res.cookies.set('jm_admin', token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 7 * 24 * 3600,
    secure: process.env.NODE_ENV === 'production' });
  return res;
}
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('jm_admin', '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
