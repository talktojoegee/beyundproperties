import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { InAppNotificationService } from '@saas/notifications';
import {
  CreateTimesheetManualEntryInput,
  GetTimesheetPeriodQueryInput,
  ListTimesheetEntriesInput,
  ListTimesheetPeriodsInput,
  ReviewTimesheetPeriodInput,
  SubmitTimesheetPeriodInput,
  TimesheetReportQueryInput,
} from '@saas/validation';
import { TimesheetDefaultsService } from './timesheet-defaults.service';

type SettingsDto = Awaited<
  ReturnType<TimesheetDefaultsService['ensureSettings']>
>;

function utcDate(value: Date | string) {
  const date = typeof value === 'string' ? parseWorkDate(value) : value;
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function parseWorkDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatWorkDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function addUtcDays(value: Date, days: number) {
  const next = new Date(value);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function startOfWeek(date: Date, weekStartsOn: number) {
  const day = utcDate(date);
  const weekday = day.getUTCDay();
  const diff = (weekday - weekStartsOn + 7) % 7;
  return addUtcDays(day, -diff);
}

function endOfWeek(periodStart: Date) {
  return addUtcDays(periodStart, 6);
}

function minutesBetween(from: Date, to: Date) {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60000));
}

function splitRegularOvertime(
  workedMinutesByDay: Map<string, number>,
  settings: SettingsDto,
) {
  let totalWorked = 0;
  let totalRegular = 0;
  let totalOvertime = 0;
  const days: Array<{
    workDate: string;
    workedMinutes: number;
    regularMinutes: number;
    overtimeMinutes: number;
  }> = [];

  for (const [workDate, workedMinutes] of [
    ...workedMinutesByDay.entries(),
  ].sort(([a], [b]) => a.localeCompare(b))) {
    const dailyOt = Math.max(0, workedMinutes - settings.overtimeDailyMinutes);
    const dailyRegular = workedMinutes - dailyOt;
    totalWorked += workedMinutes;
    totalRegular += dailyRegular;
    totalOvertime += dailyOt;
    days.push({
      workDate,
      workedMinutes,
      regularMinutes: dailyRegular,
      overtimeMinutes: dailyOt,
    });
  }

  if (totalWorked > settings.overtimeWeeklyMinutes) {
    const weeklyOt = totalWorked - settings.overtimeWeeklyMinutes;
    if (weeklyOt > totalOvertime) {
      const extra = weeklyOt - totalOvertime;
      totalOvertime += extra;
      totalRegular = Math.max(0, totalRegular - extra);
    }
  }

  return { totalWorked, totalRegular, totalOvertime, days };
}

@Injectable()
export class TimesheetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: TimesheetDefaultsService,
    private readonly notifications: InAppNotificationService,
  ) {}

  async getOverview(tenantId: string, userId: string) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const periodStart = startOfWeek(new Date(), settings.weekStartsOn);
    const periodEnd = endOfWeek(periodStart);
    const employee = await this.findLinkedEmployee(tenantId, userId);

    const [openClockCount, submittedCount, myPeriod] = await Promise.all([
      this.prisma.hrAttendanceEntry.count({
        where: { tenantId, status: 'open' },
      }),
      this.prisma.timesheetPeriod.count({
        where: { tenantId, status: 'submitted' },
      }),
      employee
        ? this.ensurePeriod(tenantId, employee.id, periodStart, settings)
        : Promise.resolve(null),
    ]);

    return {
      settings,
      clockedInNow: openClockCount,
      pendingApprovals: submittedCount,
      currentPeriod: myPeriod
        ? await this.serializePeriod(tenantId, myPeriod.id, settings)
        : null,
      periodWindow: {
        start: formatWorkDate(periodStart),
        end: formatWorkDate(periodEnd),
      },
      linkedEmployee: employee
        ? {
            id: employee.id,
            name: `${employee.firstName} ${employee.lastName}`.trim(),
          }
        : null,
    };
  }

  async getPeriod(
    tenantId: string,
    userId: string,
    query: GetTimesheetPeriodQueryInput,
    canManage: boolean,
  ) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const actor = await this.findLinkedEmployee(tenantId, userId);
    const targetEmployeeId =
      query.employeeId && canManage ? query.employeeId : actor?.id;

    if (!targetEmployeeId) {
      throw new BadRequestException(
        'Your user account is not linked to an employee profile.',
      );
    }

    if (
      query.employeeId &&
      !canManage &&
      actor &&
      query.employeeId !== actor.id
    ) {
      throw new ForbiddenException('You can only view your own timesheet.');
    }

    const periodStart = query.periodStart
      ? startOfWeek(parseWorkDate(query.periodStart), settings.weekStartsOn)
      : startOfWeek(new Date(), settings.weekStartsOn);

    const period = await this.ensurePeriod(
      tenantId,
      targetEmployeeId,
      periodStart,
      settings,
    );
    return this.serializePeriod(tenantId, period.id, settings);
  }

  async listPeriods(
    tenantId: string,
    userId: string,
    input: ListTimesheetPeriodsInput,
    canManage: boolean,
  ) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const actor = await this.findLinkedEmployee(tenantId, userId);
    const where: Record<string, unknown> = { tenantId };

    if (input.status) where['status'] = input.status;
    if (input.periodStart) {
      where['periodStart'] = utcDate(input.periodStart);
    }

    if (input.scope === 'mine' || (!canManage && input.scope !== 'team')) {
      if (!actor) {
        return {
          items: [],
          total: 0,
          page: input.page,
          pageSize: input.pageSize,
        };
      }
      where['employeeId'] = actor.id;
    } else if (input.scope === 'team') {
      if (!actor) {
        return {
          items: [],
          total: 0,
          page: input.page,
          pageSize: input.pageSize,
        };
      }
      where['employee'] = {
        OR: [{ supervisorEmployeeId: actor.id }, { id: actor.id }],
      };
      if (!canManage) {
        where['status'] = input.status ?? 'submitted';
      }
    } else if (input.scope === 'all') {
      if (!canManage) {
        throw new ForbiddenException('Manager access required.');
      }
      if (input.employeeId) where['employeeId'] = input.employeeId;
    }

    const skip = (input.page - 1) * input.pageSize;
    const [total, rows] = await Promise.all([
      this.prisma.timesheetPeriod.count({ where }),
      this.prisma.timesheetPeriod.findMany({
        where,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeNumber: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: [{ periodStart: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: input.pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        employeeId: row.employeeId,
        employeeName:
          `${row.employee.firstName} ${row.employee.lastName}`.trim(),
        employeeNumber: row.employee.employeeNumber,
        departmentName: row.employee.department?.name ?? null,
        periodStart: formatWorkDate(row.periodStart),
        periodEnd: formatWorkDate(row.periodEnd),
        status: row.status,
        submittedAt: row.submittedAt?.toISOString() ?? null,
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
        totalWorkedMinutes: row.totalWorkedMinutes,
        totalRegularMinutes: row.totalRegularMinutes,
        totalOvertimeMinutes: row.totalOvertimeMinutes,
      })),
      total,
      page: input.page,
      pageSize: input.pageSize,
      settings,
    };
  }

  async submitPeriod(
    tenantId: string,
    userId: string,
    periodId: string,
    input: SubmitTimesheetPeriodInput,
  ) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const actor = await this.requireLinkedEmployee(tenantId, userId);
    const period = await this.prisma.timesheetPeriod.findFirst({
      where: { id: periodId, tenantId, employeeId: actor.id },
    });
    if (!period) throw new NotFoundException('Timesheet period not found.');
    if (period.status !== 'open' && period.status !== 'rejected') {
      throw new BadRequestException(
        'Only open or rejected timesheets can be submitted.',
      );
    }

    const totals = await this.recalculatePeriodTotals(
      tenantId,
      period.id,
      settings,
    );

    const updated = await this.prisma.timesheetPeriod.update({
      where: { id: period.id },
      data: {
        status: settings.requireManagerApproval ? 'submitted' : 'approved',
        submittedAt: new Date(),
        employeeNote: input.employeeNote ?? null,
        reviewNote: null,
        reviewedAt: settings.requireManagerApproval ? null : new Date(),
        reviewedByMembershipId: null,
        ...totals,
      },
    });

    if (settings.requireManagerApproval) {
      await this.notifySupervisors(tenantId, actor.id, updated.id);
    }

    return this.serializePeriod(tenantId, updated.id, settings);
  }

  async reviewPeriod(
    tenantId: string,
    membershipId: string,
    userId: string,
    periodId: string,
    input: ReviewTimesheetPeriodInput,
  ) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const actor = await this.findLinkedEmployee(tenantId, userId);
    const period = await this.prisma.timesheetPeriod.findFirst({
      where: { id: periodId, tenantId },
      include: {
        employee: {
          select: {
            id: true,
            userId: true,
            firstName: true,
            lastName: true,
            supervisorEmployeeId: true,
          },
        },
      },
    });
    if (!period) throw new NotFoundException('Timesheet period not found.');
    if (period.status !== 'submitted') {
      throw new BadRequestException(
        'Only submitted timesheets can be reviewed.',
      );
    }

    const isSupervisor =
      actor && period.employee.supervisorEmployeeId === actor.id;
    if (!isSupervisor) {
      // Managers with timesheet:manage still allowed via permission guard.
    }

    const updated = await this.prisma.timesheetPeriod.update({
      where: { id: period.id },
      data: {
        status: input.decision,
        reviewedAt: new Date(),
        reviewedByMembershipId: membershipId,
        reviewNote: input.reviewNote ?? null,
      },
    });

    if (period.employee.userId) {
      await this.notifications.notify({
        tenantId,
        userId: period.employee.userId,
        category: 'timesheet',
        type:
          input.decision === 'approved'
            ? 'timesheet_approved'
            : 'timesheet_rejected',
        title:
          input.decision === 'approved'
            ? 'Timesheet approved'
            : 'Timesheet needs revision',
        body:
          input.decision === 'approved'
            ? 'Your weekly timesheet was approved.'
            : input.reviewNote ||
              'Your weekly timesheet was rejected. Please revise and resubmit.',
        href: '/dashboard/timesheet/my',
        addonSlug: ADDON_SLUGS.TIMESHEET,
      });
    }

    return this.serializePeriod(tenantId, updated.id, settings);
  }

  async lockPeriod(tenantId: string, periodId: string) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const period = await this.prisma.timesheetPeriod.findFirst({
      where: { id: periodId, tenantId },
    });
    if (!period) throw new NotFoundException('Timesheet period not found.');
    if (period.status !== 'approved') {
      throw new BadRequestException('Only approved timesheets can be locked.');
    }
    await this.prisma.timesheetPeriod.update({
      where: { id: period.id },
      data: { status: 'locked' },
    });
    return this.serializePeriod(tenantId, period.id, settings);
  }

  async reopenPeriod(tenantId: string, periodId: string) {
    const settings = await this.defaults.ensureSettings(tenantId);
    const period = await this.prisma.timesheetPeriod.findFirst({
      where: { id: periodId, tenantId },
    });
    if (!period) throw new NotFoundException('Timesheet period not found.');
    if (period.status === 'locked') {
      throw new BadRequestException('Locked timesheets cannot be reopened.');
    }
    await this.prisma.timesheetPeriod.update({
      where: { id: period.id },
      data: {
        status: 'open',
        submittedAt: null,
        reviewedAt: null,
        reviewedByMembershipId: null,
        reviewNote: null,
      },
    });
    return this.serializePeriod(tenantId, period.id, settings);
  }

  async createManualEntry(
    tenantId: string,
    userId: string,
    membershipId: string,
    input: CreateTimesheetManualEntryInput,
    canManage: boolean,
  ) {
    const settings = await this.defaults.ensureSettings(tenantId);
    if (!settings.allowManualEntries) {
      throw new BadRequestException('Manual time entries are disabled.');
    }

    const actor = await this.requireLinkedEmployee(tenantId, userId);
    const employeeId =
      input.employeeId && canManage ? input.employeeId : actor.id;
    if (input.employeeId && !canManage && input.employeeId !== actor.id) {
      throw new ForbiddenException('You can only add entries for yourself.');
    }

    const workDate = utcDate(input.workDate);
    const periodStart = startOfWeek(workDate, settings.weekStartsOn);
    const period = await this.ensurePeriod(
      tenantId,
      employeeId,
      periodStart,
      settings,
    );
    if (
      period.status === 'approved' ||
      period.status === 'locked' ||
      period.status === 'submitted'
    ) {
      throw new BadRequestException(
        'This timesheet period is not editable. Reopen it first if needed.',
      );
    }

    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);
    const created = await this.prisma.timesheetManualEntry.create({
      data: {
        tenantId,
        employeeId,
        periodId: period.id,
        workDate,
        startAt,
        endAt,
        breakMinutes: input.breakMinutes,
        note: input.note ?? null,
        createdByMembershipId: membershipId,
      },
    });

    await this.recalculatePeriodTotals(tenantId, period.id, settings);
    return {
      id: created.id,
      workDate: formatWorkDate(created.workDate),
      startAt: created.startAt.toISOString(),
      endAt: created.endAt.toISOString(),
      breakMinutes: created.breakMinutes,
      note: created.note,
      workedMinutes: Math.max(
        0,
        minutesBetween(startAt, endAt) - created.breakMinutes,
      ),
    };
  }

  async listEntries(
    tenantId: string,
    userId: string,
    input: ListTimesheetEntriesInput,
    canManage: boolean,
  ) {
    const actor = await this.findLinkedEmployee(tenantId, userId);
    const employeeId =
      input.employeeId && canManage
        ? input.employeeId
        : input.employeeId && actor && input.employeeId === actor.id
          ? input.employeeId
          : actor?.id;

    if (!employeeId) {
      return {
        items: [],
        total: 0,
        page: input.page,
        pageSize: input.pageSize,
      };
    }

    const from = input.from
      ? utcDate(input.from)
      : addUtcDays(utcDate(new Date()), -13);
    const to = input.to ? utcDate(input.to) : utcDate(new Date());

    const [clockRows, manualRows] = await Promise.all([
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          employeeId,
          workDate: { gte: from, lte: to },
        },
        orderBy: [{ workDate: 'desc' }, { clockInAt: 'desc' }],
      }),
      this.prisma.timesheetManualEntry.findMany({
        where: {
          tenantId,
          employeeId,
          workDate: { gte: from, lte: to },
        },
        orderBy: [{ workDate: 'desc' }, { startAt: 'desc' }],
      }),
    ]);

    const items = [
      ...clockRows.map((row) => ({
        id: row.id,
        source: 'clock' as const,
        workDate: formatWorkDate(row.workDate),
        startAt: row.clockInAt.toISOString(),
        endAt: row.clockOutAt?.toISOString() ?? null,
        breakMinutes: 0,
        status: row.status,
        note: row.notes,
        workedMinutes: row.clockOutAt
          ? minutesBetween(row.clockInAt, row.clockOutAt)
          : minutesBetween(row.clockInAt, new Date()),
      })),
      ...manualRows.map((row) => ({
        id: row.id,
        source: 'manual' as const,
        workDate: formatWorkDate(row.workDate),
        startAt: row.startAt.toISOString(),
        endAt: row.endAt.toISOString(),
        breakMinutes: row.breakMinutes,
        status: 'closed' as const,
        note: row.note,
        workedMinutes: Math.max(
          0,
          minutesBetween(row.startAt, row.endAt) - row.breakMinutes,
        ),
      })),
    ].sort((a, b) => b.startAt.localeCompare(a.startAt));

    const start = (input.page - 1) * input.pageSize;
    return {
      items: items.slice(start, start + input.pageSize),
      total: items.length,
      page: input.page,
      pageSize: input.pageSize,
    };
  }

  async getReport(tenantId: string, input: TimesheetReportQueryInput) {
    const from = utcDate(input.from);
    const to = utcDate(input.to);
    if (to < from) {
      throw new BadRequestException('"to" must be on or after "from".');
    }

    const periods = await this.prisma.timesheetPeriod.findMany({
      where: {
        tenantId,
        periodStart: { gte: from },
        periodEnd: { lte: to },
        ...(input.departmentId
          ? { employee: { departmentId: input.departmentId } }
          : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ periodStart: 'asc' }, { employee: { lastName: 'asc' } }],
    });

    const byStatus = {
      open: 0,
      submitted: 0,
      approved: 0,
      rejected: 0,
      locked: 0,
    };
    let worked = 0;
    let regular = 0;
    let overtime = 0;

    for (const period of periods) {
      byStatus[period.status] += 1;
      worked += period.totalWorkedMinutes;
      regular += period.totalRegularMinutes;
      overtime += period.totalOvertimeMinutes;
    }

    return {
      from: formatWorkDate(from),
      to: formatWorkDate(to),
      totals: {
        periods: periods.length,
        workedMinutes: worked,
        regularMinutes: regular,
        overtimeMinutes: overtime,
        byStatus,
      },
      rows: periods.map((period) => ({
        id: period.id,
        employeeName:
          `${period.employee.firstName} ${period.employee.lastName}`.trim(),
        employeeNumber: period.employee.employeeNumber,
        departmentName: period.employee.department?.name ?? null,
        periodStart: formatWorkDate(period.periodStart),
        periodEnd: formatWorkDate(period.periodEnd),
        status: period.status,
        totalWorkedMinutes: period.totalWorkedMinutes,
        totalRegularMinutes: period.totalRegularMinutes,
        totalOvertimeMinutes: period.totalOvertimeMinutes,
      })),
    };
  }

  private async ensurePeriod(
    tenantId: string,
    employeeId: string,
    periodStart: Date,
    settings: SettingsDto,
  ) {
    const start = utcDate(periodStart);
    const end = endOfWeek(start);
    const existing = await this.prisma.timesheetPeriod.findUnique({
      where: {
        tenantId_employeeId_periodStart: {
          tenantId,
          employeeId,
          periodStart: start,
        },
      },
    });
    if (existing) {
      if (existing.status === 'open' || existing.status === 'rejected') {
        await this.recalculatePeriodTotals(tenantId, existing.id, settings);
        return (
          (await this.prisma.timesheetPeriod.findUnique({
            where: { id: existing.id },
          })) ?? existing
        );
      }
      return existing;
    }

    const created = await this.prisma.timesheetPeriod.create({
      data: {
        tenantId,
        employeeId,
        periodStart: start,
        periodEnd: end,
        status: 'open',
      },
    });
    await this.recalculatePeriodTotals(tenantId, created.id, settings);
    return (
      (await this.prisma.timesheetPeriod.findUnique({
        where: { id: created.id },
      })) ?? created
    );
  }

  private async recalculatePeriodTotals(
    tenantId: string,
    periodId: string,
    settings: SettingsDto,
  ) {
    const period = await this.prisma.timesheetPeriod.findFirstOrThrow({
      where: { id: periodId, tenantId },
    });

    const [clockRows, manualRows] = await Promise.all([
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          employeeId: period.employeeId,
          workDate: { gte: period.periodStart, lte: period.periodEnd },
        },
      }),
      this.prisma.timesheetManualEntry.findMany({
        where: {
          tenantId,
          employeeId: period.employeeId,
          workDate: { gte: period.periodStart, lte: period.periodEnd },
        },
      }),
    ]);

    const byDay = new Map<string, number>();
    const now = new Date();
    for (const row of clockRows) {
      const key = formatWorkDate(row.workDate);
      const end =
        row.status === 'closed' && row.clockOutAt ? row.clockOutAt : now;
      byDay.set(
        key,
        (byDay.get(key) ?? 0) + minutesBetween(row.clockInAt, end),
      );
    }
    for (const row of manualRows) {
      const key = formatWorkDate(row.workDate);
      byDay.set(
        key,
        (byDay.get(key) ?? 0) +
          Math.max(
            0,
            minutesBetween(row.startAt, row.endAt) - row.breakMinutes,
          ),
      );
    }

    const split = splitRegularOvertime(byDay, settings);
    await this.prisma.timesheetPeriod.update({
      where: { id: periodId },
      data: {
        totalWorkedMinutes: split.totalWorked,
        totalRegularMinutes: split.totalRegular,
        totalOvertimeMinutes: split.totalOvertime,
      },
    });
    return {
      totalWorkedMinutes: split.totalWorked,
      totalRegularMinutes: split.totalRegular,
      totalOvertimeMinutes: split.totalOvertime,
    };
  }

  private async serializePeriod(
    tenantId: string,
    periodId: string,
    settings: SettingsDto,
  ) {
    const period = await this.prisma.timesheetPeriod.findFirstOrThrow({
      where: { id: periodId, tenantId },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { id: true, name: true } },
          },
        },
        reviewedBy: {
          select: {
            id: true,
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
    });

    const [clockRows, manualRows] = await Promise.all([
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          employeeId: period.employeeId,
          workDate: { gte: period.periodStart, lte: period.periodEnd },
        },
        orderBy: [{ workDate: 'asc' }, { clockInAt: 'asc' }],
      }),
      this.prisma.timesheetManualEntry.findMany({
        where: {
          tenantId,
          employeeId: period.employeeId,
          workDate: { gte: period.periodStart, lte: period.periodEnd },
        },
        orderBy: [{ workDate: 'asc' }, { startAt: 'asc' }],
      }),
    ]);

    const byDay = new Map<string, number>();
    const now = new Date();
    for (const row of clockRows) {
      const key = formatWorkDate(row.workDate);
      const end =
        row.status === 'closed' && row.clockOutAt ? row.clockOutAt : now;
      byDay.set(
        key,
        (byDay.get(key) ?? 0) + minutesBetween(row.clockInAt, end),
      );
    }
    for (const row of manualRows) {
      const key = formatWorkDate(row.workDate);
      byDay.set(
        key,
        (byDay.get(key) ?? 0) +
          Math.max(
            0,
            minutesBetween(row.startAt, row.endAt) - row.breakMinutes,
          ),
      );
    }
    const split = splitRegularOvertime(byDay, settings);

    const days: Array<{
      workDate: string;
      workedMinutes: number;
      regularMinutes: number;
      overtimeMinutes: number;
      sessions: Array<Record<string, unknown>>;
    }> = [];

    for (let offset = 0; offset < 7; offset += 1) {
      const date = addUtcDays(period.periodStart, offset);
      const key = formatWorkDate(date);
      const daySplit = split.days.find((d) => d.workDate === key) ?? {
        workDate: key,
        workedMinutes: 0,
        regularMinutes: 0,
        overtimeMinutes: 0,
      };
      days.push({
        ...daySplit,
        sessions: [
          ...clockRows
            .filter((row) => formatWorkDate(row.workDate) === key)
            .map((row) => ({
              id: row.id,
              source: 'clock',
              startAt: row.clockInAt.toISOString(),
              endAt: row.clockOutAt?.toISOString() ?? null,
              status: row.status,
              note: row.notes,
            })),
          ...manualRows
            .filter((row) => formatWorkDate(row.workDate) === key)
            .map((row) => ({
              id: row.id,
              source: 'manual',
              startAt: row.startAt.toISOString(),
              endAt: row.endAt.toISOString(),
              breakMinutes: row.breakMinutes,
              note: row.note,
            })),
        ],
      });
    }

    const reviewerName = period.reviewedBy?.user
      ? `${period.reviewedBy.user.firstName ?? ''} ${period.reviewedBy.user.lastName ?? ''}`.trim() ||
        period.reviewedBy.user.email
      : null;

    return {
      id: period.id,
      employeeId: period.employeeId,
      employeeName:
        `${period.employee.firstName} ${period.employee.lastName}`.trim(),
      employeeNumber: period.employee.employeeNumber,
      departmentName: period.employee.department?.name ?? null,
      periodStart: formatWorkDate(period.periodStart),
      periodEnd: formatWorkDate(period.periodEnd),
      status: period.status,
      submittedAt: period.submittedAt?.toISOString() ?? null,
      reviewedAt: period.reviewedAt?.toISOString() ?? null,
      reviewerName,
      reviewNote: period.reviewNote,
      employeeNote: period.employeeNote,
      totalWorkedMinutes: period.totalWorkedMinutes,
      totalRegularMinutes: period.totalRegularMinutes,
      totalOvertimeMinutes: period.totalOvertimeMinutes,
      overtimePayFactor: settings.overtimeMultiplier,
      settings,
      days,
      canSubmit: period.status === 'open' || period.status === 'rejected',
      canEdit: period.status === 'open' || period.status === 'rejected',
    };
  }

  private async notifySupervisors(
    tenantId: string,
    employeeId: string,
    periodId: string,
  ) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId },
      select: {
        firstName: true,
        lastName: true,
        supervisor: { select: { userId: true } },
      },
    });
    if (!employee?.supervisor?.userId) return;

    await this.notifications.notify({
      tenantId,
      userId: employee.supervisor.userId,
      category: 'timesheet',
      type: 'timesheet_submitted',
      title: 'Timesheet awaiting approval',
      body: `${employee.firstName} ${employee.lastName} submitted a weekly timesheet.`,
      href: `/dashboard/timesheet/approvals?periodId=${periodId}`,
      addonSlug: ADDON_SLUGS.TIMESHEET,
    });
  }

  private async findLinkedEmployee(tenantId: string, userId: string) {
    return this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
        supervisorEmployeeId: true,
      },
    });
  }

  private async requireLinkedEmployee(tenantId: string, userId: string) {
    const employee = await this.findLinkedEmployee(tenantId, userId);
    if (!employee) {
      throw new BadRequestException(
        'Your user account is not linked to an employee profile. Contact HR.',
      );
    }
    if (employee.status !== 'active') {
      throw new BadRequestException(
        'Only active employees can use timesheets.',
      );
    }
    return employee;
  }
}
