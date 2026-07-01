import { Controller, Get, Query } from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { accountingReportDateRangeSchema } from '@saas/validation';
import { AccountingReportsService } from '../application/accounting-reports.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/reports')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingReportsController {
  constructor(private readonly reports: AccountingReportsService) {}

  @Get('overview')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.reports.getOverview(tenant.tenantId!);
  }

  @Get('trial-balance')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  trialBalance(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = accountingReportDateRangeSchema.parse(query);
    return this.reports.getTrialBalance(tenant.tenantId!, parsed.asOf);
  }

  @Get('general-ledger')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  generalLedger(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = accountingReportDateRangeSchema.parse(query);
    return this.reports.getGeneralLedger(tenant.tenantId!, parsed);
  }

  @Get('profit-loss')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  profitAndLoss(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = accountingReportDateRangeSchema.parse(query);
    return this.reports.getProfitAndLoss(tenant.tenantId!, parsed);
  }

  @Get('balance-sheet')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  balanceSheet(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = accountingReportDateRangeSchema.parse(query);
    return this.reports.getBalanceSheet(tenant.tenantId!, parsed.asOf);
  }
}
