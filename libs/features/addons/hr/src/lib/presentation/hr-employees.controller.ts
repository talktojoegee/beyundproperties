import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createHrEmployeeSchema,
  listHrEmployeeAuditLogsSchema,
  listHrEmployeeLeaveApplicationsSchema,
  listHrEmployeeMediaSchema,
  listHrEmployeePayslipsSchema,
  listHrEmployeesSchema,
  updateHrEmployeeSchema,
  uploadHrEmployeeDocumentSchema,
} from '@saas/validation';
import { HR_PERMISSIONS } from '../hr.addon';
import { HrEmployeeAuditService } from '../application/hr-employee-audit.service';
import {
  HrEmployeeDocumentService,
  UploadedHrDocumentFile,
} from '../application/hr-employee-document.service';
import { HrEmployeeProfileDataService } from '../application/hr-employee-profile-data.service';
import { HrEmployeeService } from '../application/hr-employee.service';
import { HrStatsService } from '../application/hr-stats.service';

@Controller('hr/employees')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.HR)
export class HrEmployeesController {
  constructor(
    private readonly employees: HrEmployeeService,
    private readonly stats: HrStatsService,
    private readonly documents: HrEmployeeDocumentService,
    private readonly audit: HrEmployeeAuditService,
    private readonly profileData: HrEmployeeProfileDataService,
  ) {}

  @Get()
  @RequirePermissions(HR_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrEmployeesSchema.parse(query);
    return this.employees.list(tenant.tenantId!, parsed);
  }

  @Get('stats/status-counts')
  @RequirePermissions(HR_PERMISSIONS.READ)
  statusCounts(@CurrentTenant() tenant: TenantContextData) {
    return this.stats.getStatusCounts(tenant.tenantId!);
  }

  @Get('me/profile')
  myProfile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.employees.getMyProfile(tenant.tenantId!, user.userId);
  }

  @Get(':id/media')
  @RequireAddon(ADDON_SLUGS.MEDIA)
  @RequirePermissions(HR_PERMISSIONS.READ)
  media(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrEmployeeMediaSchema.parse(query);
    return this.profileData.listMedia(
      tenant.tenantId!,
      id,
      user.userId,
      parsed,
      true,
    );
  }

  @Get(':id/leave-applications')
  @RequireAddon(ADDON_SLUGS.LEAVE)
  @RequirePermissions(HR_PERMISSIONS.READ)
  leaveApplications(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrEmployeeLeaveApplicationsSchema.parse(query);
    return this.profileData.listLeaveApplications(
      tenant.tenantId!,
      id,
      user.userId,
      parsed,
      true,
    );
  }

  @Get(':id/leave-balances')
  @RequireAddon(ADDON_SLUGS.LEAVE)
  @RequirePermissions(HR_PERMISSIONS.READ)
  leaveBalances(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.profileData.listLeaveBalances(
      tenant.tenantId!,
      id,
      user.userId,
      true,
    );
  }

  @Get(':id/payslips')
  @RequireAddon(ADDON_SLUGS.PAYROLL)
  @RequirePermissions(HR_PERMISSIONS.READ)
  payslips(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrEmployeePayslipsSchema.parse(query);
    return this.profileData.listPayslips(
      tenant.tenantId!,
      id,
      user.userId,
      parsed,
      true,
    );
  }

  @Get(':id/payslips/:payslipId/pdf')
  @RequireAddon(ADDON_SLUGS.PAYROLL)
  @RequirePermissions(HR_PERMISSIONS.READ)
  payslipPdf(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('payslipId', ParseUUIDPipe) payslipId: string,
  ) {
    return this.profileData.getPayslipPdf(
      tenant.tenantId!,
      id,
      payslipId,
      user.userId,
      true,
    );
  }

  @Get(':id/audit-logs')
  @RequirePermissions(HR_PERMISSIONS.READ)
  auditLogs(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrEmployeeAuditLogsSchema.parse(query);
    return this.audit.listForEmployee(tenant.tenantId!, id, parsed);
  }

  @Get(':id/profile')
  @RequirePermissions(HR_PERMISSIONS.READ)
  profile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.employees.getProfile(tenant.tenantId!, id, user.userId);
  }

  @Get(':id')
  @RequirePermissions(HR_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.employees.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(HR_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createHrEmployeeSchema))
    body: ReturnType<typeof createHrEmployeeSchema.parse>,
  ) {
    return this.employees.create(tenant.tenantId!, body, user.userId);
  }

  @Patch(':id')
  @RequirePermissions(HR_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateHrEmployeeSchema))
    body: ReturnType<typeof updateHrEmployeeSchema.parse>,
  ) {
    return this.employees.update(tenant.tenantId!, id, body, user.userId);
  }

  @Post(':id/documents/:type')
  @RequirePermissions(HR_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('type') type: string,
    @UploadedFile() file: UploadedHrDocumentFile | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    const parsed = uploadHrEmployeeDocumentSchema.parse({ type });
    return this.documents.upload(tenant.tenantId!, id, parsed.type, file);
  }
}
