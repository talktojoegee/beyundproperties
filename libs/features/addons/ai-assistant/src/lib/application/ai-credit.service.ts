import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService, Prisma } from '@saas/database';

@Injectable()
export class AiCreditService {
  private readonly logger = new Logger(AiCreditService.name);

  private readonly paystackSecretKey: string | undefined;
  private readonly paystackPublicKey: string | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.paystackSecretKey = this.configService.get<string>(
      'PAYSTACK_SECRET_KEY',
    );
    this.paystackPublicKey = this.configService.get<string>(
      'PAYSTACK_PUBLIC_KEY',
    );
  }

  async getBalance(tenantId: string, membershipId: string) {
    const balance = await this.prisma.aiCreditBalance.findUnique({
      where: { membershipId },
    });

    if (!balance) {
      return {
        tenantId,
        membershipId,
        balance: '0',
        totalPurchased: '0',
        totalUsed: '0',
      };
    }

    return {
      tenantId,
      membershipId,
      balance: balance.balance.toString(),
      totalPurchased: balance.totalPurchased.toString(),
      totalUsed: balance.totalUsed.toString(),
    };
  }

  async getSettings() {
    let settings = await this.prisma.aiCreditSettings.findUnique({
      where: { id: 'global' },
    });

    if (!settings) {
      settings = await this.prisma.aiCreditSettings.create({
        data: { id: 'global' },
      });
    }

    return {
      creditsPerPrompt: settings.creditsPerPrompt.toString(),
      creditsPerToolCall: settings.creditsPerToolCall.toString(),
      freeMonthlyCredits: settings.freeMonthlyCredits.toString(),
      lowBalanceThreshold: settings.lowBalanceThreshold.toString(),
    };
  }

  async updateSettings(input: {
    creditsPerPrompt?: number;
    creditsPerToolCall?: number;
    freeMonthlyCredits?: number;
    lowBalanceThreshold?: number;
  }) {
    const data: Record<string, unknown> = {};
    if (input.creditsPerPrompt != null)
      data.creditsPerPrompt = new Prisma.Decimal(input.creditsPerPrompt);
    if (input.creditsPerToolCall != null)
      data.creditsPerToolCall = new Prisma.Decimal(input.creditsPerToolCall);
    if (input.freeMonthlyCredits != null)
      data.freeMonthlyCredits = new Prisma.Decimal(input.freeMonthlyCredits);
    if (input.lowBalanceThreshold != null)
      data.lowBalanceThreshold = new Prisma.Decimal(input.lowBalanceThreshold);

    await this.prisma.aiCreditSettings.upsert({
      where: { id: 'global' },
      create: { id: 'global', ...data },
      update: data,
    });

    return this.getSettings();
  }

  async assertSufficientCredits(membershipId: string): Promise<void> {
    const settings = await this.getSettings();
    const creditsNeeded = Number(settings.creditsPerPrompt);
    await this.assertCreditsForAmount(membershipId, creditsNeeded);
  }

  async ensureMonthlyFreeCredits(
    tenantId: string,
    membershipId: string,
  ): Promise<void> {
    const settings = await this.getSettings();
    const freeAmount = Number(settings.freeMonthlyCredits);
    if (freeAmount <= 0) {
      return;
    }

    const balance = await this.prisma.aiCreditBalance.findUnique({
      where: { membershipId },
    });
    const currentBalance = balance ? Number(balance.balance) : 0;
    const creditsNeeded = Number(settings.creditsPerPrompt);
    if (currentBalance >= creditsNeeded) {
      return;
    }

    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);

    const existingGrant = await this.prisma.aiCreditTransaction.findFirst({
      where: {
        membershipId,
        type: 'bonus',
        createdAt: { gte: monthStart },
        description: 'Monthly free AI credits',
      },
    });
    if (existingGrant) {
      return;
    }

    await this.topUp(
      tenantId,
      membershipId,
      freeAmount,
      'Monthly free AI credits',
    );
  }

  async assertSufficientCreditsForTenant(
    tenantId: string,
    membershipId: string,
  ): Promise<void> {
    await this.ensureMonthlyFreeCredits(tenantId, membershipId);
    await this.assertSufficientCredits(membershipId);
  }

  async assertCreditsForAmount(
    membershipId: string,
    amount: number,
  ): Promise<void> {
    if (amount <= 0) {
      return;
    }

    const balance = await this.prisma.aiCreditBalance.findUnique({
      where: { membershipId },
    });

    const currentBalance = balance ? Number(balance.balance) : 0;

    if (currentBalance < amount) {
      throw new BadRequestException(
        `Insufficient AI credits. You need ${amount} credits but have ${currentBalance}. Please top up your credits.`,
      );
    }
  }

  async deductFixedCredits(
    tenantId: string,
    membershipId: string,
    amount: number,
    description: string,
    metadata?: Record<string, unknown>,
  ): Promise<{ creditsUsed: string; balanceAfter: string }> {
    if (amount <= 0) {
      const balance = await this.getBalance(tenantId, membershipId);
      return { creditsUsed: '0', balanceAfter: balance.balance };
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const bal = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: { membershipId, tenantId, balance: 0 },
        update: {},
      });

      const newBalance = Math.max(0, Number(bal.balance) - amount);
      const newTotalUsed = Number(bal.totalUsed) + amount;

      await tx.aiCreditBalance.update({
        where: { membershipId },
        data: {
          balance: new Prisma.Decimal(newBalance),
          totalUsed: new Prisma.Decimal(newTotalUsed),
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'deduction',
          amount: new Prisma.Decimal(-amount),
          balanceAfter: new Prisma.Decimal(newBalance),
          description,
          metadata: (metadata ?? {}) as Prisma.InputJsonValue,
        },
      });

      return {
        creditsUsed: amount.toFixed(2),
        balanceAfter: newBalance.toFixed(2),
      };
    });

    return result;
  }

  async refundCredits(
    tenantId: string,
    membershipId: string,
    amount: number,
    description: string,
    metadata?: Record<string, unknown>,
  ): Promise<{ creditsRefunded: string; balanceAfter: string }> {
    if (amount <= 0) {
      const balance = await this.getBalance(tenantId, membershipId);
      return { creditsRefunded: '0', balanceAfter: balance.balance };
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const bal = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: { membershipId, tenantId, balance: 0 },
        update: {},
      });

      const newBalance = Number(bal.balance) + amount;
      const newTotalUsed = Math.max(0, Number(bal.totalUsed) - amount);

      await tx.aiCreditBalance.update({
        where: { membershipId },
        data: {
          balance: new Prisma.Decimal(newBalance),
          totalUsed: new Prisma.Decimal(newTotalUsed),
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'refund',
          amount: new Prisma.Decimal(amount),
          balanceAfter: new Prisma.Decimal(newBalance),
          description,
          metadata: (metadata ?? {}) as Prisma.InputJsonValue,
        },
      });

      return {
        creditsRefunded: amount.toFixed(2),
        balanceAfter: newBalance.toFixed(2),
      };
    });

    return result;
  }

  async findJobRefundTransaction(jobId: string) {
    const rows = await this.prisma.aiCreditTransaction.findMany({
      where: {
        type: 'refund',
        metadata: { path: ['jobId'], equals: jobId },
      },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });
    return rows[0] ?? null;
  }

  async deductCredits(
    tenantId: string,
    membershipId: string,
    conversationId: string | null,
    toolExecutions: number,
  ): Promise<{ creditsUsed: string; balanceAfter: string }> {
    const settings = await this.getSettings();
    const promptCost = Number(settings.creditsPerPrompt);
    const toolCost = Number(settings.creditsPerToolCall) * toolExecutions;
    const totalCost = promptCost + toolCost;

    if (totalCost <= 0) {
      const balance = await this.getBalance(tenantId, membershipId);
      return { creditsUsed: '0', balanceAfter: balance.balance };
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const bal = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: { membershipId, tenantId, balance: 0 },
        update: {},
      });

      const newBalance = Math.max(0, Number(bal.balance) - totalCost);
      const newTotalUsed = Number(bal.totalUsed) + totalCost;

      await tx.aiCreditBalance.update({
        where: { membershipId },
        data: {
          balance: new Prisma.Decimal(newBalance),
          totalUsed: new Prisma.Decimal(newTotalUsed),
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'deduction',
          amount: new Prisma.Decimal(-totalCost),
          balanceAfter: new Prisma.Decimal(newBalance),
          description: `AI prompt${toolExecutions > 0 ? ` + ${toolExecutions} tool call${toolExecutions > 1 ? 's' : ''}` : ''}`,
          conversationId,
        },
      });

      return {
        creditsUsed: totalCost.toFixed(2),
        balanceAfter: newBalance.toFixed(2),
      };
    });

    return result as { creditsUsed: string; balanceAfter: string };
  }

  async purchasePack(
    tenantId: string,
    membershipId: string,
    packId: string,
    paymentRef?: string,
  ) {
    const pack = await this.prisma.aiCreditPack.findUnique({
      where: { id: packId },
    });

    if (!pack || !pack.isActive) {
      throw new BadRequestException('Credit pack not found or inactive.');
    }

    const totalCredits = Number(pack.credits) + Number(pack.bonusCredits);

    return this.prisma.$transaction(async (tx) => {
      const balance = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: {
          membershipId,
          tenantId,
          balance: new Prisma.Decimal(totalCredits),
          totalPurchased: new Prisma.Decimal(totalCredits),
        },
        update: {
          balance: { increment: totalCredits },
          totalPurchased: { increment: totalCredits },
        },
      });

      const transaction = await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'purchase',
          amount: new Prisma.Decimal(totalCredits),
          balanceAfter: new Prisma.Decimal(Number(balance.balance)),
          description: `Purchased "${pack.name}" — ${pack.credits} credits${Number(pack.bonusCredits) > 0 ? ` + ${pack.bonusCredits} bonus` : ''}`,
          packId: pack.id,
          paymentRef: paymentRef ?? null,
        },
      });

      return {
        success: true,
        transactionId: transaction.id,
        creditsAdded: totalCredits.toString(),
        balance: balance.balance.toString(),
        packName: pack.name,
        amountPaid: pack.price.toString(),
        currency: pack.currency,
      };
    });
  }

  async topUp(
    tenantId: string,
    membershipId: string,
    amount: number,
    description: string,
    metadata?: Record<string, unknown>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const balance = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: {
          membershipId,
          tenantId,
          balance: new Prisma.Decimal(amount),
          totalPurchased: new Prisma.Decimal(amount),
        },
        update: {
          balance: { increment: amount },
          totalPurchased: { increment: amount },
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'bonus',
          amount: new Prisma.Decimal(amount),
          balanceAfter: new Prisma.Decimal(Number(balance.balance)),
          description,
          metadata: (metadata ?? {}) as Prisma.InputJsonValue,
        },
      });

      return { balance: balance.balance.toString() };
    });
  }

  async getTransactions(
    tenantId: string,
    membershipId: string,
    query: { page: number; limit: number; type?: string },
  ) {
    const where: Record<string, unknown> = { tenantId, membershipId };
    if (query.type) where.type = query.type;

    const [rows, total] = await Promise.all([
      this.prisma.aiCreditTransaction.findMany({
        where: where as never,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.aiCreditTransaction.count({ where: where as never }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        type: r.type,
        amount: r.amount.toString(),
        balanceAfter: r.balanceAfter.toString(),
        description: r.description,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async listPacks() {
    const packs = await this.prisma.aiCreditPack.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    return packs.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      credits: p.credits.toString(),
      bonusCredits: p.bonusCredits.toString(),
      totalCredits: (Number(p.credits) + Number(p.bonusCredits)).toString(),
      price: p.price.toString(),
      currency: p.currency,
      badge: p.badge,
    }));
  }

  // Admin: CRUD for packs
  async createPack(input: {
    name: string;
    description?: string;
    credits: number;
    price: number;
    currency?: string;
    bonusCredits?: number;
    badge?: string;
    sortOrder?: number;
  }) {
    const pack = await this.prisma.aiCreditPack.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        credits: new Prisma.Decimal(input.credits),
        price: new Prisma.Decimal(input.price),
        currency: input.currency ?? 'NGN',
        bonusCredits: new Prisma.Decimal(input.bonusCredits ?? 0),
        badge: input.badge ?? null,
        sortOrder: input.sortOrder ?? 0,
      },
    });
    return pack;
  }

  async updatePack(
    id: string,
    input: Partial<{
      name: string;
      description: string;
      credits: number;
      price: number;
      currency: string;
      bonusCredits: number;
      badge: string;
      sortOrder: number;
      isActive: boolean;
    }>,
  ) {
    const data: Record<string, unknown> = {};
    if (input.name != null) data.name = input.name;
    if (input.description != null) data.description = input.description;
    if (input.credits != null) data.credits = new Prisma.Decimal(input.credits);
    if (input.price != null) data.price = new Prisma.Decimal(input.price);
    if (input.currency != null) data.currency = input.currency;
    if (input.bonusCredits != null)
      data.bonusCredits = new Prisma.Decimal(input.bonusCredits);
    if (input.badge != null) data.badge = input.badge;
    if (input.sortOrder != null) data.sortOrder = input.sortOrder;
    if (input.isActive != null) data.isActive = input.isActive;

    return this.prisma.aiCreditPack.update({ where: { id }, data });
  }

  async deletePack(id: string) {
    await this.prisma.aiCreditPack.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // Admin: get all packs including inactive
  async listAllPacks() {
    const packs = await this.prisma.aiCreditPack.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    return packs.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      credits: p.credits.toString(),
      bonusCredits: p.bonusCredits.toString(),
      price: p.price.toString(),
      currency: p.currency,
      badge: p.badge,
      isActive: p.isActive,
      sortOrder: p.sortOrder,
    }));
  }

  // Admin: revenue overview
  async getRevenueOverview() {
    const [totalPurchases, totalRevenue, activeTenants, packBreakdown] =
      await Promise.all([
        this.prisma.aiCreditTransaction.count({
          where: { type: 'purchase' },
        }),
        this.prisma.aiCreditTransaction.aggregate({
          where: { type: 'purchase' },
          _sum: { amount: true },
        }),
        this.prisma.aiCreditBalance.count({
          where: { balance: { gt: 0 } },
        }),
        this.prisma.aiCreditTransaction.groupBy({
          by: ['packId'],
          where: { type: 'purchase', packId: { not: null } },
          _count: true,
          _sum: { amount: true },
        }),
      ]);

    const packIds = packBreakdown
      .map((b) => b.packId)
      .filter(Boolean) as string[];
    const packs =
      packIds.length > 0
        ? await this.prisma.aiCreditPack.findMany({
            where: { id: { in: packIds } },
            select: { id: true, name: true, price: true, currency: true },
          })
        : [];

    const packMap = new Map(packs.map((p) => [p.id, p]));

    return {
      totalPurchases,
      totalCreditsSold: totalRevenue._sum.amount?.toString() ?? '0',
      activeTenants,
      packBreakdown: packBreakdown.map((b) => {
        const pack = b.packId ? packMap.get(b.packId) : null;
        return {
          packId: b.packId,
          packName: pack?.name ?? 'Unknown',
          purchases: b._count,
          totalCredits: b._sum.amount?.toString() ?? '0',
          estimatedRevenue: pack
            ? (b._count * Number(pack.price)).toFixed(2)
            : '0',
          currency: pack?.currency ?? 'NGN',
        };
      }),
    };
  }

  // Admin: top up a specific user (membership)
  async adminTopUp(
    tenantId: string,
    membershipId: string,
    amount: number,
    description: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const balance = await tx.aiCreditBalance.upsert({
        where: { membershipId },
        create: {
          membershipId,
          tenantId,
          balance: new Prisma.Decimal(amount),
          totalPurchased: new Prisma.Decimal(amount),
        },
        update: {
          balance: { increment: amount },
          totalPurchased: { increment: amount },
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId,
          membershipId,
          type: 'adjustment',
          amount: new Prisma.Decimal(amount),
          balanceAfter: new Prisma.Decimal(Number(balance.balance)),
          description,
        },
      });

      return { balance: balance.balance.toString() };
    });
  }

  async initiatePackPurchase(
    tenantId: string,
    membershipId: string,
    email: string,
    packId: string,
  ) {
    if (!this.paystackSecretKey || !this.paystackPublicKey) {
      throw new BadRequestException('Payment gateway is not configured.');
    }

    const pack = await this.prisma.aiCreditPack.findUnique({
      where: { id: packId },
    });
    if (!pack || !pack.isActive) {
      throw new BadRequestException('Credit pack not found or inactive.');
    }

    const amountInMinor = Math.round(Number(pack.price) * 100);
    const reference = `aicredit_${tenantId.slice(0, 8)}_${Date.now()}`;

    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountInMinor,
        currency: pack.currency.toUpperCase(),
        reference,
        metadata: {
          tenantId,
          membershipId,
          packId: pack.id,
          type: 'ai_credit_purchase',
          custom_fields: [
            {
              display_name: 'Credit Pack',
              variable_name: 'pack_name',
              value: pack.name,
            },
            {
              display_name: 'Credits',
              variable_name: 'credits',
              value: String(Number(pack.credits) + Number(pack.bonusCredits)),
            },
          ],
        },
      }),
    });

    const json = (await res.json()) as {
      status: boolean;
      data: {
        reference: string;
        access_code: string;
        authorization_url: string;
      };
    };
    if (!json.status) {
      throw new BadRequestException(
        'Failed to initialize payment. Please try again.',
      );
    }

    return {
      provider: 'paystack' as const,
      sessionId: json.data.reference,
      reference: json.data.reference,
      accessCode: json.data.access_code,
      url: json.data.authorization_url,
      publicKey: this.paystackPublicKey,
      email,
      amount: Number(pack.price),
      currency: pack.currency,
      packId: pack.id,
      packName: pack.name,
    };
  }

  async verifyAndCreditPurchase(
    tenantId: string,
    membershipId: string,
    reference: string,
  ) {
    if (!this.paystackSecretKey) {
      throw new BadRequestException('Payment gateway is not configured.');
    }

    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${this.paystackSecretKey}` },
      },
    );

    const json = (await res.json()) as {
      status: boolean;
      data: { status: string; metadata?: Record<string, string> };
    };

    if (!json.status || json.data.status !== 'success') {
      throw new BadRequestException(
        'Payment verification failed. Transaction not successful.',
      );
    }

    const metadata = json.data.metadata ?? {};
    const packId = metadata['packId'];

    if (!packId) {
      throw new BadRequestException('Invalid payment reference.');
    }

    return this.purchasePack(tenantId, membershipId, packId, reference);
  }
}
