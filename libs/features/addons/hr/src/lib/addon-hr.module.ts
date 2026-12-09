import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { PermissionsModule } from '@saas/permissions';
import { TenancyModule } from '@saas/tenancy';
import { HrAttendanceSettingsService } from './application/hr-attendance-settings.service';
import { HrAttendanceService } from './application/hr-attendance.service';
import { HrDefaultsService } from './application/hr-defaults.service';
import { HrDepartmentService } from './application/hr-department.service';
import { HrEmployeeAuditService } from './application/hr-employee-audit.service';
import { HrEmployeeProfileDataService } from './application/hr-employee-profile-data.service';
import { HrEmployeeDocumentService } from './application/hr-employee-document.service';
import { HrEmployeeService } from './application/hr-employee.service';
import { HrPublicHolidayService } from './application/hr-public-holiday.service';
import { HrStatsService } from './application/hr-stats.service';
import { HrAddon, hrAddonProvider } from './hr.addon';
import { HrAttendanceController } from './presentation/hr-attendance.controller';
import { HrController } from './presentation/hr.controller';
import { HrDepartmentsController } from './presentation/hr-departments.controller';
import { HrEmployeesController } from './presentation/hr-employees.controller';
import { HrPublicHolidaysController } from './presentation/hr-public-holidays.controller';

@Module({
  imports: [AuthModule, PermissionsModule, TenancyModule, NotificationsModule],
  controllers: [
    HrController,
    HrAttendanceController,
    HrDepartmentsController,
    HrEmployeesController,
    HrPublicHolidaysController,
  ],
  providers: [
    HrAddon,
    hrAddonProvider,
    HrDefaultsService,
    HrDepartmentService,
    HrEmployeeService,
    HrEmployeeAuditService,
    HrEmployeeProfileDataService,
    HrEmployeeDocumentService,
    HrPublicHolidayService,
    HrStatsService,
    HrAttendanceService,
    HrAttendanceSettingsService,
  ],
  exports: [
    hrAddonProvider,
    HrAttendanceService,
    HrAttendanceSettingsService,
    HrStatsService,
  ],
})
export class AddonHrModule {}
