import { Module } from '@nestjs/common';
import { AccountingAccountsService } from './application/accounting-accounts.service';
import { AccountingDefaultsService } from './application/accounting-defaults.service';
import { AccountingJournalLookupService } from './application/accounting-journal-lookup.service';
import { AccountingJournalService } from './application/accounting-journal.service';
import { AccountingReconciliationService } from './application/accounting-reconciliation.service';
import { AccountingPostingsService } from './application/accounting-postings.service';
import { AccountingReportsService } from './application/accounting-reports.service';
import { AccountingSettingsService } from './application/accounting-settings.service';
import { AccountingAddon, accountingAddonProvider } from './accounting.addon';
import { AccountingAccountsController } from './presentation/accounting-accounts.controller';
import { AccountingJournalController } from './presentation/accounting-journal.controller';
import { AccountingPostingsController } from './presentation/accounting-postings.controller';
import { AccountingReconciliationController } from './presentation/accounting-reconciliation.controller';
import { AccountingReportsController } from './presentation/accounting-reports.controller';
import { AccountingSettingsController } from './presentation/accounting-settings.controller';

@Module({
  controllers: [
    AccountingAccountsController,
    AccountingJournalController,
    AccountingReportsController,
    AccountingReconciliationController,
    AccountingSettingsController,
    AccountingPostingsController,
  ],
  providers: [
    AccountingAddon,
    accountingAddonProvider,
    AccountingDefaultsService,
    AccountingAccountsService,
    AccountingJournalService,
    AccountingJournalLookupService,
    AccountingReportsService,
    AccountingReconciliationService,
    AccountingSettingsService,
    AccountingPostingsService,
  ],
  exports: [
    accountingAddonProvider,
    AccountingJournalLookupService,
    AccountingJournalService,
    AccountingReportsService,
    AccountingPostingsService,
  ],
})
export class AddonAccountingModule {}
