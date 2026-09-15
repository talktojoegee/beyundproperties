import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions, RoleService } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createTimesheetManualEntrySchema,
  getTimesheetPeriodQuerySchema,
  listTimesheetEntriesSchema,
  listTimesheetPeriodsSchema,
  reviewTimesheetPeriodSchema,
  submitTimesheetPeriodSchema,
  timesheetReportQuerySchema,
  updateTimesheetSettingsSchema,
} from '@saas/validation';
import { TimesheetDefaultsService } from '../application/timesheet-defaults.service';
import { TimesheetService } from '../application/timesheet.service';
import { TIMESHEET_PERMISSIONS } from '../timesheet.addon';

@Controller('timesheet')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TIMESHEET)
export class TimesheetController {
  constructor(
    private readonly timesheets: TimesheetService,
    private readonly defaults: TimesheetDefaultsService,
    private readonly roles: RoleService,
  ) {}

  @Get('overview')
  @RequirePermissions(TIMESHEET_PERMISSIONS.READ)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.timesheets.getOverview(tenant.tenantId!, user.userId);
  }

  @Get('settings')
  @RequirePermissions(TIMESHEET_PERMISSIONS.READ)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.defaults.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(TIMESHEET_PERMISSIONS.MANAGE)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateTimesheetSettingsSchema))
    body: ReturnType<typeof updateTimesheetSettingsSchema.parse>,
  ) {
    return this.defaults.updateSettings(tenant.tenantId!, body);
  }

  @Get('period')
  @RequirePermissions(TIMESHEET_PERMISSIONS.READ)
  async getPeriod(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = getTimesheetPeriodQuerySchema.parse(query);
    return this.timesheets.getPeriod(
      tenant.tenantId!,
      user.userId,
      parsed,
      await this.canManage(user),
    );
  }

  @Get('periods')
  @RequirePermissions(TIMESHEET_PERMISSIONS.READ)
  async listPeriods(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = listTimesheetPeriodsSchema.parse(query);
    return this.timesheets.listPeriods(
      tenant.tenantId!,
      user.userId,
      parsed,
      await this.canManage(user),
    );
  }

  @Post('periods/:periodId/submit')
  @RequirePermissions(TIMESHEET_PERMISSIONS.WRITE)
  submit(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('periodId', ParseUUIDPipe) periodId: string,
    @Body(ZodBody(submitTimesheetPeriodSchema))
    body: ReturnType<typeof submitTimesheetPeriodSchema.parse>,
  ) {
    return this.timesheets.submitPeriod(
      tenant.tenantId!,
      user.userId,
      periodId,
      body,
    );
  }

  @Post('periods/:periodId/review')
  @RequirePermissions(TIMESHEET_PERMISSIONS.MANAGE)
  review(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('periodId', ParseUUIDPipe) periodId: string,
    @Body(ZodBody(reviewTimesheetPeriodSchema))
    body: ReturnType<typeof reviewTimesheetPeriodSchema.parse>,
  ) {
    return this.timesheets.reviewPeriod(
      tenant.tenantId!,
      user.membershipId!,
      user.userId,
      periodId,
      body,
    );
  }

  @Post('periods/:periodId/lock')
  @RequirePermissions(TIMESHEET_PERMISSIONS.MANAGE)
  lock(
    @CurrentTenant() tenant: TenantContextData,
    @Param('periodId', ParseUUIDPipe) periodId: string,
  ) {
    return this.timesheets.lockPeriod(tenant.tenantId!, periodId);
  }

  @Post('periods/:periodId/reopen')
  @RequirePermissions(TIMESHEET_PERMISSIONS.MANAGE)
  reopen(
    @CurrentTenant() tenant: TenantContextData,
    @Param('periodId', ParseUUIDPipe) periodId: string,
  ) {
    return this.timesheets.reopenPeriod(tenant.tenantId!, periodId);
  }

  @Get('entries')
  @RequirePermissions(TIMESHEET_PERMISSIONS.READ)
  async entries(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = listTimesheetEntriesSchema.parse(query);
    return this.timesheets.listEntries(
      tenant.tenantId!,
      user.userId,
      parsed,
      await this.canManage(user),
    );
  }

  @Post('entries/manual')
  @RequirePermissions(TIMESHEET_PERMISSIONS.WRITE)
  async createManual(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createTimesheetManualEntrySchema))
    body: ReturnType<typeof createTimesheetManualEntrySchema.parse>,
  ) {
    return this.timesheets.createManualEntry(
      tenant.tenantId!,
      user.userId,
      user.membershipId!,
      body,
      await this.canManage(user),
    );
  }

  @Get('reports')
  @RequirePermissions(TIMESHEET_PERMISSIONS.MANAGE)
  reports(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = timesheetReportQuerySchema.parse(query);
    return this.timesheets.getReport(tenant.tenantId!, parsed);
  }

  private async canManage(user: AuthenticatedUser) {
    if (!user.membershipId) return false;
    return this.roles.hasPermissions(
      user.membershipId,
      [TIMESHEET_PERMISSIONS.MANAGE],
      'any',
    );
  }
}
