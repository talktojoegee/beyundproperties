import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { CurrentTenant } from '@saas/tenancy/current-tenant';
import { RequireTenant } from '@saas/tenancy/decorators';
import { TenantContextData } from '@saas/utils';
import {
  assignMemberRoleSchema,
  createRoleSchema,
  setRolePermissionsSchema,
  updateRoleSchema,
} from '@saas/validation';
import { RoleService } from '../application/role.service';
import { RequirePermissions } from '../decorators/permissions.decorator';

@Controller('roles')
@RequireTenant()
export class RolesController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ROLE_READ)
  list(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listRoles(tenant.tenantId!);
  }

  @Get('custom')
  @RequirePermissions(PERMISSIONS.ROLE_READ)
  listCustom(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listCustomRoles(tenant.tenantId!);
  }

  @Get('manageable')
  @RequirePermissions(PERMISSIONS.ROLE_READ)
  listManageable(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listManageableRoles(tenant.tenantId!);
  }

  @Get('assignable')
  @RequirePermissions(PERMISSIONS.USER_UPDATE)
  listAssignable(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listAssignableRoles(tenant.tenantId!);
  }

  @Get('memberships')
  @RequirePermissions(PERMISSIONS.USER_UPDATE)
  listMemberships(@CurrentTenant() tenant: TenantContextData) {
    return this.roleService.listMembershipsWithRoles(tenant.tenantId!);
  }

  @Post('memberships/:membershipId/assign')
  @RequirePermissions(PERMISSIONS.USER_UPDATE)
  async assignToMember(
    @CurrentTenant() tenant: TenantContextData,
    @Param('membershipId') membershipId: string,
    @Body(ZodBody(assignMemberRoleSchema))
    body: ReturnType<typeof assignMemberRoleSchema.parse>,
  ) {
    await this.roleService.assignRoleToMembership(
      tenant.tenantId!,
      membershipId,
      body.roleId,
    );
    return { message: 'Role assigned' };
  }

  @Delete('memberships/:membershipId/roles/:roleId')
  @RequirePermissions(PERMISSIONS.USER_UPDATE)
  async unassignFromMember(
    @CurrentTenant() tenant: TenantContextData,
    @Param('membershipId') membershipId: string,
    @Param('roleId') roleId: string,
  ) {
    await this.roleService.unassignRoleFromMembership(
      tenant.tenantId!,
      membershipId,
      roleId,
    );
    return { message: 'Role removed' };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ROLE_CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createRoleSchema))
    body: ReturnType<typeof createRoleSchema.parse>,
  ) {
    return this.roleService.createCustomRole(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.ROLE_UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(updateRoleSchema))
    body: ReturnType<typeof updateRoleSchema.parse>,
  ) {
    return this.roleService.updateCustomRole(tenant.tenantId!, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.ROLE_DELETE)
  async remove(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    await this.roleService.deleteCustomRole(tenant.tenantId!, id);
    return { message: 'Role deleted' };
  }

  @Put(':id/permissions')
  @RequirePermissions(PERMISSIONS.ROLE_UPDATE)
  setPermissions(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
    @Body(ZodBody(setRolePermissionsSchema))
    body: ReturnType<typeof setRolePermissionsSchema.parse>,
  ) {
    return this.roleService.setRolePermissions(tenant.tenantId!, id, body);
  }

  @Post(':id/reset')
  @RequirePermissions(PERMISSIONS.ROLE_UPDATE)
  resetToDefault(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') id: string,
  ) {
    return this.roleService.resetRoleToDefault(tenant.tenantId!, id);
  }
}
