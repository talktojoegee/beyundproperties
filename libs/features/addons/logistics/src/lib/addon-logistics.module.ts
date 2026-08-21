import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { AddonBulkSmsModule } from '@saas/addon-bulk-sms';
import { TenancyModule } from '@saas/tenancy';
import { LogisticsContactService } from './application/logistics-contact.service';
import { LogisticsFinanceService } from './application/logistics-finance.service';
import { LogisticsMapService } from './application/logistics-map.service';
import { LogisticsNotifyService } from './application/logistics-notify.service';
import { LogisticsOpsService } from './application/logistics-ops.service';
import { LogisticsRiderService } from './application/logistics-rider.service';
import { LogisticsService } from './application/logistics.service';
import { LogisticsStateMachine } from './domain/logistics-state-machine';
import { LogisticsAddon, logisticsAddonProvider } from './logistics.addon';
import { LogisticsController } from './presentation/logistics.controller';
import { LogisticsPublicController } from './presentation/logistics-public.controller';

@Module({
  imports: [AuthModule, TenancyModule, AddonBulkSmsModule],
  controllers: [LogisticsController, LogisticsPublicController],
  providers: [
    LogisticsAddon,
    logisticsAddonProvider,
    LogisticsService,
    LogisticsRiderService,
    LogisticsOpsService,
    LogisticsFinanceService,
    LogisticsMapService,
    LogisticsContactService,
    LogisticsNotifyService,
    LogisticsStateMachine,
  ],
  exports: [
    logisticsAddonProvider,
    LogisticsService,
    LogisticsRiderService,
    LogisticsOpsService,
    LogisticsFinanceService,
    LogisticsMapService,
    LogisticsContactService,
    LogisticsNotifyService,
  ],
})
export class AddonLogisticsModule {}
