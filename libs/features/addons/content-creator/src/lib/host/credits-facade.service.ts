import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { AiCreditService } from '@saas/addon-ai-assistant';
import { Prisma, PrismaService } from '@saas/database';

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

const YOUTUBE_THUMBNAIL_FEATURE = 'youtubeThumbnail';
const DEFAULT_CREDITS_PER_VARIATION = 1;

/**
 * Host credits facade for youtube-thumbnail.
 * Portable `userId` is the workspace membershipId.
 *
 * Generation cost = Model Registry `creditsPerGen` × variation count.
 * Admins set the per-variation rate in Creative Studio → Model Registry.
 */
@Injectable()
export class CreditsFacadeService implements OnModuleInit {
  private readonly logger = new Logger(CreditsFacadeService.name);

  constructor(
    private readonly aiCredits: AiCreditService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    await this.ensureYoutubeThumbnailPricing();
  }

  async estimateCredits(_userId: string, context: PricingContext) {
    const quantity = Math.max(
      1,
      Math.floor(Number(context.quantity ?? context.billableUnits ?? 1) || 1),
    );
    const unit = await this.getYoutubeThumbnailUnitCredits();
    const credits = roundCredits(unit * quantity);
    return {
      credits,
      unitCredits: unit,
      breakdown: `${quantity} variation${quantity === 1 ? '' : 's'} × ${unit} = ${credits} credit(s)`,
    };
  }

  /** Per-variation rate from the admin Model Registry. */
  async getYoutubeThumbnailUnitCredits(): Promise<number> {
    await this.ensureYoutubeThumbnailPricing();
    const row = await this.prisma.modelRegistryEntry.findFirst({
      where: {
        featureName: YOUTUBE_THUMBNAIL_FEATURE,
        status: 'Active',
        domain: 'Image',
      },
      orderBy: { updatedAt: 'desc' },
      select: { creditsPerGen: true },
    });
    const unit = Number(row?.creditsPerGen);
    return Number.isFinite(unit) && unit >= 0
      ? unit
      : DEFAULT_CREDITS_PER_VARIATION;
  }

  /**
   * Creates the Feature + Registry row so admins can set Credits / Generation
   * without a re-seed. Never overwrites an existing rate.
   */
  async ensureYoutubeThumbnailPricing(): Promise<void> {
    try {
      await this.prisma.modelFeature.upsert({
        where: {
          domain_featureName: {
            domain: 'Image',
            featureName: YOUTUBE_THUMBNAIL_FEATURE,
          },
        },
        create: {
          domain: 'Image',
          featureName: YOUTUBE_THUMBNAIL_FEATURE,
          status: 'Active',
        },
        update: { status: 'Active' },
      });

      const existing = await this.prisma.modelRegistryEntry.findFirst({
        where: {
          featureName: YOUTUBE_THUMBNAIL_FEATURE,
          domain: 'Image',
        },
        select: { id: true },
      });
      if (existing) return;

      const provider = await this.prisma.modelProvider.findFirst({
        where: { providerName: 'PoYo', status: 'Active' },
        select: { id: true },
      });
      const family = await this.prisma.modelFamily.findFirst({
        where: { domain: 'Image', name: 'GPT Image' },
        select: { id: true },
      });

      await this.prisma.modelRegistryEntry.create({
        data: {
          displayName: 'YouTube Thumbnail',
          providerModelId: 'gpt-image-2',
          domain: 'Image',
          featureName: YOUTUBE_THUMBNAIL_FEATURE,
          providerId: provider?.id ?? null,
          familyId: family?.id ?? null,
          resolutionIds: [],
          maxResolution: '1080p',
          maxDurationSec: 0,
          creditsPerGen: new Prisma.Decimal(DEFAULT_CREDITS_PER_VARIATION),
          providerCostUsd: new Prisma.Decimal(0.04),
          avgGenTimeSec: 180,
          reference: 'https://poyo.ai/models/gpt-image-2',
          status: 'Active',
        },
      });
    } catch (error) {
      this.logger.warn(
        `Could not ensure YouTube Thumbnail pricing row: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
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
      `YouTube thumbnail — ${quantityLabel(context)} × ${estimate.unitCredits} credits`,
      {
        generationId,
        modelId: context.modelId,
        feature: meta?.feature ?? context.feature,
        studio: meta?.studio,
        variations: context.quantity ?? context.billableUnits ?? 1,
        unitCredits: estimate.unitCredits,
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

function roundCredits(value: number): number {
  return Math.round(value * 100) / 100;
}

function quantityLabel(context: PricingContext): string {
  const quantity = Math.max(
    1,
    Math.floor(Number(context.quantity ?? context.billableUnits ?? 1) || 1),
  );
  return `${quantity} variation${quantity === 1 ? '' : 's'}`;
}
