import { BadRequestException, Injectable } from '@nestjs/common';
import {
  HR_DEFAULT_ATTENDANCE_TIMEZONE,
  HR_DEFAULT_WORK_DAY_END,
  HR_DEFAULT_WORK_DAY_START,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { UpdateHrAttendanceSettingsInput } from '@saas/validation';
import {
  computeStandardWorkMinutes,
  formatWorkDayLabel,
  ipMatchesAllowed,
  isWithinWorkHours,
} from './hr-attendance.utils';

export interface HrAttendanceSettingsDto {
  workDayStart: string;
  workDayEnd: string;
  timezone: string;
  allowRemoteAttendance: boolean;
  allowedIpAddresses: string[];
  enforceWorkHours: boolean;
  standardWorkMinutes: number;
  workDayLabel: string;
}

@Injectable()
export class HrAttendanceSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureSettings(tenantId: string): Promise<HrAttendanceSettingsDto> {
    const existing = await this.prisma.hrAttendanceSettings.findUnique({
      where: { tenantId },
    });

    if (existing) {
      return this.toDto(existing);
    }

    const created = await this.prisma.hrAttendanceSettings.create({
      data: {
        tenantId,
        workDayStart: HR_DEFAULT_WORK_DAY_START,
        workDayEnd: HR_DEFAULT_WORK_DAY_END,
        timezone: HR_DEFAULT_ATTENDANCE_TIMEZONE,
        allowRemoteAttendance: true,
        allowedIpAddresses: [],
        enforceWorkHours: false,
      },
    });

    return this.toDto(created);
  }

  async getSettings(tenantId: string) {
    return this.ensureSettings(tenantId);
  }

  async updateSettings(tenantId: string, input: UpdateHrAttendanceSettingsInput) {
    await this.ensureSettings(tenantId);

    if (
      input.workDayStart &&
      input.workDayEnd &&
      computeStandardWorkMinutes(input.workDayStart, input.workDayEnd) <= 0
    ) {
      throw new BadRequestException(
        'Work day end must be after work day start.',
      );
    }

    if (input.allowRemoteAttendance === false) {
      const ips =
        input.allowedIpAddresses ??
        (
          await this.prisma.hrAttendanceSettings.findUnique({
            where: { tenantId },
            select: { allowedIpAddresses: true },
          })
        )?.allowedIpAddresses ??
        [];
      if (!ips.length) {
        throw new BadRequestException(
          'Add at least one allowed IP address or CIDR range when office-only attendance is enabled.',
        );
      }
    }

    const updated = await this.prisma.hrAttendanceSettings.update({
      where: { tenantId },
      data: {
        ...(input.workDayStart !== undefined
          ? { workDayStart: input.workDayStart }
          : {}),
        ...(input.workDayEnd !== undefined ? { workDayEnd: input.workDayEnd } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.allowRemoteAttendance !== undefined
          ? { allowRemoteAttendance: input.allowRemoteAttendance }
          : {}),
        ...(input.allowedIpAddresses !== undefined
          ? { allowedIpAddresses: input.allowedIpAddresses }
          : {}),
        ...(input.enforceWorkHours !== undefined
          ? { enforceWorkHours: input.enforceWorkHours }
          : {}),
      },
    });

    return this.toDto(updated);
  }

  assertClockInAllowed(
    settings: HrAttendanceSettingsDto,
    clientIp: string | null | undefined,
    now = new Date(),
  ) {
    if (settings.enforceWorkHours) {
      const withinHours = isWithinWorkHours(
        settings.workDayStart,
        settings.workDayEnd,
        settings.timezone,
        now,
      );
      if (!withinHours) {
        throw new BadRequestException(
          `Attendance is only allowed during office hours (${settings.workDayStart} – ${settings.workDayEnd}, ${settings.timezone}).`,
        );
      }
    }

    if (settings.allowRemoteAttendance) {
      return;
    }

    if (!clientIp) {
      throw new BadRequestException(
        'Unable to verify your network. Attendance must be recorded from an approved office network.',
      );
    }

    if (!ipMatchesAllowed(clientIp, settings.allowedIpAddresses)) {
      throw new BadRequestException(
        'Attendance is restricted to approved office IP addresses.',
      );
    }
  }

  private toDto(row: {
    workDayStart: string;
    workDayEnd: string;
    timezone: string;
    allowRemoteAttendance: boolean;
    allowedIpAddresses: string[];
    enforceWorkHours: boolean;
  }): HrAttendanceSettingsDto {
    const standardWorkMinutes = computeStandardWorkMinutes(
      row.workDayStart,
      row.workDayEnd,
    );
    return {
      workDayStart: row.workDayStart,
      workDayEnd: row.workDayEnd,
      timezone: row.timezone,
      allowRemoteAttendance: row.allowRemoteAttendance,
      allowedIpAddresses: row.allowedIpAddresses,
      enforceWorkHours: row.enforceWorkHours,
      standardWorkMinutes,
      workDayLabel: formatWorkDayLabel(row.workDayStart, row.workDayEnd),
    };
  }
}
