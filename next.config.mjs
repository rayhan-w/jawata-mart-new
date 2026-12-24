/** @type {import('next').NextConfig} */
export default {
  serverExternalPackages: ['better-sqlite3', '@prisma/adapter-better-sqlite3', '@prisma/client'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'jawatamart.com' }] },
  async headers() {
    return [{ source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }];
  },
};
