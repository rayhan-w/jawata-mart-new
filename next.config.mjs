/** @type {import('next').NextConfig} */
// Storefront pages are the same for every visitor (the cart lives in the browser), so Vercel's edge may keep them for
// a minute. Price and stock are still re-checked in the database when an order is placed.
const EDGE = [{ key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=60, stale-while-revalidate=120' }];
export default {
  serverExternalPackages: ['better-sqlite3', '@prisma/adapter-better-sqlite3', '@prisma/client'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'jawatamart.com' }] },
  async headers() {
    return [
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/uploads/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/thumbs/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      ...['/', '/products', '/products/:slug', '/category/:slug', '/group/:slug'].map(source => ({ source, headers: EDGE })),
    ];
  },
};
