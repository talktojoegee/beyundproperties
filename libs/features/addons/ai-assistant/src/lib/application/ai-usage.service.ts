import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import type { AiUsageSummaryDto } from '@saas/types';
import { AiSettingsService } from './ai-settings.service';

@Injectable()
export class AiUsageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: AiSettingsService,
  ) {}

  private currentPeriod() {
    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return { periodStart, periodEnd };
  }

  async assertWithinLimits(tenantId: string) {
    const summary = await this.getSummary(tenantId);
    if (summary.requestsRemaining <= 0) {
      throw new ForbiddenException('Monthly AI request limit reached');
    }
    if (summary.tokensRemaining <= 0) {
      throw new ForbiddenException('Monthly AI token limit reached');
    }
  }

  async recordUsage(input: {
    tenantId: string;
    membershipId: string;
    conversationId?: string;
    provider: string;
    model: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    toolExecutions?: number;
  }) {
    const { periodStart, periodEnd } = this.currentPeriod();
    const estimatedCostUsd = estimateCost(input.provider, input.promptTokens, input.completionTokens);

    return this.prisma.aiUsageRecord.create({
      data: {
        tenantId: input.tenantId,
        membershipId: input.membershipId,
        conversationId: input.conversationId,
        provider: input.provider,
        model: input.model,
        promptTokens: input.promptTokens,
        completionTokens: input.completionTokens,
        totalTokens: input.totalTokens,
        toolExecutions: input.toolExecutions ?? 0,
        estimatedCostUsd,
        periodStart,
        periodEnd,
      },
    });
  }

  async getSummary(tenantId: string): Promise<AiUsageSummaryDto> {
    const settings = await this.settings.getOrCreate(tenantId);
    const { periodStart, periodEnd } = this.currentPeriod();

    const aggregate = await this.prisma.aiUsageRecord.aggregate({
      where: { tenantId, periodStart: { gte: periodStart } },
      _sum: {
        requestCount: true,
        totalTokens: true,
        toolExecutions: true,
        estimatedCostUsd: true,
      },
    });

    const requestCount = aggregate._sum.requestCount ?? 0;
    const totalTokens = aggregate._sum.totalTokens ?? 0;

    return {
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      requestCount,
      totalTokens,
      toolExecutions: aggregate._sum.toolExecutions ?? 0,
      estimatedCostUsd: String(aggregate._sum.estimatedCostUsd ?? 0),
      monthlyRequestLimit: settings.monthlyRequestLimit,
      monthlyTokenLimit: settings.monthlyTokenLimit,
      requestsRemaining: Math.max(0, settings.monthlyRequestLimit - requestCount),
      tokensRemaining: Math.max(0, settings.monthlyTokenLimit - totalTokens),
    };
  }
}

function estimateCost(provider: string, promptTokens: number, completionTokens: number) {
  const rates: Record<string, { input: number; output: number }> = {
    openai: { input: 0.00000015, output: 0.0000006 },
    anthropic: { input: 0.00000025, output: 0.00000125 },
    google: { input: 0.0000001, output: 0.0000004 },
  };
  const rate = rates[provider] ?? rates.openai;
  return promptTokens * rate.input + completionTokens * rate.output;
}
