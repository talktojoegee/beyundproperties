import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { listHrEmployeeAuditLogsSchema } from '@saas/validation';
import { z } from 'zod';

const HR_EMPLOYEE_AUDIT_FIELD_LABELS = {
  firstName: 'First name',
  lastName: 'Last name',
  phone: 'Phone',
  jobTitle: 'Job title',
  status: 'Status',
  hireDate: 'Hire date',
  notes: 'Notes',
  gender: 'Gender',
  nationality: 'Nationality',
  employmentType: 'Employment type',
  educationLevel: 'Education level',
  degree: 'Degree',
  addressLine1: 'Address',
  addressLine2: 'Address (cont.)',
  city: 'City',
  postalCode: 'Postal code',
  taxNumber: 'Tax number',
  taxOffice: 'Tax office',
  taxStatus: 'Tax status',
  baseSalary: 'Base salary',
  payFrequency: 'Pay frequency',
  salaryCurrency: 'Salary currency',
  departmentId: 'Department',
} as const;

type EmployeeAuditField = keyof typeof HR_EMPLOYEE_AUDIT_FIELD_LABELS;

export type HrEmployeeAuditChange = {
  field: EmployeeAuditField;
  label: string;
  oldValue: string | null;
  newValue: string | null;
};

type EmployeeAuditRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  status: string;
  hireDate: Date | null;
  notes: string | null;
  gender: string | null;
  nationality: string | null;
  employmentType: string | null;
  educationLevel: string | null;
  degree: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
  taxStatus: string | null;
  baseSalary: { toNumber(): number } | null;
  payFrequency: string | null;
  salaryCurrency: string | null;
  departmentId: string | null;
};

@Injectable()
export class HrEmployeeAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async listForEmployee(
    tenantId: string,
    employeeId: string,
    query: z.infer<typeof listHrEmployeeAuditLogsSchema>,
  ) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!employee) {
      return {
        data: [],
        meta: {
          page: query.page,
          limit: query.limit,
          total: 0,
          totalPages: 1,
        },
      };
    }

    const where = { tenantId, employeeId };

    const [total, rows] = await Promise.all([
      this.prisma.hrEmployeeAuditLog.count({ where }),
      this.prisma.hrEmployeeAuditLog.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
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

  async logCreated(
    tenantId: string,
    employeeId: string,
    actorUserId: string | null,
    employee: EmployeeAuditRow,
  ) {
    await this.prisma.hrEmployeeAuditLog.create({
      data: {
        tenantId,
        employeeId,
        actorUserId,
        action: 'created',
        summary: 'Employee record created',
        changes: [],
      },
    });
  }

  async logUpdated(
    tenantId: string,
    employeeId: string,
    actorUserId: string | null,
    before: EmployeeAuditRow,
    after: EmployeeAuditRow,
  ) {
    const changes = this.diffEmployee(before, after);
    if (!changes.length) {
      return;
    }

    await this.prisma.hrEmployeeAuditLog.create({
      data: {
        tenantId,
        employeeId,
        actorUserId,
        action: 'updated',
        summary: `Updated ${changes.length} field${changes.length === 1 ? '' : 's'}`,
        changes,
      },
    });
  }

  private diffEmployee(
    before: EmployeeAuditRow,
    after: EmployeeAuditRow,
  ): HrEmployeeAuditChange[] {
    const fields = Object.keys(
      HR_EMPLOYEE_AUDIT_FIELD_LABELS,
    ) as EmployeeAuditField[];

    return fields.flatMap((field) => {
      const oldValue = this.serializeAuditValue(field, before[field]);
      const newValue = this.serializeAuditValue(field, after[field]);
      if (oldValue === newValue) {
        return [];
      }
      return [
        {
          field,
          label: HR_EMPLOYEE_AUDIT_FIELD_LABELS[field],
          oldValue,
          newValue,
        },
      ];
    });
  }

  private serializeAuditValue(
    field: EmployeeAuditField,
    value: string | Date | { toNumber(): number } | null | undefined,
  ): string | null {
    if (value === undefined || value === null || value === '') {
      return null;
    }
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    if (field === 'baseSalary' && typeof value === 'object') {
      return String(value.toNumber());
    }
    if (field === 'hireDate' && typeof value === 'string') {
      return value.slice(0, 10);
    }
    return String(value);
  }

  private toDto(row: {
    id: string;
    action: string;
    summary: string | null;
    changes: unknown;
    createdAt: Date;
    actor: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
    } | null;
  }) {
    const actorName = row.actor
      ? [row.actor.firstName, row.actor.lastName].filter(Boolean).join(' ') ||
        row.actor.email
      : 'System';

    return {
      id: row.id,
      action: row.action,
      summary: row.summary,
      changes: Array.isArray(row.changes)
        ? (row.changes as HrEmployeeAuditChange[])
        : [],
      actorUserId: row.actor?.id ?? null,
      actorName,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
