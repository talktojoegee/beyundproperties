import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { WorkspaceOverviewService } from './workspace-overview.service';

@Controller('workspace')
@RequireTenant()
export class WorkspaceOverviewController {
  constructor(private readonly overview: WorkspaceOverviewService) {}

  @Get('overview')
  getOverview(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.overview.getOverview(tenant.tenantId!, user.userId);
  }
}
