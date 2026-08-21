import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
  listLeasesSchema,
  paginationSchema,
  sendTenantReminderSchema,
  updateLeaseSchema,
  updateResidentSchema,
  updateTenancySettingsSchema,
} from '@saas/validation';
import { LeaseService } from '../application/lease.service';
import { TenancyFeeTypeService } from '../application/tenancy-fee-type.service';
import { TenancyReminderService } from '../application/tenancy-reminder.service';
import { TenancySettingsService } from '../application/tenancy-settings.service';

@Controller('residents')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.TENANCY)
export class ResidentsController {
  constructor(
    private readonly leases: LeaseService,
    private readonly reminders: TenancyReminderService,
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
  ) {}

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
}
