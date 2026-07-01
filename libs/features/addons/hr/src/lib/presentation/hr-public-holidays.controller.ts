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
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  CreateHrPublicHolidayInput,
  UpdateHrPublicHolidayInput,
  createHrPublicHolidaySchema,
  listHrPublicHolidaysSchema,
  updateHrPublicHolidaySchema,
} from '@saas/validation';
import { HrPublicHolidayService } from '../application/hr-public-holiday.service';
import { HR_PERMISSIONS } from '../hr.addon';

@Controller('hr/public-holidays')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.HR)
export class HrPublicHolidaysController {
  constructor(private readonly holidays: HrPublicHolidayService) {}

  @Get()
  @RequirePermissions(HR_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrPublicHolidaysSchema.parse(query);
    return this.holidays.list(tenant.tenantId!, parsed);
  }

  @Post()
  @RequirePermissions(HR_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createHrPublicHolidaySchema))
    body: CreateHrPublicHolidayInput,
  ) {
    return this.holidays.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(HR_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateHrPublicHolidaySchema))
    body: UpdateHrPublicHolidayInput,
  ) {
    return this.holidays.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(HR_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.holidays.remove(tenant.tenantId!, id);
  }
}
