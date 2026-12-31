# Jawata Mart — Full Rebuild (Phase 1)

Next.js (App Router) + Prisma 7. Design: dense marketplace layout,
Jawata's own navy `#0F3C7D`/`#0A2A52` + orange `#FC6E02` palette, plain
real-shop styling, icon+text everywhere. Real products/banners/data only.

## Run locally
```bash
npm install
cp .env.example .env.local   # set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:seed              # imports ../import/jawatamart-existing-data.zip
npm run build && npm start   # http://localhost:3100
npm run smoke                # smoke test against running server
```
Local admin credentials are whatever you set in `.env.local`
(Phase 1 dev values are in the local `.env.local`, never committed).

Note: this VM cannot reach binaries.prisma.sh, so locally Prisma CLI was run
with `CHECKPOINT_DISABLE=1 PRISMA_SCHEMA_ENGINE_BINARY=/bin/true npx prisma generate`.
On Vercel/cPanel the normal `prisma generate` works. The seed script creates
SQLite tables directly, so local dev needs no schema-engine download.

## Storefront notes
- Styles: `app/globals.css` (storefront, tokens in `:root`) and
  `app/admin/admin.css` (admin panel only).
- A product whose main photo is an Unsplash stock photo is hidden from the
  store (`IN_STORE` in `lib/data.js`) and marked in Admin > Products. It comes
  back by itself when its first photo is replaced with a real one.
- Small photos: `npm run thumbs` writes compressed WebP copies to
  `public/thumbs` and the list to `lib/thumbs.json`. Originals are untouched.
  Run it and commit the result after adding photos to `public/uploads`; a photo
  without a small copy still shows, at its original size.
- Caching: storefront pages are cached on Vercel's CDN for 60 seconds
  (`next.config.mjs`), so an admin change shows within a minute or two. Orders,
  cart prices and stock checks always read the live database.
- `lib/catalog.js` decides which settings reach the browser. Add a new setting
  to `publicSettings` only if every visitor may see it.

## Data import / reconciliation
`prisma/seed.mjs` reads `../import/jawatamart-existing-data.zip`
(override with `IMPORT_ZIP=`) and hero slides from `prisma/hero-slides.json`.
Verified counts: 56 products (53 in stock, 5,407 units), 20 categories,
72 subcategories, 4 groups, 143 orders (JM-1001–JM-1143), 131 customers
(132 raw phones → 131 after +880/01 normalization, one duplicate merged),
9 variants, 10 hero slides. 16 group members skipped (deleted split
products, listed by seed). Duplicate subcategory slugs/ids (socks, leggings)
kept under both parents with suffixed ids.
Product/category/banner image files were extracted from
`../import/jawatamart-assets.zip` into `public/uploads` + `public/images`
(+ logo/favicon). Every product/variant/category/group/hero image path in
the export resolves to a local file (0 missing, verified).

## Database switch (demo → production)
Schema uses only portable types; JSON stored as String.
- Local: SQLite + `@prisma/adapter-better-sqlite3` (`lib/db.js`)
- Demo (Vercel + Neon): provider `postgresql` in `prisma/schema.prisma`,
  `@prisma/adapter-pg` in `lib/db.js`, `DATABASE_URL` = Neon connection string,
  run `prisma db push` + seed against Neon.
- Production (cPanel MySQL/MariaDB): provider `mysql`,
  `@prisma/adapter-mariadb`, `DATABASE_URL` = cPanel MySQL credentials
  (env only), uploads in a persistent folder outside the deploy directory.

## Security
Admin JWT in httpOnly cookie (middleware + server-side check on every
`/api/admin/*`), bcrypt password hash, login rate-limit (5 tries → 15 min),
server-side price/stock calculation, order+stock in one transaction,
cancel restocks once, upload type/size validation with random filenames,
secrets only from env. Tracking (GTM-NJSPLXFH / Pixel 1597503191183158)
is settings-controlled and OFF in demo (`trackingEnabled=false`).

## Phase 2 (not done yet)
Neon + Vercel demo deploy, tracking event wiring (Pixel/CAPI/GA4),
cPanel MySQL production deploy + persistent uploads, real payment
verification with owner, domain switch after owner approval.
