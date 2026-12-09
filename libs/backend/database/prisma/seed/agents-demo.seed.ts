import { randomUUID } from 'node:crypto';
import { Prisma } from '../../src/generated/prisma/client';

const DEMO_AGENT_CODES = ['DEMO-AGT-01', 'DEMO-AGT-02', 'DEMO-AGT-03'] as const;
const DEMO_REF_PREFIX = 'DEMO-';

function monthsAgo(months: number, day = 15): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(day);
  d.setMonth(d.getMonth() - months);
  return d;
}

function todayAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

export async function seedAgentsDemo(tx: Prisma.TransactionClient) {
  const slug = process.env['AGENTS_SEED_TENANT_SLUG']?.trim();
  const tenant = slug
    ? await tx.tenant.findFirst({ where: { slug } })
    : await tx.tenant.findFirst({
        where: { name: { contains: 'Test', mode: 'insensitive' } },
        orderBy: { createdAt: 'asc' },
      });

  const resolvedTenant =
    tenant ?? (await tx.tenant.findFirst({ orderBy: { createdAt: 'asc' } }));

  if (!resolvedTenant) {
    console.warn('No tenant found — skipping agents demo seed.');
    return { tenantSlug: null, agents: 0, commissions: 0, payouts: 0 };
  }

  const tenantId = resolvedTenant.id;

  await tx.propertyAgentCommission.deleteMany({
    where: {
      tenantId,
      reference: { startsWith: DEMO_REF_PREFIX },
    },
  });
  await tx.propertyAgentPayout.deleteMany({
    where: {
      tenantId,
      reference: { startsWith: DEMO_REF_PREFIX },
    },
  });
  await tx.propertyAgentVisit.deleteMany({
    where: {
      tenantId,
      notes: { startsWith: DEMO_REF_PREFIX },
    },
  });
  await tx.propertyAgentAssignment.deleteMany({
    where: {
      tenantId,
      notes: { startsWith: DEMO_REF_PREFIX },
    },
  });

  const properties = await tx.property.findMany({
    where: { tenantId, deletedAt: null },
    take: 3,
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true },
  });

  const agentDefs = [
    {
      code: DEMO_AGENT_CODES[0],
      firstName: 'Amara',
      lastName: 'Okafor',
      email: 'amara.okafor@demo.local',
      phone: '+234 801 000 1001',
      jobTitle: 'Senior sales agent',
      commissionValue: 2.5,
      notes:
        'Top closer on Lekki listings — strong referral network in Victoria Island.',
    },
    {
      code: DEMO_AGENT_CODES[1],
      firstName: 'Chidi',
      lastName: 'Eze',
      email: 'chidi.eze@demo.local',
      phone: '+234 801 000 1002',
      jobTitle: 'Lettings specialist',
      commissionValue: 3,
      notes: 'Focus on rental conversions and tenant onboarding.',
    },
    {
      code: DEMO_AGENT_CODES[2],
      firstName: 'Fatima',
      lastName: 'Bello',
      email: 'fatima.bello@demo.local',
      phone: '+234 801 000 1003',
      jobTitle: 'Field agent',
      commissionValue: 45000,
      notes: `${DEMO_REF_PREFIX} Flat commission on inspection-heavy deals.`,
    },
  ] as const;

  const agents = [];
  for (const def of agentDefs) {
    const agent = await tx.propertyAgent.upsert({
      where: {
        tenantId_agentCode: {
          tenantId,
          agentCode: def.code,
        },
      },
      create: {
        tenantId,
        agentCode: def.code,
        firstName: def.firstName,
        lastName: def.lastName,
        email: def.email,
        phone: def.phone,
        jobTitle: def.jobTitle,
        status: 'active',
        commissionCalcMethod:
          def.code === DEMO_AGENT_CODES[2] ? 'flat' : 'rate',
        commissionValue: def.commissionValue,
        commissionTrigger: 'payment_received',
        bankName: 'Demo Bank',
        bankAccountName: `${def.firstName} ${def.lastName}`,
        bankAccountNumber: `00${def.code.slice(-2)}1234567`,
        notes: def.notes,
      },
      update: {
        firstName: def.firstName,
        lastName: def.lastName,
        email: def.email,
        phone: def.phone,
        jobTitle: def.jobTitle,
        status: 'active',
        notes: def.notes,
        deletedAt: null,
      },
    });
    agents.push(agent);
  }

  const assignments = [];
  for (let i = 0; i < agents.length; i += 1) {
    const property = properties[i % Math.max(properties.length, 1)];
    const assignment = await tx.propertyAgentAssignment.create({
      data: {
        tenantId,
        agentId: agents[i].id,
        propertyId: property?.id ?? null,
        role: i === 0 ? 'selling_agent' : 'listing_agent',
        status: 'active',
        assignedAt: monthsAgo(2, 1 + i),
        notes: `${DEMO_REF_PREFIX} Demo assignment for dashboard`,
      },
    });
    assignments.push(assignment);
  }

  if (properties[0]) {
    await tx.propertyAgentVisit.create({
      data: {
        tenantId,
        agentId: agents[0].id,
        assignmentId: assignments[0]?.id,
        propertyId: properties[0].id,
        outcome: 'interested',
        visitedAt: todayAt(10, 30),
        notes: `${DEMO_REF_PREFIX} Morning showing`,
      },
    });
    await tx.propertyAgentVisit.create({
      data: {
        tenantId,
        agentId: agents[1].id,
        assignmentId: assignments[1]?.id,
        propertyId: properties[0].id,
        outcome: 'follow_up',
        visitedAt: todayAt(14, 0),
        notes: `${DEMO_REF_PREFIX} Afternoon follow-up`,
      },
    });
  }

  type CommissionSeed = {
    agentIndex: number;
    assignmentIndex: number;
    reference: string;
    baseAmount: number;
    amount: number;
    status: 'accrued' | 'approved' | 'paid';
    accruedAt: Date;
    approvedAt?: Date;
    paidAt?: Date;
    propertyIndex?: number;
  };

  const commissionSeeds: CommissionSeed[] = [
    {
      agentIndex: 0,
      assignmentIndex: 0,
      reference: `${DEMO_REF_PREFIX}COM-001`,
      baseAmount: 85_000_000,
      amount: 2_125_000,
      status: 'paid',
      accruedAt: monthsAgo(5),
      approvedAt: monthsAgo(5, 20),
      paidAt: monthsAgo(4, 5),
      propertyIndex: 0,
    },
    {
      agentIndex: 0,
      assignmentIndex: 0,
      reference: `${DEMO_REF_PREFIX}COM-002`,
      baseAmount: 42_000_000,
      amount: 1_050_000,
      status: 'paid',
      accruedAt: monthsAgo(3),
      approvedAt: monthsAgo(3, 18),
      paidAt: monthsAgo(2, 8),
      propertyIndex: 0,
    },
    {
      agentIndex: 1,
      assignmentIndex: 1,
      reference: `${DEMO_REF_PREFIX}COM-003`,
      baseAmount: 3_600_000,
      amount: 108_000,
      status: 'paid',
      accruedAt: monthsAgo(2),
      approvedAt: monthsAgo(2, 12),
      paidAt: monthsAgo(1, 3),
      propertyIndex: 1,
    },
    {
      agentIndex: 1,
      assignmentIndex: 1,
      reference: `${DEMO_REF_PREFIX}COM-004`,
      baseAmount: 2_800_000,
      amount: 84_000,
      status: 'approved',
      accruedAt: monthsAgo(1, 10),
      approvedAt: monthsAgo(0, 25),
      propertyIndex: 1,
    },
    {
      agentIndex: 2,
      assignmentIndex: 2,
      reference: `${DEMO_REF_PREFIX}COM-005`,
      baseAmount: 12_500_000,
      amount: 45_000,
      status: 'paid',
      accruedAt: monthsAgo(4, 8),
      approvedAt: monthsAgo(4, 12),
      paidAt: monthsAgo(3, 2),
      propertyIndex: 2,
    },
    {
      agentIndex: 0,
      assignmentIndex: 0,
      reference: `${DEMO_REF_PREFIX}COM-006`,
      baseAmount: 68_000_000,
      amount: 1_700_000,
      status: 'accrued',
      accruedAt: monthsAgo(0, 3),
      propertyIndex: 0,
    },
    {
      agentIndex: 2,
      assignmentIndex: 2,
      reference: `${DEMO_REF_PREFIX}COM-007`,
      baseAmount: 9_000_000,
      amount: 45_000,
      status: 'accrued',
      accruedAt: monthsAgo(0, 6),
      propertyIndex: 2,
    },
    {
      agentIndex: 1,
      assignmentIndex: 1,
      reference: `${DEMO_REF_PREFIX}COM-008`,
      baseAmount: 4_200_000,
      amount: 126_000,
      status: 'approved',
      accruedAt: monthsAgo(0, 12),
      approvedAt: monthsAgo(0, 20),
      propertyIndex: 0,
    },
    {
      agentIndex: 0,
      assignmentIndex: 0,
      reference: `${DEMO_REF_PREFIX}COM-009`,
      baseAmount: 25_000_000,
      amount: 625_000,
      status: 'paid',
      accruedAt: monthsAgo(1, 5),
      approvedAt: monthsAgo(1, 8),
      paidAt: monthsAgo(0, 1),
      propertyIndex: 0,
    },
    {
      agentIndex: 2,
      assignmentIndex: 2,
      reference: `${DEMO_REF_PREFIX}COM-010`,
      baseAmount: 7_500_000,
      amount: 45_000,
      status: 'accrued',
      accruedAt: monthsAgo(0, 1),
      propertyIndex: 1,
    },
  ];

  for (const seed of commissionSeeds) {
    const agent = agents[seed.agentIndex];
    const assignment = assignments[seed.assignmentIndex];
    const property = properties[seed.propertyIndex ?? seed.agentIndex];
    const sourceId = randomUUID();
    await tx.propertyAgentCommission.create({
      data: {
        tenantId,
        agentId: agent.id,
        assignmentId: assignment?.id,
        propertyId: property?.id ?? null,
        sourceType: 'manual',
        sourceId,
        reference: seed.reference,
        description: property?.name
          ? `Commission · ${property.name}`
          : 'Demo portfolio commission',
        baseAmount: seed.baseAmount,
        calcMethod: agent.commissionCalcMethod,
        calcValue: agent.commissionValue,
        commissionAmount: seed.amount,
        currency: 'NGN',
        status: seed.status,
        accruedAt: seed.accruedAt,
        approvedAt: seed.approvedAt ?? null,
        paidAt: seed.paidAt ?? null,
      },
    });
  }

  const payoutSeeds = [
    {
      agentIndex: 0,
      reference: `${DEMO_REF_PREFIX}PAY-001`,
      commissionRefs: [
        `${DEMO_REF_PREFIX}COM-001`,
        `${DEMO_REF_PREFIX}COM-002`,
      ],
      paidAt: monthsAgo(4, 5),
    },
    {
      agentIndex: 1,
      reference: `${DEMO_REF_PREFIX}PAY-002`,
      commissionRefs: [`${DEMO_REF_PREFIX}COM-003`],
      paidAt: monthsAgo(1, 3),
    },
    {
      agentIndex: 2,
      reference: `${DEMO_REF_PREFIX}PAY-003`,
      commissionRefs: [`${DEMO_REF_PREFIX}COM-005`],
      paidAt: monthsAgo(3, 2),
    },
    {
      agentIndex: 0,
      reference: `${DEMO_REF_PREFIX}PAY-004`,
      commissionRefs: [`${DEMO_REF_PREFIX}COM-009`],
      paidAt: monthsAgo(0, 1),
    },
  ];

  let payoutCount = 0;
  for (const payoutSeed of payoutSeeds) {
    const agent = agents[payoutSeed.agentIndex];
    const linked = await tx.propertyAgentCommission.findMany({
      where: {
        tenantId,
        reference: { in: payoutSeed.commissionRefs },
      },
    });
    const total = linked.reduce(
      (sum, row) => sum + Number(row.commissionAmount.toString()),
      0,
    );
    const payout = await tx.propertyAgentPayout.create({
      data: {
        tenantId,
        agentId: agent.id,
        reference: payoutSeed.reference,
        totalAmount: total,
        currency: 'NGN',
        status: 'paid',
        paidAt: payoutSeed.paidAt,
        notes: `${DEMO_REF_PREFIX} Demo payout run`,
      },
    });
    await tx.propertyAgentCommission.updateMany({
      where: { id: { in: linked.map((row) => row.id) } },
      data: { payoutId: payout.id },
    });
    payoutCount += 1;
  }

  return {
    tenantSlug: resolvedTenant.slug,
    agents: agents.length,
    commissions: commissionSeeds.length,
    payouts: payoutCount,
  };
}
