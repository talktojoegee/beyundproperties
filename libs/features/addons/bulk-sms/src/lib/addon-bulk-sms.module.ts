import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { BulkSmsGatewayService } from './application/bulk-sms-gateway.service';
import { BulkSmsSchedulerService } from './application/bulk-sms-scheduler.service';
import { BulkSmsService } from './application/bulk-sms.service';
import { BulkSmsAddon, bulkSmsAddonProvider } from './bulk-sms.addon';
import { BulkSmsController } from './presentation/bulk-sms.controller';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [BulkSmsController],
  providers: [
    BulkSmsAddon,
    bulkSmsAddonProvider,
    BulkSmsService,
    BulkSmsGatewayService,
    BulkSmsSchedulerService,
  ],
  exports: [bulkSmsAddonProvider, BulkSmsService],
})
export class AddonBulkSmsModule {}
