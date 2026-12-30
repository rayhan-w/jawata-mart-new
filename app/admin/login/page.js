'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const router = useRouter();
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) setErr(d.error || 'Login failed'); else router.push('/admin');
  };
  return (<main className="admin-login">
    <form onSubmit={submit}>
      <img src="/logo-wide.webp" alt="Jawata Mart" width="144" height="48" />
      <h1>Admin Login</h1>
      <div className="field"><label htmlFor="ad-email">Email</label><input id="ad-email" autoComplete="username" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <div className="field"><label htmlFor="ad-pass">Password</label><input id="ad-pass" autoComplete="current-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
    </form>
  </main>);
}
