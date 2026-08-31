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
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  UpdateLeaveApplicationStatusInput,
  UpdateLeaveTypeInput,
  createLeaveApplicationSchema,
  createLeaveTypeSchema,
  listLeaveApplicationsSchema,
  listLeaveCalendarSchema,
  listLeavePublicHolidaysSchema,
  updateLeaveApplicationStatusSchema,
  updateLeaveTypeSchema,
} from '@saas/validation';
import { LeaveService } from '../application/leave.service';
import { LEAVE_PERMISSIONS } from '../leave.addon';

@Controller('leave')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.LEAVE)
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Get('overview')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.leave.getOverview(tenant.tenantId!);
  }

  @Get('applications')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  applications(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLeaveApplicationsSchema.parse(query);
    return this.leave.listApplications(
      tenant.tenantId!,
      parsed,
      user.userId,
      false,
    );
  }

  @Get('approvals')
  @RequirePermissions(LEAVE_PERMISSIONS.MANAGE)
  approvals(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLeaveApplicationsSchema.parse({
      ...query,
      pendingApprovals: 'true',
    });
    return this.leave.listApplications(tenant.tenantId!, parsed, '', true);
  }

  @Post('applications')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  createApplication(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createLeaveApplicationSchema))
    body: CreateLeaveApplicationInput,
  ) {
    return this.leave.createApplication(tenant.tenantId!, user.userId, body);
  }

  @Patch('applications/:id/status')
  @RequirePermissions(LEAVE_PERMISSIONS.MANAGE)
  updateApplicationStatus(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLeaveApplicationStatusSchema))
    body: UpdateLeaveApplicationStatusInput,
  ) {
    return this.leave.updateApplicationStatus(
      tenant.tenantId!,
      id,
      body,
      user.userId,
    );
  }

  @Patch('applications/:id/cancel')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  cancelApplication(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leave.cancelApplication(tenant.tenantId!, id, user.userId);
  }

  @Get('type-summaries')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  typeSummaries(@CurrentTenant() tenant: TenantContextData) {
    return this.leave.getTypeSummaries(tenant.tenantId!);
  }

  @Get('types')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  types(
    @CurrentTenant() tenant: TenantContextData,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.leave.listTypes(tenant.tenantId!, includeInactive === 'true');
  }

  @Post('types')
  @RequirePermissions(LEAVE_PERMISSIONS.MANAGE)
  createType(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLeaveTypeSchema))
    body: CreateLeaveTypeInput,
  ) {
    return this.leave.createType(tenant.tenantId!, body);
  }

  @Patch('types/:id')
  @RequirePermissions(LEAVE_PERMISSIONS.MANAGE)
  updateType(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLeaveTypeSchema))
    body: UpdateLeaveTypeInput,
  ) {
    return this.leave.updateType(tenant.tenantId!, id, body);
  }

  @Get('balances')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  balances(@CurrentTenant() tenant: TenantContextData) {
    return this.leave.listBalances(tenant.tenantId!);
  }

  @Get('my-balances')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  myBalances(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.leave.listMyBalances(tenant.tenantId!, user.userId);
  }

  @Get('calendar')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  calendar(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLeaveCalendarSchema.parse(query);
    return this.leave.listCalendar(tenant.tenantId!, parsed);
  }

  @Get('public-holidays')
  @RequirePermissions(LEAVE_PERMISSIONS.READ)
  publicHolidays(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLeavePublicHolidaysSchema.parse(query);
    return this.leave.listPublicHolidays(tenant.tenantId!, parsed);
  }
}
