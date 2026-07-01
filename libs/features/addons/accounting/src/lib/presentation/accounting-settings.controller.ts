import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { updateAccountingSettingsSchema } from '@saas/validation';
import { AccountingSettingsService } from '../application/accounting-settings.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/settings')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingSettingsController {
  constructor(private readonly settings: AccountingSettingsService) {}

  @Get()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  get(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.getSettings(tenant.tenantId!);
  }

  @Patch()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateAccountingSettingsSchema))
    body: ReturnType<typeof updateAccountingSettingsSchema.parse>,
  ) {
    return this.settings.updateSettings(tenant.tenantId!, body);
  }
}
