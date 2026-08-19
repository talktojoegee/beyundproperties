import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateSalaryStructureInput,
  UpdateSalaryStructureInput,
} from '@saas/validation';

export interface SalaryStructureComponentDto {
  id: string;
  name: string;
  componentType: string;
  calcMethod: string;
  value: number;
  taxable: boolean;
  sortOrder: number;
  amount: number;
}

export interface SalaryStructureDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  effectiveDate: string;
  basicSalary: number;
  grossSalary: number;
  notes: string | null;
  status: string;
  allowanceCount: number;
  deductionCount: number;
  components: SalaryStructureComponentDto[];
  createdAt: string;
}

export interface SalaryBreakdown {
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  otherDeductions: number;
  monthlyGross: number;
}

@Injectable()
export class SalaryStructureService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<SalaryStructureDto>> {
    const where = {
      tenantId,
      status: 'active',
      ...(query.search
        ? {
            employee: {
              OR: [
                { firstName: { contains: query.search, mode: 'insensitive' as const } },
                { lastName: { contains: query.search, mode: 'insensitive' as const } },
                { employeeNumber: { contains: query.search, mode: 'insensitive' as const } },
              ],
            },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.payrollSalaryStructure.count({ where }),
      this.prisma.payrollSalaryStructure.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { effectiveDate: 'desc' },
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              employeeNumber: true,
              department: { select: { name: true } },
            },
          },
          components: { orderBy: { sortOrder: 'asc' } },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async get(tenantId: string, id: string) {
    const row = await this.requireStructure(tenantId, id);
    return this.toDto(row);
  }

  async getActiveForEmployee(tenantId: string, employeeId: string, asOf?: Date) {
    const date = asOf ?? new Date();
    const row = await this.prisma.payrollSalaryStructure.findFirst({
      where: {
        tenantId,
        employeeId,
        status: 'active',
        effectiveDate: { lte: date },
      },
      orderBy: { effectiveDate: 'desc' },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { name: true } },
          },
        },
        components: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return row ? this.toDto(row) : null;
  }

  async create(tenantId: string, input: CreateSalaryStructureInput) {
    await this.requireEmployee(tenantId, input.employeeId);

    const created = await this.prisma.payrollSalaryStructure.create({
      data: {
        tenantId,
        employeeId: input.employeeId,
        effectiveDate: new Date(input.effectiveDate),
        basicSalary: input.basicSalary,
        notes: input.notes ?? null,
        status: input.status ?? 'active',
        components: {
          create: (input.components ?? []).map((component, index) => ({
            name: component.name,
            componentType: component.componentType,
            calcMethod: component.calcMethod,
            value: component.value,
            taxable: component.taxable ?? true,
            sortOrder: component.sortOrder ?? index,
          })),
        },
      },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { name: true } },
          },
        },
        components: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return this.toDto(created);
  }

  async update(tenantId: string, id: string, input: UpdateSalaryStructureInput) {
    await this.requireStructure(tenantId, id);

    if (input.employeeId) {
      await this.requireEmployee(tenantId, input.employeeId);
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.components) {
        await tx.payrollSalaryStructureComponent.deleteMany({
          where: { structureId: id },
        });
      }

      await tx.payrollSalaryStructure.update({
        where: { id },
        data: {
          ...(input.employeeId !== undefined ? { employeeId: input.employeeId } : {}),
          ...(input.effectiveDate !== undefined
            ? { effectiveDate: new Date(input.effectiveDate) }
            : {}),
          ...(input.basicSalary !== undefined
            ? { basicSalary: input.basicSalary }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.components
            ? {
                components: {
                  create: input.components.map((component, index) => ({
                    name: component.name,
                    componentType: component.componentType,
                    calcMethod: component.calcMethod,
                    value: component.value,
                    taxable: component.taxable ?? true,
                    sortOrder: component.sortOrder ?? index,
                  })),
                },
              }
            : {}),
        },
      });
    });

    return this.get(tenantId, id);
  }

  async delete(tenantId: string, id: string) {
    await this.requireStructure(tenantId, id);
    await this.prisma.payrollSalaryStructure.delete({ where: { id } });
    return { success: true };
  }

  computeBreakdown(
    basicSalary: number,
    components: Array<{
      name: string;
      componentType: string;
      calcMethod: string;
      value: number;
    }>,
  ): SalaryBreakdown {
    const gross = this.computeGrossFromComponents(basicSalary, components);

    let housingAllowance = 0;
    let transportAllowance = 0;
    let otherAllowances = 0;
    let otherDeductions = 0;

    for (const component of components) {
      const amount = this.componentAmount(gross, basicSalary, component);
      if (component.componentType === 'allowance') {
        const lower = component.name.toLowerCase();
        if (lower.includes('housing')) {
          housingAllowance += amount;
        } else if (lower.includes('transport')) {
          transportAllowance += amount;
        } else {
          otherAllowances += amount;
        }
      } else if (component.componentType === 'deduction') {
        otherDeductions += amount;
      }
    }

    return {
      basicSalary,
      housingAllowance,
      transportAllowance,
      otherAllowances,
      otherDeductions,
      monthlyGross: gross,
    };
  }

  private componentAmount(
    gross: number,
    basicSalary: number,
    component: { componentType: string; calcMethod: string; value: number; name?: string },
  ) {
    if (component.calcMethod === 'percent_gross') {
      return gross * (component.value / 100);
    }
    if (component.calcMethod === 'percent_basic') {
      return basicSalary * (component.value / 100);
    }
    return component.value;
  }

  private async requireStructure(tenantId: string, id: string) {
    const row = await this.prisma.payrollSalaryStructure.findFirst({
      where: { id, tenantId },
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
            department: { select: { name: true } },
          },
        },
        components: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!row) {
      throw new NotFoundException('Salary structure not found');
    }

    return row;
  }

  private async requireEmployee(tenantId: string, employeeId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  private toDto(row: {
    id: string;
    employeeId: string;
    effectiveDate: Date;
    basicSalary: { toString(): string };
    notes: string | null;
    status: string;
    createdAt: Date;
    employee: {
      firstName: string;
      lastName: string;
      employeeNumber: string | null;
      department: { name: string } | null;
    };
    components: Array<{
      id: string;
      name: string;
      componentType: string;
      calcMethod: string;
      value: { toString(): string };
      taxable: boolean;
      sortOrder: number;
    }>;
  }): SalaryStructureDto {
    const basicSalary = Number(row.basicSalary);
    const gross = this.computeGrossFromComponents(
      basicSalary,
      row.components.map((component) => ({
        name: component.name,
        componentType: component.componentType,
        calcMethod: component.calcMethod,
        value: Number(component.value),
      })),
    );

    const components = row.components.map((component) => {
      const value = Number(component.value);
      const amount = this.componentAmount(
        gross,
        basicSalary,
        {
          ...component,
          value,
        },
      );

      return {
        id: component.id,
        name: component.name,
        componentType: component.componentType,
        calcMethod: component.calcMethod,
        value,
        taxable: component.taxable,
        sortOrder: component.sortOrder,
        amount,
      };
    });

    return {
      id: row.id,
      employeeId: row.employeeId,
      employeeName: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      employeeNumber: row.employee.employeeNumber,
      departmentName: row.employee.department?.name ?? null,
      effectiveDate: row.effectiveDate.toISOString().slice(0, 10),
      basicSalary,
      grossSalary: gross,
      notes: row.notes,
      status: row.status,
      allowanceCount: components.filter((c) => c.componentType === 'allowance')
        .length,
      deductionCount: components.filter((c) => c.componentType === 'deduction')
        .length,
      components,
      createdAt: row.createdAt.toISOString(),
    };
  }

  computeGrossFromComponents(
    basicSalary: number,
    components: Array<{
      name: string;
      componentType: string;
      calcMethod: string;
      value: number;
    }>,
  ) {
    let gross = basicSalary;

    for (const component of components) {
      if (component.componentType !== 'allowance') {
        continue;
      }
      if (component.calcMethod === 'percent_gross') {
        gross *= 1 + component.value / 100;
      } else if (component.calcMethod === 'percent_basic') {
        gross += basicSalary * (component.value / 100);
      } else {
        gross += component.value;
      }
    }

    return Math.round((gross + Number.EPSILON) * 100) / 100;
  }
}
