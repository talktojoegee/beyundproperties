import { Controller, Get } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { CurrentTenant } from '@saas/tenancy/current-tenant';
import { RequireTenant } from '@saas/tenancy/decorators';
import { TenantContextData } from '@saas/utils';
import { RoleService } from '../application/role.service';
import { RequirePermissions } from '../decorators/permissions.decorator';

@Controller('permissions')
@RequireTenant()
export class PermissionsController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PERMISSION_READ)
  listCatalog() {
    return this.roleService.listPermissionCatalog();
  }

  @Get('assignable')
  @RequirePermissions(PERMISSIONS.ROLE_READ)
  listAssignable(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listAssignablePermissionCatalog(tenant.tenantId!);
  }
}
