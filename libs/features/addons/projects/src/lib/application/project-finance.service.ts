import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { AccountingJournalLookupService } from '@saas/addon-accounting';
import {
  CreateProjectExpenseInput,
  CreateProjectIncomeInput,
  UpdateProjectExpenseInput,
  UpdateProjectIncomeInput,
} from '@saas/validation';

function formatDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

@Injectable()
export class ProjectFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly journalLookup: AccountingJournalLookupService,
  ) {}

  async getFinanceSummary(tenantId: string, projectId: string) {
    await this.requireProject(tenantId, projectId);

    const project = await this.prisma.project.findFirstOrThrow({
      where: { id: projectId, tenantId },
      select: {
        id: true,
        currency: true,
        budget: true,
        estimatedCost: true,
      },
    });

    const [expenseAgg, incomeAgg, approvedExpenseAgg, approvedExpenseCount, receivedIncomeCount] =
      await Promise.all([
        this.prisma.projectExpense.aggregate({
          where: {
            tenantId,
            projectId,
            status: { in: ['draft', 'approved'] },
          },
          _sum: { amount: true },
        }),
        this.prisma.projectIncome.aggregate({
          where: {
            tenantId,
            projectId,
            status: { in: ['draft', 'received'] },
          },
          _sum: { amount: true },
        }),
        this.prisma.projectExpense.aggregate({
          where: { tenantId, projectId, status: 'approved' },
          _sum: { amount: true },
        }),
        this.prisma.projectExpense.count({
          where: { tenantId, projectId, status: 'approved' },
        }),
        this.prisma.projectIncome.count({
          where: { tenantId, projectId, status: 'received' },
        }),
      ]);

    const postedExpenseIds = await this.getPostedIds(
      tenantId,
      'project_expense',
    );
    const postedIncomeIds = await this.getPostedIds(tenantId, 'project_income');

    const [pendingExpenses, pendingIncomes] = await Promise.all([
      this.prisma.projectExpense.count({
        where: {
          tenantId,
          projectId,
          status: 'approved',
          id: { notIn: postedExpenseIds },
        },
      }),
      this.prisma.projectIncome.count({
        where: {
          tenantId,
          projectId,
          status: 'received',
          id: { notIn: postedIncomeIds },
        },
      }),
    ]);

    const totalExpenses = Number(expenseAgg._sum.amount?.toString() ?? 0);
    const totalIncome = Number(incomeAgg._sum.amount?.toString() ?? 0);
    const actualCost = Number(approvedExpenseAgg._sum.amount?.toString() ?? 0);

    return {
      projectId,
      currency: project.currency,
      budget: project.budget ? Number(project.budget.toString()) : null,
      estimatedCost: project.estimatedCost
        ? Number(project.estimatedCost.toString())
        : null,
      actualCost,
      totalExpenses: totalExpenses.toFixed(2),
      totalIncome: totalIncome.toFixed(2),
      netPosition: (totalIncome - totalExpenses).toFixed(2),
      approvedExpenseCount,
      receivedIncomeCount,
      pendingLedgerCount: pendingExpenses + pendingIncomes,
    };
  }

  async listExpenses(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      projectId?: string;
      status?: string;
    },
  ) {
    const where: Prisma.ProjectExpenseWhereInput = {
      tenantId,
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.projectExpense.count({ where }),
      this.prisma.projectExpense.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
        include: { project: { select: { name: true } } },
      }),
    ]);

    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'project_expense',
      rows.map((row) => row.id),
    );

    return {
      data: this.journalLookup
        .enrichWithJournal(
          rows.map((row) => this.expenseToDto(row)),
          postedMap,
        ),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    } satisfies PaginatedResult<ReturnType<typeof this.expenseToDto>>;
  }

  async listIncomes(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      projectId?: string;
      status?: string;
    },
  ) {
    const where: Prisma.ProjectIncomeWhereInput = {
      tenantId,
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.projectIncome.count({ where }),
      this.prisma.projectIncome.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ incomeDate: 'desc' }, { createdAt: 'desc' }],
        include: { project: { select: { name: true } } },
      }),
    ]);

    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'project_income',
      rows.map((row) => row.id),
    );

    return {
      data: this.journalLookup.enrichWithJournal(
        rows.map((row) => this.incomeToDto(row)),
        postedMap,
      ),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    } satisfies PaginatedResult<ReturnType<typeof this.incomeToDto>>;
  }

  async createExpense(
    tenantId: string,
    projectId: string,
    input: CreateProjectExpenseInput,
    membershipId?: string,
  ) {
    await this.requireProject(tenantId, projectId);
    if (input.expenseAccountId) {
      await this.requireAccount(tenantId, input.expenseAccountId);
    }

    const reference = await this.nextExpenseReference(tenantId);
    const created = await this.prisma.projectExpense.create({
      data: {
        tenantId,
        projectId,
        reference,
        description: input.description,
        vendorName: input.vendorName,
        amount: input.amount,
        expenseDate: new Date(input.expenseDate),
        paymentMethod: input.paymentMethod ?? 'accrual',
        expenseAccountId: input.expenseAccountId,
        notes: input.notes,
        createdByMembershipId: membershipId,
      },
      include: { project: { select: { name: true } } },
    });

    return {
      ...this.expenseToDto(created),
      journalPosted: false,
      journalEntryId: null,
      journalEntryNumber: null,
    };
  }

  async createIncome(
    tenantId: string,
    projectId: string,
    input: CreateProjectIncomeInput,
    membershipId?: string,
  ) {
    await this.requireProject(tenantId, projectId);
    if (input.revenueAccountId) {
      await this.requireAccount(tenantId, input.revenueAccountId);
    }

    const reference = await this.nextIncomeReference(tenantId);
    const created = await this.prisma.projectIncome.create({
      data: {
        tenantId,
        projectId,
        reference,
        description: input.description,
        payerName: input.payerName,
        amount: input.amount,
        incomeDate: new Date(input.incomeDate),
        revenueAccountId: input.revenueAccountId,
        notes: input.notes,
        createdByMembershipId: membershipId,
      },
      include: { project: { select: { name: true } } },
    });

    return {
      ...this.incomeToDto(created),
      journalPosted: false,
      journalEntryId: null,
      journalEntryNumber: null,
    };
  }

  async updateExpense(
    tenantId: string,
    id: string,
    input: UpdateProjectExpenseInput,
  ) {
    const expense = await this.requireExpense(tenantId, id);
    if (expense.status !== 'draft') {
      throw new BadRequestException('Only draft expenses can be edited');
    }
    if (input.expenseAccountId) {
      await this.requireAccount(tenantId, input.expenseAccountId);
    }

    const updated = await this.prisma.projectExpense.update({
      where: { id },
      data: {
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.vendorName !== undefined
          ? { vendorName: input.vendorName }
          : {}),
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.expenseDate !== undefined
          ? { expenseDate: new Date(input.expenseDate) }
          : {}),
        ...(input.paymentMethod !== undefined
          ? { paymentMethod: input.paymentMethod }
          : {}),
        ...(input.expenseAccountId !== undefined
          ? { expenseAccountId: input.expenseAccountId }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: { project: { select: { name: true } } },
    });

    return this.enrichExpense(tenantId, updated);
  }

  async updateIncome(
    tenantId: string,
    id: string,
    input: UpdateProjectIncomeInput,
  ) {
    const income = await this.requireIncome(tenantId, id);
    if (income.status !== 'draft') {
      throw new BadRequestException('Only draft income entries can be edited');
    }
    if (input.revenueAccountId) {
      await this.requireAccount(tenantId, input.revenueAccountId);
    }

    const updated = await this.prisma.projectIncome.update({
      where: { id },
      data: {
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.payerName !== undefined ? { payerName: input.payerName } : {}),
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.incomeDate !== undefined
          ? { incomeDate: new Date(input.incomeDate) }
          : {}),
        ...(input.revenueAccountId !== undefined
          ? { revenueAccountId: input.revenueAccountId }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: { project: { select: { name: true } } },
    });

    return this.enrichIncome(tenantId, updated);
  }

  async approveExpense(tenantId: string, id: string) {
    const expense = await this.requireExpense(tenantId, id);
    if (expense.status !== 'draft') {
      throw new BadRequestException('Only draft expenses can be approved');
    }

    const amount = Number(expense.amount.toString());

    await this.prisma.$transaction(async (tx) => {
      await tx.projectExpense.update({
        where: { id },
        data: { status: 'approved' },
      });
      const project = await tx.project.findFirstOrThrow({
        where: { id: expense.projectId },
        select: { actualCost: true },
      });
      const current = Number(project.actualCost?.toString() ?? 0);
      await tx.project.update({
        where: { id: expense.projectId },
        data: { actualCost: current + amount },
      });
    });

    const updated = await this.prisma.projectExpense.findFirstOrThrow({
      where: { id },
      include: { project: { select: { name: true } } },
    });

    return this.enrichExpense(tenantId, updated);
  }

  async receiveIncome(tenantId: string, id: string) {
    const income = await this.requireIncome(tenantId, id);
    if (income.status !== 'draft') {
      throw new BadRequestException(
        'Only draft income entries can be marked received',
      );
    }

    const updated = await this.prisma.projectIncome.update({
      where: { id },
      data: { status: 'received' },
      include: { project: { select: { name: true } } },
    });

    return this.enrichIncome(tenantId, updated);
  }

  async voidExpense(tenantId: string, id: string) {
    const expense = await this.requireExpense(tenantId, id);
    if (expense.status === 'void') {
      throw new BadRequestException('Expense is already void');
    }

    const posted = await this.journalLookup.getPostedMap(
      tenantId,
      'project_expense',
      [id],
    );
    if (posted.has(id)) {
      throw new BadRequestException(
        'Posted expenses cannot be voided. Void the journal entry first.',
      );
    }

    const amount = Number(expense.amount.toString());
    const wasApproved = expense.status === 'approved';

    await this.prisma.$transaction(async (tx) => {
      await tx.projectExpense.update({
        where: { id },
        data: { status: 'void' },
      });
      if (wasApproved) {
        const project = await tx.project.findFirstOrThrow({
          where: { id: expense.projectId },
          select: { actualCost: true },
        });
        const current = Number(project.actualCost?.toString() ?? 0);
        await tx.project.update({
          where: { id: expense.projectId },
          data: { actualCost: Math.max(0, current - amount) },
        });
      }
    });

    const updated = await this.prisma.projectExpense.findFirstOrThrow({
      where: { id },
      include: { project: { select: { name: true } } },
    });

    return this.enrichExpense(tenantId, updated);
  }

  async voidIncome(tenantId: string, id: string) {
    const income = await this.requireIncome(tenantId, id);
    if (income.status === 'void') {
      throw new BadRequestException('Income entry is already void');
    }

    const posted = await this.journalLookup.getPostedMap(
      tenantId,
      'project_income',
      [id],
    );
    if (posted.has(id)) {
      throw new BadRequestException(
        'Posted income cannot be voided. Void the journal entry first.',
      );
    }

    const updated = await this.prisma.projectIncome.update({
      where: { id },
      data: { status: 'void' },
      include: { project: { select: { name: true } } },
    });

    return this.enrichIncome(tenantId, updated);
  }

  private async enrichExpense(
    tenantId: string,
    row: Prisma.ProjectExpenseGetPayload<{
      include: { project: { select: { name: true } } };
    }>,
  ) {
    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'project_expense',
      [row.id],
    );
    return this.journalLookup.enrichWithJournal(
      [this.expenseToDto(row)],
      postedMap,
    )[0];
  }

  private async enrichIncome(
    tenantId: string,
    row: Prisma.ProjectIncomeGetPayload<{
      include: { project: { select: { name: true } } };
    }>,
  ) {
    const postedMap = await this.journalLookup.getPostedMap(
      tenantId,
      'project_income',
      [row.id],
    );
    return this.journalLookup.enrichWithJournal(
      [this.incomeToDto(row)],
      postedMap,
    )[0];
  }

  private expenseToDto(
    row: Prisma.ProjectExpenseGetPayload<{
      include: { project: { select: { name: true } } };
    }>,
  ) {
    return {
      id: row.id,
      projectId: row.projectId,
      projectName: row.project?.name,
      reference: row.reference,
      description: row.description,
      vendorName: row.vendorName,
      amount: row.amount.toString(),
      expenseDate: formatDate(row.expenseDate),
      paymentMethod: row.paymentMethod,
      status: row.status,
      expenseAccountId: row.expenseAccountId,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private incomeToDto(
    row: Prisma.ProjectIncomeGetPayload<{
      include: { project: { select: { name: true } } };
    }>,
  ) {
    return {
      id: row.id,
      projectId: row.projectId,
      projectName: row.project?.name,
      reference: row.reference,
      description: row.description,
      payerName: row.payerName,
      amount: row.amount.toString(),
      incomeDate: formatDate(row.incomeDate),
      status: row.status,
      revenueAccountId: row.revenueAccountId,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private async nextExpenseReference(tenantId: string) {
    const count = await this.prisma.projectExpense.count({ where: { tenantId } });
    return `EXP-${String(count + 1).padStart(5, '0')}`;
  }

  private async nextIncomeReference(tenantId: string) {
    const count = await this.prisma.projectIncome.count({ where: { tenantId } });
    return `INC-${String(count + 1).padStart(5, '0')}`;
  }

  private async getPostedIds(
    tenantId: string,
    sourceType: 'project_expense' | 'project_income',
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

  private async requireProject(tenantId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, tenantId },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  private async requireExpense(tenantId: string, id: string) {
    const expense = await this.prisma.projectExpense.findFirst({
      where: { id, tenantId },
    });
    if (!expense) {
      throw new NotFoundException('Project expense not found');
    }
    return expense;
  }

  private async requireIncome(tenantId: string, id: string) {
    const income = await this.prisma.projectIncome.findFirst({
      where: { id, tenantId },
    });
    if (!income) {
      throw new NotFoundException('Project income not found');
    }
    return income;
  }

  private async requireAccount(tenantId: string, accountId: string) {
    const account = await this.prisma.accountingAccount.findFirst({
      where: { id: accountId, tenantId, isActive: true },
    });
    if (!account) {
      throw new NotFoundException('GL account not found');
    }
    return account;
  }
}
