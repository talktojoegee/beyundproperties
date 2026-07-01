import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { CurrentUser } from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createCrmInvoiceSchema,
  crmInvoiceOverviewSchema,
  crmInvoiceStatsSchema,
  listCrmInvoicesSchema,
  sendCrmInvoiceEmailSchema,
  updateCrmInvoiceSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmInvoiceService } from '../application/crm-invoice.service';

@Controller('crm/invoices')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmInvoicesController {
  constructor(private readonly invoices: CrmInvoiceService) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmInvoicesSchema.parse(query);
    return this.invoices.list(tenant.tenantId!, parsed);
  }

  @Get('stats')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  stats(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = crmInvoiceStatsSchema.parse(query);
    return this.invoices.getStats(tenant.tenantId!, parsed);
  }

  @Get('overview')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = crmInvoiceOverviewSchema.parse(query);
    return this.invoices.getOverview(tenant.tenantId!, parsed);
  }

  @Get('next-number')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  nextNumber(@CurrentTenant() tenant: TenantContextData) {
    return this.invoices.getNextNumber(tenant.tenantId!);
  }

  @Get('pdf/:id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  pdf(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invoices.getPdf(tenant.tenantId!, id);
  }

  @Get(':id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invoices.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCrmInvoiceSchema))
    body: ReturnType<typeof createCrmInvoiceSchema.parse>,
  ) {
    return this.invoices.create(tenant.tenantId!, body, user.membershipId);
  }

  @Post(':id/send')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  send(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(sendCrmInvoiceEmailSchema))
    body: ReturnType<typeof sendCrmInvoiceEmailSchema.parse>,
  ) {
    return this.invoices.sendByEmail(tenant.tenantId!, id, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmInvoiceSchema))
    body: ReturnType<typeof updateCrmInvoiceSchema.parse>,
  ) {
    return this.invoices.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invoices.remove(tenant.tenantId!, id);
  }
}
