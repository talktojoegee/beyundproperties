import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';

export type PendingPostingSourceType =
  | 'crm_invoice'
  | 'crm_payment'
  | 'project_expense'
  | 'project_income'
  | 'payroll_run'
  | 'lease_payment';

export interface PendingPostingItem {
  id: string;
  sourceType: PendingPostingSourceType;
  reference: string;
  description: string;
  customerName: string | null;
  amount: string;
  transactionDate: Date;
  status: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  projectId: string | null;
  projectName: string | null;
  paymentMethod?: string | null;
}

@Injectable()
export class AccountingPostingsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPending(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      sourceType?: PendingPostingSourceType;
      search?: string;
    },
  ): Promise<
    PaginatedResult<
      Omit<PendingPostingItem, 'transactionDate'> & { transactionDate: string }
    >
  > {
    const postedInvoiceIds = await this.getPostedSourceIds(
      tenantId,
      'crm_invoice',
    );
    const postedPaymentIds = await this.getPostedSourceIds(
      tenantId,
      'crm_payment',
    );
    const postedExpenseIds = await this.getPostedSourceIds(
      tenantId,
      'project_expense',
    );
    const postedIncomeIds = await this.getPostedSourceIds(
      tenantId,
      'project_income',
    );
    const postedPayrollRunIds = await this.getPostedSourceIds(
      tenantId,
      'payroll_run',
    );
    const postedLeasePaymentIds = await this.getPostedSourceIds(
      tenantId,
      'lease_payment',
    );
    const search = query.search?.trim().toLowerCase();

    const items: PendingPostingItem[] = [];

    if (!query.sourceType || query.sourceType === 'crm_invoice') {
      const invoices = await this.prisma.crmInvoice.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: { notIn: ['draft', 'cancelled'] },
          id: { notIn: postedInvoiceIds },
        },
        include: {
          contact: true,
          lead: true,
        },
        orderBy: [{ invoiceDate: 'desc' }, { createdAt: 'desc' }],
      });

      for (const invoice of invoices) {
        const customerName = invoice.contact
          ? `${invoice.contact.firstName} ${invoice.contact.lastName}`.trim()
          : (invoice.lead?.title ?? null);
        const reference = invoice.invoiceNumber;
        const description = invoice.title;

        if (
          search &&
          ![
            reference,
            description,
            customerName ?? '',
            invoice.contact?.company ?? '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: invoice.id,
          sourceType: 'crm_invoice',
          reference,
          description,
          customerName,
          amount: invoice.totalAmount.toString(),
          transactionDate:
            invoice.invoiceDate ?? invoice.issuedAt ?? invoice.createdAt,
          status: invoice.status,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          projectId: null,
          projectName: null,
        });
      }
    }

    if (!query.sourceType || query.sourceType === 'crm_payment') {
      const payments = await this.prisma.crmPayment.findMany({
        where: {
          tenantId,
          status: 'completed',
          id: { notIn: postedPaymentIds },
        },
        include: {
          invoice: true,
          contact: true,
          lead: true,
        },
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      });

      for (const payment of payments) {
        const customerName = payment.contact
          ? `${payment.contact.firstName} ${payment.contact.lastName}`.trim()
          : (payment.lead?.title ?? null);
        const reference =
          payment.reference ?? payment.invoice?.invoiceNumber ?? payment.id;
        const description = payment.invoice
          ? `Payment for ${payment.invoice.invoiceNumber}`
          : 'CRM payment';

        if (
          search &&
          ![
            reference,
            description,
            customerName ?? '',
            payment.invoice?.invoiceNumber ?? '',
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: payment.id,
          sourceType: 'crm_payment',
          reference,
          description,
          customerName,
          amount: payment.amount.toString(),
          transactionDate: payment.paidAt ?? payment.createdAt,
          status: payment.status,
          invoiceId: payment.invoiceId,
          invoiceNumber: payment.invoice?.invoiceNumber ?? null,
          projectId: null,
          projectName: null,
        });
      }
    }

    if (!query.sourceType || query.sourceType === 'project_expense') {
      const expenses = await this.prisma.projectExpense.findMany({
        where: {
          tenantId,
          status: 'approved',
          id: { notIn: postedExpenseIds },
        },
        include: { project: { select: { name: true } } },
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
      });

      for (const expense of expenses) {
        const reference = expense.reference;
        const description = expense.description;
        const customerName = expense.vendorName;
        const projectName = expense.project.name;

        if (
          search &&
          ![
            reference,
            description,
            customerName ?? '',
            projectName,
            expense.paymentMethod,
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: expense.id,
          sourceType: 'project_expense',
          reference,
          description,
          customerName,
          amount: expense.amount.toString(),
          transactionDate: expense.expenseDate,
          status: expense.status,
          invoiceId: null,
          invoiceNumber: null,
          projectId: expense.projectId,
          projectName,
          paymentMethod: expense.paymentMethod,
        });
      }
    }

    if (!query.sourceType || query.sourceType === 'project_income') {
      const incomes = await this.prisma.projectIncome.findMany({
        where: {
          tenantId,
          status: 'received',
          id: { notIn: postedIncomeIds },
        },
        include: { project: { select: { name: true } } },
        orderBy: [{ incomeDate: 'desc' }, { createdAt: 'desc' }],
      });

      for (const income of incomes) {
        const reference = income.reference;
        const description = income.description;
        const customerName = income.payerName;
        const projectName = income.project.name;

        if (
          search &&
          ![reference, description, customerName ?? '', projectName]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: income.id,
          sourceType: 'project_income',
          reference,
          description,
          customerName,
          amount: income.amount.toString(),
          transactionDate: income.incomeDate,
          status: income.status,
          invoiceId: null,
          invoiceNumber: null,
          projectId: income.projectId,
          projectName,
        });
      }
    }

    if (!query.sourceType || query.sourceType === 'payroll_run') {
      const runs = await this.prisma.payrollRun.findMany({
        where: {
          tenantId,
          status: 'paid',
          id: { notIn: postedPayrollRunIds },
        },
        orderBy: [{ payDate: 'desc' }, { paidAt: 'desc' }],
      });

      const runIds = runs.map((run) => run.id);
      const employerPensionByRun = new Map<string, number>();

      if (runIds.length) {
        const pensionTotals = await this.prisma.hrPayslip.groupBy({
          by: ['payrollRunId'],
          where: {
            tenantId,
            payrollRunId: { in: runIds },
          },
          _sum: { pensionEmployer: true },
        });

        for (const row of pensionTotals) {
          if (!row.payrollRunId) continue;
          employerPensionByRun.set(
            row.payrollRunId,
            Number(row._sum.pensionEmployer ?? 0),
          );
        }
      }

      for (const run of runs) {
        const periodStart = run.periodStart.toISOString().slice(0, 10);
        const periodEnd = run.periodEnd.toISOString().slice(0, 10);
        const reference =
          run.label?.trim() || `PR-${run.id.slice(0, 8).toUpperCase()}`;
        const description = `Payroll ${periodStart} – ${periodEnd} (${run.employeeCount} employees)`;
        const employerPension = employerPensionByRun.get(run.id) ?? 0;
        const amount = (Number(run.totalGross) + employerPension).toFixed(2);

        if (
          search &&
          ![reference, description, periodStart, periodEnd, run.status]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: run.id,
          sourceType: 'payroll_run',
          reference,
          description,
          customerName: null,
          amount,
          transactionDate: run.paidAt ?? run.payDate,
          status: run.status,
          invoiceId: null,
          invoiceNumber: null,
          projectId: null,
          projectName: null,
        });
      }
    }

    if (!query.sourceType || query.sourceType === 'lease_payment') {
      const leasePayments = await this.prisma.leasePayment.findMany({
        where: {
          tenantId,
          deletedAt: null,
          postedToGl: false,
          id: { notIn: postedLeasePaymentIds },
        },
        include: {
          lease: {
            include: {
              unit: { select: { unitNumber: true } },
              resident: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: [{ paidAt: 'desc' }],
      });

      for (const payment of leasePayments) {
        const customerName =
          `${payment.lease.resident.firstName} ${payment.lease.resident.lastName}`.trim();
        const typeLabel =
          payment.type === 'deposit'
            ? 'Deposit'
            : payment.type === 'balance'
              ? 'Rent balance'
              : 'Annual rent';
        const reference =
          payment.reference?.trim() ||
          `LP-${payment.id.slice(0, 8).toUpperCase()}`;
        const description = `${typeLabel} — ${payment.lease.unit.unitNumber}`;

        if (
          search &&
          ![reference, description, customerName, payment.type, payment.method]
            .join(' ')
            .toLowerCase()
            .includes(search)
        ) {
          continue;
        }

        items.push({
          id: payment.id,
          sourceType: 'lease_payment',
          reference,
          description,
          customerName,
          amount: payment.amount.toString(),
          transactionDate: payment.paidAt,
          status: payment.postedToGl ? 'posted' : 'pending',
          invoiceId: null,
          invoiceNumber: null,
          projectId: null,
          projectName: null,
          paymentMethod: payment.method,
        });
      }
    }

    items.sort(
      (left, right) =>
        right.transactionDate.getTime() - left.transactionDate.getTime(),
    );

    const total = items.length;
    const start = (query.page - 1) * query.limit;
    const data = items.slice(start, start + query.limit).map((item) => ({
      ...item,
      transactionDate: item.transactionDate.toISOString().slice(0, 10),
    }));

    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getPendingSummary(tenantId: string) {
    const [
      invoiceCount,
      paymentCount,
      projectExpenseCount,
      projectIncomeCount,
      payrollRunCount,
      leasePaymentCount,
    ] = await Promise.all([
      this.countPendingInvoices(tenantId),
      this.countPendingPayments(tenantId),
      this.countPendingProjectExpenses(tenantId),
      this.countPendingProjectIncomes(tenantId),
      this.countPendingPayrollRuns(tenantId),
      this.countPendingLeasePayments(tenantId),
    ]);

    return {
      invoiceCount,
      paymentCount,
      projectExpenseCount,
      projectIncomeCount,
      payrollRunCount,
      leasePaymentCount,
      totalCount:
        invoiceCount +
        paymentCount +
        projectExpenseCount +
        projectIncomeCount +
        payrollRunCount +
        leasePaymentCount,
    };
  }

  private async countPendingInvoices(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'crm_invoice');
    return this.prisma.crmInvoice.count({
      where: {
        tenantId,
        deletedAt: null,
        status: { notIn: ['draft', 'cancelled'] },
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingPayments(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'crm_payment');
    return this.prisma.crmPayment.count({
      where: {
        tenantId,
        status: 'completed',
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingProjectExpenses(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(
      tenantId,
      'project_expense',
    );
    return this.prisma.projectExpense.count({
      where: {
        tenantId,
        status: 'approved',
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingProjectIncomes(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'project_income');
    return this.prisma.projectIncome.count({
      where: {
        tenantId,
        status: 'received',
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingPayrollRuns(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'payroll_run');
    return this.prisma.payrollRun.count({
      where: {
        tenantId,
        status: 'paid',
        id: { notIn: postedIds },
      },
    });
  }

  private async countPendingLeasePayments(tenantId: string) {
    const postedIds = await this.getPostedSourceIds(tenantId, 'lease_payment');
    return this.prisma.leasePayment.count({
      where: {
        tenantId,
        deletedAt: null,
        postedToGl: false,
        id: { notIn: postedIds },
      },
    });
  }

  private async getPostedSourceIds(
    tenantId: string,
    sourceType: PendingPostingSourceType,
  ) {
    const entries = await this.prisma.accountingJournalEntry.findMany({
      where: {
        tenantId,
        sourceType,
        status: 'posted',
        sourceId: { not: null },
      },
      select: { sourceId: true },
    });

    return entries
      .map((entry) => entry.sourceId)
      .filter((id): id is string => Boolean(id));
  }
}
