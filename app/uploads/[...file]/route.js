import fs from 'fs';
import path from 'path';
// Serve admin-uploaded files added after build (Next production static
// serving only covers files present at build time). Path-traversal safe.
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
export async function GET(req, { params }) {
  const { file } = await params;
  const rel = (file || []).join('/');
  const base = path.join(process.cwd(), 'public', 'uploads');
  const full = path.normalize(path.join(base, rel));
  if (!full.startsWith(base) || !fs.existsSync(full) || !fs.statSync(full).isFile())
    return new Response('Not found', { status: 404 });
  return new Response(fs.readFileSync(full), {
    headers: { 'content-type': TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable' } });
}
