import { Controller, Get } from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { HR_PERMISSIONS } from '../hr.addon';
import { HrStatsService } from '../application/hr-stats.service';

@Controller('hr')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.HR)
export class HrController {
  constructor(private readonly stats: HrStatsService) {}

  @Get('overview')
  @RequirePermissions(HR_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.stats.getOverview(tenant.tenantId!);
  }
}
