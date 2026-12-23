# Jawata Mart demo deploy (Vercel + Neon) — remaining steps

Status 24 Dec 2026: code is deploy-ready (Prisma provider = postgresql,
`lib/db.js` auto-selects pg adapter for `postgresql://` DATABASE_URL,
`prisma/seed-pg.mjs` seeds Neon, noindex + robots.txt disallow, tracking OFF).
Blocked only on Vercel account scope authorization: the Muse Vercel
connector returns 403 "Not authorized: Trying to access resource under
scope rayhan4" for list/create project, and its authorize-team tool is not
available. No project was created; jawata-mart-v3 and jawatamart.com untouched.

## Option A (preferred): re-authorize Vercel connector, then Muse deploys
1. User re-authorizes the Vercel connection for scope `rayhan4`
   (Muse Settings → Connectors → Vercel), approving team access.
2. Muse creates NEW project `jawata-mart-new`, adds Neon Postgres (free)
   via Vercel integration, sets env vars, deploys this folder
   (including public/ images, 608 files ~65MB).

## Option B: user imports in Vercel dashboard
1. vercel.com → Add New → Project → import this code as `jawata-mart-new`
   (framework Next.js, root = this folder). Include `public/` images.
2. Project → Storage → Create Database → Neon (free plan) → Connect.
   This sets DATABASE_URL automatically.
3. Project → Settings → Environment Variables, add:
   - JWT_SECRET (from ../demo-credentials.txt)
   - ADMIN_EMAIL=admin@jawatamart.com
   - ADMIN_PASSWORD (from ../demo-credentials.txt)
   - TRACKING_ENABLED=false
4. Deploy. Then seed Neon once from a machine with the export ZIP:
   `DATABASE_URL=<neon url> ADMIN_EMAIL=... ADMIN_PASSWORD=... npx prisma db push && node prisma/seed-pg.mjs`
   Expected: products 56, categories 20, subcategories 72, groups 4,
   orders 143, customers 131.
5. Verify home/shop/product/category/checkout, admin login, one test
   order JM-1144 then cancel + delete it (or re-seed) so owner sees 143.

Notes: admin image upload writes to public/uploads — on Vercel the
filesystem is ephemeral, uploaded files may disappear on redeploy/cold
start. Persistent uploads arrive with the cPanel phase. Local dev uses
SQLite: `npx prisma generate --schema prisma/schema.sqlite.prisma`.
