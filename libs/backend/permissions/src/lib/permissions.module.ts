import { Module } from '@nestjs/common';
import { RoleService } from './application/role.service';
import { AdminPermissionGuard } from './guards/admin-permission.guard';
import { PermissionGuard } from './guards/permission.guard';
import { PermissionsController } from './presentation/permissions.controller';
import { RolesController } from './presentation/roles.controller';

@Module({
  controllers: [RolesController, PermissionsController],
  providers: [RoleService, PermissionGuard, AdminPermissionGuard],
  exports: [RoleService, PermissionGuard, AdminPermissionGuard],
})
export class PermissionsModule {}
