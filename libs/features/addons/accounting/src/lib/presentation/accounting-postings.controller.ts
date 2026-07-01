import { Controller, Get, Query } from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { listAccountingPendingPostingsSchema } from '@saas/validation';
import { AccountingPostingsService } from '../application/accounting-postings.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/postings')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingPostingsController {
  constructor(private readonly postings: AccountingPostingsService) {}

  @Get('pending')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  listPending(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listAccountingPendingPostingsSchema.parse(query);
    return this.postings.listPending(tenant.tenantId!, parsed);
  }

  @Get('summary')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  summary(@CurrentTenant() tenant: TenantContextData) {
    return this.postings.getPendingSummary(tenant.tenantId!);
  }
}
