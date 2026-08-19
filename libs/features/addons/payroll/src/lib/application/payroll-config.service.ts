import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NIGERIA_PIT_BANDS_2026 } from '@saas/constants';
import { PrismaService } from '@saas/database';
import {
  CreatePayrollStatutoryDeductionInput,
  CreatePayrollTaxBandInput,
  CreatePayrollTaxReliefInput,
  UpdatePayrollStatutoryDeductionInput,
  UpdatePayrollTaxBandInput,
  UpdatePayrollTaxReliefInput,
} from '@saas/validation';

export interface PayrollTaxBandDto {
  id: string;
  minAnnual: number;
  maxAnnual: number | null;
  rate: number;
  sortOrder: number;
  description: string | null;
  isActive: boolean;
}

export interface PayrollTaxReliefDto {
  id: string;
  name: string;
  code: string;
  reliefType: string;
  value: number;
  annualCap: number | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface PayrollStatutoryDeductionDto {
  id: string;
  name: string;
  code: string;
  employeeRate: number;
  employerRate: number;
  calcBase: string;
  monthlyCap: number | null;
  description: string | null;
  isActive: boolean;
}

const DEFAULT_TAX_RELIEFS = [
  {
    name: 'Consolidated Relief Allowance — Fixed Portion',
    code: 'CRA_FIXED',
    reliefType: 'fixed',
    value: 200_000,
    description: 'Fixed ₦200,000 per annum (PITA S.33)',
    sortOrder: 0,
  },
  {
    name: 'Consolidated Relief Allowance — Gross Portion',
    code: 'CRA_GROSS',
    reliefType: 'percentage_gross',
    value: 0.2,
    description: '20% of annual gross income (PITA S.33)',
    sortOrder: 1,
  },
  {
    name: 'National Housing Fund (Employee Contribution)',
    code: 'NHF_RELIEF',
    reliefType: 'percentage_basic',
    value: 0.025,
    description: 'NHF contribution deductible before PAYE (NHFRS Act)',
    sortOrder: 2,
  },
  {
    name: 'Pension Contribution (Employee)',
    code: 'PENSION_RELIEF',
    reliefType: 'percentage_basic',
    value: 0.08,
    description: 'Employee pension contribution is tax-exempt (PRA 2014)',
    sortOrder: 3,
  },
] as const;

const DEFAULT_STATUTORY_DEDUCTIONS = [
  {
    name: 'Pension Contribution',
    code: 'PENSION',
    employeeRate: 0.08,
    employerRate: 0.1,
    calcBase: 'basic_transport_housing',
    description:
      'Contributory pension scheme (PRA 2014). Base = Basic + Housing + Transport.',
  },
  {
    name: 'National Housing Fund (NHF)',
    code: 'NHF',
    employeeRate: 0.025,
    employerRate: 0,
    calcBase: 'basic',
    description:
      'NHF deduction on basic salary (NHFRS Act). Applies to formal sector.',
  },
  {
    name: 'National Health Insurance Scheme (NHIS)',
    code: 'NHIS',
    employeeRate: 0.0175,
    employerRate: 0.0175,
    calcBase: 'basic',
    description:
      'NHIS contribution. Disabled by default — enable in payroll settings.',
  },
] as const;

@Injectable()
export class PayrollConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async seedDefaults(tenantId: string) {
    await Promise.all([
      this.seedTaxBands(tenantId),
      this.seedTaxReliefs(tenantId),
      this.seedStatutoryDeductions(tenantId),
    ]);
  }

  private async seedTaxBands(tenantId: string) {
    const count = await this.prisma.payrollTaxBand.count({ where: { tenantId } });
    if (count > 0) {
      return;
    }

    let previousLimit = 0;
    const bands = NIGERIA_PIT_BANDS_2026.map((band, index) => {
      const minAnnual = previousLimit;
      const maxAnnual =
        band.upperLimit === Number.POSITIVE_INFINITY
          ? null
          : band.upperLimit;
      previousLimit = band.upperLimit;
      const rate = band.rate;
      const descriptions = [
        'Tax-free band (first ₦800,000)',
        'Next band @ 15%',
        'Next band @ 18%',
        'Next band @ 21%',
        'Next band @ 23%',
        'Above previous band @ 25%',
      ];

      return {
        tenantId,
        minAnnual,
        maxAnnual,
        rate,
        sortOrder: index,
        description: descriptions[index] ?? null,
        isActive: true,
      };
    });

    await this.prisma.payrollTaxBand.createMany({ data: bands });
  }

  private async seedTaxReliefs(tenantId: string) {
    const count = await this.prisma.payrollTaxRelief.count({ where: { tenantId } });
    if (count > 0) {
      return;
    }

    await this.prisma.payrollTaxRelief.createMany({
      data: DEFAULT_TAX_RELIEFS.map((item) => ({
        tenantId,
        ...item,
        isActive: true,
      })),
    });
  }

  private async seedStatutoryDeductions(tenantId: string) {
    const count = await this.prisma.payrollStatutoryDeduction.count({
      where: { tenantId },
    });
    if (count > 0) {
      return;
    }

    await this.prisma.payrollStatutoryDeduction.createMany({
      data: DEFAULT_STATUTORY_DEDUCTIONS.map((item) => ({
        tenantId,
        ...item,
        isActive: true,
      })),
    });
  }

  async listTaxBands(tenantId: string): Promise<PayrollTaxBandDto[]> {
    await this.seedTaxBands(tenantId);
    const rows = await this.prisma.payrollTaxBand.findMany({
      where: { tenantId },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => this.taxBandToDto(row));
  }

  async getActiveTaxBands(tenantId: string) {
    await this.seedTaxBands(tenantId);
    const rows = await this.prisma.payrollTaxBand.findMany({
      where: { tenantId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => ({
      upperLimit: row.maxAnnual ? Number(row.maxAnnual) : Number.POSITIVE_INFINITY,
      rate: Number(row.rate),
    }));
  }

  async createTaxBand(tenantId: string, input: CreatePayrollTaxBandInput) {
    const created = await this.prisma.payrollTaxBand.create({
      data: {
        tenantId,
        minAnnual: input.minAnnual,
        maxAnnual: input.maxAnnual ?? null,
        rate: input.rate,
        sortOrder: input.sortOrder ?? 0,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
      },
    });
    return this.taxBandToDto(created);
  }

  async updateTaxBand(
    tenantId: string,
    id: string,
    input: UpdatePayrollTaxBandInput,
  ) {
    await this.requireTaxBand(tenantId, id);
    const updated = await this.prisma.payrollTaxBand.update({
      where: { id },
      data: {
        ...(input.minAnnual !== undefined ? { minAnnual: input.minAnnual } : {}),
        ...(input.maxAnnual !== undefined
          ? { maxAnnual: input.maxAnnual }
          : {}),
        ...(input.rate !== undefined ? { rate: input.rate } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return this.taxBandToDto(updated);
  }

  async deleteTaxBand(tenantId: string, id: string) {
    await this.requireTaxBand(tenantId, id);
    await this.prisma.payrollTaxBand.delete({ where: { id } });
    return { success: true };
  }

  async listTaxReliefs(tenantId: string): Promise<PayrollTaxReliefDto[]> {
    await this.seedTaxReliefs(tenantId);
    const rows = await this.prisma.payrollTaxRelief.findMany({
      where: { tenantId },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => this.taxReliefToDto(row));
  }

  async createTaxRelief(tenantId: string, input: CreatePayrollTaxReliefInput) {
    const created = await this.prisma.payrollTaxRelief.create({
      data: {
        tenantId,
        name: input.name,
        code: input.code.toUpperCase(),
        reliefType: input.reliefType,
        value: input.value,
        annualCap: input.annualCap ?? null,
        description: input.description ?? null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
    });
    return this.taxReliefToDto(created);
  }

  async updateTaxRelief(
    tenantId: string,
    id: string,
    input: UpdatePayrollTaxReliefInput,
  ) {
    await this.requireTaxRelief(tenantId, id);
    const updated = await this.prisma.payrollTaxRelief.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
        ...(input.reliefType !== undefined ? { reliefType: input.reliefType } : {}),
        ...(input.value !== undefined ? { value: input.value } : {}),
        ...(input.annualCap !== undefined ? { annualCap: input.annualCap } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return this.taxReliefToDto(updated);
  }

  async deleteTaxRelief(tenantId: string, id: string) {
    await this.requireTaxRelief(tenantId, id);
    await this.prisma.payrollTaxRelief.delete({ where: { id } });
    return { success: true };
  }

  async listStatutoryDeductions(
    tenantId: string,
  ): Promise<PayrollStatutoryDeductionDto[]> {
    await this.seedStatutoryDeductions(tenantId);
    const rows = await this.prisma.payrollStatutoryDeduction.findMany({
      where: { tenantId },
      orderBy: { code: 'asc' },
    });
    return rows.map((row) => this.statutoryDeductionToDto(row));
  }

  async createStatutoryDeduction(
    tenantId: string,
    input: CreatePayrollStatutoryDeductionInput,
  ) {
    const created = await this.prisma.payrollStatutoryDeduction.create({
      data: {
        tenantId,
        name: input.name,
        code: input.code.toUpperCase(),
        employeeRate: input.employeeRate,
        employerRate: input.employerRate ?? 0,
        calcBase: input.calcBase,
        monthlyCap: input.monthlyCap ?? null,
        description: input.description ?? null,
        isActive: input.isActive ?? true,
      },
    });
    return this.statutoryDeductionToDto(created);
  }

  async updateStatutoryDeduction(
    tenantId: string,
    id: string,
    input: UpdatePayrollStatutoryDeductionInput,
  ) {
    await this.requireStatutoryDeduction(tenantId, id);
    const updated = await this.prisma.payrollStatutoryDeduction.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
        ...(input.employeeRate !== undefined
          ? { employeeRate: input.employeeRate }
          : {}),
        ...(input.employerRate !== undefined
          ? { employerRate: input.employerRate }
          : {}),
        ...(input.calcBase !== undefined ? { calcBase: input.calcBase } : {}),
        ...(input.monthlyCap !== undefined ? { monthlyCap: input.monthlyCap } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return this.statutoryDeductionToDto(updated);
  }

  async deleteStatutoryDeduction(tenantId: string, id: string) {
    await this.requireStatutoryDeduction(tenantId, id);
    await this.prisma.payrollStatutoryDeduction.delete({ where: { id } });
    return { success: true };
  }

  private async requireTaxBand(tenantId: string, id: string) {
    const row = await this.prisma.payrollTaxBand.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Tax band not found');
    }
    return row;
  }

  private async requireTaxRelief(tenantId: string, id: string) {
    const row = await this.prisma.payrollTaxRelief.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Tax relief not found');
    }
    return row;
  }

  private async requireStatutoryDeduction(tenantId: string, id: string) {
    const row = await this.prisma.payrollStatutoryDeduction.findFirst({
      where: { id, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Statutory deduction not found');
    }
    return row;
  }

  private taxBandToDto(row: {
    id: string;
    minAnnual: { toString(): string };
    maxAnnual: { toString(): string } | null;
    rate: { toString(): string };
    sortOrder: number;
    description: string | null;
    isActive: boolean;
  }): PayrollTaxBandDto {
    return {
      id: row.id,
      minAnnual: Number(row.minAnnual),
      maxAnnual: row.maxAnnual ? Number(row.maxAnnual) : null,
      rate: Number(row.rate),
      sortOrder: row.sortOrder,
      description: row.description,
      isActive: row.isActive,
    };
  }

  private taxReliefToDto(row: {
    id: string;
    name: string;
    code: string;
    reliefType: string;
    value: { toString(): string };
    annualCap: { toString(): string } | null;
    description: string | null;
    sortOrder: number;
    isActive: boolean;
  }): PayrollTaxReliefDto {
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      reliefType: row.reliefType,
      value: Number(row.value),
      annualCap: row.annualCap ? Number(row.annualCap) : null,
      description: row.description,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    };
  }

  private statutoryDeductionToDto(row: {
    id: string;
    name: string;
    code: string;
    employeeRate: { toString(): string };
    employerRate: { toString(): string };
    calcBase: string;
    monthlyCap: { toString(): string } | null;
    description: string | null;
    isActive: boolean;
  }): PayrollStatutoryDeductionDto {
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      employeeRate: Number(row.employeeRate),
      employerRate: Number(row.employerRate),
      calcBase: row.calcBase,
      monthlyCap: row.monthlyCap ? Number(row.monthlyCap) : null,
      description: row.description,
      isActive: row.isActive,
    };
  }
}
