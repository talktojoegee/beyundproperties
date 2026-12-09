import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { seedAgentsDemo } from './agents-demo.seed';

async function main() {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  const result = await prisma.$transaction((tx) => seedAgentsDemo(tx));

  console.log(
    `Agents demo seed complete${
      result.tenantSlug ? ` for tenant "${result.tenantSlug}"` : ''
    }: ${result.agents} agents, ${result.commissions} commissions, ${result.payouts} payouts.`,
  );

  await prisma.$disconnect();
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
