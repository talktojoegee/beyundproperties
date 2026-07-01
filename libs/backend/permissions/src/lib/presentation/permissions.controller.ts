import { Controller, Get } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequireTenant } from '@saas/tenancy/decorators';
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
}
