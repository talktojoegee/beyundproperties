import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createAccountingAccountSchema,
  updateAccountingAccountSchema,
} from '@saas/validation';
import { AccountingAccountsService } from '../application/accounting-accounts.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/accounts')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingAccountsController {
  constructor(private readonly accounts: AccountingAccountsService) {}

  @Get()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.accounts.list(tenant.tenantId!, includeInactive === 'true');
  }

  @Get(':id')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.accounts.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createAccountingAccountSchema))
    body: ReturnType<typeof createAccountingAccountSchema.parse>,
  ) {
    return this.accounts.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateAccountingAccountSchema))
    body: ReturnType<typeof updateAccountingAccountSchema.parse>,
  ) {
    return this.accounts.update(tenant.tenantId!, id, body);
  }
}
