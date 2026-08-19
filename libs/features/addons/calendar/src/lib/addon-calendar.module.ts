import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { CalendarService } from './application/calendar.service';
import { CalendarReminderService } from './application/calendar-reminder.service';
import { CalendarAddon, calendarAddonProvider } from './calendar.addon';
import { CalendarController } from './presentation/calendar.controller';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [CalendarController],
  providers: [CalendarAddon, calendarAddonProvider, CalendarService, CalendarReminderService],
  exports: [calendarAddonProvider],
})
export class AddonCalendarModule {}
