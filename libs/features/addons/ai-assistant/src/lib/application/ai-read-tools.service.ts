import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import type { AiToolContext } from '../domain/ai.types';

const CRM_READ = 'crm:read';
const HR_READ = 'hr:read';
const LEAVE_READ = 'leave:read';
const PAYROLL_READ = 'payroll:read';
const WORKFLOW_APPROVE = 'workflow:approve';
const WORKFLOW_READ = 'workflow:read';
const ACCOUNTING_READ = 'accounting:read';

function hasPermission(context: AiToolContext, slug: string) {
  return context.permissions.includes(slug);
}

function fullName(
  person?: { firstName?: string | null; lastName?: string | null } | null,
) {
  return [person?.firstName, person?.lastName].filter(Boolean).join(' ').trim() || null;
}

function startOfMonth(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class AiReadToolsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDailyBriefing(context: AiToolContext) {
    const insights: Array<Record<string, unknown>> = [];
    const summary: string[] = [];

    if (hasPermission(context, WORKFLOW_APPROVE)) {
      const pending = await this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          status: 'pending_approval',
          currentAssigneeEmployeeId: context.employeeId ?? undefined,
        },
      });
      if (pending > 0) {
        summary.push(`${pending} pending approval${pending === 1 ? '' : 's'}`);
      }

      const slaBreaches = await this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          status: 'pending_approval',
          submittedAt: { lt: daysAgo(5) },
        },
      });
      if (slaBreaches > 0) {
        summary.push(`${slaBreaches} workflow request${slaBreaches === 1 ? '' : 's'} waiting more than 5 days`);
        insights.push({
          title: 'Approval bottleneck',
          description: `${slaBreaches} request(s) have been pending for more than 5 days.`,
          severity: slaBreaches >= 3 ? 'warning' : 'info',
          source: 'workflow_requests',
        });
      }
    }

    if (hasPermission(context, CRM_READ)) {
      const overdueInvoices = await this.prisma.crmInvoice.count({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          OR: [
            { status: 'overdue' },
            {
              status: { in: ['sent', 'partly_paid'] },
              dueDate: { lt: new Date() },
            },
          ],
        },
      });
      if (overdueInvoices > 0) {
        summary.push(`${overdueInvoices} overdue invoice${overdueInvoices === 1 ? '' : 's'}`);
        insights.push({
          title: 'Overdue invoices',
          description: `${overdueInvoices} invoice(s) are past due and may need follow-up.`,
          severity: overdueInvoices >= 5 ? 'warning' : 'info',
          source: 'crm_invoices',
        });
      }
    }

    if (hasPermission(context, WORKFLOW_READ) && context.employeeId) {
      const myRequests = await this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          requesterEmployeeId: context.employeeId,
          status: { in: ['pending_approval', 'submitted'] },
        },
      });
      if (myRequests > 0) {
        summary.push(`${myRequests} of your requests awaiting action`);
      }
    }

    if (hasPermission(context, LEAVE_READ)) {
      const pendingLeave = await this.prisma.hrLeaveApplication.count({
        where: { tenantId: context.tenantId, status: 'pending' },
      });
      if (pendingLeave > 0) {
        summary.push(`${pendingLeave} pending leave request${pendingLeave === 1 ? '' : 's'}`);
      }
    }

    if (summary.length === 0) {
      summary.push('No urgent items based on the data you can access.');
    }

    return {
      summary,
      insights,
      generatedAt: new Date().toISOString(),
      fabricated: false,
    };
  }

  async getPendingApprovals(context: AiToolContext, limit: number) {
    const rows = await this.prisma.workflowRequest.findMany({
      where: {
        tenantId: context.tenantId,
        status: 'pending_approval',
        currentAssigneeEmployeeId: context.employeeId ?? undefined,
      },
      orderBy: { submittedAt: 'asc' },
      take: limit,
      select: {
        id: true,
        referenceNumber: true,
        title: true,
        status: true,
        amount: true,
        currency: true,
        submittedAt: true,
        requesterEmployee: { select: { firstName: true, lastName: true } },
      },
    });

    return {
      count: rows.length,
      items: rows.map((row) => ({
        id: row.id,
        referenceNumber: row.referenceNumber,
        title: row.title,
        status: row.status,
        amount: row.amount?.toString() ?? null,
        currency: row.currency,
        submittedAt: row.submittedAt?.toISOString() ?? null,
        requesterName: fullName(row.requesterEmployee),
      })),
    };
  }

  async getWorkflowStatus(context: AiToolContext, input: Record<string, unknown>) {
    const requestId = typeof input['requestId'] === 'string' ? input['requestId'] : undefined;
    const referenceNumber =
      typeof input['referenceNumber'] === 'string' ? input['referenceNumber'] : undefined;

    if (!requestId && !referenceNumber) {
      return { found: false, error: 'Provide requestId or referenceNumber' };
    }

    const row = await this.prisma.workflowRequest.findFirst({
      where: {
        tenantId: context.tenantId,
        ...(requestId ? { id: requestId } : {}),
        ...(referenceNumber ? { referenceNumber } : {}),
      },
      include: {
        workflowType: { select: { name: true, code: true } },
        steps: {
          orderBy: { stepOrder: 'asc' },
          include: { assignee: { select: { firstName: true, lastName: true } } },
        },
        actions: { orderBy: { createdAt: 'desc' }, take: 12 },
        requesterEmployee: { select: { firstName: true, lastName: true } },
        currentAssignee: { select: { firstName: true, lastName: true } },
      },
    });

    if (!row) {
      return { found: false };
    }

    const outstanding = row.steps.find((step) => step.status === 'active');

    return {
      found: true,
      id: row.id,
      referenceNumber: row.referenceNumber,
      title: row.title,
      status: row.status,
      workflowType: row.workflowType.name,
      amount: row.amount?.toString() ?? null,
      currency: row.currency,
      requesterName: fullName(row.requesterEmployee),
      currentAssigneeName: fullName(row.currentAssignee),
      outstandingAction: outstanding
        ? `Awaiting ${fullName(outstanding.assignee) ?? 'assignee'} at step ${outstanding.stepOrder}`
        : row.status,
      steps: row.steps.map((step) => ({
        stepOrder: step.stepOrder,
        status: step.status,
        assigneeName: fullName(step.assignee),
        completedAt: step.completedAt?.toISOString() ?? null,
      })),
      recentActions: row.actions.map((action) => ({
        actionType: action.actionType,
        createdAt: action.createdAt.toISOString(),
        comment: action.comment,
      })),
    };
  }

  async searchWorkflowRequests(context: AiToolContext, input: Record<string, unknown>) {
    const status = typeof input['status'] === 'string' ? input['status'] : undefined;
    const query = typeof input['query'] === 'string' ? input['query'].trim() : '';
    const limit = Math.min(Number(input['limit'] ?? 20), 50);

    const rows = await this.prisma.workflowRequest.findMany({
      where: {
        tenantId: context.tenantId,
        ...(status ? { status: status as never } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { referenceNumber: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        referenceNumber: true,
        title: true,
        status: true,
        amount: true,
        currency: true,
        updatedAt: true,
      },
    });

    return {
      count: rows.length,
      items: rows.map((row) => ({
        ...row,
        amount: row.amount?.toString() ?? null,
        updatedAt: row.updatedAt.toISOString(),
      })),
    };
  }

  async summarizeWorkflowRequest(context: AiToolContext, input: Record<string, unknown>) {
    const detail = await this.getWorkflowStatus(context, input);
    if (!detail.found) {
      return detail;
    }

    return {
      ...detail,
      summary: [
        `${detail.referenceNumber}: ${detail.title}`,
        `Status: ${detail.status}`,
        detail.amount ? `Amount: ${detail.currency} ${detail.amount}` : null,
        `Requester: ${detail.requesterName ?? '—'}`,
        `Outstanding: ${detail.outstandingAction}`,
      ].filter(Boolean),
    };
  }

  async searchInvoices(context: AiToolContext, input: Record<string, unknown>) {
    const query = typeof input['query'] === 'string' ? input['query'].trim() : '';
    const overdueOnly = Boolean(input['overdueOnly']);
    const minAmount = Number(input['minAmount'] ?? 0);
    const limit = Math.min(Number(input['limit'] ?? 20), 50);

    const rows = await this.prisma.crmInvoice.findMany({
      where: {
        tenantId: context.tenantId,
        deletedAt: null,
        ...(minAmount > 0 ? { totalAmount: { gte: minAmount } } : {}),
        ...(overdueOnly
          ? {
              OR: [
                { status: 'overdue' },
                {
                  status: { in: ['sent', 'partly_paid'] },
                  dueDate: { lt: new Date() },
                },
              ],
            }
          : {}),
        ...(query
          ? {
              OR: [
                { invoiceNumber: { contains: query, mode: 'insensitive' } },
                { title: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { dueDate: 'asc' },
      take: limit,
      include: {
        contact: { select: { firstName: true, lastName: true, company: true } },
      },
    });

    return {
      count: rows.length,
      items: rows.map((row) => ({
        id: row.id,
        invoiceNumber: row.invoiceNumber,
        title: row.title,
        status: row.status,
        totalAmount: row.totalAmount.toString(),
        paidAmount: row.paidAmount.toString(),
        dueDate: row.dueDate?.toISOString() ?? null,
        customer:
          fullName(row.contact) || row.contact?.company || null,
      })),
    };
  }

  async getInvoice(context: AiToolContext, input: Record<string, unknown>) {
    const invoiceId = typeof input['invoiceId'] === 'string' ? input['invoiceId'] : undefined;
    const invoiceNumber =
      typeof input['invoiceNumber'] === 'string' ? input['invoiceNumber'] : undefined;

    const row = await this.prisma.crmInvoice.findFirst({
      where: {
        tenantId: context.tenantId,
        deletedAt: null,
        ...(invoiceId ? { id: invoiceId } : {}),
        ...(invoiceNumber ? { invoiceNumber } : {}),
      },
      include: {
        contact: { select: { firstName: true, lastName: true, company: true, email: true } },
        lineItems: { orderBy: { sortOrder: 'asc' }, take: 20 },
      },
    });

    if (!row) {
      return { found: false };
    }

    const outstanding = Number(row.totalAmount) - Number(row.paidAmount);

    return {
      found: true,
      id: row.id,
      invoiceNumber: row.invoiceNumber,
      title: row.title,
      status: row.status,
      totalAmount: row.totalAmount.toString(),
      paidAmount: row.paidAmount.toString(),
      outstandingAmount: outstanding.toFixed(2),
      dueDate: row.dueDate?.toISOString() ?? null,
      invoiceDate: row.invoiceDate?.toISOString() ?? null,
      customer: fullName(row.contact) || row.contact?.company || null,
      customerEmail: row.contact?.email ?? null,
      notes: row.notes,
      lineItems: row.lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity.toString(),
        lineTotal: item.lineTotal.toString(),
      })),
    };
  }

  async getInvoiceSummary(context: AiToolContext, input: Record<string, unknown>) {
    const periodDays = Math.min(Number(input['periodDays'] ?? 30), 366);
    const since = daysAgo(periodDays);

    const [issued, overdue, paid] = await Promise.all([
      this.prisma.crmInvoice.aggregate({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          createdAt: { gte: since },
        },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      this.prisma.crmInvoice.aggregate({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          OR: [
            { status: 'overdue' },
            { status: { in: ['sent', 'partly_paid'] }, dueDate: { lt: new Date() } },
          ],
        },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      this.prisma.crmInvoice.aggregate({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          status: 'paid',
          paidAt: { gte: since },
        },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      periodDays,
      issuedCount: issued._count._all,
      issuedTotal: issued._sum.totalAmount?.toString() ?? '0',
      overdueCount: overdue._count._all,
      overdueTotal: overdue._sum.totalAmount?.toString() ?? '0',
      paidCount: paid._count._all,
      paidTotal: paid._sum.totalAmount?.toString() ?? '0',
      source: 'crm_invoices',
      fabricated: false,
    };
  }

  async getWorkflowPerformance(context: AiToolContext, input: Record<string, unknown>) {
    const periodDays = Math.min(Number(input['periodDays'] ?? 30), 366);
    const since = daysAgo(periodDays);

    const [submitted, approved, rejected, pending, sla] = await Promise.all([
      this.prisma.workflowRequest.count({
        where: { tenantId: context.tenantId, submittedAt: { gte: since } },
      }),
      this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          status: { in: ['approved', 'finally_approved', 'completed'] },
          finallyApprovedAt: { gte: since },
        },
      }),
      this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          status: 'rejected',
          updatedAt: { gte: since },
        },
      }),
      this.prisma.workflowRequest.count({
        where: { tenantId: context.tenantId, status: 'pending_approval' },
      }),
      this.prisma.workflowRequest.count({
        where: {
          tenantId: context.tenantId,
          status: 'pending_approval',
          submittedAt: { lt: daysAgo(5) },
        },
      }),
    ]);

    return {
      periodDays,
      submitted,
      approved,
      rejected,
      currentlyPending: pending,
      slaBreachesOver5Days: sla,
      source: 'workflow_requests',
      fabricated: false,
    };
  }

  async searchRecords(context: AiToolContext, input: Record<string, unknown>) {
    const query = String(input['query'] ?? '').trim();
    const module = typeof input['module'] === 'string' ? input['module'] : 'all';
    const limit = Math.min(Number(input['limit'] ?? 10), 25);
    const results: Array<Record<string, unknown>> = [];

    if ((module === 'crm' || module === 'all') && hasPermission(context, CRM_READ)) {
      const contacts = await this.prisma.crmContact.findMany({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { company: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          company: true,
        },
      });
      results.push(
        ...contacts.map((contact) => ({
          module: 'crm',
          type: 'contact',
          id: contact.id,
          label: fullName(contact) || contact.company || contact.email,
          email: contact.email,
        })),
      );
    }

    if ((module === 'hr' || module === 'all') && hasPermission(context, HR_READ)) {
      const employees = await this.prisma.hrEmployee.findMany({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { employeeNumber: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          employeeNumber: true,
          jobTitle: true,
          city: true,
        },
      });
      results.push(
        ...employees.map((employee) => ({
          module: 'hr',
          type: 'employee',
          id: employee.id,
          label: fullName(employee),
          email: employee.email,
          jobTitle: employee.jobTitle,
          employeeNumber: employee.employeeNumber,
          city: employee.city,
        })),
      );
    }

    return { count: results.length, items: results.slice(0, limit) };
  }

  async getEmployee(context: AiToolContext, input: Record<string, unknown>) {
    const employee = await this.findEmployee(context, input);
    if (!employee.record) {
      return employee.error
        ? { found: false, error: employee.error }
        : { found: false };
    }

    const record = employee.record;
    const yearsOfService = record.hireDate
      ? Math.floor(
          (Date.now() - record.hireDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000),
        )
      : null;

    const result: Record<string, unknown> = {
      found: true,
      id: record.id,
      name: fullName(record),
      email: record.email,
      jobTitle: record.jobTitle,
      department: record.department?.name ?? null,
      supervisor: fullName(record.supervisor),
      status: record.status,
      city: record.city,
      hireDate: record.hireDate?.toISOString() ?? null,
      yearsOfService,
      employeeNumber: record.employeeNumber,
    };

    if (hasPermission(context, PAYROLL_READ)) {
      result.baseSalary = record.baseSalary?.toString() ?? null;
      result.salaryCurrency = record.salaryCurrency;
    } else {
      result.salary = 'Hidden — payroll permission required';
    }

    return result;
  }

  async getEmployeeActivity(context: AiToolContext, input: Record<string, unknown>) {
    const employee = await this.findEmployee(context, input);
    if (!employee.record) {
      return employee.error
        ? { found: false, error: employee.error }
        : { found: false };
    }

    const record = employee.record;
    const periodDays = Math.min(Math.max(Number(input['periodDays'] ?? 30), 1), 90);
    const since = daysAgo(periodDays);
    const limit = 12;
    const name = fullName(record) || record.email || 'this employee';

    const [audits, attendance, leave, workflows, sessions, lastLoginAt] =
      await Promise.all([
        this.prisma.hrEmployeeAuditLog.findMany({
          where: {
            tenantId: context.tenantId,
            employeeId: record.id,
            createdAt: { gte: since },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          include: {
            actor: { select: { firstName: true, lastName: true } },
          },
        }),
        this.prisma.hrAttendanceEntry.findMany({
          where: {
            tenantId: context.tenantId,
            employeeId: record.id,
            workDate: { gte: since },
          },
          orderBy: { clockInAt: 'desc' },
          take: limit,
        }),
        hasPermission(context, LEAVE_READ)
          ? this.prisma.hrLeaveApplication.findMany({
              where: {
                tenantId: context.tenantId,
                employeeId: record.id,
                createdAt: { gte: since },
              },
              orderBy: { createdAt: 'desc' },
              take: limit,
            })
          : Promise.resolve([]),
        hasPermission(context, WORKFLOW_READ)
          ? this.prisma.workflowRequest.findMany({
              where: {
                tenantId: context.tenantId,
                requesterEmployeeId: record.id,
                createdAt: { gte: since },
              },
              orderBy: { createdAt: 'desc' },
              take: limit,
              select: {
                createdAt: true,
                title: true,
                status: true,
                referenceNumber: true,
              },
            })
          : Promise.resolve([]),
        record.userId
          ? this.prisma.userSession.findMany({
              where: {
                userId: record.userId,
                OR: [{ tenantId: context.tenantId }, { tenantId: null }],
                lastActiveAt: { gte: since },
              },
              orderBy: { lastActiveAt: 'desc' },
              take: 5,
              select: {
                lastActiveAt: true,
                deviceName: true,
                deviceType: true,
              },
            })
          : Promise.resolve([]),
        record.userId
          ? this.prisma.user
              .findUnique({
                where: { id: record.userId },
                select: { lastLoginAt: true },
              })
              .then((user) => user?.lastLoginAt ?? null)
          : Promise.resolve(null),
      ]);

    const items: Array<Record<string, unknown>> = [
      ...audits.map((entry) => ({
        at: entry.createdAt.toISOString(),
        type: 'HR record change',
        summary:
          entry.summary ||
          `${entry.action}${fullName(entry.actor) ? ` by ${fullName(entry.actor)}` : ''}`,
      })),
      ...attendance.map((entry) => ({
        at: entry.clockInAt.toISOString(),
        type: 'Attendance',
        summary: entry.clockOutAt
          ? `Clocked in and out on ${entry.workDate.toISOString().slice(0, 10)}`
          : `Clocked in on ${entry.workDate.toISOString().slice(0, 10)} (still open)`,
      })),
      ...leave.map((entry) => ({
        at: entry.createdAt.toISOString(),
        type: 'Leave',
        summary: `${entry.leaveType} leave ${entry.status} (${entry.startDate.toISOString().slice(0, 10)} – ${entry.endDate.toISOString().slice(0, 10)})`,
      })),
      ...workflows.map((entry) => ({
        at: entry.createdAt.toISOString(),
        type: 'Workflow',
        summary: `${entry.referenceNumber}: ${entry.title} (${entry.status})`,
      })),
      ...sessions.map((entry) => ({
        at: entry.lastActiveAt.toISOString(),
        type: 'Session',
        summary: `Active on ${entry.deviceName || entry.deviceType || 'a device'}`,
      })),
    ]
      .sort(
        (left, right) =>
          new Date(String(right.at)).getTime() - new Date(String(left.at)).getTime(),
      )
      .slice(0, 20);

    return {
      found: true,
      id: record.id,
      name,
      email: record.email,
      employeeNumber: record.employeeNumber,
      periodDays,
      lastLoginAt: lastLoginAt?.toISOString() ?? (record.userId ? null : 'No linked user account'),
      items,
      message:
        items.length > 0
          ? undefined
          : `No recorded system activity for ${name} in the last ${periodDays} days.`,
    };
  }

  private async findEmployee(
    context: AiToolContext,
    input: Record<string, unknown>,
  ) {
    const rawEmployeeId =
      typeof input['employeeId'] === 'string' ? input['employeeId'].trim() : '';
    const email = typeof input['email'] === 'string' ? input['email'].trim() : '';
    const rawQuery = typeof input['query'] === 'string' ? input['query'].trim() : '';
    const employeeId = UUID_RE.test(rawEmployeeId) ? rawEmployeeId : '';
    const query = email || rawQuery || (!employeeId ? rawEmployeeId : '');

    if (!employeeId && !query) {
      return {
        record: null,
        error: 'Please provide an employee name, email, or ID.',
      };
    }

    const record = await this.prisma.hrEmployee.findFirst({
      where: {
        tenantId: context.tenantId,
        deletedAt: null,
        ...(employeeId ? { id: employeeId } : {}),
        ...(!employeeId && query
          ? {
              OR: [
                { firstName: { contains: query, mode: 'insensitive' } },
                { lastName: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } },
                { employeeNumber: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        department: { select: { name: true } },
        supervisor: { select: { firstName: true, lastName: true } },
      },
    });

    return { record };
  }

  async getLeaveSummary(context: AiToolContext, input: Record<string, unknown>) {
    const periodDays = Math.min(Number(input['periodDays'] ?? 30), 366);
    const since = daysAgo(periodDays);

    const [pending, approved, rejected] = await Promise.all([
      this.prisma.hrLeaveApplication.count({
        where: { tenantId: context.tenantId, status: 'pending' },
      }),
      this.prisma.hrLeaveApplication.count({
        where: {
          tenantId: context.tenantId,
          status: 'approved',
          createdAt: { gte: since },
        },
      }),
      this.prisma.hrLeaveApplication.count({
        where: {
          tenantId: context.tenantId,
          status: 'rejected',
          createdAt: { gte: since },
        },
      }),
    ]);

    return {
      periodDays,
      pending,
      approved,
      rejected,
      source: 'hr_leave_applications',
      fabricated: false,
    };
  }

  async getAccountingSummary(context: AiToolContext) {
    const since = startOfMonth();
    const entries = await this.prisma.accountingJournalEntry.count({
      where: { tenantId: context.tenantId, createdAt: { gte: since } },
    });

    return {
      journalEntriesThisMonth: entries,
      periodStart: since.toISOString(),
      source: 'accounting_journal_entries',
      fabricated: false,
    };
  }

  prepareLeaveRequest(context: AiToolContext, input: Record<string, unknown>) {
    const leaveType = String(input['leaveType'] ?? 'annual');
    const startDate = String(input['startDate'] ?? '');
    const endDate = String(input['endDate'] ?? '');
    const reason = typeof input['reason'] === 'string' ? input['reason'] : null;

    return {
      status: 'draft',
      executed: false,
      message:
        'Leave request draft prepared. It has not been submitted. Confirm if you want a human to create it from the Leave module.',
      draft: {
        employeeId: context.employeeId,
        leaveType,
        startDate,
        endDate,
        reason,
      },
    };
  }
}
