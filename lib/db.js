import { PrismaClient } from '../generated/prisma/client.ts';
import { createRequire } from 'module';
// Demo (Vercel + Neon Postgres): DATABASE_URL=postgresql://... -> pg adapter.
// Local dev: DATABASE_URL=file:./dev.db -> better-sqlite3 adapter (native,
// only loaded locally so Vercel bundle never touches it).
// Production (cPanel MySQL): swap in @prisma/adapter-mariadb here.
const require = createRequire(import.meta.url);
const g = globalThis;
function make() {
  const url = process.env.DATABASE_URL || 'file:./dev.db';
  let adapter;
  if (/^postgres(ql)?:\/\//.test(url)) {
    const { PrismaPg } = require('@prisma/adapter-pg');
    adapter = new PrismaPg({ connectionString: url });
  } else {
    const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');
    adapter = new PrismaBetterSqlite3({ url });
  }
  return new PrismaClient({ adapter });
}
export const prisma = g.__prisma || make();
if (process.env.NODE_ENV !== 'production') g.__prisma = prisma;
