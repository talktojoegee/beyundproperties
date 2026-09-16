import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiCreditService } from '@saas/addon-ai-assistant';
import { PostHogService } from '@saas/analytics';
import type { EnvConfig } from '@saas/config';
import { API_PREFIX, ANALYTICS_EVENTS } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import {
  sanitizeUserErrorMessage,
  toCustomerFacingModelDisplayName,
  containsThirdPartyBrand,
} from '@saas/types';
import type {
  AttachStudioJobToPostInput,
  EnhanceStudioPromptInput,
  ListStudioJobsInput,
  ListStudioModelsInput,
  SubmitStudioGenerationInput,
} from '@saas/validation';
import { randomUUID } from 'crypto';
import { readFile } from 'fs/promises';
import * as path from 'path';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorMediaService } from './content-creator-media.service';
import { ContentCreatorPostService } from './content-creator-post.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';
import { CreatorS3StorageService } from './creator-s3-storage.service';
import {
  domainForFeature,
  extractAudioIdFromPoyoFiles,
  extractPersonaIdFromPoyoFiles,
  extractTextFromPoyoFiles,
  libraryContentTypeForFeature,
  mapStudioInputToPoyo,
  pickPrimaryOutputFile,
  usesMusicStatusEndpoint,
} from './poyo-input.mapper';
import {
  PoyoClient,
  isPoyoRateLimitMessage,
  type PoyoTaskStatus,
} from './poyo.client';

const AUDIO_STUDIO_MODEL_SEEDS = [
  {
    displayName: 'Studio Music',
    providerModelId: 'generate-music',
    featureName: 'textToMusic',
    maxDurationSec: 360,
    creditsPerGen: 0.1,
    providerCostUsd: 0.1,
    avgGenTimeSec: 90,
    reference: 'https://poyo.ai/models/generate-music',
  },
  {
    displayName: 'Music Persona',
    providerModelId: 'generate-persona',
    featureName: 'generatePersona',
    maxDurationSec: 0,
    creditsPerGen: 0.005,
    providerCostUsd: 0.005,
    avgGenTimeSec: 30,
    reference: 'https://poyo.ai/models/generate-persona',
  },
  {
    displayName: 'Music Video',
    providerModelId: 'create-music-video',
    featureName: 'createMusicVideo',
    maxDurationSec: 0,
    creditsPerGen: 0.02,
    providerCostUsd: 0.02,
    avgGenTimeSec: 120,
    reference: 'https://poyo.ai/models/create-music-video',
  },
  {
    displayName: 'Music Cover',
    providerModelId: 'generate-music-cover',
    featureName: 'generateMusicCover',
    maxDurationSec: 360,
    creditsPerGen: 0.005,
    providerCostUsd: 0.005,
    avgGenTimeSec: 90,
    reference: 'https://poyo.ai/models/generate-music-cover',
  },
] as const;

function resolveStoredTrackLyrics(input: {
  customLyrics?: string;
  providerLyrics?: string | null;
  generationPrompt?: string;
}): string | undefined {
  if (input.customLyrics?.trim()) {
    return input.customLyrics.trim();
  }
  const provider = input.providerLyrics?.trim();
  if (!provider) {
    return undefined;
  }
  const prompt = input.generationPrompt?.trim() ?? '';
  const looksStructured =
    provider.includes('\n') || /\[[^\]]+\]/.test(provider);
  // Avoid storing a short style description as "lyrics" in AI-lyrics mode.
  if (!looksStructured && prompt && provider === prompt) {
    return undefined;
  }
  return provider;
}

@Injectable()
export class ContentCreatorStudioService {
  private readonly logger = new Logger(ContentCreatorStudioService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<EnvConfig, true>,
    private readonly poyo: PoyoClient,
    private readonly s3: CreatorS3StorageService,
    private readonly credits: AiCreditService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly media: ContentCreatorMediaService,
    private readonly posts: ContentCreatorPostService,
    private readonly audit: ContentCreatorAuditService,
    private readonly analytics: PostHogService,
  ) {}

  async listModels(tenantId: string, query: ListStudioModelsInput) {
    await this.assertStudioEnabled(tenantId);

    if (
      query.domain === 'Audio' ||
      query.featureName === 'generatePersona' ||
      query.featureName === 'createMusicVideo' ||
      query.featureName === 'generateMusicCover' ||
      query.featureName === 'textToMusic'
    ) {
      await this.ensureAudioStudioModels();
    }

    const [rows, aspectRatios] = await Promise.all([
      this.prisma.modelRegistryEntry.findMany({
        where: {
          status: 'Active',
          ...(query.domain ? { domain: query.domain as never } : {}),
          ...(query.featureName ? { featureName: query.featureName } : {}),
        },
        orderBy: [{ domain: 'asc' }, { displayName: 'asc' }],
      }),
      this.prisma.modelAspectRatio.findMany({
        where: { status: 'Active' },
        orderBy: [{ ratio: 'asc' }],
      }),
    ]);

    return {
      aspectRatios: aspectRatios.map((row) => ({
        id: row.id,
        name: row.name,
        ratio: row.ratio,
        usage: row.usage,
      })),
      items: rows.map((row) => ({
        id: row.id,
        modelKey: row.modelKey,
        displayName: toCustomerFacingModelDisplayName(
          row.displayName,
          row.featureName,
        ),
        domain: row.domain,
        featureName: row.featureName,
        creditsPerGen: Number(row.creditsPerGen),
        maxResolution: row.maxResolution,
        maxDurationSec: row.maxDurationSec,
        avgGenTimeSec: row.avgGenTimeSec,
        supportedResolutionIds: Array.isArray(row.resolutionIds)
          ? row.resolutionIds
          : [],
      })),
    };
  }

  async listAspectRatios() {
    const rows = await this.prisma.modelAspectRatio.findMany({
      where: { status: 'Active' },
      orderBy: [{ ratio: 'asc' }],
    });
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        ratio: row.ratio,
        usage: row.usage,
      })),
    };
  }

  async submitGeneration(
    tenantId: string,
    membershipId: string | undefined,
    input: SubmitStudioGenerationInput,
  ) {
    await this.assertStudioEnabled(tenantId);
    if (
      input.featureName === 'textToMusic' ||
      input.featureName === 'generatePersona' ||
      input.featureName === 'createMusicVideo' ||
      input.featureName === 'generateMusicCover'
    ) {
      await this.ensureAudioStudioModels();
    }
    const needsStorage =
      input.featureName !== 'generateLyrics' &&
      input.featureName !== 'generatePersona';
    if (needsStorage) {
      this.s3.assertConfigured();
    }

    const entry = await this.prisma.modelRegistryEntry.findFirst({
      where: {
        id: input.registryEntryId,
        status: 'Active',
        featureName: input.featureName,
      },
      include: { provider: true },
    });

    if (!entry) {
      throw new NotFoundException('Model not found or inactive.');
    }

    const expectedDomain = domainForFeature(input.featureName);
    if (entry.domain !== expectedDomain) {
      throw new BadRequestException(
        `Model domain mismatch. Expected ${expectedDomain}, got ${entry.domain}.`,
      );
    }

    this.validateGenerationInput(entry, input);

    const enrichedInput = await this.enrichMusicSourceRefs(
      tenantId,
      input.featureName,
      input.input as Record<string, unknown>,
    );

    const creditsNeeded = Number(entry.creditsPerGen);
    if (membershipId && creditsNeeded > 0) {
      await this.credits.assertCreditsForAmount(membershipId, creditsNeeded);
    }

    const sourceImageUrl = await this.resolveSourceImageUrl(
      tenantId,
      input.featureName,
      enrichedInput,
    );

    const job = await this.prisma.creatorGenerationJob.create({
      data: {
        tenantId,
        membershipId: membershipId ?? null,
        registryEntryId: entry.id,
        modelKey: entry.modelKey,
        domain: entry.domain,
        featureName: entry.featureName,
        status: 'pending',
        input: enrichedInput as Prisma.InputJsonValue,
      },
    });

    try {
      const provider = await this.resolveProvider(entry.provider);
      const callbackUrl = this.buildCallbackUrl();
      const providerModelId = this.resolveProviderModelId(
        entry.providerModelId,
        input.featureName,
      );
      const poyoInput = mapStudioInputToPoyo({
        featureName: input.featureName,
        providerModelId,
        input: enrichedInput,
        sourceImageUrl,
      });

      const submitted = await this.poyo.submit(
        provider.apiKey,
        provider.baseUrl,
        {
          model: providerModelId,
          ...(callbackUrl ? { callback_url: callbackUrl } : {}),
          input: poyoInput,
        },
      );

      let creditsCharged: Prisma.Decimal | null = null;
      if (membershipId && creditsNeeded > 0) {
        const deduction = await this.credits.deductFixedCredits(
          tenantId,
          membershipId,
          creditsNeeded,
          `Studio generation — ${input.featureName}`,
          {
            jobId: job.id,
            modelKey: entry.modelKey,
            featureName: input.featureName,
          },
        );
        creditsCharged = new Prisma.Decimal(deduction.creditsUsed);
      }

      const updated = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'submitted',
          externalTaskId: submitted.task_id,
          creditsCharged,
          ...(input.saveToPostId
            ? {
                input: {
                  ...(input.input as Record<string, unknown>),
                  saveToPostId: input.saveToPostId,
                } as Prisma.InputJsonValue,
              }
            : {}),
        },
      });

      await this.audit.log({
        tenantId,
        membershipId,
        action: 'studio_generation_submitted',
        resourceType: 'creator_generation_job',
        resourceId: job.id,
        details: {
          featureName: input.featureName,
          modelKey: entry.modelKey,
          externalTaskId: submitted.task_id,
          creditsCharged: creditsCharged ? Number(creditsCharged) : null,
        },
      });

      this.analytics.capture({
        distinctId: membershipId ?? `tenant:${tenantId}`,
        event: ANALYTICS_EVENTS.STUDIO_GENERATION_STARTED,
        tenantId,
        properties: {
          job_id: job.id,
          feature_name: input.featureName,
          model_key: entry.modelKey,
          domain: entry.domain,
          credits: creditsNeeded,
        },
      });

      return this.toJobDto(
        tenantId,
        updated,
        entry.displayName,
        creditsNeeded,
        entry.avgGenTimeSec,
      );
    } catch (error) {
      const internalMessage =
        error instanceof Error ? error.message : 'Failed to submit generation';
      this.logger.warn(
        `Studio generation submit failed for job ${job.id}`,
        internalMessage,
      );
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: 'Generation could not be started.',
          completedAt: new Date(),
        },
      });
      // Prefer DB creditsCharged; if deduct succeeded but status update raced, look up deduction.
      await this.autoRefundJobCredits(failed, true);
      throw new BadRequestException(
        'Generation could not be started. Please try again.',
      );
    }
  }

  async enhancePrompt(
    tenantId: string,
    membershipId: string | undefined,
    input: EnhanceStudioPromptInput,
  ) {
    await this.assertStudioEnabled(tenantId);

    const workspaceSettings = await this.settings.getSettings(tenantId);
    if (workspaceSettings.aiPermissionLevel === 'read_only') {
      throw new BadRequestException(
        'Prompt enhancement requires draft permission or higher. Go to Content Creator → Settings and set AI permission level to Draft (or higher).',
      );
    }

    if (!membershipId) {
      throw new BadRequestException(
        'Membership is required to enhance prompts.',
      );
    }

    await this.credits.assertSufficientCreditsForTenant(tenantId, membershipId);

    const provider = await this.resolveProvider(null);
    const model = this.config.get('POYO_ENHANCE_PROMPT_MODEL', { infer: true });

    const domain = input.domain ?? domainForFeature(input.featureName);
    const systemPrompt = this.buildEnhancePromptSystemMessage(
      input.featureName,
      domain,
      input.target,
    );
    const userPrompt = this.buildEnhancePromptUserMessage(input);

    let enhancedContent: string;
    try {
      enhancedContent = await this.poyo.chatComplete(
        provider.apiKey,
        provider.baseUrl,
        {
          model,
          temperature: 0.65,
          max_tokens: 900,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
      );
    } catch (error) {
      this.logger.warn(
        'Prompt enhancement failed',
        error instanceof Error ? error.message : String(error),
      );
      throw new BadRequestException(
        'Could not enhance your prompt right now. Please try again.',
      );
    }

    const enhanced = this.normalizeEnhancedPrompt(
      enhancedContent,
      input.prompt,
    );
    if (!enhanced.trim()) {
      throw new BadRequestException(
        'AI returned an empty prompt. Try again with more detail in your original prompt.',
      );
    }

    await this.credits.deductCredits(tenantId, membershipId, null, 0);

    return { prompt: enhanced };
  }

  async getJob(tenantId: string, jobId: string) {
    let job = await this.requireJob(tenantId, jobId);

    if (
      (job.status === 'submitted' ||
        job.status === 'processing' ||
        job.status === 'completing') &&
      job.externalTaskId
    ) {
      const refreshed = await this.refreshJobFromProvider(job);
      if (refreshed) {
        job = refreshed;
      }
    }

    const entry = await this.prisma.modelRegistryEntry.findUnique({
      where: { id: job.registryEntryId },
      select: { displayName: true, creditsPerGen: true, avgGenTimeSec: true },
    });

    return this.toJobDto(
      tenantId,
      job,
      entry?.displayName ?? job.modelKey,
      entry ? Number(entry.creditsPerGen) : undefined,
      entry?.avgGenTimeSec,
    );
  }

  async listJobs(tenantId: string, query: ListStudioJobsInput) {
    const where: Prisma.CreatorGenerationJobWhereInput = {
      tenantId,
      ...(query.domain ? { domain: query.domain as never } : {}),
      ...(query.featureName ? { featureName: query.featureName } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.creatorGenerationJob.count({ where }),
      this.prisma.creatorGenerationJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const entries = await this.prisma.modelRegistryEntry.findMany({
      where: { id: { in: rows.map((row) => row.registryEntryId) } },
      select: { id: true, displayName: true, creditsPerGen: true },
    });
    const entryMap = new Map(entries.map((entry) => [entry.id, entry]));

    const items = (
      await Promise.all(
        rows.map(async (row) => {
          try {
            return await this.toJobDto(
              tenantId,
              row,
              entryMap.get(row.registryEntryId)?.displayName ?? row.modelKey,
              entryMap.get(row.registryEntryId)
                ? Number(entryMap.get(row.registryEntryId)!.creditsPerGen)
                : undefined,
            );
          } catch (error) {
            this.logger.warn(
              `Skipping generation job ${row.id} in listJobs: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
            return null;
          }
        }),
      )
    ).filter((item): item is NonNullable<typeof item> => item != null);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async attachJobToPost(
    tenantId: string,
    membershipId: string | undefined,
    jobId: string,
    input: AttachStudioJobToPostInput,
  ) {
    const job = await this.requireJob(tenantId, jobId);
    if (job.status !== 'completed' || !job.outputPostId) {
      throw new BadRequestException(
        'Generation must be completed before attaching to a post.',
      );
    }

    const sourcePost = await this.posts.getById(tenantId, job.outputPostId);
    const sourceMedia = sourcePost.variants
      .flatMap((variant) => variant.media)
      .find((item) => item.url);
    if (!sourceMedia?.url) {
      throw new BadRequestException(
        'Generated library item has no media output.',
      );
    }

    const post = await this.posts.getById(tenantId, input.postId);
    const targetPlatforms =
      input.platforms?.length && input.platforms.length > 0
        ? input.platforms
        : post.variants.map((variant) => variant.platform);

    const variants = post.variants
      .filter((variant) => targetPlatforms.includes(variant.platform))
      .map((variant) => ({
        platform: variant.platform,
        caption: variant.caption ?? undefined,
        hook: variant.hook ?? undefined,
        hashtags: Array.isArray(variant.hashtags)
          ? (variant.hashtags as string[])
          : [],
        platformSettings:
          typeof variant.platformSettings === 'object' &&
          variant.platformSettings &&
          !Array.isArray(variant.platformSettings)
            ? (variant.platformSettings as Record<string, unknown>)
            : {},
        media: [
          ...variant.media.map((item, index) => ({
            mediaAssetId: item.mediaAssetId ?? undefined,
            url: item.url ?? undefined,
            mimeType: item.mimeType ?? undefined,
            sortOrder: item.sortOrder ?? index,
          })),
          {
            url: sourceMedia.url ?? undefined,
            mimeType: sourceMedia.mimeType ?? undefined,
            sortOrder: variant.media.length,
          },
        ],
      }));

    await this.posts.update(tenantId, input.postId, membershipId, { variants });

    return { success: true, postId: input.postId };
  }

  async processExternalTask(task: PoyoTaskStatus, fromWebhook = false) {
    let job = await this.prisma.creatorGenerationJob.findFirst({
      where: { externalTaskId: task.task_id },
      include: {
        registryEntry: { include: { provider: true } },
      },
    });

    if (!job) {
      this.logger.warn(`No generation job found for task ${task.task_id}`);
      return null;
    }

    if (job.status === 'completed' || job.status === 'failed') {
      return job;
    }

    // Stale "completing" rows (crash / unhandled error mid-finalize) block forever
    // and the UI maps them back to "processing". Re-open after a short grace period.
    if (job.status === 'completing') {
      const staleMs = Date.now() - job.updatedAt.getTime();
      if (staleMs < 45_000) {
        return job;
      }
      await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: { status: 'processing' },
      });
      job = { ...job, status: 'processing' };
    }

    if (task.status === 'not_started') {
      return this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: { status: 'submitted' },
      });
    }

    if (task.status === 'running') {
      return this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'processing',
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
    }

    if (task.status === 'failed') {
      // Atomic guard: only transition if still in a non-terminal status
      const count = await this.prisma.creatorGenerationJob.updateMany({
        where: {
          id: job.id,
          status: { in: ['pending', 'submitted', 'processing'] },
        },
        data: {
          status: 'failed',
          errorMessage: sanitizeUserErrorMessage(task.error_message, {
            fallback: 'Generation failed. Please try again.',
          }),
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      if (count.count === 0) {
        return job; // Another process already completed/failed this job
      }
      const failed = await this.prisma.creatorGenerationJob.findUniqueOrThrow({
        where: { id: job.id },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }

    if (task.status !== 'finished') {
      return job;
    }

    // Atomic guard: claim the job by transitioning to 'completing' so only
    // one process (webhook or poller) creates the library post.
    const claimed = await this.prisma.creatorGenerationJob.updateMany({
      where: {
        id: job.id,
        status: { in: ['pending', 'submitted', 'processing'] },
      },
      data: { status: 'completing' },
    });
    if (claimed.count === 0) {
      this.logger.debug(
        `Job ${job.id} already claimed by another process, skipping`,
      );
      return job;
    }

    try {
      return await this.completeSuccessfulJob(job, task, fromWebhook);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to finalize generated asset.';
      this.logger.error(
        `Failed to complete studio job ${job.id} after provider finished`,
        error instanceof Error ? error.stack : String(error),
      );
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: sanitizeUserErrorMessage(message, {
            fallback:
              'Generation finished but could not be saved. Please try again.',
          }),
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }
  }

  async pollPendingJobs(limit = 20) {
    // Recover jobs stuck in "completing" (e.g. process crashed mid-finalize).
    const stuckCutoff = new Date(Date.now() - 90_000);
    await this.prisma.creatorGenerationJob.updateMany({
      where: {
        status: 'completing',
        updatedAt: { lt: stuckCutoff },
      },
      data: { status: 'processing' },
    });

    const jobs = await this.prisma.creatorGenerationJob.findMany({
      where: {
        status: { in: ['submitted', 'processing', 'completing'] },
        externalTaskId: { not: null },
      },
      include: {
        registryEntry: { include: { provider: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    let processed = 0;
    for (const job of jobs) {
      if (!job.externalTaskId) {
        continue;
      }

      const timeoutMs = this.resolveJobTimeoutMs(
        job.domain,
        job.registryEntry.avgGenTimeSec,
      );
      if (Date.now() - job.createdAt.getTime() > timeoutMs) {
        const failed = await this.prisma.creatorGenerationJob.update({
          where: { id: job.id },
          data: {
            status: 'failed',
            errorMessage: 'Generation timed out.',
            completedAt: new Date(),
          },
        });
        await this.autoRefundJobCredits(failed, true);
        processed += 1;
        continue;
      }

      try {
        const provider = await this.resolveProvider(job.registryEntry.provider);
        const status = await this.poyo.getStatus(
          provider.apiKey,
          provider.baseUrl,
          job.externalTaskId,
          job.domain === 'Audio' ||
            usesMusicStatusEndpoint(
              job.featureName as Parameters<typeof usesMusicStatusEndpoint>[0],
            )
            ? 'music'
            : 'default',
        );
        await this.processExternalTask(status, false);
        processed += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (isPoyoRateLimitMessage(message)) {
          this.logger.debug(`Skipped poll for job ${job.id}: ${message}`);
          continue;
        }
        this.logger.error(
          `Failed to poll job ${job.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }

    return processed;
  }

  private async completeSuccessfulJob(
    job: Prisma.CreatorGenerationJobGetPayload<{
      include: {
        registryEntry: { include: { provider: true } };
      };
    }>,
    task: PoyoTaskStatus,
    fromWebhook: boolean,
  ) {
    let resolvedTask = task;
    let outputFile = pickPrimaryOutputFile(
      resolvedTask.files,
      job.domain,
      job.featureName as Parameters<typeof pickPrimaryOutputFile>[2],
    );

    // Music series often finishes on the generic status endpoint without
    // file_url — re-query the music detail endpoint for audio_url / image_url.
    if (
      !outputFile?.file_url &&
      usesMusicStatusEndpoint(
        job.featureName as Parameters<typeof usesMusicStatusEndpoint>[0],
      ) &&
      job.externalTaskId
    ) {
      try {
        const provider = await this.resolveProvider(job.registryEntry.provider);
        resolvedTask = await this.poyo.getStatus(
          provider.apiKey,
          provider.baseUrl,
          job.externalTaskId,
          'music',
        );
        outputFile = pickPrimaryOutputFile(
          resolvedTask.files,
          job.domain,
          job.featureName as Parameters<typeof pickPrimaryOutputFile>[2],
        );
      } catch (error) {
        this.logger.warn(
          `Music detail refresh failed for job ${job.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    // Music-cover art may land on the default status payload instead of music detail.
    if (
      !outputFile?.file_url &&
      job.featureName === 'generateMusicCover' &&
      job.externalTaskId
    ) {
      try {
        const provider = await this.resolveProvider(job.registryEntry.provider);
        const fallbackTask = await this.poyo.getStatus(
          provider.apiKey,
          provider.baseUrl,
          job.externalTaskId,
          'default',
        );
        const fallbackFile = pickPrimaryOutputFile(
          fallbackTask.files,
          job.domain,
          'generateMusicCover',
        );
        if (fallbackFile?.file_url) {
          resolvedTask = fallbackTask;
          outputFile = fallbackFile;
        }
      } catch (error) {
        this.logger.warn(
          `Default status refresh failed for music cover job ${job.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    // Lyrics / persona: text results without a downloadable file.
    if (
      job.featureName === 'generateLyrics' ||
      job.featureName === 'generatePersona'
    ) {
      return this.completeTextOrPersonaJob(job, resolvedTask, fromWebhook);
    }

    if (!outputFile?.file_url) {
      this.logger.warn(
        `No output file for finished job ${job.id} (${job.featureName}). files=${JSON.stringify(
          (resolvedTask.files ?? []).map((file) => ({
            file_type: file.file_type,
            has_file_url: Boolean(file.file_url),
            has_audio_url: Boolean(file.audio_url),
            has_video_url: Boolean(file.video_url),
            has_image_url: Boolean(file.image_url),
          })),
        )}`,
      );
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: 'Generation finished without output files.',
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }

    const downloaded = await this.s3.downloadFromUrl(outputFile.file_url);
    let persisted: Awaited<
      ReturnType<ContentCreatorStudioService['persistGeneratedAsset']>
    >;
    try {
      persisted = await this.persistGeneratedAsset(
        job,
        outputFile.file_url,
        downloaded,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not store the generated file in cloud storage.';
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: sanitizeUserErrorMessage(message, {
            fallback:
              'Could not store the generated file in cloud storage. Check S3 permissions and try again.',
          }),
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }

    const fileName = persisted.fileName;
    const outputUrl = persisted.outputUrl;

    const jobInput =
      job.input && typeof job.input === 'object' && !Array.isArray(job.input)
        ? (job.input as Record<string, unknown>)
        : {};
    const prompt =
      typeof jobInput['prompt'] === 'string' ? jobInput['prompt'] : '';
    const customLyrics =
      typeof jobInput['lyrics'] === 'string' ? jobInput['lyrics'].trim() : '';
    const trackTitle =
      typeof jobInput['title'] === 'string' ? jobInput['title'].trim() : '';
    const musicMode =
      typeof jobInput['musicMode'] === 'string' ? jobInput['musicMode'] : '';
    const providerLyrics = extractTextFromPoyoFiles(resolvedTask.files);
    const lyrics =
      musicMode === 'instrumental'
        ? undefined
        : resolveStoredTrackLyrics({
            customLyrics,
            providerLyrics,
            generationPrompt: prompt,
          });
    const contentType = libraryContentTypeForFeature(
      job.featureName as Parameters<typeof libraryContentTypeForFeature>[0],
    );
    const providerAudioId = extractAudioIdFromPoyoFiles(resolvedTask.files);
    const displayTitle =
      trackTitle || prompt.trim().slice(0, 120) || `Studio ${job.featureName}`;

    const libraryPost = await this.posts.create(
      job.tenantId,
      job.membershipId ?? undefined,
      {
        // Keep a short library label — never put the generation prompt in caption.
        // Caption is social copy only; prompt lives in metadata + title excerpt.
        title: displayTitle,
        contentType,
        status: 'draft',
        variants: [
          {
            platform: 'instagram',
            media: [
              {
                mediaAssetId: persisted.mediaAssetId,
                url: outputUrl,
                mimeType: downloaded.contentType,
                sortOrder: 0,
                metadata: {
                  generationJobId: job.id,
                  s3FilePath: persisted.s3FilePath,
                  storage: persisted.storage,
                  fileName,
                },
              },
            ],
          },
        ],
        metadata: {
          source: 'studio',
          generationJobId: job.id,
          featureName: job.featureName,
          modelKey: job.modelKey,
          domain: job.domain,
          generationPrompt: prompt || undefined,
          ...(lyrics ? { lyrics } : {}),
          ...(trackTitle ? { trackTitle } : {}),
          s3FilePath: persisted.s3FilePath,
          storage: persisted.storage,
          mediaAssetId: persisted.mediaAssetId,
          externalTaskId: job.externalTaskId ?? undefined,
          audioId: providerAudioId ?? undefined,
        },
      },
    );

    const creditsNeeded = Number(job.registryEntry.creditsPerGen);
    let creditsCharged: Prisma.Decimal | null = job.creditsCharged;

    // Legacy jobs charged on completion; new jobs are charged at submit.
    if (creditsCharged == null && job.membershipId && creditsNeeded > 0) {
      const deduction = await this.credits.deductFixedCredits(
        job.tenantId,
        job.membershipId,
        creditsNeeded,
        `Studio generation — ${job.featureName}`,
        { jobId: job.id, modelKey: job.modelKey, featureName: job.featureName },
      );
      creditsCharged = new Prisma.Decimal(deduction.creditsUsed);
    }

    const completed = await this.prisma.creatorGenerationJob.update({
      where: { id: job.id },
      data: {
        status: 'completed',
        outputPostId: libraryPost.id,
        outputMediaAssetId: persisted.mediaAssetId,
        creditsCharged,
        completedAt: new Date(),
        ...(providerAudioId
          ? {
              input: {
                ...((job.input &&
                typeof job.input === 'object' &&
                !Array.isArray(job.input)
                  ? job.input
                  : {}) as Record<string, unknown>),
                providerAudioId,
              } as Prisma.InputJsonValue,
            }
          : {}),
        ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
      },
    });

    const saveToPostId = this.readSaveToPostId(job.input);
    if (saveToPostId && saveToPostId !== libraryPost.id) {
      try {
        await this.attachJobToPost(
          job.tenantId,
          job.membershipId ?? undefined,
          job.id,
          {
            postId: saveToPostId,
          },
        );
      } catch (error) {
        this.logger.warn(
          `Failed to auto-attach studio job ${job.id} to post ${saveToPostId}`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    await this.audit.log({
      tenantId: job.tenantId,
      membershipId: job.membershipId ?? undefined,
      action: 'studio_generation_completed',
      resourceType: 'creator_generation_job',
      resourceId: job.id,
      details: {
        outputPostId: libraryPost.id,
        featureName: job.featureName,
      },
    });

    this.analytics.capture({
      distinctId: job.membershipId ?? `tenant:${job.tenantId}`,
      event: ANALYTICS_EVENTS.STUDIO_GENERATION_COMPLETED,
      tenantId: job.tenantId,
      properties: {
        job_id: job.id,
        feature_name: job.featureName,
        model_key: job.modelKey,
        domain: job.domain,
        output_post_id: libraryPost.id,
        credits_charged: creditsCharged != null ? Number(creditsCharged) : null,
      },
    });

    return completed;
  }

  private async persistGeneratedAsset(
    job: {
      tenantId: string;
      domain: string;
      id: string;
      featureName: string;
    },
    _providerOutputUrl: string,
    downloaded: {
      buffer: Buffer;
      contentType: string;
      extension: string;
    },
  ): Promise<{
    outputUrl: string;
    s3FilePath: string;
    fileName: string;
    storage: 's3';
    mediaAssetId: string;
  }> {
    this.s3.assertConfigured();

    const fileName = `studio-${job.featureName}-${job.id.slice(0, 8)}${downloaded.extension}`;
    const s3Key = this.s3.buildCreativeKey(
      job.tenantId,
      job.domain,
      job.id,
      downloaded.extension,
    );

    try {
      const stored = await this.s3.putObject(
        s3Key,
        downloaded.buffer,
        downloaded.contentType,
      );
      // Prefer a short stable CDN/s3: URL for DB columns; resolve fresh for display.
      const outputUrl =
        this.s3.buildStableMediaUrl(s3Key) ||
        (await this.s3.resolveFileUrl(stored.filePath));
      if (!outputUrl) {
        throw new Error('S3 upload succeeded but no public URL was returned.');
      }

      const mediaAsset = await this.prisma.tenantMediaFile.create({
        data: {
          tenantId: job.tenantId,
          fileName,
          filePath: stored.filePath,
          mimeType: downloaded.contentType,
          fileSize: downloaded.buffer.length,
        },
      });

      return {
        outputUrl,
        s3FilePath: stored.filePath,
        fileName,
        storage: 's3',
        mediaAssetId: mediaAsset.id,
      };
    } catch (error) {
      this.logger.error(
        `S3 upload failed for studio job ${job.id}. Grant s3:PutObject on ${this.config.get('AWS_S3_BUCKET', { infer: true }) ?? 'your bucket'}/tenants/* to the app IAM user.`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Could not store the generated file in cloud storage. Check S3 permissions and try again.',
      );
    }
  }

  private async ensureAudioStudioModels() {
    const provider = await this.prisma.modelProvider.findFirst({
      where: { providerName: 'PoYo', status: 'Active' },
    });
    if (!provider) {
      return;
    }

    let family = await this.prisma.modelFamily.findFirst({
      where: { domain: 'Audio', name: 'Music' },
    });
    if (!family) {
      // Migrate legacy "Suno" family label if present.
      const legacy = await this.prisma.modelFamily.findFirst({
        where: { domain: 'Audio', name: 'Suno' },
      });
      if (legacy) {
        family = await this.prisma.modelFamily.update({
          where: { id: legacy.id },
          data: { name: 'Music', status: 'Active' },
        });
      } else {
        family = await this.prisma.modelFamily.create({
          data: { domain: 'Audio', name: 'Music', status: 'Active' },
        });
      }
    }

    for (const seed of AUDIO_STUDIO_MODEL_SEEDS) {
      await this.prisma.modelFeature.upsert({
        where: {
          domain_featureName: {
            domain: 'Audio',
            featureName: seed.featureName,
          },
        },
        create: {
          domain: 'Audio',
          featureName: seed.featureName,
          status: 'Active',
        },
        update: { status: 'Active' },
      });

      const existing = await this.prisma.modelRegistryEntry.findFirst({
        where: {
          providerModelId: seed.providerModelId,
          featureName: seed.featureName,
          domain: 'Audio',
        },
      });

      const data = {
        displayName: seed.displayName,
        providerModelId: seed.providerModelId,
        domain: 'Audio' as const,
        featureName: seed.featureName,
        providerId: provider.id,
        familyId: family.id,
        resolutionIds: [] as string[],
        maxResolution: null as string | null,
        maxDurationSec: seed.maxDurationSec,
        creditsPerGen: new Prisma.Decimal(seed.creditsPerGen),
        providerCostUsd: new Prisma.Decimal(seed.providerCostUsd),
        avgGenTimeSec: seed.avgGenTimeSec,
        reference: seed.reference,
        status: 'Active' as const,
      };

      if (existing) {
        const safeDisplayName = toCustomerFacingModelDisplayName(
          seed.displayName,
          seed.featureName,
        );
        const needsRename =
          existing.displayName !== safeDisplayName ||
          containsThirdPartyBrand(existing.displayName) ||
          existing.status !== 'Active' ||
          existing.familyId !== family.id;
        if (needsRename) {
          await this.prisma.modelRegistryEntry.update({
            where: { id: existing.id },
            data: {
              status: 'Active',
              displayName: safeDisplayName,
              familyId: family.id,
              // Keep admin-tuned credits; only refresh catalog metadata.
              maxDurationSec: seed.maxDurationSec,
              avgGenTimeSec: seed.avgGenTimeSec,
              reference: seed.reference,
            },
          });
        }
      } else {
        await this.prisma.modelRegistryEntry.create({
          data: {
            ...data,
            displayName: toCustomerFacingModelDisplayName(
              seed.displayName,
              seed.featureName,
            ),
          },
        });
        this.logger.log(
          `Ensured Audio studio model ${seed.providerModelId} (${seed.featureName}).`,
        );
      }
    }
  }

  private async resolveProvider(
    provider: { providerName: string; baseUrl: string; apiKey: string } | null,
  ) {
    if (provider?.apiKey && provider.baseUrl) {
      return {
        apiKey: provider.apiKey,
        baseUrl: provider.baseUrl,
      };
    }

    const envKey = this.config.get('POYO_API_KEY', { infer: true });
    const envBase =
      this.config.get('POYO_API_BASE_URL', { infer: true }) ??
      'https://api.poyo.ai';

    if (!envKey) {
      throw new BadRequestException(
        'The media studio is not configured for this environment.',
      );
    }

    return { apiKey: envKey, baseUrl: envBase };
  }

  private buildCallbackUrl(): string | undefined {
    const apiUrl = this.config.get('API_URL', { infer: true });
    if (!apiUrl) {
      return undefined;
    }
    return `${apiUrl.replace(/\/$/, '')}/${API_PREFIX}/webhooks/poyo/generation`;
  }

  private async resolveSourceImageUrl(
    tenantId: string,
    featureName: SubmitStudioGenerationInput['featureName'],
    input: SubmitStudioGenerationInput['input'],
  ) {
    if (featureName !== 'imageToImage' && featureName !== 'imageToVideo') {
      return undefined;
    }

    const sourcePostId = (input as { sourcePostId?: string }).sourcePostId;
    if (sourcePostId) {
      const post = await this.posts.getById(tenantId, sourcePostId);
      const media = post.variants
        .flatMap((variant) => variant.media)
        .find(
          (item) =>
            item.url && (item.mimeType?.startsWith('image/') ?? !item.mimeType),
        );
      if (!media) {
        throw new NotFoundException('Source image not found in library post.');
      }

      return this.resolveProviderAccessibleImageUrl(tenantId, {
        url: media.url,
        mediaAssetId: media.mediaAssetId,
        mimeType: media.mimeType,
      });
    }

    const sourceMediaAssetId = (input as { sourceMediaAssetId?: string })
      .sourceMediaAssetId;
    if (!sourceMediaAssetId) {
      throw new BadRequestException(
        'sourcePostId or sourceMediaAssetId is required.',
      );
    }

    return this.resolveProviderAccessibleImageUrl(tenantId, {
      mediaAssetId: sourceMediaAssetId,
    });
  }

  private resolveProviderModelId(
    providerModelId: string,
    featureName: SubmitStudioGenerationInput['featureName'],
  ) {
    const legacyAliases: Record<string, string> = {
      'nano-banana-2-api': 'nano-banana-pro',
      'seedream-5-0-pro': 'seedream-5.0-pro',
      'seedream-5-0-pro-edit': 'seedream-5.0-pro-edit',
      'seedream-5-0-lite': 'seedream-5.0-lite',
      'seedream-5-0-lite-edit': 'seedream-5.0-lite-edit',
    };
    const normalized = legacyAliases[providerModelId] ?? providerModelId;

    if (featureName !== 'imageToImage' || normalized.endsWith('-edit')) {
      return normalized;
    }

    // Models with a dedicated *-edit provider ID.
    const editSuffixModels = new Set([
      'gpt-image-2',
      'nano-banana-pro',
      'nano-banana-2',
      'nano-banana-2-lite',
      'nano-banana-2-new',
      'nano-banana-2-official',
      'seedream-5.0-pro',
      'seedream-5.0-lite',
      'seedream-4.5',
      'seedream-4',
      'flux-2-pro',
      'flux-2-flex',
    ]);

    if (editSuffixModels.has(normalized)) {
      return `${normalized}-edit`;
    }

    // Unified models (Grok Imagine, Qwen, Wan, etc.) use the same ID for edits.
    return normalized;
  }

  private async resolveProviderAccessibleImageUrl(
    tenantId: string,
    source: {
      url?: string | null;
      mediaAssetId?: string | null;
      mimeType?: string | null;
    },
  ): Promise<string> {
    if (source.mediaAssetId) {
      return this.materializeTenantMediaForProvider(
        tenantId,
        source.mediaAssetId,
      );
    }

    const absoluteUrl = await this.toAbsoluteMediaUrl(source.url);
    if (absoluteUrl && this.isProviderAccessibleUrl(absoluteUrl)) {
      return absoluteUrl;
    }

    throw new BadRequestException(
      'Source image must be publicly accessible for AI generation. Upload the image again or pick a library item stored in cloud storage.',
    );
  }

  private async materializeTenantMediaForProvider(
    tenantId: string,
    mediaAssetId: string,
  ): Promise<string> {
    this.s3.assertConfigured();

    const file = await this.prisma.tenantMediaFile.findFirst({
      where: { id: mediaAssetId, tenantId },
    });
    if (!file) {
      throw new NotFoundException('Source media asset not found.');
    }

    const s3Url = await this.s3.resolveFileUrl(file.filePath);
    if (s3Url && this.isProviderAccessibleUrl(s3Url)) {
      return s3Url;
    }

    const buffer = await this.readLocalTenantMediaFile(file.filePath);
    const mimeType = file.mimeType ?? 'image/jpeg';
    const extension =
      path.extname(file.fileName) ||
      path.extname(file.filePath) ||
      this.extensionForMime(mimeType);
    const key = this.s3.buildCreativeKey(
      tenantId,
      'Image',
      `source-${randomUUID()}`,
      extension,
    );

    try {
      await this.s3.putObject(key, buffer, mimeType);
      const uploadedUrl = await this.s3.resolveFileUrl(
        this.s3.toStoredFilePath(key),
      );
      if (uploadedUrl && this.isProviderAccessibleUrl(uploadedUrl)) {
        await this.prisma.tenantMediaFile.update({
          where: { id: file.id },
          data: { filePath: this.s3.toStoredFilePath(key) },
        });
        return uploadedUrl;
      }
      throw new Error('S3 upload succeeded but no public URL was returned.');
    } catch (error) {
      this.logger.error(
        `S3 source upload failed for media ${mediaAssetId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Could not store the source image in cloud storage. Check S3 permissions and try again.',
      );
    }
  }

  private async readLocalTenantMediaFile(filePath: string): Promise<Buffer> {
    const absolutePath = path.join(process.cwd(), 'uploads', 'media', filePath);
    try {
      return await readFile(absolutePath);
    } catch {
      throw new NotFoundException(
        'Source image file is missing from local storage.',
      );
    }
  }

  private async toAbsoluteMediaUrl(
    url?: string | null,
  ): Promise<string | null> {
    if (!url?.trim()) {
      return null;
    }

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }

    const apiUrl = this.config.get('API_URL', { infer: true });
    if (!apiUrl) {
      return url;
    }

    return `${apiUrl.replace(/\/$/, '')}${url.startsWith('/') ? url : `/${url}`}`;
  }

  private isProviderAccessibleUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.local')
      ) {
        return false;
      }
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private extensionForMime(mimeType: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    return map[mimeType] ?? '.jpg';
  }

  private validateGenerationInput(
    entry: {
      maxDurationSec: number;
      featureName: string;
    },
    input: SubmitStudioGenerationInput,
  ) {
    const durationFeatures = new Set(['textToVideo', 'imageToVideo']);
    const durationSec = (input.input as { durationSec?: number }).durationSec;

    if (durationFeatures.has(input.featureName) && entry.maxDurationSec > 0) {
      if (durationSec == null) {
        throw new BadRequestException(
          `durationSec is required (max ${entry.maxDurationSec}s for this model).`,
        );
      }
      if (durationSec > entry.maxDurationSec) {
        throw new BadRequestException(
          `Duration exceeds model maximum of ${entry.maxDurationSec} seconds.`,
        );
      }
    } else if (
      durationSec != null &&
      entry.maxDurationSec > 0 &&
      durationSec > entry.maxDurationSec
    ) {
      throw new BadRequestException(
        `Duration exceeds model maximum of ${entry.maxDurationSec} seconds.`,
      );
    }

    if (input.featureName === 'textToMusic') {
      const musicInput = input.input as {
        prompt?: string;
        lyrics?: string;
        musicMode?: 'aiLyrics' | 'customLyrics' | 'instrumental';
        title?: string;
      };
      const mode =
        musicInput.musicMode ??
        (musicInput.lyrics?.trim() ? 'customLyrics' : 'aiLyrics');
      if (!musicInput.prompt?.trim()) {
        throw new BadRequestException(
          mode === 'customLyrics' || mode === 'instrumental'
            ? 'Add a style or description for the track.'
            : 'Add a title or description for the song.',
        );
      }
      if (mode === 'customLyrics' && !musicInput.lyrics?.trim()) {
        throw new BadRequestException(
          'Paste your lyrics, or switch to AI lyrics / instrumental mode.',
        );
      }
      if (
        (mode === 'customLyrics' || mode === 'instrumental') &&
        !musicInput.title?.trim() &&
        !musicInput.prompt?.trim()
      ) {
        throw new BadRequestException('Add a track title for custom mode.');
      }
    }

    if (input.featureName === 'generateLyrics') {
      const lyricsInput = input.input as { prompt?: string };
      if (!lyricsInput.prompt?.trim()) {
        throw new BadRequestException(
          'Describe the theme, mood, or story for the lyrics.',
        );
      }
    }

    if (
      input.featureName === 'generatePersona' ||
      input.featureName === 'createMusicVideo' ||
      input.featureName === 'generateMusicCover'
    ) {
      const source = input.input as {
        externalTaskId?: string;
        audioId?: string;
        sourceJobId?: string;
        sourcePostId?: string;
        name?: string;
        description?: string;
      };
      if (
        !source.externalTaskId?.trim() &&
        !source.sourceJobId &&
        !source.sourcePostId
      ) {
        throw new BadRequestException(
          'Select a previously generated track (or provide task/audio IDs).',
        );
      }
      if (
        input.featureName === 'generatePersona' &&
        (!source.name?.trim() || !source.description?.trim())
      ) {
        throw new BadRequestException(
          'Persona name and description are required.',
        );
      }
      if (
        (input.featureName === 'generatePersona' ||
          input.featureName === 'createMusicVideo') &&
        !source.audioId?.trim() &&
        !source.sourceJobId &&
        !source.sourcePostId
      ) {
        // audio_id can be resolved from source post/job metadata
      }
    }

    if (
      (input.featureName === 'imageToImage' ||
        input.featureName === 'imageToVideo') &&
      !(input.input as { sourceMediaAssetId?: string; sourcePostId?: string })
        .sourceMediaAssetId &&
      !(input.input as { sourcePostId?: string }).sourcePostId
    ) {
      throw new BadRequestException(
        'sourcePostId or sourceMediaAssetId is required.',
      );
    }
  }

  private async enrichMusicSourceRefs(
    tenantId: string,
    featureName: SubmitStudioGenerationInput['featureName'],
    input: Record<string, unknown>,
  ): Promise<SubmitStudioGenerationInput['input']> {
    if (
      featureName !== 'generatePersona' &&
      featureName !== 'createMusicVideo' &&
      featureName !== 'generateMusicCover'
    ) {
      return input as SubmitStudioGenerationInput['input'];
    }

    let externalTaskId =
      typeof input['externalTaskId'] === 'string'
        ? input['externalTaskId'].trim()
        : '';
    let audioId =
      typeof input['audioId'] === 'string' ? input['audioId'].trim() : '';

    const sourceJobId =
      typeof input['sourceJobId'] === 'string' ? input['sourceJobId'] : null;
    const sourcePostId =
      typeof input['sourcePostId'] === 'string' ? input['sourcePostId'] : null;

    if (sourceJobId && (!externalTaskId || !audioId)) {
      const sourceJob = await this.prisma.creatorGenerationJob.findFirst({
        where: { id: sourceJobId, tenantId },
      });
      if (!sourceJob) {
        throw new BadRequestException('Source generation job not found.');
      }
      if (!externalTaskId && sourceJob.externalTaskId) {
        externalTaskId = sourceJob.externalTaskId;
      }
      const jobInput =
        sourceJob.input &&
        typeof sourceJob.input === 'object' &&
        !Array.isArray(sourceJob.input)
          ? (sourceJob.input as Record<string, unknown>)
          : {};
      if (!audioId && typeof jobInput['providerAudioId'] === 'string') {
        audioId = jobInput['providerAudioId'];
      }
      if (!audioId && typeof jobInput['audioId'] === 'string') {
        audioId = jobInput['audioId'];
      }
    }

    if (sourcePostId && (!externalTaskId || !audioId)) {
      const post = await this.prisma.creatorPost.findFirst({
        where: { id: sourcePostId, tenantId, deletedAt: null },
        select: { metadata: true },
      });
      const meta =
        post?.metadata &&
        typeof post.metadata === 'object' &&
        !Array.isArray(post.metadata)
          ? (post.metadata as Record<string, unknown>)
          : {};
      if (!externalTaskId && typeof meta['externalTaskId'] === 'string') {
        externalTaskId = meta['externalTaskId'];
      }
      if (!audioId && typeof meta['audioId'] === 'string') {
        audioId = meta['audioId'];
      }
      // Fall back to the linked generation job when post metadata is incomplete.
      if (
        (!externalTaskId || !audioId) &&
        typeof meta['generationJobId'] === 'string'
      ) {
        const sourceJob = await this.prisma.creatorGenerationJob.findFirst({
          where: { id: meta['generationJobId'], tenantId },
        });
        if (sourceJob) {
          if (!externalTaskId && sourceJob.externalTaskId) {
            externalTaskId = sourceJob.externalTaskId;
          }
          const jobInput =
            sourceJob.input &&
            typeof sourceJob.input === 'object' &&
            !Array.isArray(sourceJob.input)
              ? (sourceJob.input as Record<string, unknown>)
              : {};
          if (!audioId && typeof jobInput['providerAudioId'] === 'string') {
            audioId = jobInput['providerAudioId'];
          }
          if (!audioId && typeof jobInput['audioId'] === 'string') {
            audioId = jobInput['audioId'];
          }
        }
      }
    }

    if (!externalTaskId) {
      throw new BadRequestException(
        'Could not resolve the source track task ID. Generate music first, then retry.',
      );
    }

    if (
      (featureName === 'generatePersona' ||
        featureName === 'createMusicVideo') &&
      !audioId
    ) {
      throw new BadRequestException(
        'Could not resolve the source audio ID. Use a track generated in this studio.',
      );
    }

    return {
      ...input,
      externalTaskId,
      ...(audioId ? { audioId } : {}),
      prompt:
        typeof input['prompt'] === 'string' && input['prompt'].trim()
          ? input['prompt']
          : featureName === 'generatePersona'
            ? String(input['name'] ?? 'Persona')
            : featureName === 'createMusicVideo'
              ? 'Music video'
              : 'Music cover',
    } as SubmitStudioGenerationInput['input'];
  }

  private async completeTextOrPersonaJob(
    job: Prisma.CreatorGenerationJobGetPayload<{
      include: {
        registryEntry: { include: { provider: true } };
      };
    }>,
    task: PoyoTaskStatus,
    fromWebhook: boolean,
  ) {
    const outputText = extractTextFromPoyoFiles(task.files);
    const personaId = extractPersonaIdFromPoyoFiles(task.files);
    const providerAudioId = extractAudioIdFromPoyoFiles(task.files);

    if (job.featureName === 'generateLyrics' && !outputText) {
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: 'Lyrics generation finished without text output.',
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }

    if (job.featureName === 'generatePersona' && !personaId) {
      const failed = await this.prisma.creatorGenerationJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: 'Persona generation finished without a persona ID.',
          completedAt: new Date(),
          ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
        },
      });
      await this.autoRefundJobCredits(failed, true);
      return failed;
    }

    const previousInput =
      job.input && typeof job.input === 'object' && !Array.isArray(job.input)
        ? (job.input as Record<string, unknown>)
        : {};

    return this.prisma.creatorGenerationJob.update({
      where: { id: job.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        input: {
          ...previousInput,
          ...(outputText ? { outputText } : {}),
          ...(personaId
            ? {
                outputPersonaId: personaId,
                personaName:
                  typeof previousInput['name'] === 'string'
                    ? previousInput['name']
                    : previousInput['personaName'],
              }
            : {}),
          ...(providerAudioId ? { providerAudioId } : {}),
        } as Prisma.InputJsonValue,
        ...(fromWebhook ? { webhookReceivedAt: new Date() } : {}),
      },
    });
  }

  private async assertStudioEnabled(tenantId: string) {
    const settings = await this.prisma.creatorSettings.findUnique({
      where: { tenantId },
      select: { featureFlags: true },
    });
    const featureFlags =
      typeof settings?.featureFlags === 'object' &&
      settings.featureFlags &&
      !Array.isArray(settings.featureFlags)
        ? (settings.featureFlags as Record<string, boolean>)
        : {};
    if (Object.keys(featureFlags).length > 0 && !featureFlags['MEDIA_STUDIO']) {
      throw new BadRequestException(
        'Media Studio is disabled for this workspace.',
      );
    }
  }

  private async refreshJobFromProvider(job: {
    id: string;
    tenantId: string;
    externalTaskId: string | null;
    status: string;
  }) {
    if (!job.externalTaskId) {
      return null;
    }

    const full = await this.prisma.creatorGenerationJob.findFirst({
      where: { id: job.id, tenantId: job.tenantId },
      include: {
        registryEntry: { include: { provider: true } },
      },
    });

    if (!full?.externalTaskId) {
      return null;
    }

    try {
      const provider = await this.resolveProvider(full.registryEntry.provider);
      const status = await this.poyo.getStatus(
        provider.apiKey,
        provider.baseUrl,
        full.externalTaskId,
        full.domain === 'Audio' ||
          usesMusicStatusEndpoint(
            full.featureName as Parameters<typeof usesMusicStatusEndpoint>[0],
          )
          ? 'music'
          : 'default',
      );
      await this.processExternalTask(status, false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (isPoyoRateLimitMessage(message)) {
        this.logger.debug(
          `Skipped provider refresh for studio job ${job.id}: ${message}`,
        );
      } else {
        this.logger.warn(
          `Failed to refresh studio job ${job.id} from provider`,
          message,
        );
      }
    }

    return this.requireJob(job.tenantId, job.id);
  }

  private resolveJobTimeoutMs(domain: string, avgGenTimeSec: number): number {
    const floors: Record<string, number> = {
      Image: 600,
      Video: 1200,
      Audio: 900,
      Voice: 600,
    };
    const multipliers: Record<string, number> = {
      Image: 8,
      Video: 10,
      Audio: 8,
      Voice: 6,
    };

    const floorSec = floors[domain] ?? 600;
    const multiplier = multipliers[domain] ?? 8;
    return Math.max(avgGenTimeSec * multiplier, floorSec) * 1000;
  }

  private buildEnhancePromptSystemMessage(
    featureName: EnhanceStudioPromptInput['featureName'],
    domain: string,
    target?: EnhanceStudioPromptInput['target'],
  ) {
    const modality =
      domain === 'Video'
        ? 'video'
        : domain === 'Audio'
          ? 'music/audio'
          : 'image';

    const featureGuidance: Record<string, string> = {
      textToImage:
        'Optimize for text-to-image generation. Emphasize subject, environment, composition, lighting, lens, color palette, and art style.',
      imageToImage:
        'Optimize for image-to-image transformation. Describe the desired changes clearly while preserving identity and key elements from the source.',
      textToVideo:
        'Optimize for text-to-video generation. Include scene setup, subject action, camera movement, pacing, lighting, and atmosphere.',
      imageToVideo:
        'Optimize for image-to-video animation. Describe motion, camera behavior, and temporal changes while respecting the source frame.',
      textToMusic:
        'Optimize for AI music generation. Specify genre, mood, tempo, instrumentation, energy, and production style.',
      generateLyrics:
        'Write vivid song lyrics from the theme. Include verses and a chorus with clear structure, rhyme, and emotional tone. Return only the lyrics.',
      generatePersona:
        'Clarify musical persona characteristics: vocal tone, genre leanings, energy, and signature style traits.',
      createMusicVideo:
        'Describe visual mood for a music video visualization synced to audio.',
      generateMusicCover:
        'Describe stylistic direction for a cover reinterpretation of an existing track.',
    };

    if (target === 'lyrics' || featureName === 'generateLyrics') {
      return [
        'You are an expert songwriter.',
        'Write complete song lyrics from the user theme.',
        'Include verse and chorus sections with line breaks.',
        'Do not add markdown headings, quotes, or commentary.',
        'Return only the lyrics text.',
      ].join('\n');
    }

    return [
      `You are an expert prompt engineer for ${modality} AI generation.`,
      featureGuidance[featureName] ??
        'Improve the prompt for higher-quality generation results.',
      'Rules:',
      '- Preserve the user intent and factual details.',
      '- Make the prompt vivid, specific, and model-friendly.',
      '- Do not add markdown, quotes, labels, or explanations.',
      '- Return only the improved prompt text.',
    ].join('\n');
  }

  private buildEnhancePromptUserMessage(input: EnhanceStudioPromptInput) {
    const lines = [
      `Feature: ${input.featureName}`,
      input.domain ? `Domain: ${input.domain}` : null,
      input.aspectRatio ? `Aspect ratio: ${input.aspectRatio}` : null,
      input.modelDisplayName ? `Target model: ${input.modelDisplayName}` : null,
      '',
      'Original prompt:',
      input.prompt.trim(),
    ].filter((line): line is string => line !== null);

    return lines.join('\n');
  }

  private normalizeEnhancedPrompt(content: string, fallback: string) {
    const cleaned = content
      .trim()
      .replace(/^["'`]+|["'`]+$/g, '')
      .replace(/^prompt:\s*/i, '')
      .trim();

    return cleaned || fallback.trim();
  }

  private async autoRefundJobCredits(
    job: {
      id: string;
      tenantId: string;
      membershipId: string | null;
      creditsCharged: Prisma.Decimal | null;
      featureName: string;
    },
    auto: boolean,
  ) {
    if (!job.membershipId) {
      return null;
    }

    let amount = job.creditsCharged ? Number(job.creditsCharged) : 0;
    if (amount <= 0) {
      const deduction = await this.prisma.aiCreditTransaction.findFirst({
        where: {
          type: 'deduction',
          membershipId: job.membershipId,
          metadata: { path: ['jobId'], equals: job.id },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (deduction) {
        amount = Math.abs(Number(deduction.amount));
      }
    }
    if (amount <= 0) {
      return null;
    }

    const existing = await this.credits.findJobRefundTransaction(job.id);
    if (existing) {
      return existing;
    }

    try {
      await this.credits.refundCredits(
        job.tenantId,
        job.membershipId,
        amount,
        auto
          ? `Auto-refund — failed studio generation (${job.featureName})`
          : `Refund — studio generation (${job.featureName})`,
        {
          jobId: job.id,
          featureName: job.featureName,
          auto,
        },
      );
      return true;
    } catch (error) {
      this.logger.warn(
        `Failed to refund credits for generation job ${job.id}`,
        error instanceof Error ? error.message : String(error),
      );
      return null;
    }
  }

  private async requireJob(tenantId: string, jobId: string) {
    const job = await this.prisma.creatorGenerationJob.findFirst({
      where: { id: jobId, tenantId },
    });
    if (!job) {
      throw new NotFoundException('Generation job not found.');
    }
    return job;
  }

  private readSaveToPostId(input: unknown): string | undefined {
    if (!input || typeof input !== 'object') {
      return undefined;
    }
    const value = (input as Record<string, unknown>)['saveToPostId'];
    return typeof value === 'string' ? value : undefined;
  }

  private async toJobDto(
    tenantId: string,
    job: {
      id: string;
      status: string;
      domain: string;
      featureName: string;
      modelKey: string;
      externalTaskId: string | null;
      outputMediaAssetId: string | null;
      outputPostId: string | null;
      creditsCharged: Prisma.Decimal | null;
      errorMessage: string | null;
      createdAt: Date;
      completedAt: Date | null;
      registryEntryId: string;
      input?: unknown;
    },
    displayName: string,
    creditsEstimate?: number,
    estimatedSeconds?: number,
  ) {
    let output:
      | {
          postId?: string;
          mediaAssetId?: string;
          url: string;
          mimeType: string | null;
          fileName: string;
        }
      | undefined;
    /** Soft-deleted / missing library posts must not break job list endpoints. */
    let resolvedOutputPostId: string | null = job.outputPostId;

    if (job.outputPostId) {
      try {
        const post = await this.posts.getById(tenantId, job.outputPostId);
        const media = post.variants.flatMap((variant) => variant.media)[0];
        if (media?.url) {
          const resolvedUrl =
            (await this.s3.resolveFileUrl(media.url)) ?? media.url;
          output = {
            postId: post.id,
            url: resolvedUrl,
            mimeType: media.mimeType,
            fileName: post.title ?? 'Generated asset',
          };
        }
      } catch (error) {
        if (error instanceof NotFoundException) {
          resolvedOutputPostId = null;
        } else {
          throw error;
        }
      }
    } else if (job.outputMediaAssetId) {
      const file = await this.prisma.tenantMediaFile.findFirst({
        where: { id: job.outputMediaAssetId },
      });
      if (file) {
        const s3Url = await this.s3.resolveFileUrl(file.filePath);
        output = {
          mediaAssetId: file.id,
          url: s3Url ?? this.media.buildAssetUrl(file.filePath),
          mimeType: file.mimeType,
          fileName: file.fileName,
        };
      }
    }

    let inputRecord =
      job.input && typeof job.input === 'object' && !Array.isArray(job.input)
        ? (job.input as Record<string, unknown>)
        : null;
    if (!inputRecord) {
      const fresh = await this.prisma.creatorGenerationJob.findUnique({
        where: { id: job.id },
        select: { input: true },
      });
      inputRecord =
        fresh?.input &&
        typeof fresh.input === 'object' &&
        !Array.isArray(fresh.input)
          ? (fresh.input as Record<string, unknown>)
          : {};
    }

    return {
      id: job.id,
      status: job.status === 'completing' ? 'processing' : job.status,
      domain: job.domain,
      featureName: job.featureName,
      modelKey: job.modelKey,
      displayName: toCustomerFacingModelDisplayName(
        displayName,
        job.featureName,
      ),
      externalTaskId: job.externalTaskId,
      creditsEstimate: creditsEstimate ?? null,
      creditsCharged: job.creditsCharged ? Number(job.creditsCharged) : null,
      errorMessage: job.errorMessage
        ? sanitizeUserErrorMessage(job.errorMessage, {
            fallback: 'Generation failed. Please try again.',
          })
        : null,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt?.toISOString() ?? null,
      output,
      outputPostId: resolvedOutputPostId,
      estimatedSeconds: estimatedSeconds ?? null,
      outputText:
        typeof inputRecord['outputText'] === 'string'
          ? inputRecord['outputText']
          : null,
      outputPersonaId:
        typeof inputRecord['outputPersonaId'] === 'string'
          ? inputRecord['outputPersonaId']
          : null,
      personaName:
        typeof inputRecord['name'] === 'string'
          ? inputRecord['name']
          : typeof inputRecord['personaName'] === 'string'
            ? inputRecord['personaName']
            : null,
      providerAudioId:
        typeof inputRecord['providerAudioId'] === 'string'
          ? inputRecord['providerAudioId']
          : null,
    };
  }
}
