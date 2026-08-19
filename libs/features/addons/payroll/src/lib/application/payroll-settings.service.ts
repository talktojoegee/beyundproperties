import { Injectable } from '@nestjs/common';
import {
  NIGERIA_DEFAULT_MINIMUM_WAGE_MONTHLY,
  NIGERIA_DEFAULT_NHF_RATE,
  NIGERIA_DEFAULT_NHIS_EMPLOYEE_RATE,
  NIGERIA_DEFAULT_PENSION_EMPLOYEE_RATE,
  NIGERIA_DEFAULT_PENSION_EMPLOYER_RATE,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { UpdatePayrollSettingsInput } from '@saas/validation';
import { PayrollConfigService } from './payroll-config.service';
import { PayrollGlAccountsService } from './payroll-gl-accounts.service';

export interface PayrollSettingsDto {
  taxRegime: string;
  taxMethod: string;
  payFrequency: string;
  pensionCalcBase: string;
  enablePension: boolean;
  enableNhf: boolean;
  enableNhis: boolean;
  minimumWageMonthly: number;
  pensionEmployeeRate: number;
  pensionEmployerRate: number;
  nhfRate: number;
  nhisEmployeeRate: number;
  glSalaryExpense: string | null;
  glSalaryPayable: string | null;
  glPayePayable: string | null;
  glPensionPayable: string | null;
  glNhfPayable: string | null;
  glNhisPayable: string | null;
}

@Injectable()
export class PayrollSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: PayrollConfigService,
    private readonly glAccounts: PayrollGlAccountsService,
  ) {}

  async ensureSettings(tenantId: string): Promise<PayrollSettingsDto> {
    await this.glAccounts.ensureDefaults(tenantId);
    const defaultGlLabels = await this.glAccounts.defaultSettingsLabels(tenantId);

    const existing = await this.prisma.payrollSettings.findUnique({
      where: { tenantId },
    });

    if (existing) {
      await this.config.seedDefaults(tenantId);

      const missingGl = Object.entries(defaultGlLabels).filter(
        ([key]) => !existing[key as keyof typeof defaultGlLabels],
      );
      if (missingGl.length > 0) {
        const updated = await this.prisma.payrollSettings.update({
          where: { tenantId },
          data: Object.fromEntries(missingGl),
        });
        return this.toDto(updated);
      }

      return this.toDto(existing);
    }

    const created = await this.prisma.payrollSettings.create({
      data: {
        tenantId,
        taxRegime: 'nta_2026',
        taxMethod: 'progressive',
        payFrequency: 'monthly',
        pensionCalcBase: 'basic_transport_housing',
        enablePension: true,
        enableNhf: true,
        enableNhis: false,
        minimumWageMonthly: NIGERIA_DEFAULT_MINIMUM_WAGE_MONTHLY,
        pensionEmployeeRate: NIGERIA_DEFAULT_PENSION_EMPLOYEE_RATE,
        pensionEmployerRate: NIGERIA_DEFAULT_PENSION_EMPLOYER_RATE,
        nhfRate: NIGERIA_DEFAULT_NHF_RATE,
        nhisEmployeeRate: NIGERIA_DEFAULT_NHIS_EMPLOYEE_RATE,
        ...defaultGlLabels,
      },
    });

    await this.config.seedDefaults(tenantId);
    return this.toDto(created);
  }

  async getSettings(tenantId: string) {
    return this.ensureSettings(tenantId);
  }

  async updateSettings(tenantId: string, input: UpdatePayrollSettingsInput) {
    await this.ensureSettings(tenantId);

    const updated = await this.prisma.payrollSettings.update({
      where: { tenantId },
      data: {
        ...(input.taxRegime !== undefined ? { taxRegime: input.taxRegime } : {}),
        ...(input.taxMethod !== undefined ? { taxMethod: input.taxMethod } : {}),
        ...(input.payFrequency !== undefined
          ? { payFrequency: input.payFrequency }
          : {}),
        ...(input.pensionCalcBase !== undefined
          ? { pensionCalcBase: input.pensionCalcBase }
          : {}),
        ...(input.enablePension !== undefined
          ? { enablePension: input.enablePension }
          : {}),
        ...(input.enableNhf !== undefined ? { enableNhf: input.enableNhf } : {}),
        ...(input.enableNhis !== undefined ? { enableNhis: input.enableNhis } : {}),
        ...(input.minimumWageMonthly !== undefined
          ? { minimumWageMonthly: input.minimumWageMonthly }
          : {}),
        ...(input.pensionEmployeeRate !== undefined
          ? { pensionEmployeeRate: input.pensionEmployeeRate }
          : {}),
        ...(input.pensionEmployerRate !== undefined
          ? { pensionEmployerRate: input.pensionEmployerRate }
          : {}),
        ...(input.nhfRate !== undefined ? { nhfRate: input.nhfRate } : {}),
        ...(input.nhisEmployeeRate !== undefined
          ? { nhisEmployeeRate: input.nhisEmployeeRate }
          : {}),
        ...(input.glSalaryExpense !== undefined
          ? { glSalaryExpense: input.glSalaryExpense }
          : {}),
        ...(input.glSalaryPayable !== undefined
          ? { glSalaryPayable: input.glSalaryPayable }
          : {}),
        ...(input.glPayePayable !== undefined
          ? { glPayePayable: input.glPayePayable }
          : {}),
        ...(input.glPensionPayable !== undefined
          ? { glPensionPayable: input.glPensionPayable }
          : {}),
        ...(input.glNhfPayable !== undefined
          ? { glNhfPayable: input.glNhfPayable }
          : {}),
        ...(input.glNhisPayable !== undefined
          ? { glNhisPayable: input.glNhisPayable }
          : {}),
      },
    });

    return this.toDto(updated);
  }

  private toDto(row: {
    taxRegime: string;
    taxMethod: string;
    payFrequency: string;
    pensionCalcBase: string;
    enablePension: boolean;
    enableNhf: boolean;
    enableNhis: boolean;
    minimumWageMonthly: { toString(): string };
    pensionEmployeeRate: { toString(): string };
    pensionEmployerRate: { toString(): string };
    nhfRate: { toString(): string };
    nhisEmployeeRate: { toString(): string };
    glSalaryExpense: string | null;
    glSalaryPayable: string | null;
    glPayePayable: string | null;
    glPensionPayable: string | null;
    glNhfPayable: string | null;
    glNhisPayable: string | null;
  }): PayrollSettingsDto {
    return {
      taxRegime: row.taxRegime,
      taxMethod: row.taxMethod,
      payFrequency: row.payFrequency,
      pensionCalcBase: row.pensionCalcBase,
      enablePension: row.enablePension,
      enableNhf: row.enableNhf,
      enableNhis: row.enableNhis,
      minimumWageMonthly: Number(row.minimumWageMonthly),
      pensionEmployeeRate: Number(row.pensionEmployeeRate),
      pensionEmployerRate: Number(row.pensionEmployerRate),
      nhfRate: Number(row.nhfRate),
      nhisEmployeeRate: Number(row.nhisEmployeeRate),
      glSalaryExpense: row.glSalaryExpense,
      glSalaryPayable: row.glSalaryPayable,
      glPayePayable: row.glPayePayable,
      glPensionPayable: row.glPensionPayable,
      glNhfPayable: row.glNhfPayable,
      glNhisPayable: row.glNhisPayable,
    };
  }
}
