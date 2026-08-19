import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountingJournalLookupService } from '@saas/addon-accounting';
import { PrismaService, Prisma } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { CreatePayrollRunInput, SimulatePayeInput } from '@saas/validation';
import { calculateNigeriaPaye } from './nigeria-paye.calculator';
import { PayrollConfigService } from './payroll-config.service';
import {
  PayrollSettingsDto,
  PayrollSettingsService,
} from './payroll-settings.service';
import { SalaryStructureService } from './salary-structure.service';

type EmployeePayrollRow = {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
  baseSalary: { toString(): string } | null;
  housingAllowance: { toString(): string } | null;
  transportAllowance: { toString(): string } | null;
  annualRentPaid: { toString(): string } | null;
  nhfEnabled: boolean;
  nhisEnabled: boolean;
  taxStatus: string | null;
  salaryCurrency: string | null;
  department: { name: string } | null;
};

@Injectable()
export class PayrollService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PayrollSettingsService,
    private readonly config: PayrollConfigService,
    private readonly salaryStructures: SalaryStructureService,
    private readonly journalLookup: AccountingJournalLookupService,
  ) {}

  async getOverview(tenantId: string) {
    const [settings, activeEmployees, latestRun, paidThisMonth, pendingRuns] =
      await Promise.all([
        this.settings.ensureSettings(tenantId),
        this.prisma.hrEmployee.count({
          where: { tenantId, deletedAt: null, status: 'active' },
        }),
        this.prisma.payrollRun.findFirst({
          where: { tenantId, status: { in: ['paid', 'approved', 'processed'] } },
          orderBy: { payDate: 'desc' },
        }),
        this.prisma.hrPayslip.aggregate({
          where: {
            tenantId,
            status: 'paid',
            payDate: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
            },
          },
          _sum: { netAmount: true, grossAmount: true, payeAmount: true },
          _count: true,
        }),
        this.prisma.payrollRun.count({
          where: { tenantId, status: { in: ['draft', 'processed'] } },
        }),
      ]);

    return {
      taxRegime: settings.taxRegime,
      activeEmployees,
      pendingRuns,
      latestRun: latestRun ? this.runToDto(latestRun) : null,
      paidThisMonth: {
        count: paidThisMonth._count,
        gross: Number(paidThisMonth._sum.grossAmount ?? 0),
        net: Number(paidThisMonth._sum.netAmount ?? 0),
        paye: Number(paidThisMonth._sum.payeAmount ?? 0),
      },
    };
  }

  async listRuns(
    tenantId: string,
    query: { page: number; limit: number; status?: string },
  ): Promise<PaginatedResult<ReturnType<typeof this.runToDto>>> {
    const where = {
      tenantId,
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.payrollRun.count({ where }),
      this.prisma.payrollRun.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { payDate: 'desc' },
      }),
    ]);

    return {
      data: await this.enrichRuns(tenantId, rows.map((row) => this.runToDto(row))),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getRun(tenantId: string, id: string) {
    const run = await this.requireRun(tenantId, id);
    const payslips = await this.prisma.hrPayslip.findMany({
      where: { tenantId, payrollRunId: id },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ employee: { lastName: 'asc' } }, { employee: { firstName: 'asc' } }],
    });

    return {
      ...(await this.enrichRuns(tenantId, [this.runToDto(run)]))[0],
      payslips: payslips.map((row) => this.payslipToDto(row)),
    };
  }

  async createRun(
    tenantId: string,
    input: CreatePayrollRunInput,
    userId?: string | null,
  ) {
    const run = await this.prisma.payrollRun.create({
      data: {
        tenantId,
        periodStart: new Date(input.periodStart),
        periodEnd: new Date(input.periodEnd),
        payDate: new Date(input.payDate),
        label: input.label?.trim() || null,
        description: input.description?.trim() || null,
        notes: input.notes?.trim() || null,
        createdByUserId: userId ?? null,
      },
    });

    return this.runToDto(run);
  }

  async processRun(tenantId: string, id: string) {
    const run = await this.requireRun(tenantId, id);
    if (!['draft', 'processed'].includes(run.status)) {
      throw new BadRequestException('Only draft or processed runs can be recalculated');
    }

    const settings = await this.settings.ensureSettings(tenantId);
    const taxBands = await this.config.getActiveTaxBands(tenantId);
    const employees = await this.listPayrollEmployees(tenantId);

    await this.prisma.hrPayslip.deleteMany({
      where: { tenantId, payrollRunId: id },
    });

    let totalGross = 0;
    let totalNet = 0;
    let totalPaye = 0;
    let employeeCount = 0;

    for (const employee of employees) {
      const computed = await this.computeEmployeePay(
        tenantId,
        employee,
        settings,
        taxBands,
        run.periodEnd,
      );
      if (!computed) {
        continue;
      }

      employeeCount += 1;
      totalGross += computed.monthlyGross;
      totalNet += computed.monthlyNetPay;
      totalPaye += computed.monthlyPaye;

      await this.prisma.hrPayslip.create({
        data: {
          tenantId,
          employeeId: employee.id,
          payrollRunId: id,
          periodStart: run.periodStart,
          periodEnd: run.periodEnd,
          payDate: run.payDate,
          grossAmount: computed.monthlyGross,
          netAmount: computed.monthlyNetPay,
          payeAmount: computed.monthlyPaye,
          pensionEmployee: computed.pensionEmployee,
          pensionEmployer: computed.pensionEmployer,
          nhfAmount: computed.nhf,
          nhisAmount: computed.nhis,
          rentRelief: computed.annualRentRelief / 12,
          taxableIncome: computed.annualTaxableIncome / 12,
          breakdown: computed as unknown as Prisma.InputJsonValue,
          currency: employee.salaryCurrency ?? 'NGN',
          status: 'draft',
          reference: `PR-${run.id.slice(0, 8).toUpperCase()}`,
        },
      });
    }

    const updated = await this.prisma.payrollRun.update({
      where: { id },
      data: {
        status: 'processed',
        employeeCount,
        totalGross,
        totalNet,
        totalPaye,
      },
    });

    return this.getRun(tenantId, updated.id);
  }

  async approveRun(tenantId: string, id: string, userId?: string | null) {
    const run = await this.requireRun(tenantId, id);
    if (run.status !== 'processed') {
      throw new BadRequestException('Only processed runs can be approved');
    }

    await this.prisma.hrPayslip.updateMany({
      where: { tenantId, payrollRunId: id },
      data: { status: 'approved' },
    });

    const updated = await this.prisma.payrollRun.update({
      where: { id },
      data: {
        status: 'approved',
        approvedByUserId: userId ?? null,
        approvedAt: new Date(),
      },
    });

    const [dto] = await this.enrichRuns(tenantId, [this.runToDto(updated)]);
    return dto;
  }

  async payRun(tenantId: string, id: string) {
    const run = await this.requireRun(tenantId, id);
    if (run.status !== 'approved') {
      throw new BadRequestException('Only approved runs can be marked as paid');
    }

    await this.prisma.hrPayslip.updateMany({
      where: { tenantId, payrollRunId: id },
      data: { status: 'paid' },
    });

    const updated = await this.prisma.payrollRun.update({
      where: { id },
      data: {
        status: 'paid',
        paidAt: new Date(),
      },
    });

    const [dto] = await this.enrichRuns(tenantId, [this.runToDto(updated)]);
    return dto;
  }

  async cancelRun(tenantId: string, id: string) {
    const run = await this.requireRun(tenantId, id);
    if (run.status === 'paid') {
      throw new BadRequestException('Paid runs cannot be cancelled');
    }

    await this.prisma.hrPayslip.deleteMany({
      where: { tenantId, payrollRunId: id },
    });

    const updated = await this.prisma.payrollRun.update({
      where: { id },
      data: {
        status: 'cancelled',
        employeeCount: 0,
        totalGross: 0,
        totalNet: 0,
        totalPaye: 0,
      },
    });

    return this.runToDto(updated);
  }

  async listPayslips(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      employeeId?: string;
      payrollRunId?: string;
    },
  ) {
    const where = {
      tenantId,
      ...(query.employeeId ? { employeeId: query.employeeId } : {}),
      ...(query.payrollRunId ? { payrollRunId: query.payrollRunId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrPayslip.count({ where }),
      this.prisma.hrPayslip.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { payDate: 'desc' },
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              employeeNumber: true,
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.payslipToDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getPayslip(tenantId: string, id: string) {
    const row = await this.prisma.hrPayslip.findFirst({
      where: { id, tenantId },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
            jobTitle: true,
            department: { select: { name: true } },
            bankName: true,
            accountNumber: true,
            accountName: true,
          },
        },
        payrollRun: true,
      },
    });

    if (!row) {
      throw new NotFoundException('Payslip not found');
    }

    return this.payslipToDto(row);
  }

  async previewEmployee(tenantId: string, employeeId: string) {
    const settings = await this.settings.ensureSettings(tenantId);
    const taxBands = await this.config.getActiveTaxBands(tenantId);
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      include: { department: { select: { name: true } } },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const breakdown = await this.computeEmployeePay(
      tenantId,
      employee,
      settings,
      taxBands,
    );
    if (!breakdown) {
      throw new BadRequestException('Employee has no salary configured');
    }

    return {
      employee: {
        id: employee.id,
        name: `${employee.firstName} ${employee.lastName}`.trim(),
        employeeNumber: employee.employeeNumber,
        departmentName: employee.department?.name ?? null,
      },
      breakdown,
      settings,
    };
  }

  async listEmployees(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ) {
    const where = {
      tenantId,
      deletedAt: null,
      status: 'active' as const,
      ...(query.search
        ? {
            OR: [
              {
                firstName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                employeeNumber: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrEmployee.count({ where }),
      this.prisma.hrEmployee.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        include: { department: { select: { name: true } } },
      }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        employeeNumber: row.employeeNumber,
        departmentName: row.department?.name ?? null,
        jobTitle: row.jobTitle,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async simulatePaye(tenantId: string, input: SimulatePayeInput) {
    const settings = await this.settings.ensureSettings(tenantId);
    const taxBands = await this.config.getActiveTaxBands(tenantId);

    const breakdown = calculateNigeriaPaye({
      basicSalary: input.basicSalary,
      housingAllowance: input.housingAllowance ?? 0,
      transportAllowance: input.transportAllowance ?? 0,
      otherAllowances: input.otherAllowances ?? 0,
      annualRentPaid: input.annualRentPaid ?? 0,
      nhfEnabled: input.nhfEnabled ?? settings.enableNhf,
      nhisEnabled: input.nhisEnabled ?? settings.enableNhis,
      minimumWageMonthly: settings.minimumWageMonthly,
      pensionEmployeeRate: settings.pensionEmployeeRate,
      pensionEmployerRate: settings.pensionEmployerRate,
      nhfRate: settings.nhfRate,
      nhisEmployeeRate: settings.nhisEmployeeRate,
      enablePension: settings.enablePension,
      enableNhf: settings.enableNhf,
      enableNhis: settings.enableNhis,
      pensionCalcBase: settings.pensionCalcBase,
      taxBands,
    });

    return { breakdown, settings };
  }

  private async listPayrollEmployees(tenantId: string) {
    const [employees, structureEmployeeIds] = await Promise.all([
      this.prisma.hrEmployee.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: 'active',
          OR: [
            { baseSalary: { not: null } },
            {
              salaryStructures: {
                some: { status: 'active' },
              },
            },
          ],
        },
        include: { department: { select: { name: true } } },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      }),
      this.prisma.payrollSalaryStructure.findMany({
        where: { tenantId, status: 'active' },
        select: { employeeId: true },
        distinct: ['employeeId'],
      }),
    ]);

    const structureIds = new Set(structureEmployeeIds.map((row) => row.employeeId));
    return employees.filter(
      (employee) =>
        (employee.baseSalary && Number(employee.baseSalary) > 0) ||
        structureIds.has(employee.id),
    );
  }

  private async computeEmployeePay(
    tenantId: string,
    employee: EmployeePayrollRow,
    settings: PayrollSettingsDto,
    taxBands: Array<{ upperLimit: number; rate: number }>,
    asOf?: Date,
  ) {
    const structure = await this.salaryStructures.getActiveForEmployee(
      tenantId,
      employee.id,
      asOf,
    );

    let basicSalary = employee.baseSalary ? Number(employee.baseSalary) : 0;
    let housingAllowance = employee.housingAllowance
      ? Number(employee.housingAllowance)
      : 0;
    let transportAllowance = employee.transportAllowance
      ? Number(employee.transportAllowance)
      : 0;
    let otherAllowances = 0;
    let otherDeductions = 0;

    if (structure) {
      basicSalary = structure.basicSalary;
      const breakdown = this.salaryStructures.computeBreakdown(
        structure.basicSalary,
        structure.components.map((component) => ({
          name: component.name,
          componentType: component.componentType,
          calcMethod: component.calcMethod,
          value: component.value,
        })),
      );
      housingAllowance = breakdown.housingAllowance;
      transportAllowance = breakdown.transportAllowance;
      otherAllowances = breakdown.otherAllowances;
      otherDeductions = breakdown.otherDeductions;
    }

    if (basicSalary <= 0) {
      return null;
    }

    return calculateNigeriaPaye({
      basicSalary,
      housingAllowance,
      transportAllowance,
      otherAllowances,
      annualRentPaid: employee.annualRentPaid
        ? Number(employee.annualRentPaid)
        : 0,
      nhfEnabled: settings.enableNhf && employee.nhfEnabled,
      nhisEnabled: settings.enableNhis && employee.nhisEnabled,
      taxStatus: employee.taxStatus,
      minimumWageMonthly: settings.minimumWageMonthly,
      pensionEmployeeRate: settings.pensionEmployeeRate,
      pensionEmployerRate: settings.pensionEmployerRate,
      nhfRate: settings.nhfRate,
      nhisEmployeeRate: settings.nhisEmployeeRate,
      enablePension: settings.enablePension,
      enableNhf: settings.enableNhf,
      enableNhis: settings.enableNhis,
      pensionCalcBase: settings.pensionCalcBase,
      otherDeductions,
      taxBands,
    });
  }

  private async enrichRuns<T extends { id: string; postedToGl?: boolean }>(
    tenantId: string,
    rows: T[],
  ) {
    if (!rows.length) {
      return rows.map((row) => ({
        ...row,
        journalPosted: row.postedToGl ?? false,
        journalEntryId: null,
        journalEntryNumber: null,
      }));
    }

    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'payroll_run',
      rows.map((row) => row.id),
    );

    return this.journalLookup.enrichWithJournal(rows, postedMap);
  }

  private async requireRun(tenantId: string, id: string) {
    const run = await this.prisma.payrollRun.findFirst({
      where: { id, tenantId },
    });

    if (!run) {
      throw new NotFoundException('Payroll run not found');
    }

    return run;
  }

  private runToDto(run: {
    id: string;
    periodStart: Date;
    periodEnd: Date;
    payDate: Date;
    status: string;
    label: string | null;
    description?: string | null;
    notes?: string | null;
    postedToGl?: boolean;
    employeeCount: number;
    totalGross: { toString(): string };
    totalNet: { toString(): string };
    totalPaye: { toString(): string };
    approvedAt: Date | null;
    paidAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: run.id,
      periodStart: run.periodStart.toISOString().slice(0, 10),
      periodEnd: run.periodEnd.toISOString().slice(0, 10),
      payDate: run.payDate.toISOString().slice(0, 10),
      status: run.status,
      label: run.label,
      description: run.description ?? null,
      notes: run.notes ?? null,
      postedToGl: run.postedToGl ?? false,
      employeeCount: run.employeeCount,
      totalGross: Number(run.totalGross),
      totalNet: Number(run.totalNet),
      totalPaye: Number(run.totalPaye),
      approvedAt: run.approvedAt?.toISOString() ?? null,
      paidAt: run.paidAt?.toISOString() ?? null,
      createdAt: run.createdAt.toISOString(),
    };
  }

  private payslipToDto(row: {
    id: string;
    employeeId: string;
    payrollRunId: string | null;
    periodStart: Date;
    periodEnd: Date;
    payDate: Date;
    grossAmount: { toString(): string };
    netAmount: { toString(): string };
    payeAmount: { toString(): string };
    pensionEmployee: { toString(): string };
    pensionEmployer: { toString(): string };
    nhfAmount: { toString(): string };
    nhisAmount: { toString(): string };
    rentRelief: { toString(): string };
    taxableIncome: { toString(): string };
    breakdown: unknown;
    currency: string;
    status: string;
    reference: string | null;
    createdAt: Date;
    employee?: {
      firstName: string;
      lastName: string;
      employeeNumber: string | null;
      jobTitle?: string | null;
      department?: { name: string } | null;
      bankName?: string | null;
      accountNumber?: string | null;
      accountName?: string | null;
    };
  }) {
    const employeeName = row.employee
      ? `${row.employee.firstName} ${row.employee.lastName}`.trim()
      : null;

    return {
      id: row.id,
      employeeId: row.employeeId,
      employeeName,
      employeeNumber: row.employee?.employeeNumber ?? null,
      departmentName: row.employee?.department?.name ?? null,
      jobTitle: row.employee?.jobTitle ?? null,
      payrollRunId: row.payrollRunId,
      periodStart: row.periodStart.toISOString().slice(0, 10),
      periodEnd: row.periodEnd.toISOString().slice(0, 10),
      payDate: row.payDate.toISOString().slice(0, 10),
      grossAmount: Number(row.grossAmount),
      netAmount: Number(row.netAmount),
      payeAmount: Number(row.payeAmount),
      pensionEmployee: Number(row.pensionEmployee),
      pensionEmployer: Number(row.pensionEmployer),
      nhfAmount: Number(row.nhfAmount),
      nhisAmount: Number(row.nhisAmount),
      rentRelief: Number(row.rentRelief),
      taxableIncome: Number(row.taxableIncome),
      breakdown: row.breakdown,
      currency: row.currency,
      status: row.status,
      reference: row.reference,
      bankName: row.employee?.bankName ?? null,
      accountNumber: row.employee?.accountNumber ?? null,
      accountName: row.employee?.accountName ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
