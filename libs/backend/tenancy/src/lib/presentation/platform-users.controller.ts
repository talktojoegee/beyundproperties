import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  listPlatformAuthEventsSchema,
  listPlatformSessionsSchema,
  listPlatformUsersSchema,
} from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformUsersService } from '../services/platform-users.service';

@Controller('platform/users')
@SkipTenant()
export class PlatformUsersController {
  constructor(private readonly users: PlatformUsersService) {}

  @Get('overview')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  overview() {
    return this.users.overview();
  }

  @Get('sessions')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  listSessions(@Query() query: Record<string, string>) {
    return this.users.listSessions(listPlatformSessionsSchema.parse(query));
  }

  @Get('events')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  listEvents(@Query() query: Record<string, string>) {
    return this.users.listEvents(listPlatformAuthEventsSchema.parse(query));
  }

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  listUsers(@Query() query: Record<string, string>) {
    return this.users.listUsers(listPlatformUsersSchema.parse(query));
  }
}
