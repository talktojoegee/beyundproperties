import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  calculateLeaveBalance,
  countWorkingDays,
  expandHolidayRangesToIsoDates,
  isLeaveTypeApplicableToEmployee,
  requiresLeaveBalanceCheck,
  type EmployeeLeaveProfile,
  type LeaveTypePolicy,
  type LeaveUsageRecord,
} from '@saas/utils';
import {
  CreateLeaveApplicationInput,
  CreateLeaveTypeInput,
  ListLeaveApplicationsInput,
  ListLeaveCalendarInput,
  ListLeavePublicHolidaysInput,
  UpdateLeaveApplicationStatusInput,
  UpdateLeaveTypeInput,
} from '@saas/validation';

import { LeaveDefaultsService } from './leave-defaults.service';

type LeaveTypeRow = {
  id: string;
  name: string;
  defaultDays: { toNumber(): number } | number;
  isPaid: boolean;
  isActive: boolean;
  isAccruable: boolean;
  genderApplicability: 'both' | 'male' | 'female';
  accrualFrequency: 'weekly' | 'monthly' | 'annual' | null;
  accrualDays: { toNumber(): number } | number | null;
};

type EmployeeRow = {
  id: string;
  firstName: string;
  lastName: string;
  gender: string | null;
  hireDate: Date | null;
};

@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: LeaveDefaultsService,
  ) {}

  async getOverview(tenantId: string) {
    const today = this.startOfDay(new Date());

    const [
      pendingCount,
      approvedCount,
      rejectedCount,
      totalApplications,
      onLeaveToday,
    ] = await Promise.all([
      this.prisma.hrLeaveApplication.count({
        where: { tenantId, status: 'pending' },
      }),
      this.prisma.hrLeaveApplication.count({
        where: { tenantId, status: 'approved' },
      }),
      this.prisma.hrLeaveApplication.count({
        where: { tenantId, status: 'rejected' },
      }),
      this.prisma.hrLeaveApplication.count({ where: { tenantId } }),
      this.prisma.hrLeaveApplication.count({
        where: {
          tenantId,
          status: 'approved',
          startDate: { lte: today },
          endDate: { gte: today },
        },
      }),
    ]);

    return {
      pendingCount,
      approvedCount,
      rejectedCount,
      onLeaveToday,
      totalApplications,
    };
  }

  async listApplications(
    tenantId: string,
    query: ListLeaveApplicationsInput,
    viewerUserId: string,
    canManageLeave: boolean,
  ) {
    const where: {
      tenantId: string;
      status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
      employeeId?: string;
    } = { tenantId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.mine) {
      const employee = await this.findEmployeeForUser(tenantId, viewerUserId);
      if (!employee) {
        return this.emptyPage(query.page, query.limit);
      }
      where.employeeId = employee.id;
    }

    if (query.pendingApprovals) {
      if (!canManageLeave) {
        return this.emptyPage(query.page, query.limit);
      }
      where.status = 'pending';
    }

    const [total, rows] = await Promise.all([
      this.prisma.hrLeaveApplication.count({ where }),
      this.prisma.hrLeaveApplication.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: { firstName: true, lastName: true },
          },
          approver: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      }),
    ]);

    const viewerEmployee = viewerUserId
      ? await this.findEmployeeForUser(tenantId, viewerUserId)
      : null;

    return {
      data: rows.map((row) =>
        this.applicationToDto(row, viewerEmployee?.id ?? null),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listTypes(tenantId: string, includeInactive = false) {
    await this.defaults.ensureLeaveTypes(tenantId);

    const rows = await this.prisma.hrLeaveType.findMany({
      where: {
        tenantId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });

    return rows.map((row) => this.leaveTypeToDto(row));
  }

  async createType(tenantId: string, input: CreateLeaveTypeInput) {
    const name = input.name.trim();
    await this.assertUniqueLeaveTypeName(tenantId, name);

    const created = await this.prisma.hrLeaveType.create({
      data: this.buildLeaveTypeCreateData(tenantId, name, input),
    });

    return this.leaveTypeToDto(created);
  }

  async updateType(tenantId: string, id: string, input: UpdateLeaveTypeInput) {
    const existing = await this.requireLeaveType(tenantId, id);
    const name = input.name?.trim() ?? existing.name;

    if (name !== existing.name) {
      await this.assertUniqueLeaveTypeName(tenantId, name, id);
    }

    const updated = await this.prisma.hrLeaveType.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name } : {}),
        ...(input.defaultDays !== undefined
          ? { defaultDays: input.defaultDays }
          : {}),
        ...(input.isPaid !== undefined ? { isPaid: input.isPaid } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isAccruable !== undefined
          ? { isAccruable: input.isAccruable }
          : {}),
        ...(input.genderApplicability !== undefined
          ? { genderApplicability: input.genderApplicability }
          : {}),
        ...(input.accrualFrequency !== undefined
          ? { accrualFrequency: input.accrualFrequency }
          : {}),
        ...(input.accrualDays !== undefined
          ? { accrualDays: input.accrualDays }
          : {}),
        ...(input.isAccruable === false
          ? { accrualFrequency: null, accrualDays: null }
          : {}),
      },
    });

    return this.leaveTypeToDto(updated);
  }

  async listBalances(tenantId: string) {
    await this.defaults.ensureLeaveTypes(tenantId);

    const [employees, leaveTypes, applications] = await Promise.all([
      this.loadActiveEmployees(tenantId),
      this.loadActiveLeaveTypes(tenantId),
      this.loadBalanceApplications(tenantId),
    ]);

    return employees.flatMap((employee) =>
      this.buildEmployeeBalances(employee, leaveTypes, applications),
    );
  }

  async listMyBalances(tenantId: string, viewerUserId: string) {
    await this.defaults.ensureLeaveTypes(tenantId);

    const employee = await this.findEmployeeForUser(tenantId, viewerUserId);
    if (!employee) {
      throw new BadRequestException(
        'No employee profile is linked to your account',
      );
    }

    const [leaveTypes, applications] = await Promise.all([
      this.loadActiveLeaveTypes(tenantId),
      this.loadBalanceApplications(tenantId, employee.id),
    ]);

    return this.buildEmployeeBalances(employee, leaveTypes, applications);
  }

  async getTypeSummaries(tenantId: string) {
    await this.defaults.ensureLeaveTypes(tenantId);
    const balances = await this.listBalances(tenantId);
    const byType = new Map<
      string,
      { totalRemaining: number; totalAllocated: number }
    >();

    for (const balance of balances) {
      const current = byType.get(balance.leaveType) ?? {
        totalRemaining: 0,
        totalAllocated: 0,
      };
      current.totalRemaining += balance.remainingDays;
      current.totalAllocated += balance.allocatedDays;
      byType.set(balance.leaveType, current);
    }

    return [...byType.entries()]
      .map(([leaveType, stats]) => ({
        leaveType,
        totalRemaining: stats.totalRemaining,
        totalAllocated: stats.totalAllocated,
      }))
      .sort((a, b) => a.leaveType.localeCompare(b.leaveType));
  }

  async listCalendar(tenantId: string, query: ListLeaveCalendarInput) {
    const start =
      query.dateFrom && query.dateTo
        ? this.parseDate(query.dateFrom)
        : new Date(Date.UTC(query.year!, query.month! - 1, 1));
    const end =
      query.dateFrom && query.dateTo
        ? this.parseDate(query.dateTo)
        : new Date(Date.UTC(query.year!, query.month!, 0));

    const rows = await this.prisma.hrLeaveApplication.findMany({
      where: {
        tenantId,
        status: { in: ['pending', 'approved'] },
        startDate: { lte: end },
        endDate: { gte: start },
      },
      orderBy: [{ startDate: 'asc' }, { createdAt: 'asc' }],
      include: {
        employee: {
          select: {
            firstName: true,
            lastName: true,
            department: { select: { name: true } },
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      employeeId: row.employeeId,
      employeeName: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      departmentName: row.employee.department?.name ?? null,
      leaveType: row.leaveType,
      startDate: this.formatDateOnly(row.startDate),
      endDate: this.formatDateOnly(row.endDate),
      days: Number(row.days),
      status: row.status,
      reason: row.reason,
    }));
  }

  async listPublicHolidays(
    tenantId: string,
    query: ListLeavePublicHolidaysInput,
  ) {
    const rows = await this.prisma.hrPublicHoliday.findMany({
      where: {
        tenantId,
        ...(query.year
          ? {
              startDate: { lte: new Date(Date.UTC(query.year, 11, 31)) },
              endDate: { gte: new Date(Date.UTC(query.year, 0, 1)) },
            }
          : {}),
      },
      orderBy: [{ startDate: 'asc' }, { name: 'asc' }],
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      startDate: this.formatDateOnly(row.startDate),
      endDate: this.formatDateOnly(row.endDate),
    }));
  }

  async createApplication(
    tenantId: string,
    viewerUserId: string,
    input: CreateLeaveApplicationInput,
  ) {
    const employee = await this.findEmployeeForUser(tenantId, viewerUserId);
    if (!employee) {
      throw new BadRequestException(
        'No employee profile is linked to your account',
      );
    }

    const leaveTypeName = input.leaveType.trim();
    const leaveType = await this.requireActiveLeaveTypeByName(
      tenantId,
      leaveTypeName,
    );
    this.assertLeaveTypeEligibility(leaveType, employee);

    const startDate = this.parseDate(input.startDate);
    const endDate = this.parseDate(input.endDate);
    if (endDate < startDate) {
      throw new BadRequestException('End date must be on or after start date');
    }

    const holidayDates = await this.loadPublicHolidayDates(
      tenantId,
      startDate,
      endDate,
    );
    const days = countWorkingDays(startDate, endDate, holidayDates);
    if (days <= 0) {
      throw new BadRequestException(
        'Leave period has no working days after excluding weekends and public holidays',
      );
    }

    await this.assertLeaveBalanceAvailable(
      tenantId,
      employee,
      this.toLeaveTypePolicy(leaveType),
      days,
    );

    const created = await this.prisma.hrLeaveApplication.create({
      data: {
        tenantId,
        employeeId: employee.id,
        leaveType: leaveTypeName,
        startDate,
        endDate,
        days,
        reason: input.reason?.trim() || null,
        status: 'pending',
      },
      include: {
        employee: {
          select: { firstName: true, lastName: true },
        },
      },
    });

    return this.applicationToDto(created, employee.id);
  }

  async updateApplicationStatus(
    tenantId: string,
    id: string,
    input: UpdateLeaveApplicationStatusInput,
    actorUserId?: string | null,
  ) {
    const existing = await this.prisma.hrLeaveApplication.findFirst({
      where: { id, tenantId },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            gender: true,
            hireDate: true,
          },
        },
        approver: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Leave application not found');
    }

    if (existing.status !== 'pending' && input.status !== 'cancelled') {
      throw new BadRequestException('Only pending applications can be updated');
    }

    if (input.status === 'approved') {
      const leaveType = await this.requireActiveLeaveTypeByName(
        tenantId,
        existing.leaveType,
      );
      this.assertLeaveTypeEligibility(leaveType, existing.employee);
      await this.assertLeaveBalanceAvailable(
        tenantId,
        existing.employee,
        this.toLeaveTypePolicy(leaveType),
        Number(existing.days),
        id,
      );
    }

    const updated = await this.prisma.hrLeaveApplication.update({
      where: { id },
      data: {
        status: input.status,
        approvedByUserId:
          input.status === 'approved' || input.status === 'rejected'
            ? (actorUserId ?? null)
            : undefined,
      },
      include: {
        employee: {
          select: { firstName: true, lastName: true },
        },
        approver: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    });

    const actorEmployee = actorUserId
      ? await this.findEmployeeForUser(tenantId, actorUserId)
      : null;

    return this.applicationToDto(updated, actorEmployee?.id ?? null);
  }

  async cancelApplication(tenantId: string, id: string, viewerUserId: string) {
    const existing = await this.prisma.hrLeaveApplication.findFirst({
      where: { id, tenantId },
      include: {
        employee: { select: { userId: true, firstName: true, lastName: true } },
        approver: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Leave application not found');
    }

    if (existing.status !== 'pending') {
      throw new BadRequestException(
        'Only pending applications can be cancelled',
      );
    }

    const employee = await this.findEmployeeForUser(tenantId, viewerUserId);
    const isOwner = employee?.id === existing.employeeId;

    if (!isOwner) {
      throw new BadRequestException(
        'You can only cancel your own pending requests',
      );
    }

    const updated = await this.prisma.hrLeaveApplication.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        employee: {
          select: { firstName: true, lastName: true },
        },
        approver: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    });

    return this.applicationToDto(updated, employee?.id ?? null);
  }

  private buildLeaveTypeCreateData(
    tenantId: string,
    name: string,
    input: CreateLeaveTypeInput,
  ) {
    const isAccruable = input.isAccruable ?? false;
    return {
      tenantId,
      name,
      defaultDays: input.defaultDays,
      isPaid: input.isPaid ?? true,
      isActive: input.isActive ?? true,
      isAccruable,
      genderApplicability: input.genderApplicability ?? 'both',
      accrualFrequency: isAccruable ? (input.accrualFrequency ?? null) : null,
      accrualDays: isAccruable ? (input.accrualDays ?? null) : null,
    };
  }

  private async loadActiveEmployees(tenantId: string): Promise<EmployeeRow[]> {
    return this.prisma.hrEmployee.findMany({
      where: { tenantId, deletedAt: null, status: { not: 'terminated' } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        hireDate: true,
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });
  }

  private async loadActiveLeaveTypes(
    tenantId: string,
  ): Promise<LeaveTypeRow[]> {
    return this.prisma.hrLeaveType.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  private async loadBalanceApplications(
    tenantId: string,
    employeeId?: string,
  ): Promise<Array<LeaveUsageRecord & { employeeId: string }>> {
    const rows = await this.prisma.hrLeaveApplication.findMany({
      where: {
        tenantId,
        ...(employeeId ? { employeeId } : {}),
        status: { in: ['pending', 'approved'] },
      },
      select: {
        employeeId: true,
        leaveType: true,
        days: true,
        status: true,
      },
    });

    return rows.map((row) => ({
      employeeId: row.employeeId,
      leaveType: row.leaveType,
      days: Number(row.days),
      status: row.status,
    }));
  }

  private buildEmployeeBalances(
    employee: EmployeeRow,
    leaveTypes: LeaveTypeRow[],
    applications: Array<LeaveUsageRecord & { employeeId: string }>,
  ) {
    const profile = this.toEmployeeProfile(employee);
    const employeeApplications = applications.filter(
      (application) => application.employeeId === employee.id,
    );

    return leaveTypes
      .filter((leaveType) =>
        isLeaveTypeApplicableToEmployee(
          this.toLeaveTypePolicy(leaveType),
          employee.gender,
        ),
      )
      .map((leaveType) => {
        const balance = calculateLeaveBalance(
          this.toLeaveTypePolicy(leaveType),
          profile,
          employeeApplications,
        );

        return {
          employeeId: employee.id,
          employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
          leaveType: balance.leaveType,
          allocatedDays: balance.allocatedDays,
          usedDays: balance.usedDays,
          pendingDays: balance.pendingDays,
          remainingDays: balance.remainingDays,
          isAccruable: balance.isAccruable,
          genderApplicability: balance.genderApplicability,
        };
      });
  }

  private async assertLeaveBalanceAvailable(
    tenantId: string,
    employee: EmployeeRow,
    policy: LeaveTypePolicy,
    requestedDays: number,
    excludeApplicationId?: string,
  ) {
    if (!requiresLeaveBalanceCheck(policy)) {
      return;
    }

    const applications = await this.prisma.hrLeaveApplication.findMany({
      where: {
        tenantId,
        employeeId: employee.id,
        status: { in: ['pending', 'approved'] },
        ...(excludeApplicationId ? { id: { not: excludeApplicationId } } : {}),
      },
      select: {
        leaveType: true,
        days: true,
        status: true,
      },
    });

    const usage = applications.map((row) => ({
      leaveType: row.leaveType,
      days: Number(row.days),
      status: row.status as LeaveUsageRecord['status'],
    }));

    const balance = calculateLeaveBalance(
      policy,
      this.toEmployeeProfile(employee),
      usage,
    );
    const available =
      balance.allocatedDays - balance.usedDays - balance.pendingDays;

    if (requestedDays > available) {
      throw new BadRequestException(
        `Insufficient ${policy.name} balance. Available: ${Math.max(available, 0)} day(s), requested: ${requestedDays} day(s).`,
      );
    }
  }

  private assertLeaveTypeEligibility(
    leaveType: LeaveTypeRow,
    employee: Pick<EmployeeRow, 'gender'>,
  ) {
    if (
      !isLeaveTypeApplicableToEmployee(
        this.toLeaveTypePolicy(leaveType),
        employee.gender,
      )
    ) {
      throw new BadRequestException(
        `${leaveType.name} is not available for your employee profile.`,
      );
    }
  }

  private toLeaveTypePolicy(row: LeaveTypeRow): LeaveTypePolicy {
    return {
      name: row.name,
      defaultDays: Number(row.defaultDays),
      isAccruable: row.isAccruable,
      genderApplicability: row.genderApplicability,
      accrualFrequency: row.accrualFrequency,
      accrualDays: row.accrualDays == null ? null : Number(row.accrualDays),
    };
  }

  private toEmployeeProfile(employee: EmployeeRow): EmployeeLeaveProfile {
    return {
      gender: employee.gender,
      hireDate: employee.hireDate,
    };
  }

  private async findEmployeeForUser(tenantId: string, userId: string) {
    return this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        hireDate: true,
      },
    });
  }

  private leaveTypeToDto(row: LeaveTypeRow & { id: string }) {
    return {
      id: row.id,
      name: row.name,
      defaultDays: Number(row.defaultDays),
      isPaid: row.isPaid,
      isActive: row.isActive,
      isAccruable: row.isAccruable,
      genderApplicability: row.genderApplicability,
      accrualFrequency: row.accrualFrequency,
      accrualDays: row.accrualDays == null ? null : Number(row.accrualDays),
    };
  }

  private async requireLeaveType(tenantId: string, id: string) {
    const row = await this.prisma.hrLeaveType.findFirst({
      where: { id, tenantId },
    });

    if (!row) {
      throw new NotFoundException('Leave type not found');
    }

    return row;
  }

  private async requireActiveLeaveTypeByName(
    tenantId: string,
    name: string,
  ): Promise<LeaveTypeRow & { id: string }> {
    await this.defaults.ensureLeaveTypes(tenantId);

    const row = await this.prisma.hrLeaveType.findFirst({
      where: {
        tenantId,
        name: { equals: name, mode: 'insensitive' },
        isActive: true,
      },
    });

    if (!row) {
      throw new BadRequestException('Selected leave type is not available');
    }

    return row;
  }

  private async assertUniqueLeaveTypeName(
    tenantId: string,
    name: string,
    excludeId?: string,
  ) {
    const existing = await this.prisma.hrLeaveType.findFirst({
      where: {
        tenantId,
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException('A leave type with this name already exists');
    }
  }

  private applicationToDto(
    row: {
      id: string;
      employeeId: string;
      leaveType: string;
      startDate: Date;
      endDate: Date;
      days: { toNumber(): number } | number;
      status: string;
      reason: string | null;
      createdAt: Date;
      employee: { firstName: string; lastName: string };
      approver?: {
        firstName: string | null;
        lastName: string | null;
        email: string;
      } | null;
    },
    viewerEmployeeId?: string | null,
  ) {
    const approverName = row.approver
      ? [row.approver.firstName, row.approver.lastName]
          .filter(Boolean)
          .join(' ') || row.approver.email
      : null;

    return {
      id: row.id,
      employeeId: row.employeeId,
      employeeName: `${row.employee.firstName} ${row.employee.lastName}`.trim(),
      leaveType: row.leaveType,
      startDate: this.formatDateOnly(row.startDate),
      endDate: this.formatDateOnly(row.endDate),
      days: Number(row.days),
      status: row.status,
      reason: row.reason,
      approvedByName: approverName,
      createdAt: row.createdAt.toISOString(),
      canCancel:
        row.status === 'pending' &&
        Boolean(viewerEmployeeId && viewerEmployeeId === row.employeeId),
    };
  }

  private emptyPage(page: number, limit: number) {
    return {
      data: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    };
  }

  private formatDateOnly(date: Date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseDate(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  private startOfDay(date: Date) {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }

  private async loadPublicHolidayDates(
    tenantId: string,
    startDate: Date,
    endDate: Date,
  ) {
    const holidays = await this.prisma.hrPublicHoliday.findMany({
      where: {
        tenantId,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: {
        startDate: true,
        endDate: true,
      },
    });

    return expandHolidayRangesToIsoDates(holidays);
  }
}
