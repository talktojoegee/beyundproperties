import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS, PERMISSIONS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createLeasePaymentSchema,
  createLeaseSchema,
  createResidentSchema,
  enableResidentPortalSchema,
  maintenanceMessageSchema,
  maintenanceScheduleSchema,
  updateMaintenanceScheduleSchema,
  listLeasesSchema,
  paginationSchema,
  reviewLeaseRenewalRequestSchema,
  sendTenantReminderSchema,
  updateLeaseSchema,
  updateMaintenanceRequestSchema,
  updateResidentSchema,
  updateTenancySettingsSchema,
} from '@saas/validation';
import { LeaseService } from '../application/lease.service';
import { TenancyFeeTypeService } from '../application/tenancy-fee-type.service';
import { TenancyReminderService } from '../application/tenancy-reminder.service';
import { TenancySettingsService } from '../application/tenancy-settings.service';
import { TenantPortalService } from '../application/tenant-portal.service';

@Controller('residents')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TENANCY)
export class ResidentsController {
  constructor(
    private readonly leases: LeaseService,
    private readonly reminders: TenancyReminderService,
    private readonly portal: TenantPortalService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = paginationSchema.parse(query);
    return this.leases.listResidents(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createResidentSchema))
    body: ReturnType<typeof createResidentSchema.parse>,
  ) {
    return this.leases.createResident(tenant.tenantId!, body);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(@CurrentTenant() tenant: TenantContextData, @Param('id') id: string) {
    return this.leases.getResident(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(updateResidentSchema))
    body: ReturnType<typeof updateResidentSchema.parse>,
  ) {
    return this.leases.updateResident(tenant.tenantId!, id, body);
  }

  @Post(':id/photo')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadPhoto(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @UploadedFile()
    file:
      | { buffer: Buffer; mimetype: string; size: number; originalname: string }
      | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('No photo provided');
    }
    return this.leases.uploadResidentPhoto(tenant.tenantId!, id, file);
  }

  @Delete(':id/photo')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  removePhoto(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.removeResidentPhoto(tenant.tenantId!, id);
  }

  @Get(':id/documents')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.listResidentDocuments(tenant.tenantId!, id);
  }

  @Post(':id/documents')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @UploadedFile()
    file:
      | { buffer: Buffer; mimetype: string; size: number; originalname: string }
      | undefined,
    @Query('title') title?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No document provided');
    }
    return this.leases.uploadResidentDocument(
      tenant.tenantId!,
      id,
      file,
      title,
    );
  }

  @Delete(':id/documents/:documentId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  removeDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Param('documentId') documentId: string,
  ) {
    return this.leases.deleteResidentDocument(tenant.tenantId!, id, documentId);
  }

  @Get('maintenance/board')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  maintenanceBoard(
    @CurrentTenant() tenant: TenantContextData,
    @Query('search') search?: string,
  ) {
    return this.portal.maintenanceBoard(tenant.tenantId!, search);
  }

  @Get('maintenance/schedules')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  maintenanceSchedules(@CurrentTenant() tenant: TenantContextData) {
    return this.portal.listSchedules(tenant.tenantId!);
  }

  @Post('maintenance/schedules')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  createMaintenanceSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(maintenanceScheduleSchema))
    body: ReturnType<typeof maintenanceScheduleSchema.parse>,
  ) {
    return this.portal.createSchedule(tenant.tenantId!, body);
  }

  @Patch('maintenance/schedules/:scheduleId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  updateMaintenanceSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @Param('scheduleId') scheduleId: string,
    @Body(ZodBody(updateMaintenanceScheduleSchema))
    body: ReturnType<typeof updateMaintenanceScheduleSchema.parse>,
  ) {
    return this.portal.updateSchedule(tenant.tenantId!, scheduleId, body);
  }

  @Get(':id/maintenance')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listMaintenance(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.portal.listMaintenance(tenant.tenantId!, id);
  }

  @Patch(':id/maintenance/:requestId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  updateMaintenance(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Param('requestId') requestId: string,
    @Body(ZodBody(updateMaintenanceRequestSchema))
    body: ReturnType<typeof updateMaintenanceRequestSchema.parse>,
  ) {
    return this.portal.updateMaintenanceStatus(
      tenant.tenantId!,
      id,
      requestId,
      body,
    );
  }

  @Get(':id/maintenance/:requestId')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  maintenanceThread(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Param('requestId') requestId: string,
  ) {
    return this.portal.maintenanceThread(tenant.tenantId!, id, requestId);
  }

  @Post(':id/maintenance/:requestId/messages')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  addMaintenanceMessage(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Param('requestId') requestId: string,
    @Body(ZodBody(maintenanceMessageSchema))
    body: ReturnType<typeof maintenanceMessageSchema.parse>,
  ) {
    return this.portal.addMaintenanceMessage(
      tenant.tenantId!,
      id,
      requestId,
      'staff',
      body,
    );
  }

  @Post(':id/reminders')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  sendReminder(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(sendTenantReminderSchema))
    body: ReturnType<typeof sendTenantReminderSchema.parse>,
  ) {
    return this.reminders.sendResidentReminder(tenant.tenantId!, id, body);
  }

  @Get(':id/portal')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  portalStatus(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.portal.getPortalStatus(tenant.tenantId!, id);
  }

  @Post(':id/portal-invite')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  enablePortal(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(enableResidentPortalSchema))
    body: ReturnType<typeof enableResidentPortalSchema.parse>,
  ) {
    return this.portal.enablePortal(tenant.tenantId!, id, body);
  }

  @Post(':id/portal-disable')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  disablePortal(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.portal.disablePortal(tenant.tenantId!, id);
  }
}

@Controller('leases')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TENANCY)
export class LeasesController {
  constructor(private readonly leases: LeaseService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLeasesSchema.parse(query);
    return this.leases.listLeases(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLeaseSchema))
    body: ReturnType<typeof createLeaseSchema.parse>,
  ) {
    return this.leases.createLease(tenant.tenantId!, body);
  }

  @Get(':id/payments')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listPayments(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.listLeasePayments(tenant.tenantId!, id);
  }

  @Post(':id/payments')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  createPayment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(createLeasePaymentSchema))
    body: ReturnType<typeof createLeasePaymentSchema.parse>,
  ) {
    return this.leases.createLeasePayment(tenant.tenantId!, id, body);
  }

  @Get(':id/payments/:paymentId/receipt')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  paymentReceipt(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.leases.getLeasePaymentReceipt(tenant.tenantId!, id, paymentId);
  }

  @Get(':id/receipt')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  leaseReceipt(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.getLeaseReceipt(tenant.tenantId!, id);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(@CurrentTenant() tenant: TenantContextData, @Param('id') id: string) {
    return this.leases.getLease(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(updateLeaseSchema))
    body: ReturnType<typeof updateLeaseSchema.parse>,
  ) {
    return this.leases.updateLease(tenant.tenantId!, id, body);
  }

  @Post(':id/activate')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  activate(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.activateLease(tenant.tenantId!, id);
  }

  @Post(':id/cancel')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  cancel(@CurrentTenant() tenant: TenantContextData, @Param('id') id: string) {
    return this.leases.cancelDraftLease(tenant.tenantId!, id);
  }

  @Post(':id/terminate')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  terminate(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.terminateLease(tenant.tenantId!, id);
  }
}

@Controller('tenancy')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TENANCY)
export class TenancySettingsController {
  constructor(
    private readonly settings: TenancySettingsService,
    private readonly feeTypes: TenancyFeeTypeService,
    private readonly portal: TenantPortalService,
    private readonly leases: LeaseService,
  ) {}

  @Get('overview')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.leases.getOverview(tenant.tenantId!);
  }

  @Get('settings')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  get(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateTenancySettingsSchema))
    body: ReturnType<typeof updateTenancySettingsSchema.parse>,
  ) {
    return this.settings.updateSettings(tenant.tenantId!, body);
  }

  @Get('fee-types')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listFeeTypes(@CurrentTenant() tenant: TenantContextData) {
    return this.feeTypes.listFeeTypes(tenant.tenantId!);
  }

  @Get('renewal-requests')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listRenewalRequests(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.portal.listRenewalRequests(tenant.tenantId!, query.status);
  }

  @Post('renewal-requests/:id/approve')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  approveRenewal(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(reviewLeaseRenewalRequestSchema))
    body: ReturnType<typeof reviewLeaseRenewalRequestSchema.parse>,
  ) {
    return this.portal.approveRenewal(
      tenant.tenantId!,
      id,
      body.note || undefined,
    );
  }

  @Post('renewal-requests/:id/decline')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  declineRenewal(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(reviewLeaseRenewalRequestSchema))
    body: ReturnType<typeof reviewLeaseRenewalRequestSchema.parse>,
  ) {
    return this.portal.declineRenewal(
      tenant.tenantId!,
      id,
      body.note || undefined,
    );
  }
}
