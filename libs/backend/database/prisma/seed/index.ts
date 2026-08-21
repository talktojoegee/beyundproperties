import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { seedPermissionsAndRoles } from './rbac.seed';
import { seedAddonCatalog } from './addons.seed';
import { seedPlatformAdminUser } from './platform-admin.seed';
import { seedEmailTemplates } from './email-templates.seed';
import { seedIndustries } from './industries.seed';

async function main() {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  await prisma.$transaction(async (tx) => {
    await seedIndustries(tx);
    await seedPermissionsAndRoles(tx);
    await seedAddonCatalog(tx);
    await seedPlatformAdminUser(tx);
    await seedEmailTemplates(tx);
  });

  console.log(
    'Seeded industries, permissions, system roles, addon catalog, platform admin, and email templates.',
  );
  await prisma.$disconnect();
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
