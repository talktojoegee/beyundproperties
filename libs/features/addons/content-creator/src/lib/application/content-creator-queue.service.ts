import { Injectable, Logger } from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { createHash } from 'crypto';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { SocialPublishPayload } from '../domain/social-provider.types';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorMediaService } from './content-creator-media.service';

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

    const variant = job.post!.variants.find(
      (item) => item.platform === account.platform,
    );
    if (!variant) {
      throw new Error(`No content variant found for ${provider.label}.`);
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    const accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    const payload: SocialPublishPayload = {
      caption: variant.caption ?? '',
      hook: variant.hook ?? undefined,
      hashtags: Array.isArray(variant.hashtags)
        ? (variant.hashtags as string[])
        : [],
      mediaUrls: await this.media.resolveMediaUrls(job.tenantId, variant.media),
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
    const message = this.formatUserError(error);
    const attempts = job.attemptCount + 1;
    const shouldRetry = attempts < job.maxAttempts;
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

    await this.syncPostStatus(job.tenantId, job.postId);

    await this.audit.log({
      tenantId: job.tenantId,
      action: 'post_failed',
      resourceType: 'creator_post',
      resourceId: job.postId,
      details: {
        accountId: job.accountId,
        error: message,
        retrying: shouldRetry,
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

  private formatUserError(error: unknown): string {
    const message =
      error instanceof Error ? error.message : 'Publishing failed.';
    if (/not configured/i.test(message)) {
      return message;
    }
    if (/disconnected|expired|reconnect/i.test(message)) {
      return message;
    }
    if (/does not support publishing/i.test(message)) {
      return message;
    }
    return message.slice(0, 500);
  }
}
