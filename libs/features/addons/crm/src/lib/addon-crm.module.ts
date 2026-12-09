import { Module } from '@nestjs/common';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AddonBulkSmsModule } from '@saas/addon-bulk-sms';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { CrmActivityService } from './application/crm-activity.service';
import { CrmContactDocumentService } from './application/crm-contact-document.service';
import { CrmContactService } from './application/crm-contact.service';
import { CrmInvoiceService } from './application/crm-invoice.service';
import { CrmLeadService } from './application/crm-lead.service';
import { CrmMessageService } from './application/crm-message.service';
import { CrmPaymentService } from './application/crm-payment.service';
import { CrmPaystackService } from './application/crm-paystack.service';
import { CrmPipelineStageService } from './application/crm-pipeline-stage.service';
import { CrmStatsService } from './application/crm-stats.service';
import { CrmController } from './crm.controller';
import { CrmAddon, crmAddonProvider } from './crm.addon';
import { CrmActivitiesController } from './presentation/crm-activities.controller';
import { CrmContactKycController } from './presentation/crm-contact-kyc.controller';
import { CrmContactsController } from './presentation/crm-contacts.controller';
import { CrmInvoicesController } from './presentation/crm-invoices.controller';
import { CrmLeadsController } from './presentation/crm-leads.controller';
import { CrmMessagesController } from './presentation/crm-messages.controller';
import { CrmPaymentsController } from './presentation/crm-payments.controller';
import { CrmPipelineStagesController } from './presentation/crm-pipeline-stages.controller';
import { CrmPublicInvoicesController } from './presentation/crm-public-invoices.controller';

@Module({
  imports: [
    AuthModule,
    TenancyModule,
    AddonAccountingModule,
    AddonBulkSmsModule,
  ],
  controllers: [
    CrmController,
    CrmPipelineStagesController,
    CrmContactsController,
    CrmContactKycController,
    CrmLeadsController,
    CrmActivitiesController,
    CrmMessagesController,
    CrmInvoicesController,
    CrmPaymentsController,
    CrmPublicInvoicesController,
  ],
  providers: [
    CrmAddon,
    crmAddonProvider,
    CrmPipelineStageService,
    CrmContactService,
    CrmContactDocumentService,
    CrmLeadService,
    CrmActivityService,
    CrmMessageService,
    CrmStatsService,
    CrmInvoiceService,
    CrmPaymentService,
    CrmPaystackService,
  ],
  exports: [
    crmAddonProvider,
    CrmPipelineStageService,
    CrmStatsService,
    CrmInvoiceService,
  ],
})
export class AddonCrmModule {}
