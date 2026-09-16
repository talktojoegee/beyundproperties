import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ADDON_SLUGS,
  REPORT_MODULES,
  isReadableAddonEntitlement,
  type AddonSlug,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import type { ReportsDetailQuery } from '@saas/validation';

export type ReportDetailColumn = {
  key: string;
  label: string;
};

export type ReportDetailRow = Record<string, string | number | null>;

export type ReportsDetailDto = {
  module: string;
  title: string;
  description: string;
  href: string;
  dateFrom: string;
  dateTo: string;
  windowLabel: string;
  columns: ReportDetailColumn[];
  statusOptions: string[];
  rows: ReportDetailRow[];
  total: number;
  page: number;
  pageSize: number;
  generatedAt: string;
};

const DETAIL_EXPORT_CAP = 5_000;

@Injectable()
export class ReportsDetailService {
  constructor(private readonly prisma: PrismaService) {}

  async getDetail(
    tenantId: string,
    query: ReportsDetailQuery,
    options?: { forExport?: boolean },
  ): Promise<ReportsDetailDto> {
    await this.assertModuleActive(tenantId, query.module);
    const moduleDef = REPORT_MODULES.find((item) => item.slug === query.module);
    if (!moduleDef) {
      throw new BadRequestException(
        `Unsupported report module: ${query.module}`,
      );
    }

    const { from, to } = resolveDayBounds(query.dateFrom, query.dateTo);
    const pageSize = options?.forExport ? DETAIL_EXPORT_CAP : query.pageSize;
    const page = options?.forExport ? 1 : query.page;
    const skip = (page - 1) * pageSize;

    const result = await this.fetchModuleDetail(
      tenantId,
      query.module as AddonSlug,
      {
        from,
        to,
        status: query.status?.trim() || undefined,
        search: query.search?.trim() || undefined,
        skip,
        take: pageSize,
      },
    );

    return {
      module: moduleDef.slug,
      title: moduleDef.title,
      description: moduleDef.description,
      href: moduleDef.href,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      windowLabel: formatWindowLabel(query.dateFrom, query.dateTo),
      columns: result.columns,
      statusOptions: result.statusOptions,
      rows: result.rows,
      total: result.total,
      page,
      pageSize,
      generatedAt: new Date().toISOString(),
    };
  }

  private async assertModuleActive(tenantId: string, slug: string) {
    const rows = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: { addon: true, subscription: true },
    });
    const active = rows
      .filter((row) =>
        isReadableAddonEntitlement({
          status: row.status,
          trialEndsAt: row.trialEndsAt,
          graceEndsAt: row.graceEndsAt,
        }),
      )
      .map((row) => row.addon.slug);

    if (!active.includes(slug)) {
      throw new NotFoundException(
        `Addon "${slug}" is not active for this tenant`,
      );
    }
  }

  private async fetchModuleDetail(
    tenantId: string,
    slug: AddonSlug,
    opts: {
      from: Date;
      to: Date;
      status?: string;
      search?: string;
      skip: number;
      take: number;
    },
  ): Promise<{
    columns: ReportDetailColumn[];
    statusOptions: string[];
    rows: ReportDetailRow[];
    total: number;
  }> {
    switch (slug) {
      case ADDON_SLUGS.LEAVE:
        return this.leaveDetail(tenantId, opts);
      case ADDON_SLUGS.HR:
        return this.hrDetail(tenantId, opts);
      case ADDON_SLUGS.TIMESHEET:
        return this.timesheetDetail(tenantId, opts);
      case ADDON_SLUGS.PAYROLL:
        return this.payrollDetail(tenantId, opts);
      case ADDON_SLUGS.CRM:
        return this.crmDetail(tenantId, opts);
      case ADDON_SLUGS.ACCOUNTING:
        return this.accountingDetail(tenantId, opts);
      case ADDON_SLUGS.PROPERTIES:
        return this.propertiesDetail(tenantId, opts);
      case ADDON_SLUGS.TENANCY:
        return this.tenancyDetail(tenantId, opts);
      case ADDON_SLUGS.OWNERSHIP:
        return this.ownershipDetail(tenantId, opts);
      case ADDON_SLUGS.AGENTS:
        return this.agentsDetail(tenantId, opts);
      case ADDON_SLUGS.PROJECTS:
        return this.projectsDetail(tenantId, opts);
      case ADDON_SLUGS.WORKFLOW:
        return this.workflowDetail(tenantId, opts);
      case ADDON_SLUGS.CALENDAR:
        return this.calendarDetail(tenantId, opts);
      case ADDON_SLUGS.CHAT:
        return this.chatDetail(tenantId, opts);
      case ADDON_SLUGS.MEMO:
        return this.memoDetail(tenantId, opts);
      case ADDON_SLUGS.BULK_SMS:
        return this.bulkSmsDetail(tenantId, opts);
      case ADDON_SLUGS.LOGISTICS:
        return this.logisticsDetail(tenantId, opts);
      case ADDON_SLUGS.MEDIA:
        return this.mediaDetail(tenantId, opts);
      case ADDON_SLUGS.CONTENT_CREATOR:
        return this.contentCreatorDetail(tenantId, opts);
      case ADDON_SLUGS.AI_ASSISTANT:
        return this.aiDetail(tenantId, opts);
      default:
        throw new BadRequestException(`No detail report for module: ${slug}`);
    }
  }

  private async leaveDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                leaveType: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                reason: { contains: opts.search, mode: 'insensitive' as const },
              },
              {
                employee: {
                  OR: [
                    {
                      firstName: {
                        contains: opts.search,
                        mode: 'insensitive' as const,
                      },
                    },
                    {
                      lastName: {
                        contains: opts.search,
                        mode: 'insensitive' as const,
                      },
                    },
                    {
                      email: {
                        contains: opts.search,
                        mode: 'insensitive' as const,
                      },
                    },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrLeaveApplication.count({ where }),
      this.prisma.hrLeaveApplication.findMany({
        where,
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              employeeNumber: true,
              department: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'employee', label: 'Employee' },
        { key: 'employeeNumber', label: 'Staff No.' },
        { key: 'department', label: 'Department' },
        { key: 'leaveType', label: 'Leave type' },
        { key: 'startDate', label: 'Start' },
        { key: 'endDate', label: 'End' },
        { key: 'days', label: 'Days' },
        { key: 'status', label: 'Status' },
        { key: 'reason', label: 'Reason' },
        { key: 'appliedAt', label: 'Applied' },
      ],
      statusOptions: ['pending', 'approved', 'rejected', 'cancelled'],
      total,
      rows: rows.map((row) => ({
        employee: fullName(row.employee.firstName, row.employee.lastName),
        employeeNumber: row.employee.employeeNumber,
        department: row.employee.department?.name ?? '—',
        leaveType: row.leaveType,
        startDate: formatDate(row.startDate),
        endDate: formatDate(row.endDate),
        days: Number(row.days),
        status: row.status,
        reason: row.reason ?? '—',
        appliedAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async hrDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                firstName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: { contains: opts.search, mode: 'insensitive' as const },
              },
              {
                employeeNumber: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                jobTitle: {
                  contains: opts.search,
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
        include: { department: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'employeeNumber', label: 'Staff No.' },
        { key: 'email', label: 'Email' },
        { key: 'jobTitle', label: 'Job title' },
        { key: 'department', label: 'Department' },
        { key: 'status', label: 'Status' },
        { key: 'hireDate', label: 'Hire date' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: ['active', 'inactive', 'terminated', 'on_leave'],
      total,
      rows: rows.map((row) => ({
        name: fullName(row.firstName, row.lastName),
        employeeNumber: row.employeeNumber,
        email: row.email,
        jobTitle: row.jobTitle,
        department: row.department?.name ?? '—',
        status: row.status,
        hireDate: formatDate(row.hireDate),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async timesheetDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            employee: {
              OR: [
                {
                  firstName: {
                    contains: opts.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  lastName: {
                    contains: opts.search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.timesheetPeriod.count({ where }),
      this.prisma.timesheetPeriod.findMany({
        where,
        include: {
          employee: {
            select: { firstName: true, lastName: true, employeeNumber: true },
          },
        },
        orderBy: { periodStart: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'employee', label: 'Employee' },
        { key: 'employeeNumber', label: 'Staff No.' },
        { key: 'periodStart', label: 'Week start' },
        { key: 'periodEnd', label: 'Week end' },
        { key: 'status', label: 'Status' },
        { key: 'workedHours', label: 'Worked (hrs)' },
        { key: 'regularHours', label: 'Regular (hrs)' },
        { key: 'overtimeHours', label: 'OT (hrs)' },
        { key: 'submittedAt', label: 'Submitted' },
      ],
      statusOptions: ['open', 'submitted', 'approved', 'rejected', 'locked'],
      total,
      rows: rows.map((row) => ({
        employee: fullName(row.employee.firstName, row.employee.lastName),
        employeeNumber: row.employee.employeeNumber,
        periodStart: formatDate(row.periodStart),
        periodEnd: formatDate(row.periodEnd),
        status: row.status,
        workedHours: minutesToHours(row.totalWorkedMinutes),
        regularHours: minutesToHours(row.totalRegularMinutes),
        overtimeHours: minutesToHours(row.totalOvertimeMinutes),
        submittedAt: formatDateTime(row.submittedAt),
      })),
    };
  }

  private async payrollDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.search
        ? {
            employee: {
              OR: [
                {
                  firstName: {
                    contains: opts.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  lastName: {
                    contains: opts.search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrPayslip.count({ where }),
      this.prisma.hrPayslip.findMany({
        where,
        include: {
          employee: {
            select: { firstName: true, lastName: true, employeeNumber: true },
          },
        },
        orderBy: { payDate: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'employee', label: 'Employee' },
        { key: 'employeeNumber', label: 'Staff No.' },
        { key: 'period', label: 'Period' },
        { key: 'payDate', label: 'Pay date' },
        { key: 'gross', label: 'Gross' },
        { key: 'net', label: 'Net' },
        { key: 'paye', label: 'PAYE' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        employee: fullName(row.employee.firstName, row.employee.lastName),
        employeeNumber: row.employee.employeeNumber,
        period: `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}`,
        payDate: formatDate(row.payDate),
        gross: money(row.grossAmount),
        net: money(row.netAmount),
        paye: money(row.payeAmount),
      })),
    };
  }

  private async crmDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      deletedAt: null,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { type: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                firstName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: { contains: opts.search, mode: 'insensitive' as const },
              },
              {
                company: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmContact.count({ where }),
      this.prisma.crmContact.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'company', label: 'Company' },
        { key: 'type', label: 'Type' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: ['lead', 'client', 'vendor', 'other'],
      total,
      rows: rows.map((row) => ({
        name: fullName(row.firstName, row.lastName),
        email: row.email ?? '—',
        phone: row.phone ?? '—',
        company: row.company ?? '—',
        type: row.type,
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async accountingDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                description: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                entryNumber: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.accountingJournalEntry.count({ where }),
      this.prisma.accountingJournalEntry.findMany({
        where,
        orderBy: { entryDate: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'entryNumber', label: 'Entry #' },
        { key: 'entryDate', label: 'Date' },
        { key: 'description', label: 'Description' },
        { key: 'status', label: 'Status' },
        { key: 'postedAt', label: 'Posted' },
      ],
      statusOptions: ['draft', 'posted', 'voided'],
      total,
      rows: rows.map((row) => ({
        entryNumber: row.entryNumber,
        entryDate: formatDate(row.entryDate),
        description: row.description,
        status: row.status,
        postedAt: formatDateTime(row.postedAt),
      })),
    };
  }

  private async propertiesDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      deletedAt: null,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.search
        ? {
            OR: [
              { name: { contains: opts.search, mode: 'insensitive' as const } },
              {
                addressLine1: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              { city: { contains: opts.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.property.count({ where }),
      this.prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Property' },
        { key: 'code', label: 'Code' },
        { key: 'city', label: 'City' },
        { key: 'status', label: 'Status' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: ['active', 'inactive', 'draft'],
      total,
      rows: rows.map((row) => ({
        name: row.name,
        code: row.propertyCode ?? '—',
        city: row.city ?? '—',
        status: row.status,
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async tenancyDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      deletedAt: null,
      ...(opts.status ? { status: opts.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.lease.count({ where }),
      this.prisma.lease.findMany({
        where,
        include: {
          resident: {
            select: { firstName: true, lastName: true, email: true },
          },
          unit: {
            select: {
              unitNumber: true,
              building: {
                select: {
                  name: true,
                  property: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'resident', label: 'Resident' },
        { key: 'property', label: 'Property' },
        { key: 'unit', label: 'Unit' },
        { key: 'startDate', label: 'Start' },
        { key: 'endDate', label: 'End' },
        { key: 'rent', label: 'Rent' },
        { key: 'status', label: 'Status' },
      ],
      statusOptions: ['draft', 'active', 'expired', 'terminated', 'cancelled'],
      total,
      rows: rows.map((row) => ({
        resident: fullName(row.resident.firstName, row.resident.lastName),
        property: row.unit.building.property.name,
        unit: `${row.unit.building.name} / ${row.unit.unitNumber}`,
        startDate: formatDate(row.startDate),
        endDate: formatDate(row.endDate),
        rent: money(row.rentAmount),
        status: row.status,
      })),
    };
  }

  private async ownershipDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      deletedAt: null,
      ...(opts.search
        ? {
            OR: [
              {
                firstName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: { contains: opts.search, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.owner.count({ where }),
      this.prisma.owner.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Owner' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        name: fullName(row.firstName, row.lastName),
        email: row.email,
        phone: row.phone,
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async agentsDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                firstName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: { contains: opts.search, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyAgent.count({ where }),
      this.prisma.propertyAgent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Agent' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'status', label: 'Status' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: ['active', 'inactive', 'suspended'],
      total,
      rows: rows.map((row) => ({
        name: fullName(row.firstName, row.lastName),
        email: row.email ?? '—',
        phone: row.phone ?? '—',
        status: row.status,
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async projectsDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? { name: { contains: opts.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.project.count({ where }),
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Project' },
        { key: 'status', label: 'Status' },
        { key: 'startDate', label: 'Start' },
        { key: 'endDate', label: 'End' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: [
        'planning',
        'active',
        'on_hold',
        'completed',
        'cancelled',
      ],
      total,
      rows: rows.map((row) => ({
        name: row.name,
        status: row.status,
        startDate: formatDate(row.startDate),
        endDate: formatDate(row.dueDate),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async workflowDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                title: { contains: opts.search, mode: 'insensitive' as const },
              },
              {
                referenceNumber: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.workflowRequest.count({ where }),
      this.prisma.workflowRequest.findMany({
        where,
        include: {
          workflowType: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'reference', label: 'Reference' },
        { key: 'title', label: 'Title' },
        { key: 'type', label: 'Type' },
        { key: 'status', label: 'Status' },
        { key: 'amount', label: 'Amount' },
        { key: 'submittedAt', label: 'Submitted' },
      ],
      statusOptions: [
        'draft',
        'submitted',
        'pending_approval',
        'returned',
        'rejected',
        'approved',
        'finally_approved',
        'cancelled',
        'expired',
        'on_hold',
        'processing',
        'completed',
      ],
      total,
      rows: rows.map((row) => ({
        reference: row.referenceNumber,
        title: row.title,
        type: row.workflowType?.name ?? '—',
        status: row.status,
        amount: row.amount != null ? money(row.amount) : '—',
        submittedAt: formatDateTime(row.submittedAt),
      })),
    };
  }

  private async calendarDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.search
        ? {
            OR: [
              {
                title: { contains: opts.search, mode: 'insensitive' as const },
              },
              {
                location: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.calendarEntry.count({ where }),
      this.prisma.calendarEntry.findMany({
        where,
        orderBy: { startAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'title', label: 'Title' },
        { key: 'type', label: 'Type' },
        { key: 'category', label: 'Category' },
        { key: 'startAt', label: 'Starts' },
        { key: 'endAt', label: 'Ends' },
        { key: 'location', label: 'Location' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        title: row.title,
        type: row.type,
        category: row.category,
        startAt: formatDateTime(row.startAt),
        endAt: formatDateTime(row.endAt),
        location: row.location ?? '—',
      })),
    };
  }

  private async chatDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.search
        ? { name: { contains: opts.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.chatRoom.count({ where }),
      this.prisma.chatRoom.findMany({
        where,
        include: {
          _count: { select: { members: true, messages: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'name', label: 'Room' },
        { key: 'type', label: 'Type' },
        { key: 'members', label: 'Members' },
        { key: 'messages', label: 'Messages' },
        { key: 'updatedAt', label: 'Last activity' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        name: row.name || (row.type === 'dm' ? 'Direct message' : 'Untitled'),
        type: row.type,
        members: row._count.members,
        messages: row._count.messages,
        updatedAt: formatDateTime(row.updatedAt),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async memoDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                subject: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                referenceNo: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.officeMemo.count({ where }),
      this.prisma.officeMemo.findMany({
        where,
        include: {
          author: {
            include: {
              user: {
                select: { firstName: true, lastName: true, email: true },
              },
            },
          },
          _count: { select: { recipients: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'reference', label: 'Reference' },
        { key: 'subject', label: 'Subject' },
        { key: 'kind', label: 'Kind' },
        { key: 'priority', label: 'Priority' },
        { key: 'status', label: 'Status' },
        { key: 'author', label: 'Author' },
        { key: 'recipients', label: 'Recipients' },
        { key: 'publishedAt', label: 'Published' },
      ],
      statusOptions: ['draft', 'published', 'archived'],
      total,
      rows: rows.map((row) => ({
        reference: row.referenceNo,
        subject: row.subject,
        kind: row.kind,
        priority: row.priority,
        status: row.status,
        author:
          fullName(row.author.user.firstName, row.author.user.lastName) ||
          row.author.user.email,
        recipients: row._count.recipients,
        publishedAt: formatDateTime(row.publishedAt),
      })),
    };
  }

  private async bulkSmsDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                message: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                senderIdLabel: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.bulkSmsMessage.count({ where }),
      this.prisma.bulkSmsMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'sender', label: 'Sender ID' },
        { key: 'message', label: 'Message' },
        { key: 'recipients', label: 'Recipients' },
        { key: 'pages', label: 'Pages' },
        { key: 'cost', label: 'Cost (₦)' },
        { key: 'status', label: 'Status' },
        { key: 'sentAt', label: 'Sent' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: ['SENT', 'FAILED'],
      total,
      rows: rows.map((row) => ({
        sender: row.senderIdLabel,
        message: truncate(row.message, 80),
        recipients: row.recipientCount,
        pages: row.pages,
        cost: money(row.cost),
        status: row.status,
        sentAt: formatDateTime(row.sentAt),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async logisticsDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? {
            OR: [
              {
                trackingNumber: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                shipmentReference: {
                  contains: opts.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.logisticsShipment.count({ where }),
      this.prisma.logisticsShipment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'tracking', label: 'Tracking #' },
        { key: 'reference', label: 'Reference' },
        { key: 'status', label: 'Status' },
        { key: 'priority', label: 'Priority' },
        { key: 'deliveryFee', label: 'Delivery fee' },
        { key: 'codAmount', label: 'COD' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        tracking: row.trackingNumber,
        reference: row.shipmentReference,
        status: row.status,
        priority: row.priority,
        deliveryFee: money(row.deliveryFee),
        codAmount: money(row.codAmount),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async mediaDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.search
        ? {
            fileName: { contains: opts.search, mode: 'insensitive' as const },
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.tenantMediaFile.count({ where }),
      this.prisma.tenantMediaFile.findMany({
        where,
        include: {
          uploader: {
            select: { firstName: true, lastName: true, email: true },
          },
          folder: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'fileName', label: 'File' },
        { key: 'folder', label: 'Folder' },
        { key: 'mimeType', label: 'Type' },
        { key: 'size', label: 'Size' },
        { key: 'uploader', label: 'Uploaded by' },
        { key: 'createdAt', label: 'Uploaded' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        fileName: row.fileName,
        folder: row.folder?.name ?? 'Root',
        mimeType: row.mimeType ?? '—',
        size: formatBytes(row.fileSize),
        uploader: row.uploader
          ? fullName(row.uploader.firstName, row.uploader.lastName) ||
            row.uploader.email
          : '—',
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async contentCreatorDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      deletedAt: null,
      ...(opts.status ? { status: opts.status as never } : {}),
      ...(opts.search
        ? { title: { contains: opts.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.creatorPost.count({ where }),
      this.prisma.creatorPost.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'title', label: 'Title' },
        { key: 'contentType', label: 'Type' },
        { key: 'status', label: 'Status' },
        { key: 'scheduledAt', label: 'Scheduled' },
        { key: 'publishedAt', label: 'Published' },
        { key: 'createdAt', label: 'Created' },
      ],
      statusOptions: [
        'draft',
        'pending_review',
        'approved',
        'scheduled',
        'publishing',
        'published',
        'failed',
        'cancelled',
      ],
      total,
      rows: rows.map((row) => ({
        title: row.title || 'Untitled',
        contentType: row.contentType,
        status: row.status,
        scheduledAt: formatDateTime(row.scheduledAt),
        publishedAt: formatDateTime(row.publishedAt),
        createdAt: formatDateTime(row.createdAt),
      })),
    };
  }

  private async aiDetail(tenantId: string, opts: DetailOpts) {
    const where = {
      tenantId,
      createdAt: { gte: opts.from, lte: opts.to },
      ...(opts.search
        ? { title: { contains: opts.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.aiConversation.count({ where }),
      this.prisma.aiConversation.findMany({
        where,
        include: {
          membership: {
            include: {
              user: {
                select: { firstName: true, lastName: true, email: true },
              },
            },
          },
          _count: { select: { messages: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
    ]);

    return {
      columns: [
        { key: 'title', label: 'Conversation' },
        { key: 'user', label: 'User' },
        { key: 'model', label: 'Model' },
        { key: 'provider', label: 'Provider' },
        { key: 'messages', label: 'Messages' },
        { key: 'updatedAt', label: 'Last activity' },
      ],
      statusOptions: [],
      total,
      rows: rows.map((row) => ({
        title: row.title,
        user:
          fullName(
            row.membership.user.firstName,
            row.membership.user.lastName,
          ) || row.membership.user.email,
        model: row.model ?? '—',
        provider: row.provider ?? '—',
        messages: row._count.messages,
        updatedAt: formatDateTime(row.updatedAt),
      })),
    };
  }
}

type DetailOpts = {
  from: Date;
  to: Date;
  status?: string;
  search?: string;
  skip: number;
  take: number;
};

function resolveDayBounds(dateFrom: string, dateTo: string) {
  return {
    from: new Date(`${dateFrom}T00:00:00.000Z`),
    to: new Date(`${dateTo}T23:59:59.999Z`),
  };
}

function fullName(first?: string | null, last?: string | null) {
  return [first, last].filter(Boolean).join(' ').trim() || '—';
}

function formatDate(value?: Date | string | null) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateTime(value?: Date | string | null) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year}, ${hours}:${minutes}`;
}

function formatWindowLabel(dateFrom: string, dateTo: string) {
  return `${formatIsoToNg(dateFrom)} → ${formatIsoToNg(dateTo)}`;
}

function formatIsoToNg(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split('-');
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

function minutesToHours(minutes: number) {
  return Math.round((minutes / 60) * 10) / 10;
}

function money(value: unknown) {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatBytes(bytes?: number | null) {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function truncate(value: string, max: number) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}
