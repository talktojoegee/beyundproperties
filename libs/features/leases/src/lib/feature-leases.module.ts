import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { AddonBulkSmsModule } from '@saas/addon-bulk-sms';
import { GeoService } from './application/geo.service';
import { LeaseService } from './application/lease.service';
import { SmsCreditService } from './application/sms-credit.service';
import { TenancyFeeTypeService } from './application/tenancy-fee-type.service';
import { TenancyReminderService } from './application/tenancy-reminder.service';
import { TenancySettingsService } from './application/tenancy-settings.service';
import { GeoController } from './presentation/geo.controller';
import {
  LeasesController,
  ResidentsController,
  TenancySettingsController,
} from './presentation/leases.controller';

@Module({
  imports: [AuthModule, AddonBulkSmsModule],
  controllers: [
    ResidentsController,
    LeasesController,
    TenancySettingsController,
    GeoController,
  ],
  providers: [
    LeaseService,
    GeoService,
    TenancySettingsService,
    TenancyReminderService,
    TenancyFeeTypeService,
    SmsCreditService,
  ],
  exports: [
    LeaseService,
    GeoService,
    TenancySettingsService,
    TenancyReminderService,
    TenancyFeeTypeService,
    SmsCreditService,
  ],
})
export class FeatureLeasesModule {}
