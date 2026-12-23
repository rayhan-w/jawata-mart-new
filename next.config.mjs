/** @type {import('next').NextConfig} */
export default {
  serverExternalPackages: ['better-sqlite3', '@prisma/adapter-better-sqlite3', '@prisma/client'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'jawatamart.com' }] },
};
