import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import type { PrismaClient } from '../../src/generated/prisma/client';

export const DEMO_PORTAL_CODE = 'TN-100001';
export const DEMO_PORTAL_PASSWORD = 'Tenant123';

const COMPANY_SLUG = 'company';
const UNIT_NUMBER = 'Flat 2B';

export async function seedDemoResidentPortal(prisma: PrismaClient) {
  const workspace = await prisma.tenant.findFirst({
    where: { slug: COMPANY_SLUG, deletedAt: null },
  });
  if (!workspace) {
    throw new Error(`Company "${COMPANY_SLUG}" was not found`);
  }

  const unit = await prisma.unit.findFirst({
    where: {
      tenantId: workspace.id,
      unitNumber: UNIT_NUMBER,
      deletedAt: null,
    },
  });
  if (!unit) {
    throw new Error(`Unit ${UNIT_NUMBER} was not found on ${workspace.name}`);
  }

  const passwordHash = await bcrypt.hash(DEMO_PORTAL_PASSWORD, 12);
  const existing = await prisma.resident.findFirst({
    where: { portalCode: DEMO_PORTAL_CODE },
  });

  const resident = existing
    ? await prisma.resident.update({
        where: { id: existing.id },
        data: {
          tenantId: workspace.id,
          firstName: 'Chidi',
          lastName: 'Okeke',
          email: 'chidi.okeke@example.com',
          phone: '+2348010001001',
          deletedAt: null,
        },
      })
    : await prisma.resident.create({
        data: {
          id: randomUUID(),
          tenantId: workspace.id,
          portalCode: DEMO_PORTAL_CODE,
          firstName: 'Chidi',
          lastName: 'Okeke',
          email: 'chidi.okeke@example.com',
          phone: '+2348010001001',
        },
      });

  await prisma.residentPortalAccess.upsert({
    where: { residentId: resident.id },
    create: {
      id: randomUUID(),
      tenantId: workspace.id,
      residentId: resident.id,
      passwordHash,
      enabled: true,
      invitedAt: new Date(),
    },
    update: {
      tenantId: workspace.id,
      passwordHash,
      enabled: true,
    },
  });

  const lease = await prisma.lease.findFirst({
    where: {
      tenantId: workspace.id,
      residentId: resident.id,
      unitId: unit.id,
      deletedAt: null,
      status: 'active',
    },
  });
  if (!lease) {
    await prisma.lease.create({
      data: {
        id: randomUUID(),
        tenantId: workspace.id,
        unitId: unit.id,
        residentId: resident.id,
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-12-31'),
        rentAmount: unit.rentAmount ?? 1500000,
        depositAmount: 1500000,
        status: 'active',
        signedAt: new Date('2026-01-01'),
      },
    });
  }

  await prisma.unit.update({
    where: { id: unit.id },
    data: { status: 'occupied' },
  });

  return {
    company: workspace.name,
    portalCode: DEMO_PORTAL_CODE,
    password: DEMO_PORTAL_PASSWORD,
    unit: unit.unitNumber,
  };
}
