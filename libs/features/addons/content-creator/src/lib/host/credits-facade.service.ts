import { BadRequestException, Injectable } from '@nestjs/common';
import { AiCreditService } from '@saas/addon-ai-assistant';
import { PrismaService } from '@saas/database';

export type PricingContext = {
  modelId: string;
  feature?: string;
  quantity?: number;
  billableUnits?: number;
  [key: string]: unknown;
};

/** Internal render routes → PoYo model ids used on the credit ledger. */
const PRICING_MODEL_ALIASES: Record<string, string> = {
  'openai/gpt-image-2': 'gpt-image-2',
  'openai/gpt-image-2/edit': 'gpt-image-2-edit',
  'fal-ai/gpt-image-2': 'gpt-image-2',
};

export function mapEndpointToPricingModelId(endpoint: string): string {
  return PRICING_MODEL_ALIASES[endpoint] ?? endpoint;
}

export function rethrowPricingError(error: unknown): never {
  if (error instanceof BadRequestException) throw error;
  const message = error instanceof Error ? error.message : String(error);
  throw new BadRequestException(message || 'Pricing failed');
}

/**
 * Host credits facade for youtube-thumbnail.
 * Portable `userId` is the workspace membershipId.
 */
@Injectable()
export class CreditsFacadeService {
  constructor(
    private readonly aiCredits: AiCreditService,
    private readonly prisma: PrismaService,
  ) {}

  estimateCredits(_userId: string, context: PricingContext) {
    const quantity = Number(context.quantity ?? context.billableUnits ?? 1);
    const credits = Math.max(1, Math.ceil(quantity));
    return Promise.resolve({
      credits,
      breakdown: `${credits} credit(s) estimated for ${context.modelId}`,
    });
  }

  async chargeForModel(
    userId: string,
    context: PricingContext,
    generationId: string,
    meta?: { studio?: string; feature?: string },
  ) {
    const estimate = await this.estimateCredits(userId, context);
    const tenantId = await this.resolveTenantId(userId);

    await this.aiCredits.assertCreditsForAmount(userId, estimate.credits);
    await this.aiCredits.deductFixedCredits(
      tenantId,
      userId,
      estimate.credits,
      `YouTube thumbnail — ${context.modelId}`,
      {
        generationId,
        modelId: context.modelId,
        feature: meta?.feature ?? context.feature,
        studio: meta?.studio,
      },
    );

    return {
      ...estimate,
      generationId,
      charged: true,
    };
  }

  /**
   * Fixed-cost charge for lightweight Claude assistants (title / headline suggest).
   * Defaults to 0.1 credits — same order of magnitude as studio prompt enhance.
   */
  async chargeSuggestAction(
    userId: string,
    generationId: string,
    description: string,
    amount = 0.1,
  ) {
    const credits = Math.round(amount * 100) / 100;
    if (credits <= 0) {
      return { credits: 0, charged: false as const, generationId };
    }
    const tenantId = await this.resolveTenantId(userId);
    await this.aiCredits.assertCreditsForAmount(userId, credits);
    await this.aiCredits.deductFixedCredits(
      tenantId,
      userId,
      credits,
      description,
      { generationId, feature: 'youtubeThumbnail', action: 'suggest' },
    );
    return { credits, charged: true as const, generationId };
  }

  async refundCredits(
    userId: string,
    amount: number,
    generationId: string,
  ): Promise<void> {
    if (amount <= 0) return;
    const tenantId = await this.resolveTenantId(userId);
    await this.aiCredits.refundCredits(
      tenantId,
      userId,
      amount,
      `YouTube thumbnail refund — ${generationId}`,
      { generationId },
    );
  }

  private async resolveTenantId(membershipId: string): Promise<string> {
    const membership = await this.prisma.tenantMembership.findUnique({
      where: { id: membershipId },
      select: { tenantId: true },
    });
    if (!membership?.tenantId) {
      throw new BadRequestException(
        'Unable to resolve tenant for credit charge',
      );
    }
    return membership.tenantId;
  }
}
