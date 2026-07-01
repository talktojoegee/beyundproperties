import { Controller, Get } from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { CRM_PERMISSIONS } from './crm.addon';
import { CrmStatsService } from './application/crm-stats.service';

@Controller('crm')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmController {
  constructor(private readonly stats: CrmStatsService) {}

  @Get('health')
  health() {
    return {
      addon: ADDON_SLUGS.CRM,
      status: 'ok',
    };
  }

  @Get('stats')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getStats(@CurrentTenant() tenant: TenantContextData) {
    return this.stats.getStats(tenant.tenantId!);
  }
}
