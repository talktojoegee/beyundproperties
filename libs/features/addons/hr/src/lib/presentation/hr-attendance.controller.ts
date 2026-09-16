import { Body, Controller, Get, Patch, Post, Query, Req } from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  updateHrAttendanceSettingsSchema,
  listHrAttendanceEntriesSchema,
  exportHrAttendanceSchema,
} from '@saas/validation';
import { Request } from 'express';
import { HR_PERMISSIONS } from '../hr.addon';
import { HrAttendanceSettingsService } from '../application/hr-attendance-settings.service';
import { HrAttendanceService } from '../application/hr-attendance.service';
import { resolveClientIp } from '../application/hr-attendance.utils';

@Controller('hr/attendance')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TIMESHEET)
export class HrAttendanceController {
  constructor(
    private readonly attendance: HrAttendanceService,
    private readonly settings: HrAttendanceSettingsService,
  ) {}

  @Get('overview')
  @RequirePermissions(HR_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.attendance.getOverview(tenant.tenantId!);
  }

  @Get('entries')
  @RequirePermissions(HR_PERMISSIONS.READ)
  entries(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrAttendanceEntriesSchema.parse(query);
    return this.attendance.listEntries(tenant.tenantId!, parsed);
  }

  @Get('export')
  @RequirePermissions(HR_PERMISSIONS.READ)
  exportEntries(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = exportHrAttendanceSchema.parse(query);
    return this.attendance.exportEntries(tenant.tenantId!, parsed);
  }

  @Get('settings')
  @RequirePermissions(HR_PERMISSIONS.READ)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(HR_PERMISSIONS.UPDATE)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateHrAttendanceSettingsSchema))
    body: ReturnType<typeof updateHrAttendanceSettingsSchema.parse>,
  ) {
    return this.settings.updateSettings(tenant.tenantId!, body);
  }

  @Get('today')
  today(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.attendance.getTodayStatus(tenant.tenantId!, user.userId);
  }

  @Post('clock-in')
  clockIn(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const clientIp = resolveClientIp(
      {
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-real-ip': req.headers['x-real-ip'],
      },
      req.ip ?? req.socket.remoteAddress,
    );
    return this.attendance.clockIn(tenant.tenantId!, user.userId, clientIp);
  }

  @Post('clock-out')
  clockOut(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const clientIp = resolveClientIp(
      {
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-real-ip': req.headers['x-real-ip'],
      },
      req.ip ?? req.socket.remoteAddress,
    );
    return this.attendance.clockOut(tenant.tenantId!, user.userId, clientIp);
  }
}
