import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AspectRatioEnum,
  ImageQualityEnum,
  JobEngineStatus,
  Prisma,
} from '../host/prisma-client';
import { FileStorageService } from '../host/file-storage.service';
import { CreditsFacadeService } from '../host/credits-facade.service';
import {
  mapEndpointToPricingModelId,
  rethrowPricingError,
} from '../host/pricing-context.util';
import { JobEngineMetadataResolver } from '../host/job-engine-metadata.resolver';
import { PrismaService } from '../host/prisma.service';
import { ThumbnailLibraryService } from '../host/thumbnail-library.service';
import { ThumbnailBrandSnapshotService } from './brand/thumbnail-brand-snapshot.service';
import type {
  ThumbnailDirectorResponse,
  ThumbnailJobPublic,
  ThumbnailPlanResponse,
  ThumbnailVariationPlan,
} from './contracts/dai-thumbnail-director.contract';
import { ThumbnailDirectorService } from './director/thumbnail-director.service';
import { selectSafeHeadline } from './director/headline-metrics';
import {
  buildAssetRoleMapPrompt,
  collectRendererImageUrls,
} from './execution/image-route-resolver';
import { buildConservativePlan } from './execution/conservative-plan';
import {
  DEFAULT_CORRECTION_POLICY,
  fingerprintConfirmation,
  newIds,
  parentStatusFromVariations,
  publicStatusFromParent,
  toPublicVariation,
  type StoredThumbnailJob,
  type StoredThumbnailPlan,
  type StoredThumbnailVariation,
} from './execution/thumbnail-job.types';
import {
  buildHardChecks,
  buildQualityGate,
} from './quality/thumbnail-hard-checks';
import { ThumbnailReferenceAnalyzer } from './references/reference-analyzer.service';
import {
  assetsFromUi,
  assertBriefReady,
  blockingIssuesForBrief,
  buildDirectorRequest,
  sourceModeFromUi,
  textModeFromUi,
} from './validation/brief-validator';
import { ThumbnailFinalizationAdapter } from './compositor/thumbnail-finalization.adapter';
import {
  normalizeThumbnailStyle,
  resolveStyleProfile,
} from './config/thumbnail-styles.v13';
import { buildGenerationProgress } from './services/generation-progress';
import { MobileSquintService } from './services/mobile-squint.service';
import { ThumbnailModelRoutingService } from './services/model-routing.service';
import { VisibleTextVerificationService } from './services/visible-text-verification.service';
import { DeterministicUpscaleService } from './services/deterministic-upscale.service';
import { YoutubeReferenceResolver } from './services/youtube-reference.resolver';
import type {
  CreateYoutubeThumbnailDto,
  SuggestThumbnailHeadlinesDto,
  YoutubeThumbnailUpscaleDto,
} from './youtube-thumbnail.dto';
import sharp from 'sharp';
import {
  ThumbnailImageProvider,
  GPT_IMAGE_2_EDIT_ENDPOINT,
  GPT_IMAGE_2_TEXT_ENDPOINT,
  ThumbnailHeadlineService,
  ThumbnailTextCompositor,
  buildThumbnailPromptPlan,
  composeGptImage2IntegratedPrompt,
  detectMashedHeadlineWords,
  getThumbnailCatalog,
  getThumbnailGenerationStatus,
  resolveThumbnailEndpoint,
  stripCompositorOnlyPromptDirectives,
  suggestHeadlineLineBreaks,
  suggestHeadlines,
  usesExactTextFallback,
  usesIntegratedTypography,
  validateThumbnailInput,
  type ThumbnailInput,
  type ThumbnailPromptPlan,
} from './youtube-thumbnail.brain';

const FEATURE = 'youtubeThumbnail';
const QUOTE_TTL_MS = 15 * 60 * 1000;
/** PoYo renders a single high-quality thumbnail in 3–8 minutes; allow headroom per job. */
const PROVIDER_GENERATION_TIMEOUT_MS = 20 * 60_000;

function toInput(dto: CreateYoutubeThumbnailDto): ThumbnailInput {
  const headlineMode =
    dto.headlineMode ??
    (dto.textMode === 'custom' || Boolean(dto.headline?.trim())
      ? 'exact'
      : 'ai_optimize');
  return {
    mode: dto.mode,
    imageUrl: dto.imageUrl,
    referenceImageUrl: dto.referenceImageUrl,
    referenceType: dto.referenceType,
    styleReferenceImageUrl: dto.styleReferenceImageUrl,
    referenceThumbnailUrl:
      dto.referenceThumbnailUrl ?? dto.styleReferenceImageUrl,
    referenceMatchMode: dto.referenceMatchMode ?? 'both',
    youtubeReferenceUrl: dto.youtubeReferenceUrl,
    logoUrl: dto.logoUrl,
    topic: dto.topic.trim(),
    videoTitle: dto.videoTitle ?? null,
    audience: dto.audience ?? null,
    emotion: dto.emotion,
    style: dto.style,
    aspectRatio: dto.aspectRatio,
    variations: dto.variations ?? 1,
    includeTextOverlay: dto.includeTextOverlay,
    headline: dto.headline?.trim(),
    // v1.3: integrated model typography is the primary path.
    // Clients sending dai-compositor are coerced — ExactTextFallback is applied automatically after QA.
    textRendering:
      dto.textRendering === 'dai-compositor'
        ? 'model'
        : (dto.textRendering ?? 'model'),
    textMode: dto.textMode,
    headlineMode,
    modelTier: dto.modelTier ?? 'auto',
    userNotes: dto.userNotes ?? null,
    preservePerson: dto.preservePerson,
    brandVaultId: dto.brandVaultId ?? null,
    requestKey: dto.requestKey,
    showCreatorName: dto.showCreatorName,
    creatorName: dto.creatorName ?? null,
    creatorPrefix: dto.creatorPrefix ?? null,
    showCreatorRole: dto.showCreatorRole,
    creatorRole: dto.creatorRole ?? null,
    showSubheadline: dto.showSubheadline,
    subheadline: dto.subheadline ?? null,
    showBadge: dto.showBadge,
    badgeText: dto.badgeText ?? null,
  };
}

function thumbnailPricingContext(input: ThumbnailInput) {
  const endpoint = resolveThumbnailEndpoint(input);
  return {
    modelId: mapEndpointToPricingModelId(endpoint),
    feature: FEATURE,
    quantity: input.variations ?? 1,
  };
}

/** Library label: prefer the video title, and disambiguate multi-variation jobs. */
function libraryTitleFor(
  payload: StoredThumbnailJob,
  variation: StoredThumbnailVariation,
): string {
  const base =
    payload.input.videoTitle?.trim() ||
    payload.input.headline?.trim() ||
    payload.input.topic.trim() ||
    'YouTube thumbnail';
  const total = payload.variations?.length ?? 1;
  if (total < 2) return base;
  const position =
    payload.variations.findIndex(
      (v) => v.variationId === variation.variationId,
    ) + 1;
  return position > 0 ? `${base} — Variation ${position}` : base;
}

function readPlanPayload(
  value: Prisma.JsonValue | null,
): StoredThumbnailPlan | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if ((value as { kind?: string }).kind !== 'youtube-thumbnail-plan')
    return null;
  return value as unknown as StoredThumbnailPlan;
}

function readJobPayload(
  value: Prisma.JsonValue | null,
): StoredThumbnailJob | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const payload = value as { kind?: string; schemaVersion?: string };
  if (
    payload.kind !== 'youtube-thumbnail' ||
    (payload.schemaVersion !== '2.2' && payload.schemaVersion !== '1.3')
  ) {
    return null;
  }
  return value as unknown as StoredThumbnailJob;
}

function legacyRequestId(value: Prisma.JsonValue | null): {
  requestId: string;
  endpoint: string;
  input: ThumbnailInput;
  chargeGenerationId?: string;
} | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const payload = value as Record<string, unknown>;
  if (
    payload.kind !== 'youtube-thumbnail' ||
    typeof payload.requestId !== 'string' ||
    typeof payload.endpoint !== 'string'
  ) {
    return null;
  }
  return payload as unknown as {
    requestId: string;
    endpoint: string;
    input: ThumbnailInput;
    chargeGenerationId?: string;
  };
}

@Injectable()
export class YoutubeThumbnailService {
  private readonly logger = new Logger(YoutubeThumbnailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metadata: JobEngineMetadataResolver,
    private readonly storage: FileStorageService,
    private readonly provider: ThumbnailImageProvider,
    private readonly headlineGenerator: ThumbnailHeadlineService,
    private readonly compositor: ThumbnailTextCompositor,
    private readonly credits: CreditsFacadeService,
    private readonly director: ThumbnailDirectorService,
    private readonly references: ThumbnailReferenceAnalyzer,
    private readonly brands: ThumbnailBrandSnapshotService,
    private readonly finalization: ThumbnailFinalizationAdapter,
    private readonly modelRouting: ThumbnailModelRoutingService,
    private readonly mobileSquint: MobileSquintService,
    private readonly visibleText: VisibleTextVerificationService,
    private readonly upscaler: DeterministicUpscaleService,
    private readonly youtubeReferences: YoutubeReferenceResolver,
    private readonly library: ThumbnailLibraryService,
  ) {}

  async getCatalog() {
    const creditsPerVariation =
      await this.credits.getYoutubeThumbnailUnitCredits();
    return {
      ...getThumbnailCatalog(),
      productVersion: '1.3',
      directorSchemaVersion: '2.2',
      compositorVersion: '2.4-exact-fallback-only',
      architecture:
        'Claude Creative Director (integrated brief) → GPT Image simultaneous artwork+typography → QA/squint → ExactTextFallback only on text-free canvas',
      modelNotice:
        'Artwork and typography are generated together in one image-model pass. Deterministic compositor is ExactTextFallback only — never the primary design path.',
      creditsPerVariationEstimate: creditsPerVariation,
      suggestTitleCredits: 0.1,
    };
  }

  async suggestHeadlines(
    userId: string,
    dto: SuggestThumbnailHeadlinesDto | string,
  ): Promise<{
    headlines: string[];
    options: Array<{
      text: string;
      role: 'primary' | 'alternative' | 'experimental';
      reason: string;
    }>;
    source: 'headline_assistant' | 'legacy_fallback';
    creditsCharged: number;
  }> {
    const topic = typeof dto === 'string' ? dto : dto.topic;
    const style =
      typeof dto === 'string' ? 'Bold Viral' : (dto.style ?? 'Bold Viral');
    const emotion =
      typeof dto === 'string' ? 'Curious' : (dto.emotion ?? 'Curious');
    const videoTitle =
      typeof dto === 'string' ? null : (dto.videoTitle ?? null);
    const intent =
      typeof dto === 'string'
        ? 'suggest'
        : dto.intent === 'refine'
          ? 'refine'
          : 'suggest';
    const existingHeadline =
      typeof dto === 'string'
        ? null
        : dto.existingHeadline?.trim() || videoTitle;

    const suggestCredits = 0.1;
    const chargeGenerationId = `youtube-thumbnail-suggest:${userId}:${Date.now()}:${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    let chargedCredits = 0;

    try {
      const charged = await this.credits.chargeSuggestAction(
        userId,
        chargeGenerationId,
        intent === 'refine'
          ? 'YouTube thumbnail — refine titles'
          : 'YouTube thumbnail — suggest titles',
        suggestCredits,
      );
      chargedCredits = charged.credits;
    } catch (error) {
      rethrowPricingError(error);
    }

    // Lightweight Claude headline assistant only — never the full Director explore
    // (Director explore uses ~16k tokens and routinely times out behind the API gateway).
    try {
      const suggestions = await this.headlineGenerator.suggestMany({
        topic: topic.trim(),
        style: normalizeThumbnailStyle(style),
        emotion,
        intent,
        existingHeadline,
        count: 3,
      });
      const roles = ['primary', 'alternative', 'experimental'] as const;
      const options = suggestions.slice(0, 3).map((item, index) => ({
        text: item.text,
        role: roles[index] ?? ('alternative' as const),
        reason: item.rationale || 'Optimized for thumbnail readability.',
      }));
      if (options.length >= 1) {
        return {
          headlines: options.map((item) => item.text),
          options,
          source: 'headline_assistant',
          creditsCharged: chargedCredits,
        };
      }
    } catch (error) {
      this.logger.warn(
        `Headline assistant unavailable, falling back: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    try {
      const headlines = await suggestHeadlines(topic, this.headlineGenerator);
      return {
        headlines: headlines.slice(0, 3),
        options: headlines.slice(0, 3).map((text, index) => ({
          text,
          role:
            (['primary', 'alternative', 'experimental'] as const)[index] ??
            'alternative',
          reason: 'Fallback headline while the assistant was unavailable.',
        })),
        source: 'legacy_fallback',
        creditsCharged: chargedCredits,
      };
    } catch (error) {
      if (chargedCredits > 0) {
        await this.credits.refundCredits(
          userId,
          chargedCredits,
          chargeGenerationId,
        );
      }
      throw error;
    }
  }

  async preview(userId: string, dto: CreateYoutubeThumbnailDto) {
    const input = toInput(dto);
    validateThumbnailInput(input);
    const preflight = await this.preflight(
      userId,
      dto,
      input.headline ? 'plan' : 'explore',
    );
    const plan = buildThumbnailPromptPlan({
      ...input,
      headline:
        input.headline ||
        selectSafeHeadline(preflight.headlineOptions ?? [], input.videoTitle) ||
        undefined,
    });
    const notices = [
      ...(preflight.assumptions ?? []),
      ...(preflight.warnings ?? []),
      ...(preflight.customerSafeNotes ?? []),
    ];
    if (plan.overlayPlan) {
      notices.push('Exact-text fallback compositor is armed for this request.');
    } else if (usesIntegratedTypography(input)) {
      notices.push(
        'GPT Image will render artwork and typography together as the finished thumbnail.',
      );
    }

    let creditEstimate: number;
    let pricingBreakdown: string | undefined;
    try {
      const estimate = await this.credits.estimateCredits(
        userId,
        thumbnailPricingContext(input),
      );
      creditEstimate = estimate.credits;
      pricingBreakdown = estimate.breakdown;
    } catch (error) {
      rethrowPricingError(error);
    }

    return {
      aspectRatio: input.aspectRatio,
      endpointMode: plan.imageUrls.length
        ? ('image-edit' as const)
        : ('text-to-image' as const),
      promptPreview: plan.artworkPrompt,
      creditEstimate,
      pricingBreakdown,
      notices,
      status: preflight.status,
      blockingIssues: preflight.blockingIssues,
      planId: preflight.planId,
      headlineOptions: preflight.headlineOptions,
      overlayPreview: plan.overlayPlan
        ? {
            headline: plan.overlayPlan.headline,
            position: plan.overlayPlan.position,
            maxLines: plan.overlayPlan.maxLines,
          }
        : undefined,
    };
  }

  async preflight(
    userId: string,
    dto: CreateYoutubeThumbnailDto,
    operationMode: 'explore' | 'plan' = 'plan',
  ) {
    const input = await this.resolveProviderUrls(toInput(dto));
    const issues = blockingIssuesForBrief(input);
    if (issues.length) {
      return {
        status: 'blocked' as const,
        blockingIssues: issues,
        planId: null,
        assumptions: [],
        warnings: [],
        headlineOptions: [],
        conceptCards: [],
        customerSafeNotes: [],
        variations: [],
      };
    }

    const requestId = newIds().planId;
    const assets = assetsFromUi(input);
    const referenceAnalyses = await Promise.all(
      assets
        .filter((asset) => asset.role === 'reference_thumbnail' && asset.url)
        .map((asset) =>
          this.references.analyze({
            referenceAssetId: asset.assetId,
            imageUrl: asset.url,
          }),
        ),
    );
    const brandSnapshot = this.brands.snapshot(input.brandVaultId);
    const request = buildDirectorRequest({
      requestId,
      operationMode,
      input,
    });

    let director: ThumbnailDirectorResponse;
    const preferConservative =
      operationMode === 'plan' &&
      Boolean(input.headline?.trim()) &&
      process.env.THUMBNAIL_DIRECTOR_ON_SUBMIT !== '1';

    try {
      if (preferConservative) {
        throw new Error(
          'Skipping Director on submit — headline already selected (fast path)',
        );
      }
      if (!this.director.isConfigured()) {
        throw new Error('DAI Thumbnail Director is not configured');
      }
      director = await this.director.direct({
        request,
        referenceAnalyses,
        brandSnapshot,
        integratedTypography: usesIntegratedTypography(input),
        textRendering: (input.textRendering ?? 'model') as
          | 'model'
          | 'dai-compositor',
      });
    } catch (error) {
      this.logger.warn(
        `Director plan unavailable, using conservative ${operationMode} fallback: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      if (operationMode === 'explore') {
        const headlines = await suggestHeadlines(
          input.topic,
          this.headlineGenerator,
        );
        director = {
          schemaVersion: '2.2',
          requestId,
          operationMode: 'explore',
          status: 'ready',
          blockingIssues: [],
          brief: {
            sourceMode: sourceModeFromUi(input.mode),
            topic: input.topic,
            videoTitle: input.videoTitle ?? null,
            audience: input.audience ?? null,
            outputStyle: request.outputStyle,
            emotion: input.emotion,
            aspectRatio: input.aspectRatio,
            textMode: textModeFromUi(input),
            selectedHeadline: input.headline ?? null,
            variationCount: input.variations ?? 1,
          },
          assumptions: [
            'DAI Thumbnail Director is using a conservative explore fallback.',
          ],
          warnings: [
            'Install the Director key for full packaging intelligence.',
          ],
          strategy: {
            coreTopic: input.topic,
            viewerPayoff: 'clarity at feed size',
            proofObject: 'primary subject',
            corePromise: input.topic,
            visualTension: input.emotion,
            clickMotive: 'curiosity',
            thumbnailAngle: 'contrast',
            angleReason: 'Conservative fallback when Director is unavailable.',
          },
          headlineOptions: headlines.map((text, index) => ({
            text,
            role:
              index === 0
                ? 'primary'
                : index === 1
                  ? 'alternative'
                  : 'experimental',
            reason: 'Fallback headline',
            wordCount: text.split(/\s+/).length,
            characterCount: text.length,
            titleOverlap: 'low',
            claimSupport: 'supported',
            language: 'en',
          })),
          customerSafeNotes: [],
          planId: null,
          conceptCards: [],
          assetPlan: [],
          variations: [],
          revisionDelta: null,
        };
      } else {
        director = buildConservativePlan({
          requestId,
          planId: requestId,
          input,
        });
      }
    }

    const planId =
      director.operationMode === 'explore'
        ? requestId
        : director.planId || requestId;
    const stored: StoredThumbnailPlan = {
      kind: 'youtube-thumbnail-plan',
      schemaVersion: '2.2',
      input,
      director,
      referenceAnalyses,
      brandSnapshot,
    };
    const meta = await this.imageMeta(input);
    await this.prisma.jobEngine.create({
      data: {
        userId,
        prompt: input.topic,
        modelKey: 'dai-thumbnail-director',
        studioId: meta.studioId,
        aspectRatioId: meta.aspectRatioId,
        resolutionId: meta.resolutionId,
        imageOutputStyle: null,
        outputCount: input.variations ?? 1,
        status: JobEngineStatus.Pending,
        jobId: planId,
        payload: stored as unknown as Prisma.InputJsonValue,
        creditsUsed: 0,
      },
    });

    return {
      ...director,
      planId: director.operationMode === 'explore' ? null : planId,
    };
  }

  async quote(
    userId: string,
    body: { planId: string; variations?: 1 | 2 | 4 },
  ) {
    const record = await this.loadPlan(userId, body.planId);
    if (
      record.plan.director.status !== 'ready' ||
      record.plan.director.operationMode === 'explore'
    ) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Quote requires a ready render plan.',
        recoverable: true,
      });
    }
    const input = {
      ...record.plan.input,
      variations: body.variations ?? record.plan.input.variations ?? 1,
    };
    let credits: number;
    try {
      const estimate = await this.credits.estimateCredits(
        userId,
        thumbnailPricingContext(input),
      );
      credits = estimate.credits;
    } catch (error) {
      rethrowPricingError(error);
    }
    const quote = {
      quoteId: newIds().quoteId,
      credits,
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
      variationCount: input.variations,
    };
    await this.prisma.jobEngine.update({
      where: { id: record.job.id },
      data: {
        payload: {
          ...record.plan,
          input,
          quote,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      quoteId: quote.quoteId,
      planId: body.planId,
      credits,
      currency: 'DAI_CREDITS' as const,
      state: 'QUOTED' as const,
      expiresAt: quote.expiresAt,
    };
  }

  async confirm(userId: string, body: { planId: string; quoteId: string }) {
    const record = await this.loadPlan(userId, body.planId);
    if (!record.plan.quote || record.plan.quote.quoteId !== body.quoteId) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Quote is missing or does not match this plan.',
        recoverable: true,
      });
    }
    if (Date.parse(record.plan.quote.expiresAt) < Date.now()) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Quote has expired. Request a new quote.',
        recoverable: true,
      });
    }
    const ids = newIds();
    const confirmation = {
      token: ids.confirmationToken,
      planVersion: ids.planVersion,
      fingerprint: fingerprintConfirmation({
        confirmationToken: ids.confirmationToken,
        planVersion: ids.planVersion,
        variations: record.plan.quote.variationCount,
      }),
    };
    const brandSnapshot = this.brands.snapshot(record.plan.input.brandVaultId);
    await this.prisma.jobEngine.update({
      where: { id: record.job.id },
      data: {
        payload: {
          ...record.plan,
          brandSnapshot,
          confirmation,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      confirmationToken: confirmation.token,
      planVersion: confirmation.planVersion,
      planId: body.planId,
    };
  }

  async generate(
    userId: string,
    body: { confirmationToken: string; requestKey?: string; planId?: string },
  ) {
    const record = body.planId
      ? await this.loadPlan(userId, body.planId)
      : await this.loadPlanByConfirmation(userId, body.confirmationToken);
    if (
      !record.plan.confirmation ||
      record.plan.confirmation.token !== body.confirmationToken
    ) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Confirmation token is invalid.',
        recoverable: true,
      });
    }
    if (!record.plan.quote) {
      throw new BadRequestException({
        errorCode: 'CREDIT_RESERVATION_FAILED',
        message: 'A valid quote is required before generation.',
        recoverable: true,
      });
    }
    const requestKey =
      body.requestKey?.trim() ||
      record.plan.input.requestKey ||
      newIds().requestKey;
    const fingerprint = record.plan.confirmation.fingerprint;
    const existing = await this.findJobByRequestKey(userId, requestKey);
    if (existing) {
      if (existing.payload.fingerprint !== fingerprint) {
        throw new BadRequestException({
          errorCode: 'INVALID_BRIEF',
          message:
            'This request key was already used with a different thumbnail plan.',
          recoverable: false,
        });
      }
      return this.toSubmitResponse(existing.job.id, existing.payload);
    }

    const director = record.plan.director;
    if (director.operationMode === 'explore' || director.status !== 'ready') {
      throw new BadRequestException({
        errorCode: 'PLAN_VALIDATION_FAILED',
        message: 'Generation requires a ready plan.',
        recoverable: true,
        blockingIssues: director.blockingIssues,
      });
    }

    const chargeGenerationId = `youtube-thumbnail:${userId}:${requestKey}`;
    let credits: number;
    let pricingBreakdown: string | undefined;
    try {
      const charged = await this.credits.chargeForModel(
        userId,
        thumbnailPricingContext(record.plan.input),
        chargeGenerationId,
        { studio: 'image', feature: FEATURE },
      );
      credits = charged.credits;
      pricingBreakdown = charged.breakdown;
    } catch (error) {
      rethrowPricingError(error);
    }

    try {
      const variations = await this.submitVariations(
        record.plan.input,
        director,
      );
      const resolvedModelTier = this.modelRouting.resolve(
        record.plan.input,
        record.plan.input.modelTier ?? 'auto',
      );
      const payload: StoredThumbnailJob = {
        kind: 'youtube-thumbnail',
        schemaVersion: '1.3',
        requestKey,
        fingerprint,
        chargeGenerationId,
        planId: director.planId,
        confirmationToken: body.confirmationToken,
        creditState: 'RESERVED',
        parentStatus: 'QUEUED',
        input: record.plan.input,
        director,
        brandSnapshot: record.plan.brandSnapshot,
        correctionPolicy: DEFAULT_CORRECTION_POLICY,
        variations,
        progress: buildGenerationProgress('planning', {
          totalVariations: variations.length,
          currentVariation: 0,
        }),
        resolvedModelTier,
        systemVersion: 'thumbnail-v1.3',
        promptVersion: 'integrated-typography-v1',
        styleProfileVersion: 'v1.3',
      };
      const meta = await this.imageMeta(record.plan.input);
      const job = await this.prisma.jobEngine.create({
        data: {
          userId,
          prompt: record.plan.input.topic,
          modelKey: resolveThumbnailEndpoint(record.plan.input),
          studioId: meta.studioId,
          aspectRatioId: meta.aspectRatioId,
          resolutionId: meta.resolutionId,
          imageOutputStyle: null,
          outputCount: variations.length,
          status: JobEngineStatus.Pending,
          jobId: variations[0]?.requestId ?? requestKey,
          payload: payload as unknown as Prisma.InputJsonValue,
          creditsUsed: credits,
        },
      });
      return {
        jobId: job.id,
        status: 'queued' as const,
        creditEstimate: credits,
        pricingBreakdown,
        planId: director.planId,
        requestKey,
      };
    } catch (error) {
      await this.credits.refundCredits(userId, credits, chargeGenerationId);
      throw error;
    }
  }

  async submit(userId: string, dto: CreateYoutubeThumbnailDto) {
    assertBriefReady(toInput(dto));
    // Bound Director wait so API gateways (often 30–60s) do not kill the request.
    // On timeout/failure, preflight already falls back to a conservative renderable plan.
    const planned = await this.preflight(userId, dto, 'plan');
    if (planned.status !== 'ready' || !planned.planId) {
      throw new BadRequestException({
        errorCode:
          planned.blockingIssues?.[0]?.code === 'MISSING_REQUIRED_ASSET'
            ? 'MISSING_MAIN_VISUAL'
            : 'INVALID_BRIEF',
        message:
          planned.blockingIssues?.[0]?.message ??
          'Thumbnail plan is not ready.',
        recoverable: true,
        blockingIssues: planned.blockingIssues,
      });
    }
    const quoted = await this.quote(userId, {
      planId: planned.planId,
      variations: (dto.variations ?? 1) as 1 | 2 | 4,
    });
    const confirmed = await this.confirm(userId, {
      planId: planned.planId,
      quoteId: quoted.quoteId,
    });
    return this.generate(userId, {
      confirmationToken: confirmed.confirmationToken,
      requestKey: dto.requestKey,
      planId: planned.planId,
    });
  }

  async getStatus(userId: string, jobId: string) {
    const job = await this.findThumbnailStatusJob(userId, jobId);
    const v2 = readJobPayload(job.payload);
    if (!v2 && !legacyRequestId(job.payload)) {
      throw new NotFoundException('Thumbnail generation job not found');
    }

    if (v2) {
      const payload = v2;
      if (
        job.status === JobEngineStatus.Completed ||
        job.status === JobEngineStatus.Failed
      ) {
        return this.toPublicJob(job.id, payload, job.updatedAt, job.createdAt);
      }
      let updated = payload;
      try {
        updated = await this.pollVariations(
          userId,
          job.id,
          payload,
          job.createdAt,
        );
      } catch (error) {
        this.logger.warn(
          `Thumbnail status poll failed for ${job.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        return this.toPublicJob(job.id, payload, job.updatedAt, job.createdAt);
      }
      try {
        if (updated.parentStatus === 'FAILED') {
          await this.failAndRefund(
            job.id,
            userId,
            Number(job.creditsUsed ?? 0),
            payload.chargeGenerationId,
            updated.variations.find((item) => item.publicMessage)
              ?.publicMessage ?? undefined,
          );
        } else if (
          updated.parentStatus === 'READY' ||
          updated.parentStatus === 'PARTIAL_SUCCESS'
        ) {
          const urls = updated.variations
            .map((item) => item.outputAssetId)
            .filter((url): url is string => Boolean(url));
          await this.prisma.jobEngine.update({
            where: { id: job.id },
            data: {
              status: JobEngineStatus.Completed,
              resultUrl: urls[0] ?? null,
              rawResponse: {
                outputUrls: urls,
                parentStatus: updated.parentStatus,
              },
              payload: updated as unknown as Prisma.InputJsonValue,
              errorMessage:
                updated.parentStatus === 'PARTIAL_SUCCESS'
                  ? ({
                      message: 'Some variations need attention',
                      errorCode: 'PARTIAL_VARIATION_FAILURE',
                    } as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
            },
          });
        } else if (job.status !== JobEngineStatus.Processing) {
          await this.prisma.jobEngine.update({
            where: { id: job.id },
            data: {
              status: JobEngineStatus.Processing,
              payload: updated as unknown as Prisma.InputJsonValue,
            },
          });
        } else {
          await this.prisma.jobEngine.update({
            where: { id: job.id },
            data: { payload: updated as unknown as Prisma.InputJsonValue },
          });
        }
      } catch (error) {
        this.logger.warn(
          `Thumbnail status persist failed for ${job.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
      return this.toPublicJob(job.id, updated, new Date(), job.createdAt);
    }

    return this.legacyStatus(userId, job);
  }

  async revise(
    userId: string,
    jobId: string,
    body: {
      variationId: string;
      revisionType: 'recompose' | 'regenerate' | 'creator_revision';
    },
  ) {
    const job = await this.prisma.jobEngine.findFirst({
      where: { id: jobId, userId },
    });
    if (!job) throw new NotFoundException('Thumbnail generation job not found');
    const payload = readJobPayload(job.payload);
    if (!payload)
      throw new NotFoundException('Thumbnail generation job not found');
    const variation = payload.variations.find(
      (item) => item.variationId === body.variationId,
    );
    if (!variation) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Unknown variation.',
        recoverable: true,
      });
    }
    if (body.revisionType === 'regenerate') {
      if (
        variation.artworkRegenerationCount >=
        payload.correctionPolicy.maxArtworkRegenerations
      ) {
        throw new BadRequestException({
          errorCode: 'QUALITY_GATE_FAILED',
          message: 'A second artwork regeneration requires creator approval.',
          recoverable: true,
        });
      }
      const director = payload.director;
      if (director.operationMode === 'explore') {
        throw new BadRequestException({
          errorCode: 'INSUFFICIENT_REVISION_CONTEXT',
          message: 'Cannot regenerate without a render plan.',
          recoverable: false,
        });
      }
      const plan = (director.variations as ThumbnailVariationPlan[]).find(
        (item) => item.variationId === variation.variationId,
      );
      if (!plan) {
        throw new BadRequestException({
          errorCode: 'INSUFFICIENT_REVISION_CONTEXT',
          message: 'Variation plan is missing.',
          recoverable: false,
        });
      }
      const submitted = await this.submitOneVariation(payload.input, plan);
      variation.requestId = submitted.requestId;
      variation.endpoint = submitted.endpoint;
      variation.status = 'SUBMITTED';
      variation.artworkRegenerationCount += 1;
      variation.errorCode = null;
      variation.publicMessage = null;
    } else if (body.revisionType === 'recompose') {
      if (
        variation.compositorRecompositionCount >=
        payload.correctionPolicy.maxCompositorRecompositions
      ) {
        throw new BadRequestException({
          errorCode: 'QUALITY_GATE_FAILED',
          message: 'Compositor correction budget is exhausted.',
          recoverable: true,
        });
      }
      if (
        !variation.outputAssetId &&
        variation.requestId &&
        variation.endpoint
      ) {
        variation.status = 'COMPOSITING';
      }
      variation.compositorRecompositionCount += 1;
      variation.status = 'COMPOSITING';
    } else {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message: 'Creator revisions require a new plan and quote.',
        recoverable: true,
      });
    }
    payload.parentStatus = parentStatusFromVariations(payload.variations);
    await this.prisma.jobEngine.update({
      where: { id: job.id },
      data: {
        status: JobEngineStatus.Processing,
        payload: payload as unknown as Prisma.InputJsonValue,
      },
    });
    return this.toPublicJob(job.id, payload, new Date(), job.createdAt);
  }

  private async submitVariations(
    input: ThumbnailInput,
    director: ThumbnailPlanResponse | { variations: ThumbnailVariationPlan[] },
  ): Promise<StoredThumbnailVariation[]> {
    const results: StoredThumbnailVariation[] = [];
    for (const variation of director.variations) {
      results.push(await this.submitOneVariation(input, variation));
    }
    return results;
  }

  private async submitOneVariation(
    input: ThumbnailInput,
    variation: ThumbnailVariationPlan,
    options?: { corrective?: boolean },
  ): Promise<StoredThumbnailVariation> {
    const assets = assetsFromUi(input);
    const exactTextFallback = usesExactTextFallback(input);
    // Integrated path: logo must go to fal. ExactTextFallback: Sharp composites the logo later.
    const rendererAssets = exactTextFallback
      ? assets.filter((asset) => asset.role !== 'logo')
      : assets;
    const imageUrls = collectRendererImageUrls({
      assets: rendererAssets.map((asset) => ({
        role: asset.role,
        url: asset.url,
        mustAppear: asset.mustAppear,
      })),
    });
    // Send edit whenever we have content bytes; otherwise text-to-image.
    const effectiveRoute = imageUrls.length > 0 ? 'edit' : 'text_to_image';
    const roleMap = buildAssetRoleMapPrompt({
      assets: rendererAssets.map((asset) => ({
        role: asset.role,
        url: asset.url,
        mustAppear: asset.mustAppear,
        assetId: asset.assetId,
      })),
      includeReferenceGuidance: assets.some(
        (asset) => asset.role === 'reference_thumbnail',
      ),
    });
    const endpoint =
      effectiveRoute === 'edit'
        ? GPT_IMAGE_2_EDIT_ENDPOINT
        : GPT_IMAGE_2_TEXT_ENDPOINT;
    const basePrompt =
      variation.imagePrompt?.trim() ||
      buildThumbnailPromptPlan(input).artworkPrompt;
    let artworkPrompt = basePrompt;
    if (usesIntegratedTypography(input)) {
      const headline =
        input.headline?.trim() ||
        variation.compositorPlan?.headline?.trim() ||
        input.topic.trim();
      const exact =
        input.headlineMode === 'exact' || input.textMode === 'custom';
      const styleTreatment = resolveStyleProfile(input.style).textTreatment;
      const byline =
        input.showCreatorName && input.creatorName?.trim()
          ? `${input.creatorPrefix === 'with' ? 'with' : input.creatorPrefix === '' ? '' : 'by'} ${input.creatorName.trim()}`.trim()
          : null;
      artworkPrompt = composeGptImage2IntegratedPrompt({
        topic: input.topic,
        headline,
        exact,
        aspectRatio: input.aspectRatio,
        styleTreatment,
        directorScenePrompt: [basePrompt, roleMap].filter(Boolean).join(' '),
        emotionCue: input.emotion,
        corrective: options?.corrective === true,
        creatorByline: byline,
        subheadline: input.showSubheadline ? input.subheadline : null,
        badgeText: input.showBadge ? input.badgeText : null,
      });
      this.logger.log(
        `GPT Image 2 integrated prompt for ${variation.variationId}: headline="${headline}" chars=${artworkPrompt.length} imageUrls=${imageUrls.length}`,
      );
    } else if (!input.includeTextOverlay) {
      artworkPrompt = `${stripCompositorOnlyPromptDirectives(basePrompt)} Do not render words, letters, captions, logos or watermarks.`;
      if (roleMap) artworkPrompt = `${artworkPrompt} ${roleMap}`;
    } else if (exactTextFallback) {
      // Explicit compositor path: artwork must stay text-free so overlay is the only headline.
      artworkPrompt = [
        stripCompositorOnlyPromptDirectives(basePrompt),
        roleMap,
        'Do not render words, letters, typography, captions, logos or watermarks into the artwork.',
        'Leave clear negative space for a single later compositor headline — never paint the headline yourself.',
      ]
        .filter(Boolean)
        .join(' ');
    } else if (roleMap) {
      artworkPrompt = `${artworkPrompt} ${roleMap}`;
    }
    const plan: ThumbnailPromptPlan = {
      variationId: variation.variationId,
      artworkPrompt,
      endpoint,
      imageUrls,
      imageSize:
        input.aspectRatio === '16:9'
          ? { width: 1280, height: 720 }
          : { width: 1080, height: 1920 },
      numImages: 1,
      quality: 'high',
      outputFormat: 'png',
    };
    const submitted = await this.provider.submit(plan);
    return {
      variationId: variation.variationId,
      status: 'SUBMITTED',
      artworkRegenerationCount: 0,
      compositorRecompositionCount: 0,
      outputAssetId: null,
      qualityGate: null,
      errorCode: null,
      publicMessage: null,
      requestId: submitted.requestId,
      endpoint,
      imagePrompt: artworkPrompt,
      imageRoute: effectiveRoute,
      compositorPlan: variation.compositorPlan,
    };
  }

  private async pollVariations(
    userId: string,
    _jobId: string,
    payload: StoredThumbnailJob,
    createdAt: Date,
  ): Promise<StoredThumbnailJob> {
    const ageMs = Date.now() - createdAt.getTime();
    const generationTimedOut = ageMs >= PROVIDER_GENERATION_TIMEOUT_MS;

    for (const variation of payload.variations ?? []) {
      try {
        if (
          ['READY', 'FAILED'].includes(variation.status) ||
          !variation.requestId ||
          !variation.endpoint
        ) {
          continue;
        }
        if (variation.status === 'COMPOSITING' && variation.outputAssetId) {
          continue;
        }

        payload.progress = buildGenerationProgress('generating', {
          currentVariation:
            payload.variations.findIndex(
              (v) => v.variationId === variation.variationId,
            ) + 1,
          totalVariations: payload.variations.length,
        });

        const upstream = await this.provider.status(
          variation.endpoint,
          variation.requestId,
        );
        if (upstream.status === 'FAILED') {
          variation.status = 'FAILED';
          variation.errorCode = 'GENERATION_FAILED';
          variation.publicMessage = upstream.error ?? 'Generation failed';
          continue;
        }

        // The provider status call is authoritative and already carries the output
        // files, so never speculatively fetch a result for a still-running task.
        const shouldFetchResult =
          upstream.status === 'COMPLETED' ||
          variation.status === 'COMPOSITING' ||
          variation.status === 'EVALUATING';

        if (!shouldFetchResult) {
          variation.status =
            upstream.status === 'IN_QUEUE' ? 'SUBMITTED' : 'RENDERING';
          continue;
        }

        let artworkUrl: string | undefined;
        try {
          const urls = await this.provider.result(
            variation.endpoint,
            variation.requestId,
          );
          artworkUrl = urls[0];
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          const retryable = /timed out|not ready/i.test(message);
          if (upstream.status === 'COMPLETED' && !retryable) {
            variation.status = 'FAILED';
            variation.errorCode = 'GENERATION_FAILED';
            variation.publicMessage =
              'Provider completed without image output.';
            continue;
          }
          if (generationTimedOut) {
            variation.status = 'FAILED';
            variation.errorCode = 'JOB_TIMEOUT';
            variation.publicMessage =
              'Thumbnail generation took too long. Please try again.';
            continue;
          }
          variation.status =
            upstream.status === 'IN_QUEUE' ? 'SUBMITTED' : 'RENDERING';
          continue;
        }

        if (!artworkUrl) {
          variation.status = 'FAILED';
          variation.errorCode = 'GENERATION_FAILED';
          variation.publicMessage = 'Provider completed without image output.';
          continue;
        }

        await this.finishVariationFromArtwork(
          userId,
          payload,
          variation,
          artworkUrl,
        );
      } catch (error) {
        this.logger.warn(
          `Thumbnail variation ${variation.variationId} poll failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        if (!variation.outputAssetId && generationTimedOut) {
          variation.status = 'FAILED';
          variation.errorCode = 'JOB_TIMEOUT';
          variation.publicMessage =
            'Thumbnail generation took too long. Please try again.';
        }
      }
    }
    payload.parentStatus = parentStatusFromVariations(payload.variations);
    if (payload.parentStatus === 'READY') {
      payload.creditState = 'SETTLED';
      payload.progress = buildGenerationProgress('completed', {
        totalVariations: payload.variations.length,
      });
    }
    if (payload.parentStatus === 'FAILED') {
      payload.creditState = 'RELEASED';
      payload.progress = buildGenerationProgress('failed', {
        totalVariations: payload.variations.length,
      });
    }
    if (payload.parentStatus === 'PARTIAL_SUCCESS')
      payload.creditState = 'SETTLED';
    if (payload.parentStatus === 'NEEDS_ATTENTION')
      payload.creditState = 'RECONCILIATION_REQUIRED';
    return payload;
  }

  private async finishVariationFromArtwork(
    userId: string,
    payload: StoredThumbnailJob,
    variation: StoredThumbnailVariation,
    artworkUrl: string,
  ): Promise<void> {
    variation.status = 'COMPOSITING';
    payload.progress = buildGenerationProgress('reviewing', {
      currentVariation:
        payload.variations.findIndex(
          (v) => v.variationId === variation.variationId,
        ) + 1,
      totalVariations: payload.variations.length,
    });

    const includeText = payload.input.includeTextOverlay !== false;
    const integrated = usesIntegratedTypography(payload.input);
    const forceCompositor = usesExactTextFallback(payload.input);
    const selectedHeadline = includeText
      ? payload.input.headline?.trim() ||
        variation.compositorPlan?.headline?.trim() ||
        selectSafeHeadline(
          payload.director?.headlineOptions ?? [],
          payload.input.videoTitle,
        )
      : null;
    const canvas =
      payload.input.aspectRatio === '16:9'
        ? { width: 1280, height: 720 }
        : { width: 1080, height: 1920 };
    const styleProfile = resolveStyleProfile(payload.input.style);

    variation.stagingTrace = {
      normalizedRequest: {
        topic: payload.input.topic,
        style: payload.input.style,
        emotion: payload.input.emotion,
        aspectRatio: payload.input.aspectRatio,
        includeTextOverlay: payload.input.includeTextOverlay,
        selectedHeadline: payload.input.headline ?? null,
        headlineMode: payload.input.headlineMode ?? null,
        textRendering: payload.input.textRendering ?? 'model',
        variations: payload.input.variations,
      },
      directorCompositorPlan: variation.compositorPlan,
      imagePrompt: variation.imagePrompt,
      artworkUrl,
      styleProfile,
    };

    try {
      variation.status = 'EVALUATING';

      // ---- v1.3 primary path: accept integrated GPT Image output ----
      if (integrated && !forceCompositor) {
        const artwork = Buffer.from(
          await (
            await fetch(artworkUrl, { signal: AbortSignal.timeout(30_000) })
          ).arrayBuffer(),
        );
        const normalized = await sharp(artwork)
          .rotate()
          .resize(canvas.width, canvas.height, { fit: 'cover' })
          .png()
          .toBuffer();

        const requiredTexts = [
          selectedHeadline,
          includeText && payload.input.showCreatorName
            ? payload.input.creatorName
            : null,
          includeText && payload.input.showSubheadline
            ? payload.input.subheadline
            : null,
          includeText && payload.input.showBadge
            ? payload.input.badgeText
            : null,
        ]
          .map((v) => v?.trim())
          .filter((v): v is string => Boolean(v));

        const verification = await this.visibleText.verify({
          image: normalized,
          includeText,
          // Exact mode enforces spelling; ai_optimize still passes the intended headline so duplicate detection can key off it.
          requiredTexts: selectedHeadline
            ? [
                selectedHeadline,
                ...requiredTexts.filter((t) => t !== selectedHeadline),
              ]
            : requiredTexts,
        });
        variation.visibleTextVerification = verification;

        const modelAlreadyPaintedText =
          verification.foundTexts.length > 0 ||
          verification.typographyQuality === 'clean_single' ||
          verification.typographyQuality === 'duplicate_or_stacked' ||
          verification.typographyQuality === 'illegible';

        const exactFailed =
          includeText &&
          payload.input.headlineMode === 'exact' &&
          Boolean(selectedHeadline) &&
          verification.method === 'claude_vision' &&
          !verification.requiredTextsFound;

        const mashedFailed =
          includeText &&
          (verification.mashedWordSpacing === true ||
            verification.typographyQuality === 'spacing_or_occlusion' ||
            detectMashedHeadlineWords(
              verification.foundTexts,
              selectedHeadline,
            ));

        const occludedFailed =
          includeText &&
          verification.method === 'claude_vision' &&
          verification.headlineOccluded === true;

        const stackedFailed =
          includeText &&
          verification.method === 'claude_vision' &&
          (verification.duplicateOrStackedTypography === true ||
            verification.typographyQuality === 'duplicate_or_stacked' ||
            verification.typographyQuality === 'illegible');

        const typographyDefect =
          stackedFailed ||
          mashedFailed ||
          occludedFailed ||
          (exactFailed && modelAlreadyPaintedText);

        const noTextFailed =
          !includeText && verification.unintendedVisibleTextDetected === true;

        // Never ExactTextFallback on top of model-painted text — that is generate-then-overlay.
        // Spacing/occlusion/stacking: one corrective integrated regen, then REGENERATE_REQUIRED.
        if (typographyDefect) {
          const plan = (payload.director?.variations ?? []).find(
            (item) => item.variationId === variation.variationId,
          );
          const defectLabel = stackedFailed
            ? 'duplicate_or_stacked_typography'
            : occludedFailed
              ? 'headline_occluded'
              : mashedFailed
                ? 'mashed_word_spacing'
                : 'exact_failed_with_model_text';

          if (plan && variation.artworkRegenerationCount < 1) {
            payload.progress = buildGenerationProgress('refining', {
              currentVariation:
                payload.variations.findIndex(
                  (v) => v.variationId === variation.variationId,
                ) + 1,
              totalVariations: payload.variations.length,
              message:
                mashedFailed || occludedFailed
                  ? 'Fixing headline spacing/visibility — regenerating integrated typography.'
                  : 'Fixing stacked typography — regenerating a single integrated headline.',
            });
            const submitted = await this.submitOneVariation(
              payload.input,
              plan,
              { corrective: true },
            );
            variation.requestId = submitted.requestId;
            variation.endpoint = submitted.endpoint;
            variation.imagePrompt = submitted.imagePrompt;
            variation.compositorPlan =
              submitted.compositorPlan ?? variation.compositorPlan;
            variation.artworkRegenerationCount += 1;
            variation.status = 'SUBMITTED';
            variation.errorCode = null;
            variation.publicMessage = null;
            variation.rawArtworkAssetId = artworkUrl;
            variation.stagingTrace = {
              ...variation.stagingTrace,
              verification,
              autoRegeneratedFor: defectLabel,
            };
            return;
          }

          // After one failed integrated regen, do NOT overlay text on model artwork
          // (that recreates double-text). Prefer regenerate/fail so primary path stays simultaneous.
          variation.rawArtworkAssetId = artworkUrl;
          variation.finalCompositedAssetId = null;
          variation.outputAssetId = null;
          variation.status = 'REGENERATE_REQUIRED';
          variation.errorCode = 'QUALITY_GATE_FAILED';
          variation.publicMessage = mashedFailed
            ? 'Headline words are mashed together. Regenerating with clear word spacing.'
            : occludedFailed
              ? 'Headline is hidden behind the subject. Regenerating with text in open negative space.'
              : stackedFailed
                ? 'Typography looks stacked or duplicated. Regenerating a single integrated headline.'
                : 'Exact headline is missing or unreadable. Regenerating integrated typography (not overlaying a second layer).';
          variation.stagingTrace = {
            ...variation.stagingTrace,
            verification,
            rejectedReason: defectLabel,
            refusedExactTextFallbackOnModelText: true,
          };
          variation.qualityGate = buildQualityGate(
            buildHardChecks({
              width: canvas.width,
              height: canvas.height,
              aspectRatio: payload.input.aspectRatio,
              headlineTruncated: false,
              finalAssetStored: false,
              logoWithinMaxSize: null,
              logoWithinSafeZone: null,
              requiredHeadlineMissing: includeText,
              textApplied: false,
            }),
            { requireHeadline: includeText, posterRisk: 'HIGH' },
          );
          return;
        }

        if (exactFailed || noTextFailed) {
          payload.progress = buildGenerationProgress('refining', {
            currentVariation:
              payload.variations.findIndex(
                (v) => v.variationId === variation.variationId,
              ) + 1,
            totalVariations: payload.variations.length,
            message: exactFailed
              ? 'Exact headline missing on a clean canvas — applying deterministic text fallback.'
              : 'Unintended lettering detected — applying corrective finishing.',
          });
          // ExactTextFallback only when artwork is effectively text-free (or no-text mode cleanup).
          const finished = await this.finalization.finalizeFromArtworkUrl({
            artworkUrl,
            userId,
            input: { ...payload.input, textRendering: 'dai-compositor' },
            compositorPlan: variation.compositorPlan,
            brandSnapshot: payload.brandSnapshot,
            variationId: variation.variationId,
            selectedHeadline,
            obscureExistingText: true,
          });
          variation.rawArtworkAssetId = finished.rawArtworkAssetId;
          variation.finalCompositedAssetId = finished.finalCompositedAssetId;
          variation.renderingPath = 'exact_text_fallback';
          variation.stagingTrace = {
            ...variation.stagingTrace,
            ...finished.diagnostics,
            verification,
          };

          if (finished.state === 'READY' && finished.finalPublicUrl) {
            await this.attachReadyAssets(
              userId,
              payload,
              variation,
              finished.finalPublicUrl,
              {
                width: finished.width,
                height: finished.height,
                textApplied: finished.textApplied,
                requiredHeadlineMissing: finished.requiredHeadlineMissing,
              },
            );
            return;
          }

          variation.outputAssetId = null;
          variation.status = 'RECOMPOSE_REQUIRED';
          variation.errorCode = finished.errorCode ?? 'COMPOSITING_FAILED';
          variation.publicMessage =
            finished.publicMessage ??
            'Exact-text verification failed and fallback compositing could not finish.';
          variation.qualityGate = buildQualityGate(
            buildHardChecks({
              width: canvas.width,
              height: canvas.height,
              aspectRatio: payload.input.aspectRatio,
              headlineTruncated: false,
              finalAssetStored: false,
              logoWithinMaxSize: null,
              logoWithinSafeZone: null,
              requiredHeadlineMissing: includeText,
              textApplied: false,
            }),
            { requireHeadline: includeText },
          );
          return;
        }

        const uploaded = await this.storage.uploadFile(
          userId,
          {
            buffer: normalized,
            size: normalized.length,
            mimetype: 'image/png',
            originalname: `youtube-thumbnail-final-${variation.variationId}.png`,
          },
          'image',
          { publicRead: true },
        );
        const finalUrl = await this.storage.ensurePublicUrl(uploaded.fileUrl);
        variation.rawArtworkAssetId = artworkUrl;
        variation.finalCompositedAssetId = finalUrl;
        variation.renderingPath = 'integrated_model';
        variation.designRecipe = {
          version: 1,
          systemVersion: 'thumbnail-v1.3',
          promptVersion: 'claude-integrated-typography-v1.3',
          styleProfileVersion: 'v1.3',
          style: payload.input.style,
          styleProfile,
          headline: selectedHeadline,
          headlineMode: payload.input.headlineMode ?? 'ai_optimize',
          emotion: payload.input.emotion,
          aspectRatio: payload.input.aspectRatio,
          imagePrompt: variation.imagePrompt,
          compositorPlan: variation.compositorPlan,
          parentOutputId: null,
        };
        await this.attachReadyAssets(userId, payload, variation, finalUrl, {
          width: canvas.width,
          height: canvas.height,
          textApplied: includeText,
          requiredHeadlineMissing: includeText && !selectedHeadline,
          imageBuffer: normalized,
        });
        return;
      }

      // ---- Legacy / explicit dai-compositor path ----
      const finished = await this.finalization.finalizeFromArtworkUrl({
        artworkUrl,
        userId,
        input: payload.input,
        compositorPlan: variation.compositorPlan,
        brandSnapshot: payload.brandSnapshot,
        variationId: variation.variationId,
        selectedHeadline,
      });

      variation.rawArtworkAssetId = finished.rawArtworkAssetId;
      variation.finalCompositedAssetId = finished.finalCompositedAssetId;
      variation.renderingPath = 'legacy_compositor';
      variation.stagingTrace = {
        ...variation.stagingTrace,
        ...finished.diagnostics,
      };

      const hard = buildHardChecks({
        width: finished.width,
        height: finished.height,
        aspectRatio: payload.input.aspectRatio,
        headlineTruncated: finished.headlineTruncated,
        finalAssetStored: Boolean(finished.finalPublicUrl),
        logoWithinMaxSize: null,
        logoWithinSafeZone: null,
        requiredHeadlineMissing: finished.requiredHeadlineMissing,
        textApplied: finished.textApplied,
      });
      const gate = buildQualityGate(hard, {
        requireHeadline: includeText,
        posterRisk: 'MEDIUM',
      });
      variation.qualityGate = gate;

      if (
        finished.state === 'READY' &&
        gate.decision === 'PASS' &&
        finished.finalPublicUrl
      ) {
        await this.attachReadyAssets(
          userId,
          payload,
          variation,
          finished.finalPublicUrl,
          {
            width: finished.width,
            height: finished.height,
            textApplied: finished.textApplied,
            requiredHeadlineMissing: finished.requiredHeadlineMissing,
          },
        );
        return;
      }

      variation.outputAssetId = null;
      if (
        finished.state === 'REGENERATE_REQUIRED' ||
        gate.decision === 'REGENERATE'
      ) {
        variation.status = 'REGENERATE_REQUIRED';
        variation.errorCode = finished.errorCode ?? 'QUALITY_GATE_FAILED';
        variation.publicMessage =
          finished.publicMessage ??
          gate.criticalRisk ??
          'Artwork needs regeneration.';
        return;
      }
      if (
        finished.state === 'RECOMPOSE_REQUIRED' ||
        gate.decision === 'RECOMPOSE' ||
        finished.errorCode === 'COMPOSITING_FAILED'
      ) {
        variation.status = 'RECOMPOSE_REQUIRED';
        variation.errorCode = finished.errorCode ?? 'COMPOSITING_FAILED';
        variation.publicMessage =
          finished.publicMessage ??
          gate.criticalRisk ??
          'Headline compositing is required before this thumbnail can be READY.';
        return;
      }
      if (finished.state === 'REJECTED' || gate.decision === 'REJECT') {
        variation.status = 'FAILED';
        variation.errorCode = finished.errorCode ?? 'QUALITY_GATE_FAILED';
        variation.publicMessage =
          finished.publicMessage ??
          gate.criticalRisk ??
          'Final thumbnail failed quality checks.';
        return;
      }
      variation.status = 'RECOMPOSE_REQUIRED';
      variation.errorCode = finished.errorCode ?? 'COMPOSITING_FAILED';
      variation.publicMessage =
        finished.publicMessage ??
        gate.criticalRisk ??
        'Headline compositing is required before this thumbnail can be READY.';
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Thumbnail finalization failed for ${variation.variationId}; not marking READY: ${message}`,
      );
      variation.rawArtworkAssetId = variation.rawArtworkAssetId ?? artworkUrl;
      variation.finalCompositedAssetId = null;
      variation.outputAssetId = null;
      variation.status = 'RECOMPOSE_REQUIRED';
      variation.errorCode = 'COMPOSITING_FAILED';
      variation.publicMessage =
        'Headline finishing failed. Raw artwork is retained for revision only.';
      variation.stagingTrace = {
        ...variation.stagingTrace,
        compositorError: message,
      };
      variation.qualityGate = buildQualityGate(
        buildHardChecks({
          width: canvas.width,
          height: canvas.height,
          aspectRatio: payload.input.aspectRatio,
          headlineTruncated: false,
          finalAssetStored: false,
          logoWithinMaxSize: null,
          logoWithinSafeZone: null,
          requiredHeadlineMissing: includeText,
          textApplied: false,
        }),
        { requireHeadline: includeText, requireExactCanvas: false },
      );
    }
  }

  private async attachReadyAssets(
    userId: string,
    payload: StoredThumbnailJob,
    variation: StoredThumbnailVariation,
    finalUrl: string,
    meta: {
      width: number;
      height: number;
      textApplied: boolean;
      requiredHeadlineMissing: boolean;
      imageBuffer?: Buffer;
    },
  ): Promise<void> {
    let imageBuffer = meta.imageBuffer;
    if (!imageBuffer) {
      const response = await fetch(finalUrl, {
        signal: AbortSignal.timeout(30_000),
      });
      imageBuffer = Buffer.from(await response.arrayBuffer());
    }

    const squint = await this.mobileSquint.evaluate(imageBuffer);
    const previewUpload = await this.storage.uploadFile(
      userId,
      {
        buffer: squint.preview,
        size: squint.preview.length,
        mimetype: 'image/png',
        originalname: `youtube-thumbnail-squint-${variation.variationId}.png`,
      },
      'image',
      { publicRead: true },
    );
    const previewUrl = await this.storage.ensurePublicUrl(
      previewUpload.fileUrl,
    );
    variation.mobileReadability = {
      ...squint.result,
      previewUrl,
    };
    variation.feedPreview = {
      modes: ['original', 'youtube_mobile', 'youtube_desktop'],
      width: meta.width,
      height: meta.height,
      aspectRatio: payload.input.aspectRatio,
    };

    const hard = buildHardChecks({
      width: meta.width,
      height: meta.height,
      aspectRatio: payload.input.aspectRatio,
      headlineTruncated: false,
      finalAssetStored: true,
      logoWithinMaxSize: null,
      logoWithinSafeZone: null,
      requiredHeadlineMissing: meta.requiredHeadlineMissing,
      textApplied: meta.textApplied,
    });
    // Squint is advisory for delivery; only HIGH poster-risk from dedicated vision should regenerate.
    const gate = buildQualityGate(hard, {
      requireHeadline: payload.input.includeTextOverlay !== false,
      posterRisk: 'MEDIUM',
    });
    variation.qualityGate = {
      ...gate,
      vision: {
        ...gate.vision,
        smallSizeReadability:
          squint.result.status === 'strong'
            ? 'PASS'
            : squint.result.status === 'good'
              ? 'WARN'
              : 'FAIL',
        explanation: squint.result.summary,
        posterRisk:
          squint.result.status === 'needs_improvement' ? 'HIGH' : 'MEDIUM',
      },
    };

    variation.outputAssetId = finalUrl;
    variation.status = 'READY';
    variation.errorCode = null;
    variation.publicMessage = null;

    if (!variation.libraryPostId) {
      variation.libraryPostId = await this.library.saveThumbnail({
        userId,
        url: finalUrl,
        title: libraryTitleFor(payload, variation),
        jobId: payload.planId,
        variationId: variation.variationId,
        generationPrompt: variation.imagePrompt,
        image: imageBuffer,
        extra: {
          style: payload.input.style,
          emotion: payload.input.emotion,
          aspectRatio: payload.input.aspectRatio,
        },
      });
    }
  }

  private toPublicJob(
    jobId: string,
    payload: StoredThumbnailJob,
    updatedAt: Date,
    createdAt: Date,
  ) {
    const outputUrls = (payload.variations ?? [])
      .filter((item) => item.status === 'READY' && item.outputAssetId)
      .map((item) => item.outputAssetId!);
    const publicJob: ThumbnailJobPublic = {
      jobId,
      planId: payload.planId,
      requestKey: payload.requestKey,
      status: payload.parentStatus,
      creditState: payload.creditState,
      variations: (payload.variations ?? []).map(toPublicVariation),
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
    return {
      ...publicJob,
      status: publicStatusFromParent(payload.parentStatus),
      jobStatus: payload.parentStatus,
      outputUrls,
      progress: payload.progress ?? null,
      resolvedModelTier: payload.resolvedModelTier ?? null,
      systemVersion: payload.systemVersion ?? 'thumbnail-v1.3',
      error:
        payload.parentStatus === 'FAILED'
          ? payload.variations.find((item) => item.publicMessage)?.publicMessage
          : payload.parentStatus === 'PARTIAL_SUCCESS'
            ? 'Some variations need attention'
            : undefined,
    };
  }

  private toSubmitResponse(jobId: string, payload: StoredThumbnailJob) {
    return {
      jobId,
      status: 'queued' as const,
      creditEstimate: payload.variations.length,
      planId: payload.planId,
      requestKey: payload.requestKey,
    };
  }

  private async findThumbnailStatusJob(userId: string, jobId: string) {
    const trimmed = jobId.trim();
    const direct = await this.prisma.jobEngine.findFirst({
      where: { userId, OR: [{ id: trimmed }, { jobId: trimmed }] },
      orderBy: { createdAt: 'desc' },
    });
    if (!direct) {
      throw new NotFoundException('Thumbnail generation job not found');
    }
    if (readJobPayload(direct.payload) || legacyRequestId(direct.payload)) {
      return direct;
    }
    const plan = readPlanPayload(direct.payload);
    const planId =
      plan?.director && 'planId' in plan.director
        ? plan.director.planId
        : direct.jobId;
    if (!planId) {
      throw new NotFoundException('Thumbnail generation job not found');
    }
    const generated = await this.prisma.jobEngine.findFirst({
      where: {
        userId,
        AND: [
          { payload: { path: ['kind'], equals: 'youtube-thumbnail' } },
          { payload: { path: ['planId'], equals: planId } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!generated) {
      throw new NotFoundException('Thumbnail generation job not found');
    }
    return generated;
  }

  private async loadPlan(userId: string, planId: string) {
    const job = await this.prisma.jobEngine.findFirst({
      where: {
        userId,
        jobId: planId,
        payload: { path: ['kind'], equals: 'youtube-thumbnail-plan' },
      },
    });
    if (!job) throw new NotFoundException('Thumbnail plan not found');
    const plan = readPlanPayload(job.payload);
    if (!plan) throw new NotFoundException('Thumbnail plan not found');
    return { job, plan };
  }

  private async loadPlanByConfirmation(
    userId: string,
    confirmationToken: string,
  ) {
    const job = await this.prisma.jobEngine.findFirst({
      where: {
        userId,
        payload: { path: ['confirmation', 'token'], equals: confirmationToken },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!job) throw new NotFoundException('Thumbnail confirmation not found');
    const plan = readPlanPayload(job.payload);
    if (!plan) throw new NotFoundException('Thumbnail confirmation not found');
    return { job, plan };
  }

  private async findJobByRequestKey(userId: string, requestKey: string) {
    const job = await this.prisma.jobEngine.findFirst({
      where: { userId, payload: { path: ['requestKey'], equals: requestKey } },
      orderBy: { createdAt: 'desc' },
    });
    if (!job) return null;
    const payload = readJobPayload(job.payload);
    if (!payload) return null;
    return { job, payload };
  }

  private async imageMeta(input: ThumbnailInput) {
    const aspectRatio =
      input.aspectRatio === '16:9'
        ? AspectRatioEnum.AR_16_9
        : AspectRatioEnum.AR_9_16;
    return this.metadata.resolveForImageJob(
      resolveThumbnailEndpoint(input),
      'youtubeThumbnail',
      aspectRatio,
      ImageQualityEnum.K2,
    );
  }

  private async legacyStatus(
    userId: string,
    job: {
      id: string;
      status: JobEngineStatus;
      payload: Prisma.JsonValue;
      creditsUsed: unknown;
      errorMessage: Prisma.JsonValue;
      rawResponse: Prisma.JsonValue;
    },
  ) {
    const payload = legacyRequestId(job.payload);
    if (!payload)
      throw new BadRequestException('Thumbnail job payload is invalid');
    if (
      job.status === JobEngineStatus.Completed ||
      job.status === JobEngineStatus.Failed
    ) {
      const outputUrls = await this.ensurePublicOutputUrls(
        this.readOutputUrls(job.rawResponse),
      );
      return {
        jobId: job.id,
        status:
          job.status === JobEngineStatus.Completed ? 'completed' : 'failed',
        outputUrls,
        ...(job.status === JobEngineStatus.Failed
          ? { error: this.readError(job.errorMessage) }
          : {}),
      };
    }
    const result = await getThumbnailGenerationStatus({
      requestId: payload.requestId,
      endpoint: payload.endpoint,
      input: payload.input,
      userId,
      provider: this.provider,
      compositor: this.compositor,
    });
    if (result.status === 'processing') {
      await this.prisma.jobEngine.update({
        where: { id: job.id },
        data: { status: JobEngineStatus.Processing },
      });
    } else if (result.status === 'completed') {
      result.outputUrls = await this.ensurePublicOutputUrls(result.outputUrls);
      await this.prisma.jobEngine.update({
        where: { id: job.id },
        data: {
          status: JobEngineStatus.Completed,
          resultUrl: result.outputUrls[0] ?? null,
          rawResponse: { outputUrls: result.outputUrls },
          errorMessage: Prisma.JsonNull,
        },
      });
    } else if (result.status === 'failed') {
      await this.failAndRefund(
        job.id,
        userId,
        Number(job.creditsUsed ?? 0),
        payload.chargeGenerationId ?? `youtube-thumbnail:${job.id}`,
        result.error,
      );
    }
    return { jobId: job.id, ...result };
  }

  private async ensurePublicOutputUrls(urls: string[]): Promise<string[]> {
    return Promise.all(urls.map((url) => this.storage.ensurePublicUrl(url)));
  }

  private readOutputUrls(rawResponse: Prisma.JsonValue | null): string[] {
    if (
      !rawResponse ||
      typeof rawResponse !== 'object' ||
      Array.isArray(rawResponse)
    )
      return [];
    const urls = (rawResponse as Record<string, unknown>).outputUrls;
    return Array.isArray(urls)
      ? urls.filter((url): url is string => typeof url === 'string')
      : [];
  }

  private async resolveProviderUrls(
    input: ThumbnailInput,
  ): Promise<ThumbnailInput> {
    const resolve = async (value?: string) =>
      value?.trim()
        ? this.storage.resolveUrlForExternalProvider(value.trim())
        : undefined;

    let referenceThumbnailUrl = input.referenceThumbnailUrl;
    if (input.youtubeReferenceUrl?.trim()) {
      const resolved = await this.youtubeReferences.resolve(
        input.youtubeReferenceUrl.trim(),
      );
      // Approved i.ytimg URL is already provider-safe after strict resolver checks.
      referenceThumbnailUrl = resolved.imageUrl;
      input = {
        ...input,
        userNotes: appendReferenceMeta(input.userNotes, {
          videoId: resolved.videoId,
          sourceUrl: resolved.youtubeUrl,
          candidateUrl: resolved.imageUrl,
          sha256: resolved.sha256,
          width: resolved.width,
          height: resolved.height,
          matchMode: input.referenceMatchMode ?? 'both',
        }),
      };
    }

    const assets = input.assets
      ? await Promise.all(
          input.assets.map(async (asset) => ({
            ...asset,
            url: asset.url ? await resolve(asset.url) : asset.url,
          })),
        )
      : input.assets;
    return {
      ...input,
      imageUrl: await resolve(input.imageUrl),
      referenceImageUrl: await resolve(input.referenceImageUrl),
      styleReferenceImageUrl: await resolve(input.styleReferenceImageUrl),
      // YouTube i.ytimg URLs are already validated; do not run them through signed-storage resolution.
      referenceThumbnailUrl: input.youtubeReferenceUrl?.trim()
        ? referenceThumbnailUrl
        : await resolve(referenceThumbnailUrl),
      logoUrl: await resolve(input.logoUrl),
      assets,
    };
  }

  async upscale(
    userId: string,
    jobId: string,
    dto: YoutubeThumbnailUpscaleDto,
  ) {
    const job = await this.findThumbnailStatusJob(userId, jobId);
    const payload = readJobPayload(job.payload);
    if (!payload)
      throw new NotFoundException('Thumbnail generation job not found');
    const variation = payload.variations.find(
      (item) => item.variationId === dto.variationId,
    );
    if (!variation?.outputAssetId) {
      throw new BadRequestException({
        errorCode: 'INVALID_BRIEF',
        message:
          'Upscale requires a READY variation with a stored final asset.',
        recoverable: true,
      });
    }
    const source = Buffer.from(
      await (
        await fetch(variation.outputAssetId, {
          signal: AbortSignal.timeout(30_000),
        })
      ).arrayBuffer(),
    );
    const result = await this.upscaler.upscale(source, dto.scale ?? 2);
    if (!result.integrityPassed) {
      return {
        jobId,
        variationId: variation.variationId,
        status: 'failed' as const,
        message: result.integrityNote,
        originalAssetId: variation.outputAssetId,
      };
    }
    const uploaded = await this.storage.uploadFile(
      userId,
      {
        buffer: result.image,
        size: result.image.length,
        mimetype: 'image/png',
        originalname: `youtube-thumbnail-upscale-${variation.variationId}.png`,
      },
      'image',
      { publicRead: true },
    );
    const url = await this.storage.ensurePublicUrl(uploaded.fileUrl);
    return {
      jobId,
      variationId: variation.variationId,
      status: 'completed' as const,
      outputAssetId: url,
      width: result.width,
      height: result.height,
      scale: result.scale,
      method: result.method,
      originalAssetId: variation.outputAssetId,
      integrityNote: result.integrityNote,
    };
  }

  private async failAndRefund(
    jobId: string,
    userId: string,
    credits: number,
    generationId: string,
    error?: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.jobEngine.updateMany({
        where: {
          id: jobId,
          status: { in: [JobEngineStatus.Pending, JobEngineStatus.Processing] },
        },
        data: {
          status: JobEngineStatus.Failed,
          errorMessage: { message: error ?? 'Generation failed' },
        },
      });
      if (changed.count === 1 && credits > 0) {
        await this.credits.refundCredits(userId, credits, generationId);
      }
    });
  }

  private readError(value: Prisma.JsonValue | null): string {
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const message = (value as Record<string, unknown>).message;
      if (typeof message === 'string') return message;
    }
    return 'Generation failed';
  }
}

function appendReferenceMeta(
  userNotes: string | null | undefined,
  meta: Record<string, unknown>,
): string {
  const prefix = userNotes?.trim() ? `${userNotes.trim()}\n` : '';
  return `${prefix}[referenceMeta] ${JSON.stringify(meta)}`;
}
