import { Module } from '@nestjs/common';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { CrmActivityService } from './application/crm-activity.service';
import { CrmContactDocumentService } from './application/crm-contact-document.service';
import { CrmContactService } from './application/crm-contact.service';
import { CrmDefaultsService } from './application/crm-defaults.service';
import { CrmInventoryService } from './application/crm-inventory.service';
import { CrmInvoiceService } from './application/crm-invoice.service';
import { CrmLeadService } from './application/crm-lead.service';
import { CrmLocationService } from './application/crm-location.service';
import { CrmPaymentService } from './application/crm-payment.service';
import { CrmPaystackService } from './application/crm-paystack.service';
import { CrmPipelineStageService } from './application/crm-pipeline-stage.service';
import { CrmProductImageService } from './application/crm-product-image.service';
import { CrmStatsService } from './application/crm-stats.service';
import { CrmController } from './crm.controller';
import { CrmAddon, crmAddonProvider } from './crm.addon';
import { CrmActivitiesController } from './presentation/crm-activities.controller';
import { CrmContactKycController } from './presentation/crm-contact-kyc.controller';
import { CrmContactsController } from './presentation/crm-contacts.controller';
import { CrmInventoryController } from './presentation/crm-inventory.controller';
import { CrmInvoicesController } from './presentation/crm-invoices.controller';
import { CrmLeadsController } from './presentation/crm-leads.controller';
import { CrmLocationsController } from './presentation/crm-locations.controller';
import { CrmPaymentsController } from './presentation/crm-payments.controller';
import { CrmPipelineStagesController } from './presentation/crm-pipeline-stages.controller';
import { CrmPublicInvoicesController } from './presentation/crm-public-invoices.controller';

@Module({
  imports: [AuthModule, TenancyModule, AddonAccountingModule],
  controllers: [
    CrmController,
    CrmPipelineStagesController,
    CrmContactsController,
    CrmContactKycController,
    CrmLeadsController,
    CrmActivitiesController,
    CrmInvoicesController,
    CrmInventoryController,
    CrmLocationsController,
    CrmPaymentsController,
    CrmPublicInvoicesController,
  ],
  providers: [
    CrmAddon,
    crmAddonProvider,
    CrmDefaultsService,
    CrmPipelineStageService,
    CrmContactService,
    CrmContactDocumentService,
    CrmLeadService,
    CrmActivityService,
    CrmStatsService,
    CrmInvoiceService,
    CrmInventoryService,
    CrmLocationService,
    CrmProductImageService,
    CrmPaymentService,
    CrmPaystackService,
  ],
  exports: [crmAddonProvider, CrmPipelineStageService],
})
export class AddonCrmModule {}
