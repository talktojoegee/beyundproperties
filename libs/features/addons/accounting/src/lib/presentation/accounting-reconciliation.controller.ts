import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
  createAccountingBankAccountSchema,
  createAccountingBankTransactionSchema,
  listBankTransactionsSchema,
  matchBankTransactionSchema,
} from '@saas/validation';
import { AccountingReconciliationService } from '../application/accounting-reconciliation.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/reconciliation')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingReconciliationController {
  constructor(
    private readonly reconciliation: AccountingReconciliationService,
  ) {}

  @Get('bank-accounts')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  listBankAccounts(@CurrentTenant() tenant: TenantContextData) {
    return this.reconciliation.listBankAccounts(tenant.tenantId!);
  }

  @Post('bank-accounts')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.CREATE)
  createBankAccount(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createAccountingBankAccountSchema))
    body: ReturnType<typeof createAccountingBankAccountSchema.parse>,
  ) {
    return this.reconciliation.createBankAccount(tenant.tenantId!, body);
  }

  @Get('bank-accounts/:id/summary')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  summary(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reconciliation.getSummary(tenant.tenantId!, id);
  }

  @Get('bank-accounts/:id/unreconciled-lines')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  unreconciledLines(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reconciliation.getUnreconciledLines(tenant.tenantId!, id);
  }

  @Get('transactions')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  listTransactions(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listBankTransactionsSchema.parse(query);
    return this.reconciliation.listTransactions(tenant.tenantId!, parsed);
  }

  @Post('transactions')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.CREATE)
  createTransaction(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createAccountingBankTransactionSchema))
    body: ReturnType<typeof createAccountingBankTransactionSchema.parse>,
  ) {
    return this.reconciliation.createTransaction(tenant.tenantId!, body);
  }

  @Post('transactions/:id/match')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.RECONCILE)
  match(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(matchBankTransactionSchema))
    body: ReturnType<typeof matchBankTransactionSchema.parse>,
  ) {
    return this.reconciliation.matchTransaction(
      tenant.tenantId!,
      id,
      body.journalEntryLineId,
    );
  }

  @Post('transactions/:id/unmatch')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.RECONCILE)
  unmatch(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reconciliation.unmatchTransaction(tenant.tenantId!, id);
  }
}
