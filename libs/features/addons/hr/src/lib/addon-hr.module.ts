import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { HrDefaultsService } from './application/hr-defaults.service';
import { HrDepartmentService } from './application/hr-department.service';
import { HrEmployeeAuditService } from './application/hr-employee-audit.service';
import { HrEmployeeProfileDataService } from './application/hr-employee-profile-data.service';
import { HrEmployeeDocumentService } from './application/hr-employee-document.service';
import { HrEmployeeService } from './application/hr-employee.service';
import { HrPublicHolidayService } from './application/hr-public-holiday.service';
import { HrStatsService } from './application/hr-stats.service';
import { HrAddon, hrAddonProvider } from './hr.addon';
import { HrController } from './presentation/hr.controller';
import { HrDepartmentsController } from './presentation/hr-departments.controller';
import { HrEmployeesController } from './presentation/hr-employees.controller';
import { HrPublicHolidaysController } from './presentation/hr-public-holidays.controller';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [
    HrController,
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
  ],
  exports: [hrAddonProvider],
})
export class AddonHrModule {}
