import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { seedEmp9292JulyLeaveApplications } from './leave-applications.seed';

async function main() {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  const result = await prisma.$transaction((tx) =>
    seedEmp9292JulyLeaveApplications(tx),
  );

  console.log(
    `Leave seed complete for ${result.employeeName ?? 'EMP9292'}: ${result.created} created, ${result.skipped} skipped.`,
  );

  await prisma.$disconnect();
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
