import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

@Injectable()
export class ContentCreatorApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async list(tenantId: string, status = 'pending_review') {
    await this.defaults.ensureTenantDefaults(tenantId);
    const posts = await this.prisma.creatorPost.findMany({
      where: { tenantId, status: status as never, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: {
        variants: { select: { platform: true, caption: true } },
        targets: {
          include: {
            account: {
              select: {
                id: true,
                platform: true,
                displayName: true,
                username: true,
              },
            },
          },
        },
        campaign: { select: { id: true, name: true } },
      },
    });

    return {
      items: posts.map((post) => ({
        id: post.id,
        title: post.title,
        status: post.status,
        updatedAt: post.updatedAt,
        scheduledAt: post.scheduledAt,
        platforms: post.variants.map((variant) => variant.platform),
        targets: post.targets.map((target) => ({
          id: target.id,
          platform: target.platform,
          account: target.account,
        })),
        campaign: post.campaign,
        metadata: post.metadata,
      })),
      total: posts.length,
    };
  }

  async submitForReview(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
  ) {
    const post = await this.findPostOrThrow(tenantId, postId);
    if (!['draft', 'approved'].includes(post.status)) {
      throw new BadRequestException(
        'Only draft content can be submitted for review.',
      );
    }

    const updated = await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'pending_review' },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_submitted_for_review',
      resourceType: 'creator_post',
      resourceId: postId,
    });

    return { id: updated.id, status: updated.status };
  }

  async approve(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
    note?: string,
  ) {
    const post = await this.findPostOrThrow(tenantId, postId);
    if (post.status !== 'pending_review') {
      throw new BadRequestException('Only pending content can be approved.');
    }

    const metadata = this.mergeMetadata(post.metadata, {
      approval: {
        approvedAt: new Date().toISOString(),
        approvedByMembershipId: membershipId,
        note: note ?? null,
      },
    });

    const updated = await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'approved', metadata },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_approved',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { note },
    });

    return { id: updated.id, status: updated.status };
  }

  async reject(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
    reason?: string,
  ) {
    const post = await this.findPostOrThrow(tenantId, postId);
    if (post.status !== 'pending_review') {
      throw new BadRequestException('Only pending content can be rejected.');
    }

    const metadata = this.mergeMetadata(post.metadata, {
      approval: {
        rejectedAt: new Date().toISOString(),
        rejectedByMembershipId: membershipId,
        reason: reason ?? null,
      },
    });

    const updated = await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { status: 'draft', metadata },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_rejected',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { reason },
    });

    return { id: updated.id, status: updated.status };
  }

  async assertPublishAllowed(tenantId: string, status: string) {
    const requiresApproval = await this.settings.requiresApproval(tenantId);
    if (!requiresApproval) {
      return;
    }
    if (!['approved', 'scheduled', 'published'].includes(status)) {
      throw new BadRequestException(
        'Approval is required before publishing. Submit for review and wait for approval.',
      );
    }
  }

  private async findPostOrThrow(tenantId: string, postId: string) {
    const post = await this.prisma.creatorPost.findFirst({
      where: { id: postId, tenantId, deletedAt: null },
    });
    if (!post) {
      throw new NotFoundException('Content not found.');
    }
    return post;
  }

  private mergeMetadata(
    current: unknown,
    patch: Record<string, unknown>,
  ): Prisma.InputJsonValue {
    const base =
      typeof current === 'object' && current && !Array.isArray(current)
        ? (current as Record<string, unknown>)
        : {};
    return { ...base, ...patch } as Prisma.InputJsonValue;
  }
}
