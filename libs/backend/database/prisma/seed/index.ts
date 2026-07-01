import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { seedPermissionsAndRoles } from './rbac.seed';
import { seedAddonCatalog } from './addons.seed';

async function main() {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  await prisma.$transaction(async (tx) => {
    await seedPermissionsAndRoles(tx);
    await seedAddonCatalog(tx);
  });

  console.log('Seeded permissions, system roles, and addon catalog.');
  await prisma.$disconnect();
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
