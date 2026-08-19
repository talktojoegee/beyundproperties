import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { listPlatformBillingLedgerSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformBillingService } from '../services/platform-billing.service';

@Controller('platform/billing')
@SkipTenant()
export class PlatformBillingController {
  constructor(private readonly billing: PlatformBillingService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  overview() {
    return this.billing.overview();
  }

  @Get('ledger')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_TENANTS_READ)
  listLedger(@Query() query: Record<string, string>) {
    return this.billing.listLedger(listPlatformBillingLedgerSchema.parse(query));
  }
}
