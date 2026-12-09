import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { AddonBulkSmsModule } from '@saas/addon-bulk-sms';
import { GeoService } from './application/geo.service';
import { LeaseService } from './application/lease.service';
import { SmsCreditService } from './application/sms-credit.service';
import { TenancyFeeTypeService } from './application/tenancy-fee-type.service';
import { TenancyReminderService } from './application/tenancy-reminder.service';
import { TenancySettingsService } from './application/tenancy-settings.service';
import { TenantPortalService } from './application/tenant-portal.service';
import { GeoController } from './presentation/geo.controller';
import {
  LeasesController,
  ResidentsController,
  TenancySettingsController,
} from './presentation/leases.controller';
import { ResidentPortalGuard } from './presentation/resident-portal.guard';
import { TenantPortalController } from './presentation/tenant-portal.controller';

@Module({
  imports: [AuthModule, AddonBulkSmsModule],
  controllers: [
    ResidentsController,
    LeasesController,
    TenancySettingsController,
    GeoController,
    TenantPortalController,
  ],
  providers: [
    LeaseService,
    GeoService,
    TenancySettingsService,
    TenancyReminderService,
    TenancyFeeTypeService,
    SmsCreditService,
    TenantPortalService,
    ResidentPortalGuard,
  ],
  exports: [
    LeaseService,
    GeoService,
    TenancySettingsService,
    TenancyReminderService,
    TenancyFeeTypeService,
    SmsCreditService,
    TenantPortalService,
  ],
})
export class FeatureLeasesModule {}
