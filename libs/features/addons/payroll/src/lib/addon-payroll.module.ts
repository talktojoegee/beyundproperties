import { Module } from '@nestjs/common';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { PayrollConfigService } from './application/payroll-config.service';
import { PayrollGlAccountsService } from './application/payroll-gl-accounts.service';
import { PayrollSettingsService } from './application/payroll-settings.service';
import { PayrollService } from './application/payroll.service';
import { SalaryStructureService } from './application/salary-structure.service';
import { PayrollAddon, payrollAddonProvider } from './payroll.addon';
import { PayrollController } from './presentation/payroll.controller';

@Module({
  imports: [AuthModule, TenancyModule, AddonAccountingModule],
  controllers: [PayrollController],
  providers: [
    PayrollAddon,
    payrollAddonProvider,
    PayrollConfigService,
    PayrollGlAccountsService,
    PayrollSettingsService,
    PayrollService,
    SalaryStructureService,
  ],
  exports: [payrollAddonProvider, PayrollService],
})
export class AddonPayrollModule {}
