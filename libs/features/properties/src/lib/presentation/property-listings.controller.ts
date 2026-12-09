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
import { ADDON_SLUGS, PERMISSIONS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createPropertyListingSchema,
  listPropertyListingsSchema,
  renewPropertyListingSchema,
  submitPropertyListingInquirySchema,
  updatePropertyListingSchema,
} from '@saas/validation';
import { PropertyListingService } from '../application/property-listing.service';

@Controller('property-listings')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTY_LISTINGS)
export class PropertyListingsController {
  constructor(private readonly listings: PropertyListingService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listPropertyListingsSchema.parse(query);
    return this.listings.list(tenant.tenantId!, parsed);
  }

  @Get('stats')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  stats(@CurrentTenant() tenant: TenantContextData) {
    return this.listings.getStats(tenant.tenantId!);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyListingSchema))
    body: ReturnType<typeof createPropertyListingSchema.parse>,
  ) {
    return this.listings.create(tenant.tenantId!, body);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.getById(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyListingSchema))
    body: ReturnType<typeof updatePropertyListingSchema.parse>,
  ) {
    return this.listings.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.remove(tenant.tenantId!, id);
  }

  @Post(':id/publish')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  publish(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.publish(tenant.tenantId!, id);
  }

  @Post(':id/unpublish')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  unpublish(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.unpublish(tenant.tenantId!, id);
  }

  @Post(':id/mark-sold')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  markSold(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.markSold(tenant.tenantId!, id);
  }

  @Post(':id/mark-rented')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  markRented(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.markRented(tenant.tenantId!, id);
  }

  @Post(':id/archive')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  archive(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.archive(tenant.tenantId!, id);
  }

  @Post(':id/renew')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  renew(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(renewPropertyListingSchema))
    body: ReturnType<typeof renewPropertyListingSchema.parse>,
  ) {
    return this.listings.renew(tenant.tenantId!, id, body.expiresAt);
  }

  @Post(':id/view')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  recordView(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.recordView(tenant.tenantId!, id);
  }

  @Post(':id/inquiries')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  submitInquiry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(submitPropertyListingInquirySchema))
    body: ReturnType<typeof submitPropertyListingInquirySchema.parse>,
  ) {
    return this.listings.submitInquiry(tenant.tenantId!, id, body);
  }
}
