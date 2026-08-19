import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { listPlatformLogsSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformOpsService } from '../services/platform-ops.service';

@Controller('platform/ops')
@SkipTenant()
export class PlatformOpsController {
  constructor(private readonly ops: PlatformOpsService) {}

  @Get('dashboard')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  dashboard() {
    return this.ops.dashboard();
  }

  @Get('health')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  health() {
    return this.ops.health();
  }

  @Get('metrics')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  metrics() {
    return this.ops.metrics();
  }

  @Get('logs')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  listLogs(@Query() query: Record<string, string>) {
    return this.ops.listLogs(listPlatformLogsSchema.parse(query));
  }
}
