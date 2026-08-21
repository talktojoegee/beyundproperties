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
import { CurrentUser } from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createAccountingJournalEntrySchema,
  listAccountingJournalEntriesSchema,
  updateAccountingJournalEntrySchema,
  voidAccountingJournalEntrySchema,
} from '@saas/validation';
import { AccountingJournalService } from '../application/accounting-journal.service';
import { ACCOUNTING_PERMISSIONS } from '../accounting.addon';

@Controller('accounting/journal')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.ACCOUNTING)
export class AccountingJournalController {
  constructor(private readonly journal: AccountingJournalService) {}

  @Get()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listAccountingJournalEntriesSchema.parse(query);
    return this.journal.list(tenant.tenantId!, parsed);
  }

  @Post('crm/invoices/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postInvoice(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postCrmInvoice(tenant.tenantId!, id);
  }

  @Post('crm/payments/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postPayment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postCrmPayment(tenant.tenantId!, id);
  }

  @Post('projects/expenses/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postProjectExpense(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postProjectExpense(tenant.tenantId!, id);
  }

  @Post('projects/incomes/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postProjectIncome(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postProjectIncome(tenant.tenantId!, id);
  }

  @Post('leases/payments/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postLeasePayment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postLeasePayment(tenant.tenantId!, id);
  }

  @Post('payroll/runs/:id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postPayrollRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postPayrollRun(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(ACCOUNTING_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createAccountingJournalEntrySchema))
    body: ReturnType<typeof createAccountingJournalEntrySchema.parse>,
  ) {
    return this.journal.createManual(tenant.tenantId!, user.membershipId, body);
  }

  @Get(':id')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.getById(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateAccountingJournalEntrySchema))
    body: ReturnType<typeof updateAccountingJournalEntrySchema.parse>,
  ) {
    return this.journal.updateManual(tenant.tenantId!, id, body);
  }

  @Post(':id/post')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.POST)
  postEntry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.journal.postEntry(tenant.tenantId!, id);
  }

  @Post(':id/void')
  @RequirePermissions(ACCOUNTING_PERMISSIONS.VOID)
  voidEntry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(voidAccountingJournalEntrySchema))
    body: ReturnType<typeof voidAccountingJournalEntrySchema.parse>,
  ) {
    return this.journal.voidEntry(tenant.tenantId!, id, body.reason);
  }
}
