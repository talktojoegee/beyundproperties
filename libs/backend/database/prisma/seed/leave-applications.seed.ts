import { countWorkingDays, expandHolidayRangesToIsoDates } from '@saas/utils';
import { Prisma } from '../../src/generated/prisma/client';

type LeaveApplicationSeed = {
  leaveType: string;
  startDate: string;
  endDate: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason?: string;
};

const EMP9292_JULY_2026_LEAVES: LeaveApplicationSeed[] = [
  {
    leaveType: 'Annual leave',
    startDate: '2026-07-02',
    endDate: '2026-07-07',
    status: 'approved',
    reason: 'Short break before the July public holiday period',
  },
  {
    leaveType: 'Maternity leave',
    startDate: '2026-07-14',
    endDate: '2026-07-16',
    status: 'pending',
    reason: 'Family care leave',
  },
  {
    leaveType: 'Sick leave',
    startDate: '2026-07-20',
    endDate: '2026-07-22',
    status: 'approved',
    reason: 'Medical appointment and recovery',
  },
  {
    leaveType: 'Annual leave',
    startDate: '2026-07-27',
    endDate: '2026-07-31',
    status: 'pending',
    reason: 'End-of-month annual leave',
  },
];

function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export async function seedEmp9292JulyLeaveApplications(
  tx: Prisma.TransactionClient,
) {
  const employee = await tx.hrEmployee.findFirst({
    where: { employeeNumber: 'EMP9292' },
  });

  if (!employee) {
    console.warn('Employee EMP9292 not found — skipping leave application seed.');
    return { created: 0, skipped: 0 };
  }

  const holidays = await tx.hrPublicHoliday.findMany({
    where: { tenantId: employee.tenantId },
    select: { startDate: true, endDate: true },
  });

  const holidayDates = expandHolidayRangesToIsoDates(holidays);
  let created = 0;
  let skipped = 0;

  for (const leave of EMP9292_JULY_2026_LEAVES) {
    const startDate = parseDate(leave.startDate);
    const endDate = parseDate(leave.endDate);
    const days = countWorkingDays(startDate, endDate, holidayDates);

    if (days <= 0) {
      console.warn(
        `Skipping ${leave.leaveType} (${leave.startDate} to ${leave.endDate}): no working days`,
      );
      skipped += 1;
      continue;
    }

    const existing = await tx.hrLeaveApplication.findFirst({
      where: {
        tenantId: employee.tenantId,
        employeeId: employee.id,
        leaveType: leave.leaveType,
        startDate,
        endDate,
      },
    });

    if (existing) {
      console.log(
        `Already exists: ${leave.leaveType} (${leave.startDate} to ${leave.endDate})`,
      );
      skipped += 1;
      continue;
    }

    await tx.hrLeaveApplication.create({
      data: {
        tenantId: employee.tenantId,
        employeeId: employee.id,
        leaveType: leave.leaveType,
        startDate,
        endDate,
        days,
        status: leave.status,
        reason: leave.reason ?? null,
      },
    });

    console.log(
      `Created ${leave.status} ${leave.leaveType}: ${leave.startDate} to ${leave.endDate} (${days} working day${days === 1 ? '' : 's'})`,
    );
    created += 1;
  }

  return {
    created,
    skipped,
    employeeId: employee.id,
    employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
  };
}
