import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { PermissionsModule } from '@saas/permissions';
import { TenancyModule } from '@saas/tenancy';
import { TimesheetDefaultsService } from './application/timesheet-defaults.service';
import { TimesheetService } from './application/timesheet.service';
import { TimesheetAddon, timesheetAddonProvider } from './timesheet.addon';
import { TimesheetController } from './presentation/timesheet.controller';

@Module({
  imports: [AuthModule, TenancyModule, PermissionsModule, NotificationsModule],
  controllers: [TimesheetController],
  providers: [
    TimesheetAddon,
    timesheetAddonProvider,
    TimesheetDefaultsService,
    TimesheetService,
  ],
  exports: [timesheetAddonProvider],
})
export class AddonTimesheetModule {}
