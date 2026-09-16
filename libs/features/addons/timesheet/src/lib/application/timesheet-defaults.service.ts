import { Injectable } from '@nestjs/common';
import { TIMESHEET_DEFAULTS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { UpdateTimesheetSettingsInput } from '@saas/validation';

@Injectable()
export class TimesheetDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureSettings(tenantId: string) {
    const existing = await this.prisma.timesheetSettings.findUnique({
      where: { tenantId },
    });
    if (existing) return this.toDto(existing);

    const created = await this.prisma.timesheetSettings.create({
      data: {
        tenantId,
        weekStartsOn: TIMESHEET_DEFAULTS.weekStartsOn,
        standardDailyMinutes: TIMESHEET_DEFAULTS.standardDailyMinutes,
        overtimeDailyMinutes: TIMESHEET_DEFAULTS.overtimeDailyMinutes,
        overtimeWeeklyMinutes: TIMESHEET_DEFAULTS.overtimeWeeklyMinutes,
        overtimeMultiplier: TIMESHEET_DEFAULTS.overtimeMultiplier,
        requireManagerApproval: TIMESHEET_DEFAULTS.requireManagerApproval,
        allowManualEntries: TIMESHEET_DEFAULTS.allowManualEntries,
        timezone: TIMESHEET_DEFAULTS.timezone,
      },
    });
    return this.toDto(created);
  }

  async getSettings(tenantId: string) {
    return this.ensureSettings(tenantId);
  }

  async updateSettings(tenantId: string, input: UpdateTimesheetSettingsInput) {
    await this.ensureSettings(tenantId);
    const updated = await this.prisma.timesheetSettings.update({
      where: { tenantId },
      data: {
        ...(input.weekStartsOn !== undefined
          ? { weekStartsOn: input.weekStartsOn }
          : {}),
        ...(input.standardDailyMinutes !== undefined
          ? { standardDailyMinutes: input.standardDailyMinutes }
          : {}),
        ...(input.overtimeDailyMinutes !== undefined
          ? { overtimeDailyMinutes: input.overtimeDailyMinutes }
          : {}),
        ...(input.overtimeWeeklyMinutes !== undefined
          ? { overtimeWeeklyMinutes: input.overtimeWeeklyMinutes }
          : {}),
        ...(input.overtimeMultiplier !== undefined
          ? { overtimeMultiplier: input.overtimeMultiplier }
          : {}),
        ...(input.requireManagerApproval !== undefined
          ? { requireManagerApproval: input.requireManagerApproval }
          : {}),
        ...(input.allowManualEntries !== undefined
          ? { allowManualEntries: input.allowManualEntries }
          : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
      },
    });
    return this.toDto(updated);
  }

  private toDto(row: {
    weekStartsOn: number;
    standardDailyMinutes: number;
    overtimeDailyMinutes: number;
    overtimeWeeklyMinutes: number;
    overtimeMultiplier: { toNumber?: () => number } | number | string;
    requireManagerApproval: boolean;
    allowManualEntries: boolean;
    timezone: string;
  }) {
    const multiplier =
      typeof row.overtimeMultiplier === 'object' &&
      row.overtimeMultiplier &&
      typeof row.overtimeMultiplier.toNumber === 'function'
        ? row.overtimeMultiplier.toNumber()
        : Number(row.overtimeMultiplier);

    return {
      weekStartsOn: row.weekStartsOn,
      standardDailyMinutes: row.standardDailyMinutes,
      overtimeDailyMinutes: row.overtimeDailyMinutes,
      overtimeWeeklyMinutes: row.overtimeWeeklyMinutes,
      overtimeMultiplier: multiplier,
      requireManagerApproval: row.requireManagerApproval,
      allowManualEntries: row.allowManualEntries,
      timezone: row.timezone,
    };
  }
}
