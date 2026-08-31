import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HR_ATTENDANCE_ENTRY_STATUSES } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import {
  ExportHrAttendanceInput,
  HrAttendanceEntriesFilterInput,
  ListHrAttendanceEntriesInput,
} from '@saas/validation';
import { buildHrAttendancePdf } from './hr-attendance-pdf.builder';
import type { HrAttendanceExportRow } from './hr-attendance-export.types';
import { buildHrAttendanceXlsx } from './hr-attendance-xlsx.builder';
import { HrAttendanceSettingsService } from './hr-attendance-settings.service';

const EXPORT_ROW_CAP = 10_000;

function utcWorkDate(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function utcDayBounds(date: Date) {
  const workDate = utcWorkDate(date);
  const end = new Date(workDate);
  end.setUTCHours(23, 59, 59, 999);
  return { start: workDate, end };
}

function durationSeconds(from: Date, to: Date) {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / 1000));
}

function toIso(value: Date) {
  return value.toISOString();
}

function parseWorkDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatWorkDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function entryWorkedSeconds(
  entry: { clockInAt: Date; clockOutAt: Date | null; status: string },
  now = new Date(),
) {
  const end =
    entry.status === 'closed' && entry.clockOutAt ? entry.clockOutAt : now;
  return durationSeconds(entry.clockInAt, end);
}

function formatWorkedDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatClockTime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDisplayWorkDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function attendanceStatusLabel(status: string) {
  return (
    HR_ATTENDANCE_ENTRY_STATUSES.find((item) => item.value === status)?.label ??
    status
  );
}

function slugifyFilename(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'company'
  );
}

@Injectable()
export class HrAttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: HrAttendanceSettingsService,
  ) {}

  async getTodayStatus(tenantId: string, userId: string) {
    const attendanceSettings = await this.settings.ensureSettings(tenantId);
    const employee = await this.findLinkedEmployee(tenantId, userId);
    if (!employee) {
      return {
        linked: false as const,
        settings: attendanceSettings,
        message:
          'Your user account is not linked to an employee profile. Contact HR to enable attendance.',
      };
    }

    if (employee.status !== 'active') {
      return {
        linked: true as const,
        employeeId: employee.id,
        employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
        isClockedIn: false,
        settings: attendanceSettings,
        todayWorkDate: utcWorkDate(new Date()).toISOString().slice(0, 10),
        currentSession: null,
        lastClockOutAt: null,
        todayWorkedSeconds: 0,
        progressPercent: 0,
        canClockIn: false,
        canClockOut: false,
        message: 'Attendance is only available for active employees.',
      };
    }

    const now = new Date();
    const { start, end } = utcDayBounds(now);

    const [openEntry, todayEntries] = await Promise.all([
      this.prisma.hrAttendanceEntry.findFirst({
        where: {
          tenantId,
          employeeId: employee.id,
          status: 'open',
        },
        orderBy: { clockInAt: 'desc' },
      }),
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          employeeId: employee.id,
          workDate: { gte: start, lte: end },
        },
        orderBy: { clockInAt: 'asc' },
      }),
    ]);

    let todayWorkedSeconds = 0;
    let lastClockOutAt: string | null = null;

    for (const entry of todayEntries) {
      if (entry.status === 'closed' && entry.clockOutAt) {
        todayWorkedSeconds += durationSeconds(
          entry.clockInAt,
          entry.clockOutAt,
        );
        lastClockOutAt = toIso(entry.clockOutAt);
      }
    }

    const currentSession = openEntry
      ? {
          id: openEntry.id,
          clockInAt: toIso(openEntry.clockInAt),
          clockOutAt: openEntry.clockOutAt ? toIso(openEntry.clockOutAt) : null,
          elapsedSeconds: durationSeconds(openEntry.clockInAt, now),
        }
      : null;

    if (currentSession) {
      todayWorkedSeconds += currentSession.elapsedSeconds;
    }

    const targetSeconds = attendanceSettings.standardWorkMinutes * 60;
    const progressPercent = Math.min(
      100,
      Math.round((todayWorkedSeconds / targetSeconds) * 100),
    );

    return {
      linked: true as const,
      employeeId: employee.id,
      employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
      isClockedIn: Boolean(openEntry),
      settings: attendanceSettings,
      todayWorkDate: start.toISOString().slice(0, 10),
      currentSession,
      lastClockOutAt,
      todayWorkedSeconds,
      progressPercent,
      canClockIn: todayEntries.length === 0,
      canClockOut: Boolean(openEntry),
      message: this.buildMotivationMessage(
        Boolean(openEntry),
        progressPercent,
        now,
        todayEntries.length > 0 && !openEntry,
      ),
    };
  }

  async getOverview(tenantId: string) {
    const attendanceSettings = await this.settings.ensureSettings(tenantId);
    const now = new Date();
    const { start: todayStart, end: todayEnd } = utcDayBounds(now);
    const trendStart = new Date(todayStart);
    trendStart.setUTCDate(trendStart.getUTCDate() - 6);

    const [openCount, todayEntries, trendEntries] = await Promise.all([
      this.prisma.hrAttendanceEntry.count({
        where: { tenantId, status: 'open' },
      }),
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          workDate: { gte: todayStart, lte: todayEnd },
        },
      }),
      this.prisma.hrAttendanceEntry.findMany({
        where: {
          tenantId,
          workDate: { gte: trendStart, lte: todayEnd },
        },
        select: {
          workDate: true,
          clockInAt: true,
          clockOutAt: true,
          status: true,
        },
      }),
    ]);

    const closedToday = todayEntries.filter(
      (entry) => entry.status === 'closed',
    );
    const workedSecondsToday = todayEntries.reduce(
      (total, entry) => total + entryWorkedSeconds(entry, now),
      0,
    );
    const averageWorkedMinutesToday =
      todayEntries.length > 0
        ? Math.round(workedSecondsToday / todayEntries.length / 60)
        : 0;

    const trendMap = new Map<string, { sessions: number; seconds: number }>();
    for (let index = 0; index < 7; index += 1) {
      const date = new Date(trendStart);
      date.setUTCDate(trendStart.getUTCDate() + index);
      trendMap.set(formatWorkDate(date), { sessions: 0, seconds: 0 });
    }

    for (const entry of trendEntries) {
      const key = formatWorkDate(entry.workDate);
      const bucket = trendMap.get(key);
      if (!bucket) continue;
      bucket.sessions += 1;
      bucket.seconds += entryWorkedSeconds(entry, now);
    }

    return {
      clockedInNow: openCount,
      sessionsToday: todayEntries.length,
      closedSessionsToday: closedToday.length,
      averageWorkedMinutesToday,
      standardWorkMinutes: attendanceSettings.standardWorkMinutes,
      dailyTrend: Array.from(trendMap.entries()).map(([date, bucket]) => ({
        date,
        sessions: bucket.sessions,
        totalWorkedMinutes: Math.round(bucket.seconds / 60),
      })),
    };
  }

  async listEntries(tenantId: string, query: ListHrAttendanceEntriesInput) {
    const where = this.buildEntriesWhere(tenantId, query);

    const [total, rows] = await Promise.all([
      this.prisma.hrAttendanceEntry.count({ where }),
      this.prisma.hrAttendanceEntry.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ workDate: 'desc' }, { clockInAt: 'desc' }],
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              department: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    const now = new Date();

    return {
      data: rows.map((row) => this.mapEntryRow(row, now)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async exportEntries(tenantId: string, query: ExportHrAttendanceInput) {
    const where = this.buildEntriesWhere(tenantId, query);
    const total = await this.prisma.hrAttendanceEntry.count({ where });

    if (total > EXPORT_ROW_CAP) {
      throw new BadRequestException(
        `Too many records (${total.toLocaleString()}). Narrow your filters to ${EXPORT_ROW_CAP.toLocaleString()} records or fewer.`,
      );
    }

    const [tenant, rows] = await Promise.all([
      this.prisma.tenant.findFirst({
        where: { id: tenantId, deletedAt: null },
        select: { name: true },
      }),
      this.prisma.hrAttendanceEntry.findMany({
        where,
        take: EXPORT_ROW_CAP,
        orderBy: [{ workDate: 'desc' }, { clockInAt: 'desc' }],
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              department: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    const now = new Date();
    const tenantName = tenant?.name ?? 'Company';
    const generatedAt = new Date();
    const exportRows = rows.map((row) => this.mapExportRow(row, now));
    const filterLabel = this.describeExportFilters(query);
    const document = {
      tenantName,
      generatedAt,
      filterLabel,
      rows: exportRows,
    };

    const dateLabel = generatedAt.toISOString().slice(0, 10);
    const slug = slugifyFilename(tenantName);

    if (query.format === 'pdf') {
      const buffer = await buildHrAttendancePdf(document);
      return {
        file: buffer.toString('base64'),
        filename: `attendance-${slug}-${dateLabel}.pdf`,
        contentType: 'application/pdf',
      };
    }

    const buffer = await buildHrAttendanceXlsx(document);
    return {
      file: buffer.toString('base64'),
      filename: `attendance-${slug}-${dateLabel}.xlsx`,
      contentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  private buildEntriesWhere(
    tenantId: string,
    query: HrAttendanceEntriesFilterInput,
  ): Prisma.HrAttendanceEntryWhereInput {
    const where: Prisma.HrAttendanceEntryWhereInput = { tenantId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.employeeId) {
      where.employeeId = query.employeeId;
    }
    if (query.departmentId || query.search) {
      const employeeWhere: Prisma.HrEmployeeWhereInput = {};
      if (query.departmentId) {
        employeeWhere.departmentId = query.departmentId;
      }
      if (query.search) {
        employeeWhere.OR = [
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
          { employeeNumber: { contains: query.search, mode: 'insensitive' } },
        ];
      }
      where.employee = employeeWhere;
    }
    if (query.dateFrom || query.dateTo) {
      where.workDate = {};
      if (query.dateFrom) {
        where.workDate.gte = parseWorkDate(query.dateFrom);
      }
      if (query.dateTo) {
        where.workDate.lte = parseWorkDate(query.dateTo);
      }
    }

    return where;
  }

  private mapEntryRow(
    row: {
      id: string;
      employeeId: string;
      workDate: Date;
      clockInAt: Date;
      clockOutAt: Date | null;
      clockInIp: string | null;
      clockOutIp: string | null;
      status: string;
      employee: {
        firstName: string;
        lastName: string;
        department: { name: string } | null;
      };
    },
    now: Date,
  ) {
    return {
      id: row.id,
      employeeId: row.employeeId,
      employeeName: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      departmentName: row.employee.department?.name ?? null,
      workDate: formatWorkDate(row.workDate),
      clockInAt: toIso(row.clockInAt),
      clockOutAt: row.clockOutAt ? toIso(row.clockOutAt) : null,
      clockInIp: row.clockInIp,
      clockOutIp: row.clockOutIp,
      status: row.status,
      workedSeconds: entryWorkedSeconds(row, now),
    };
  }

  private mapExportRow(
    row: {
      workDate: Date;
      clockInAt: Date;
      clockOutAt: Date | null;
      clockInIp: string | null;
      clockOutIp: string | null;
      status: string;
      employee: {
        firstName: string;
        lastName: string;
        department: { name: string } | null;
      };
    },
    now: Date,
  ): HrAttendanceExportRow {
    return {
      employeeName: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      departmentName: row.employee.department?.name ?? null,
      workDate: formatDisplayWorkDate(formatWorkDate(row.workDate)),
      clockIn: formatClockTime(toIso(row.clockInAt)),
      clockOut: formatClockTime(row.clockOutAt ? toIso(row.clockOutAt) : null),
      workedDuration: formatWorkedDuration(entryWorkedSeconds(row, now)),
      status: attendanceStatusLabel(row.status),
      clockInIp: row.clockInIp ?? '—',
      clockOutIp: row.clockOutIp ?? '—',
    };
  }

  private describeExportFilters(query: HrAttendanceEntriesFilterInput) {
    const parts: string[] = [];

    if (query.dateFrom && query.dateTo) {
      parts.push(
        `${formatDisplayWorkDate(query.dateFrom)} to ${formatDisplayWorkDate(query.dateTo)}`,
      );
    } else if (query.dateFrom) {
      parts.push(`From ${formatDisplayWorkDate(query.dateFrom)}`);
    } else if (query.dateTo) {
      parts.push(`Until ${formatDisplayWorkDate(query.dateTo)}`);
    }

    if (query.status) {
      parts.push(`Status: ${attendanceStatusLabel(query.status)}`);
    }
    if (query.search) {
      parts.push(`Search: ${query.search}`);
    }

    return parts.length > 0 ? parts.join(' · ') : 'All records';
  }

  async clockIn(tenantId: string, userId: string, clientIp?: string | null) {
    const employee = await this.requireActiveEmployee(tenantId, userId);
    const attendanceSettings = await this.settings.ensureSettings(tenantId);
    this.settings.assertClockInAllowed(attendanceSettings, clientIp);

    const now = new Date();
    const { start, end } = utcDayBounds(now);

    const existingToday = await this.prisma.hrAttendanceEntry.findFirst({
      where: {
        tenantId,
        employeeId: employee.id,
        workDate: { gte: start, lte: end },
      },
    });

    if (existingToday) {
      throw new BadRequestException(
        existingToday.status === 'open'
          ? 'You are already clocked in. Clock out to end your session.'
          : 'You have already recorded attendance for today.',
      );
    }

    const entry = await this.prisma.hrAttendanceEntry.create({
      data: {
        tenantId,
        employeeId: employee.id,
        workDate: utcWorkDate(now),
        clockInAt: now,
        clockInIp: clientIp ?? null,
        status: 'open',
      },
    });

    return {
      id: entry.id,
      clockInAt: toIso(entry.clockInAt),
      message: 'Clocked in successfully.',
    };
  }

  async clockOut(tenantId: string, userId: string, clientIp?: string | null) {
    const employee = await this.requireActiveEmployee(tenantId, userId);

    const openEntry = await this.prisma.hrAttendanceEntry.findFirst({
      where: {
        tenantId,
        employeeId: employee.id,
        status: 'open',
      },
      orderBy: { clockInAt: 'desc' },
    });

    if (!openEntry) {
      throw new BadRequestException('No active clock-in session found.');
    }

    const now = new Date();
    if (now.getTime() < openEntry.clockInAt.getTime()) {
      throw new BadRequestException('Invalid clock-out time.');
    }

    const updated = await this.prisma.hrAttendanceEntry.update({
      where: { id: openEntry.id },
      data: {
        clockOutAt: now,
        clockOutIp: clientIp ?? null,
        status: 'closed',
      },
    });

    const workedSeconds = durationSeconds(
      updated.clockInAt,
      updated.clockOutAt!,
    );

    return {
      id: updated.id,
      clockInAt: toIso(updated.clockInAt),
      clockOutAt: toIso(updated.clockOutAt!),
      workedSeconds,
      message: 'Clocked out successfully.',
    };
  }

  private async findLinkedEmployee(tenantId: string, userId: string) {
    return this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });
  }

  private async requireActiveEmployee(tenantId: string, userId: string) {
    const employee = await this.findLinkedEmployee(tenantId, userId);
    if (!employee) {
      throw new NotFoundException(
        'No employee profile is linked to your account.',
      );
    }
    if (employee.status !== 'active') {
      throw new BadRequestException(
        'Only active employees can record attendance.',
      );
    }
    return employee;
  }

  private buildMotivationMessage(
    isClockedIn: boolean,
    progressPercent: number,
    now: Date,
    completedToday: boolean,
  ) {
    if (completedToday) {
      return 'Attendance recorded for today. See you tomorrow!';
    }
    const hour = now.getHours();
    if (!isClockedIn && hour < 9) {
      return 'Good morning — ready when you are.';
    }
    if (isClockedIn && progressPercent >= 100) {
      return 'Full shift logged. Great consistency today!';
    }
    if (isClockedIn && progressPercent >= 50) {
      return 'You are on fire since morning. Keep rocking!';
    }
    if (isClockedIn) {
      return 'Stay focused — your time is being tracked accurately.';
    }
    return 'Record your attendance to keep payroll and HR records accurate.';
  }
}
