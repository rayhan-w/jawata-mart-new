import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me');
export async function signAdmin(user) {
  return new SignJWT({ sub: user.id, email: user.email, role: 'admin' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(secret());
}
export async function verifyToken(token) {
  try { const { payload } = await jwtVerify(token, secret()); return payload.role === 'admin' ? payload : null; } catch { return null; }
}
export async function getAdmin() {
  const c = await cookies(); const t = c.get('jm_admin')?.value; return t ? verifyToken(t) : null;
}
export async function requireAdmin() { const a = await getAdmin(); if (!a) throw Object.assign(new Error('Unauthorized'), { status: 401 }); return a; }
