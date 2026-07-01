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
import { PERMISSIONS } from '@saas/constants';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createLeaseSchema,
  createResidentSchema,
  listLeasesSchema,
  paginationSchema,
  updateLeaseSchema,
  updateResidentSchema,
} from '@saas/validation';
import { LeaseService } from '../application/lease.service';

@Controller('residents')
@RequireTenant()
export class ResidentsController {
  constructor(private readonly leases: LeaseService) {}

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
}

@Controller('leases')
@RequireTenant()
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

  @Post(':id/terminate')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  terminate(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.leases.terminateLease(tenant.tenantId!, id);
  }
}
