import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import type {
  ScheduleCreatorPostInput,
  PublishCreatorPostInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorApprovalService } from './content-creator-approval.service';
import { ContentCreatorQueueService } from './content-creator-queue.service';
import { ContentCreatorScheduleSlotService } from './content-creator-schedule-slot.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

@Injectable()
export class ContentCreatorPublishService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: ContentCreatorQueueService,
    private readonly scheduleSlots: ContentCreatorScheduleSlotService,
    private readonly audit: ContentCreatorAuditService,
    private readonly approvals: ContentCreatorApprovalService,
    private readonly settings: ContentCreatorSettingsService,
  ) {}

  async schedule(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
    input: ScheduleCreatorPostInput,
  ) {
    await this.settings.assertSocialPublishingEnabled(tenantId);
    const post = await this.findPostOrThrow(tenantId, postId);
    this.assertPublishable(post);
    await this.approvals.assertPublishAllowed(tenantId, post.status);

    let scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
    if (input.useNextSlot) {
      const next = await this.scheduleSlots.findNextAvailableSlot(tenantId, {
        platform: input.platform,
        accountId: input.accountId,
      });
      scheduledAt = next.scheduledAt;
    }

    if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException('A valid schedule time is required.');
    }

    if (scheduledAt.getTime() <= Date.now()) {
      throw new BadRequestException('Scheduled time must be in the future.');
    }

    const targetIds = input.targetIds?.length
      ? input.targetIds
      : post.targets.map((target) => target.id);

    const targets = post.targets.filter(
      (target) =>
        targetIds.includes(target.id) || targetIds.includes(target.accountId),
    );
    if (targets.length === 0) {
      throw new BadRequestException(
        'Select at least one connected account to schedule.',
      );
    }

    this.assertTargetsHealthy(targets);

    await this.createJobsForTargets(post, targets, scheduledAt, 'scheduled');

    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: {
        status: 'scheduled',
        scheduledAt,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_scheduled',
      resourceType: 'creator_post',
      resourceId: postId,
      details: {
        scheduledAt: scheduledAt.toISOString(),
        targets: targets.length,
      },
    });

    return this.getPublishStatus(tenantId, postId);
  }

  async publishNow(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
    input: PublishCreatorPostInput = { processImmediately: true },
  ) {
    await this.settings.assertSocialPublishingEnabled(tenantId);
    const post = await this.findPostOrThrow(tenantId, postId);
    this.assertPublishable(post);
    await this.approvals.assertPublishAllowed(tenantId, post.status);

    const targetIds = input.targetIds?.length
      ? input.targetIds
      : post.targets.map((target) => target.id);
    const targets = post.targets.filter(
      (target) =>
        targetIds.includes(target.id) || targetIds.includes(target.accountId),
    );
    if (targets.length === 0) {
      throw new BadRequestException(
        'Select at least one connected account to publish.',
      );
    }

    this.assertTargetsHealthy(targets);

    const scheduledAt = new Date();
    await this.createJobsForTargets(post, targets, scheduledAt, 'publishing');

    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'publishing', scheduledAt: null },
    });

    if (input.processImmediately !== false) {
      const jobs = await this.prisma.creatorPublishJob.findMany({
        where: { postId, status: { in: ['pending', 'queued'] } },
        select: { id: true },
      });
      for (const job of jobs) {
        await this.queue.processJob(job.id);
      }
    }

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_published',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { mode: 'immediate', targets: targets.length },
    });

    return this.getPublishStatus(tenantId, postId);
  }

  async retryFailed(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
  ) {
    await this.settings.assertSocialPublishingEnabled(tenantId);
    const post = await this.findPostOrThrow(tenantId, postId);
    const failedTargets = post.targets.filter((t) => t.status === 'failed');
    if (failedTargets.length === 0) {
      throw new BadRequestException('No failed targets to retry.');
    }

    this.assertTargetsHealthy(failedTargets);

    const scheduledAt = new Date();
    await this.createJobsForTargets(
      post,
      failedTargets,
      scheduledAt,
      'publishing',
    );

    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'publishing' },
    });

    const jobs = await this.prisma.creatorPublishJob.findMany({
      where: {
        postId,
        status: { in: ['pending', 'queued', 'retrying'] },
      },
      select: { id: true },
    });
    for (const job of jobs) {
      await this.queue.processJob(job.id);
    }

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_updated',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { action: 'retry_failed', count: failedTargets.length },
    });

    return this.getPublishStatus(tenantId, postId);
  }

  async cancelSchedule(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
  ) {
    await this.findPostOrThrow(tenantId, postId);

    await this.prisma.creatorPublishJob.updateMany({
      where: {
        postId,
        tenantId,
        status: { in: ['pending', 'queued', 'retrying'] },
      },
      data: { status: 'dead_letter', completedAt: new Date() },
    });

    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'draft', scheduledAt: null },
    });

    await this.prisma.creatorPostTarget.updateMany({
      where: { postId, status: 'scheduled' },
      data: { status: 'draft' },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_updated',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { action: 'cancel_schedule' },
    });

    return { success: true };
  }

  async getPublishStatus(tenantId: string, postId: string) {
    const post = await this.findPostOrThrow(tenantId, postId);
    const jobs = await this.prisma.creatorPublishJob.findMany({
      where: { postId, tenantId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const published = post.targets.filter(
      (t) => t.status === 'published',
    ).length;
    const failed = post.targets.filter((t) => t.status === 'failed').length;
    const pending = post.targets.length - published - failed;

    return {
      postId: post.id,
      status: post.status,
      scheduledAt: post.scheduledAt,
      publishedAt: post.publishedAt,
      summary: {
        total: post.targets.length,
        published,
        failed,
        pending,
      },
      targets: post.targets.map((target) => ({
        id: target.id,
        accountId: target.accountId,
        platform: target.platform,
        status: target.status,
        errorMessage: target.errorMessage,
        externalPostId: target.externalPostId,
        publishedAt: target.publishedAt,
        account: target.account,
      })),
      jobs: jobs.map((job) => ({
        id: job.id,
        status: job.status,
        attemptCount: job.attemptCount,
        scheduledFor: job.scheduledFor,
        lastError: job.lastError,
        accountId: job.accountId,
      })),
    };
  }

  private async createJobsForTargets(
    post: Awaited<ReturnType<ContentCreatorPublishService['findPostOrThrow']>>,
    targets: typeof post.targets,
    scheduledFor: Date,
    targetStatus: 'scheduled' | 'publishing' | 'draft',
  ) {
    for (const target of targets) {
      const idempotencyKey = this.queue.buildIdempotencyKey({
        tenantId: post.tenantId,
        postId: post.id,
        accountId: target.accountId,
        scheduledFor,
      });

      const existing = await this.prisma.creatorPublishJob.findUnique({
        where: { idempotencyKey },
      });
      if (existing?.status === 'completed') {
        continue;
      }

      await this.prisma.creatorPublishJob.upsert({
        where: { idempotencyKey },
        create: {
          tenantId: post.tenantId,
          postId: post.id,
          targetId: target.id,
          accountId: target.accountId,
          status: scheduledFor.getTime() <= Date.now() ? 'queued' : 'pending',
          idempotencyKey,
          scheduledFor,
        },
        update: {
          status: scheduledFor.getTime() <= Date.now() ? 'queued' : 'pending',
          scheduledFor,
          lastError: null,
          completedAt: null,
        },
      });

      await this.prisma.creatorPostTarget.update({
        where: { id: target.id },
        data: {
          status: targetStatus,
          errorMessage: null,
        },
      });
    }
  }

  private assertPublishable(
    post: Awaited<ReturnType<ContentCreatorPublishService['findPostOrThrow']>>,
  ) {
    if (post.variants.length === 0) {
      throw new BadRequestException(
        'Add at least one platform variant before publishing.',
      );
    }
    if (post.targets.length === 0) {
      throw new BadRequestException(
        'Select at least one social account target.',
      );
    }
    const hasContent = post.variants.some(
      (variant) =>
        (variant.caption?.trim().length ?? 0) > 0 ||
        (variant.hook?.trim().length ?? 0) > 0,
    );
    if (!hasContent) {
      throw new BadRequestException(
        'Add caption or hook content before publishing.',
      );
    }

    const metadata =
      post.metadata &&
      typeof post.metadata === 'object' &&
      !Array.isArray(post.metadata)
        ? (post.metadata as Record<string, unknown>)
        : null;
    const generationPrompt =
      typeof metadata?.['generationPrompt'] === 'string'
        ? metadata['generationPrompt'].trim()
        : typeof post.title === 'string'
          ? post.title.trim()
          : '';
    const isStudio = metadata?.['source'] === 'studio';
    if (isStudio && generationPrompt) {
      const captionIsPrompt = post.variants.some((variant) => {
        const caption = variant.caption?.trim() ?? '';
        if (!caption) return false;
        if (caption === generationPrompt) return true;
        // Legacy rows: title was truncated prompt, caption was the full prompt.
        return (
          generationPrompt.length >= 20 &&
          caption.startsWith(generationPrompt) &&
          caption.length > generationPrompt.length
        );
      });
      if (captionIsPrompt) {
        throw new BadRequestException(
          'Write a social caption before publishing. The studio generation prompt cannot be posted as caption.',
        );
      }
    }
  }

  private assertTargetsHealthy(
    targets: Array<{
      account?: {
        displayName?: string | null;
        username?: string | null;
        status: string;
        healthMessage?: string | null;
      } | null;
    }>,
  ) {
    const blocked = targets.filter((target) => {
      const status = target.account?.status;
      return (
        status === 'error' || status === 'expired' || status === 'disconnected'
      );
    });

    if (blocked.length === 0) {
      return;
    }

    const details = blocked
      .map((target) => {
        const name =
          target.account?.displayName ?? target.account?.username ?? 'account';
        const reason =
          target.account?.healthMessage ??
          (target.account?.status === 'expired'
            ? 'Connection expired — reconnect to continue.'
            : target.account?.status === 'disconnected'
              ? 'Account is disconnected — reconnect to continue.'
              : 'Account is restricted — resolve the platform issue, then reconnect.');
        return `${name}: ${reason}`;
      })
      .join(' ');

    throw new BadRequestException(
      `Cannot publish to restricted or disconnected accounts. ${details}`,
    );
  }

  private async findPostOrThrow(tenantId: string, postId: string) {
    const post = await this.prisma.creatorPost.findFirst({
      where: { id: postId, tenantId, deletedAt: null },
      include: {
        variants: true,
        targets: {
          include: {
            account: {
              select: {
                id: true,
                platform: true,
                displayName: true,
                username: true,
                status: true,
                healthMessage: true,
              },
            },
          },
        },
      },
    });
    if (!post) {
      throw new NotFoundException('Content not found.');
    }
    return post;
  }
}
