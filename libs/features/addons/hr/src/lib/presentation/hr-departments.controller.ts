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
  createHrDepartmentSchema,
  listHrDepartmentsSchema,
  updateHrDepartmentSchema,
} from '@saas/validation';
import { HR_PERMISSIONS } from '../hr.addon';
import { HrDepartmentService } from '../application/hr-department.service';

@Controller('hr/departments')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.HR)
export class HrDepartmentsController {
  constructor(private readonly departments: HrDepartmentService) {}

  @Get()
  @RequirePermissions(HR_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listHrDepartmentsSchema.parse(query);
    return this.departments.list(tenant.tenantId!, parsed);
  }

  @Get('all')
  @RequirePermissions(HR_PERMISSIONS.READ)
  listAll(@CurrentTenant() tenant: TenantContextData) {
    return this.departments.listAll(tenant.tenantId!);
  }

  @Get(':id')
  @RequirePermissions(HR_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.departments.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(HR_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createHrDepartmentSchema))
    body: ReturnType<typeof createHrDepartmentSchema.parse>,
  ) {
    return this.departments.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(HR_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateHrDepartmentSchema))
    body: ReturnType<typeof updateHrDepartmentSchema.parse>,
  ) {
    return this.departments.update(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(HR_PERMISSIONS.DELETE)
  remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.departments.remove(tenant.tenantId!, id);
  }
}
