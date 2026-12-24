import Link from 'next/link';
export default function NotFound() {
  return (<main className="container" style={{ textAlign: 'center', padding: '60px 14px' }}>
    <img src="/jawata-mart-logo.jpg" alt="Jawata Mart" style={{ height: 70 }} />
    <h1 style={{ fontSize: 64, margin: '14px 0 4px', color: '#0f3c7d' }}>404</h1>
    <p style={{ color: '#666', fontSize: 17 }}>Sorry, this page could not be found.</p>
    <Link className="btn" href="/">Back to Homepage</Link>
  </main>);
}
