// Pre-builds small WebP copies of product/category photos so the storefront never
// ships full-size uploads into a 200px card. Run after adding files to public/uploads:
//   npm run thumbs
// Originals are never modified. Output: public/thumbs/** + lib/thumbs.json
// Copies are named by content hash, so duplicate uploads share one file.
// lib/thumbs.json maps source path -> hash (480px card copy) or hash+"L" (also a 1000px gallery copy).
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const pub = path.join(process.cwd(), 'public');
const out = path.join(pub, 'thumbs');
const RASTER = /\.(jpe?g|png|webp)$/i;
const LARGE_OVER = 130 * 1024;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? (e.name === 'hd' ? [] : walk(path.join(dir, e.name))) : RASTER.test(e.name) ? [path.join(dir, e.name)] : []);
const files = [...walk(path.join(pub, 'uploads')), ...walk(path.join(pub, 'images'))];

fs.mkdirSync(out, { recursive: true });
const manifest = {}, made = new Set();
let done = 0;
const work = async () => {
  for (let f = files.pop(); f; f = files.pop()) {
    const rel = '/' + path.relative(pub, f).split(path.sep).join('/');
    try {
      const buf = fs.readFileSync(f), big = buf.length > LARGE_OVER;
      const id = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
      const card = path.join(out, id + '.webp'), large = path.join(out, id + '-l.webp');
      if (!made.has(id)) {
        made.add(id);
        if (!fs.existsSync(card)) await sharp(buf).rotate().resize(480, 480, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toFile(card);
        if (big && !fs.existsSync(large)) await sharp(buf).rotate().resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(large);
      }
      manifest[rel] = id + (big ? 'L' : ''); done++;
    } catch (e) { console.warn('skip', rel, e.message); }
  }
};
await Promise.all(Array.from({ length: 4 }, work));
const sorted = Object.fromEntries(Object.keys(manifest).sort().map(k => [k, manifest[k]]));
fs.writeFileSync(path.join(process.cwd(), 'lib', 'thumbs.json'), JSON.stringify(sorted, null, 0) + '\n');
console.log('photos:', done, 'unique:', made.size);
