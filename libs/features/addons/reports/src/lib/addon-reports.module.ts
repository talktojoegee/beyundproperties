import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { PermissionsModule } from '@saas/permissions';
import { TenancyModule } from '@saas/tenancy';
import { ReportsDetailService } from './application/reports-detail.service';
import { ReportsService } from './application/reports.service';
import { ReportsController } from './presentation/reports.controller';
import { ReportsAddon, reportsAddonProvider } from './reports.addon';

@Module({
  imports: [AuthModule, TenancyModule, PermissionsModule],
  controllers: [ReportsController],
  providers: [
    ReportsAddon,
    reportsAddonProvider,
    ReportsService,
    ReportsDetailService,
  ],
  exports: [reportsAddonProvider],
})
export class AddonReportsModule {}
