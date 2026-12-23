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
  return (<main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf6ef', padding: 16 }}>
    <form onSubmit={submit} className="summary" style={{ width: 'min(400px,100%)', padding: 30 }}>
      <img src="/jawata-mart-logo.jpg" alt="Jawata Mart" style={{ height: 58, display: 'block', margin: '0 auto 8px' }} />
      <h1 style={{ textAlign: 'center', fontSize: 21, margin: '6px 0 20px' }}>Admin Login</h1>
      <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
      {err && <p className="err">{err}</p>}
      <button className="btn" style={{ width: '100%', padding: 13 }} disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
    </form>
  </main>);
}
