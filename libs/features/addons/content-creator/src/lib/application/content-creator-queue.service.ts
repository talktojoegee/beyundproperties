import { Injectable, Logger } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { sanitizeUserErrorMessage } from '@saas/types';
import { createHash } from 'crypto';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { SocialPublishPayload } from '../domain/social-provider.types';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorMediaService } from './content-creator-media.service';
import { classifySocialPublishError } from './social-publish-error.util';

const RETRY_BASE_MS = 60_000;

@Injectable()
export class ContentCreatorQueueService {
  private readonly logger = new Logger(ContentCreatorQueueService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
    private readonly audit: ContentCreatorAuditService,
    private readonly media: ContentCreatorMediaService,
  ) {}

  buildIdempotencyKey(input: {
    tenantId: string;
    postId: string;
    accountId: string;
    scheduledFor: Date;
  }): string {
    return createHash('sha256')
      .update(
        `${input.tenantId}:${input.postId}:${input.accountId}:${input.scheduledFor.toISOString()}`,
      )
      .digest('hex')
      .slice(0, 64);
  }

  async processDueJobs(limit = 25): Promise<number> {
    const now = new Date();
    const jobs = await this.prisma.creatorPublishJob.findMany({
      where: {
        status: { in: ['pending', 'queued', 'retrying'] },
        OR: [{ scheduledFor: null }, { scheduledFor: { lte: now } }],
      },
      orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
      take: limit,
    });

    let processed = 0;
    for (const job of jobs) {
      try {
        await this.processJob(job.id);
        processed += 1;
      } catch (error) {
        this.logger.error(
          `Failed publish job ${job.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
    return processed;
  }

  async processJob(jobId: string): Promise<void> {
    const job = await this.prisma.creatorPublishJob.findUnique({
      where: { id: jobId },
      include: {
        post: {
          include: {
            variants: { include: { media: true } },
            targets: true,
          },
        },
        target: true,
        account: true,
      },
    });

    if (!job || !job.post || !job.account) {
      return;
    }

    const duplicate = await this.prisma.creatorPublishJob.findFirst({
      where: {
        idempotencyKey: job.idempotencyKey,
        status: 'completed',
        id: { not: job.id },
      },
    });
    if (duplicate) {
      await this.prisma.creatorPublishJob.update({
        where: { id: job.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
          lastError: null,
          metadata: { skippedDuplicate: true } as Prisma.InputJsonValue,
        },
      });
      return;
    }

    await this.prisma.creatorPublishJob.update({
      where: { id: job.id },
      data: {
        status: 'processing',
        startedAt: new Date(),
        attemptCount: { increment: 1 },
      },
    });

    await this.prisma.creatorPost.update({
      where: { id: job.postId },
      data: { status: 'publishing' },
    });

    try {
      const result = await this.executePublish(job);
      const publishedAt = new Date();

      await this.prisma.$transaction([
        this.prisma.creatorPublishJob.update({
          where: { id: job.id },
          data: {
            status: 'completed',
            completedAt: publishedAt,
            lastError: null,
            metadata: (result.metadata ?? {}) as Prisma.InputJsonValue,
          },
        }),
        this.prisma.creatorPostTarget.updateMany({
          where: { postId: job.postId, accountId: job.accountId },
          data: {
            status: 'published',
            externalPostId: result.externalPostId,
            errorMessage: null,
            publishedAt,
          },
        }),
      ]);

      await this.syncPostStatus(job.tenantId, job.postId);

      await this.audit.log({
        tenantId: job.tenantId,
        action: 'post_published',
        resourceType: 'creator_post',
        resourceId: job.postId,
        details: {
          accountId: job.accountId,
          externalPostId: result.externalPostId,
        },
      });
    } catch (error) {
      await this.handleJobFailure(job, error);
    }
  }

  private async executePublish(
    job: Prisma.CreatorPublishJobGetPayload<{
      include: {
        post: { include: { variants: { include: { media: true } } } };
        account: true;
      };
    }>,
  ) {
    const account = job.account!;
    if (account.status === 'error' || account.status === 'expired') {
      throw new Error(
        account.healthMessage ??
          (account.status === 'expired'
            ? 'Connection expired. Reconnect this account in Social Accounts.'
            : 'This account is restricted. Resolve the platform issue, then reconnect.'),
      );
    }
    if (account.status !== 'connected' || !account.accessTokenEnc) {
      throw new Error(
        `${CREATOR_PLATFORM_LABELS[account.platform as CreatorSocialPlatform]} account is disconnected. Please reconnect.`,
      );
    }

    const provider = this.providers.get(
      account.platform as CreatorSocialPlatform,
    );
    if (!provider.capabilities.publishing || !provider.publishPost) {
      throw new Error(
        `${provider.label} does not support publishing through the API yet.`,
      );
    }

    const variant = this.resolveVariantForPublish(
      job.post!.variants,
      account.platform,
    );
    if (!variant) {
      throw new Error(`No content variant found for ${provider.label}.`);
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    let accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    // Refresh Facebook Page token before publish so pages_manage_posts
    // uses a current page access token when available.
    if (account.platform === 'facebook' && provider.refreshPageCredentials) {
      try {
        const refreshed = await provider.refreshPageCredentials(
          accessToken,
          account.externalAccountId,
          accountMetadata,
        );
        accountMetadata = refreshed.metadata ?? {
          ...accountMetadata,
          pageAccessToken: refreshed.pageAccessToken,
        };
        await this.prisma.creatorSocialAccount.update({
          where: { id: account.id },
          data: {
            metadata: accountMetadata as Prisma.InputJsonValue,
          },
        });
      } catch (error) {
        this.logger.warn(
          `Facebook page token refresh skipped for ${account.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const publishMedia = await this.media.resolvePublishMedia(
      job.tenantId,
      variant.media,
    );

    if (
      variant.media.length > 0 &&
      !publishMedia.mediaUrls.length &&
      !publishMedia.mediaFiles.length
    ) {
      throw new Error(
        'Could not prepare the image for publishing. Check media storage permissions and try again.',
      );
    }

    const payload: SocialPublishPayload = {
      caption: variant.caption ?? '',
      hook: variant.hook ?? undefined,
      hashtags: Array.isArray(variant.hashtags)
        ? (variant.hashtags as string[])
        : [],
      mediaUrls: publishMedia.mediaUrls,
      mediaFiles: publishMedia.mediaFiles,
      platformSettings:
        typeof variant.platformSettings === 'object' &&
        variant.platformSettings &&
        !Array.isArray(variant.platformSettings)
          ? (variant.platformSettings as Record<string, unknown>)
          : {},
    };

    return provider.publishPost(
      accessToken,
      account.externalAccountId,
      payload,
      accountMetadata,
    );
  }

  private resolveVariantForPublish(
    variants: Array<{
      platform: string;
      caption: string | null;
      hook: string | null;
      hashtags: unknown;
      platformSettings: unknown;
      media: Array<{ mediaAssetId: string | null; url: string | null }>;
    }>,
    platform: string,
  ) {
    const platformVariant = variants.find((item) => item.platform === platform);
    if (!platformVariant) {
      return null;
    }

    const scoreVariant = (variant: (typeof variants)[number]) =>
      (variant.media.length > 0 ? 10 : 0) +
      (variant.caption?.trim() ? 5 : 0) +
      (variant.hook?.trim() ? 2 : 0);

    const fallback = [...variants].sort(
      (left, right) => scoreVariant(right) - scoreVariant(left),
    )[0];

    return {
      ...platformVariant,
      caption: platformVariant.caption?.trim()
        ? platformVariant.caption
        : (fallback?.caption ?? ''),
      hook: platformVariant.hook?.trim()
        ? platformVariant.hook
        : (fallback?.hook ?? undefined),
      hashtags: this.readHashtags(platformVariant.hashtags).length
        ? platformVariant.hashtags
        : fallback?.hashtags,
      media: platformVariant.media.length
        ? platformVariant.media
        : (fallback?.media ?? []),
    };
  }

  private readHashtags(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter((item): item is string => typeof item === 'string');
  }

  private async handleJobFailure(
    job: {
      id: string;
      tenantId: string;
      postId: string;
      targetId: string | null;
      accountId: string;
      attemptCount: number;
      maxAttempts: number;
    },
    error: unknown,
  ) {
    const classified = classifySocialPublishError(error);
    const message = sanitizeUserErrorMessage(classified.userMessage, {
      fallback: 'Publishing failed. Please try again.',
    });
    const attempts = job.attemptCount + 1;
    const shouldRetry = classified.retryable && attempts < job.maxAttempts;
    const retryAt = new Date(
      Date.now() + RETRY_BASE_MS * Math.pow(2, Math.max(0, attempts - 1)),
    );

    await this.prisma.$transaction([
      this.prisma.creatorPublishJob.update({
        where: { id: job.id },
        data: {
          status: shouldRetry ? 'retrying' : 'dead_letter',
          lastError: message,
          scheduledFor: shouldRetry ? retryAt : undefined,
          completedAt: shouldRetry ? null : new Date(),
          metadata: {
            errorKind: classified.kind,
            retryable: classified.retryable,
          } as Prisma.InputJsonValue,
        },
      }),
      this.prisma.creatorPostTarget.updateMany({
        where: {
          postId: job.postId,
          accountId: job.accountId,
        },
        data: {
          status: 'failed',
          errorMessage: message,
        },
      }),
    ]);

    if (classified.quarantineAccount && classified.accountStatus) {
      const healthMessage = (classified.healthMessage ?? message).slice(0, 500);
      await this.prisma.creatorSocialAccount.updateMany({
        where: { id: job.accountId, tenantId: job.tenantId },
        data: {
          status: classified.accountStatus,
          healthScore: classified.healthScore ?? 20,
          healthMessage,
        },
      });

      // Stop further automatic retries for this restricted account.
      await this.prisma.creatorPublishJob.updateMany({
        where: {
          tenantId: job.tenantId,
          accountId: job.accountId,
          status: { in: ['pending', 'queued', 'retrying'] },
          id: { not: job.id },
        },
        data: {
          status: 'dead_letter',
          lastError: healthMessage,
          completedAt: new Date(),
        },
      });
    }

    await this.syncPostStatus(job.tenantId, job.postId);

    await this.audit.log({
      tenantId: job.tenantId,
      action: 'post_failed',
      resourceType: 'creator_post',
      resourceId: job.postId,
      details: {
        accountId: job.accountId,
        error: message,
        errorKind: classified.kind,
        retrying: shouldRetry,
        quarantined: classified.quarantineAccount,
        accountStatus: classified.accountStatus,
      },
    });
  }

  async syncPostStatus(tenantId: string, postId: string) {
    const targets = await this.prisma.creatorPostTarget.findMany({
      where: { postId },
    });

    if (targets.length === 0) {
      return;
    }

    const published = targets.filter((t) => t.status === 'published').length;
    const failed = targets.filter((t) => t.status === 'failed').length;
    const pending = targets.length - published - failed;

    let status: 'publishing' | 'published' | 'failed' | 'scheduled' =
      'publishing';
    if (pending === 0) {
      status = published > 0 ? 'published' : 'failed';
    }

    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: {
        status,
        publishedAt: published > 0 ? new Date() : undefined,
        metadata: {
          publishSummary: { published, failed, pending, total: targets.length },
        } as Prisma.InputJsonValue,
      },
    });
  }
}
