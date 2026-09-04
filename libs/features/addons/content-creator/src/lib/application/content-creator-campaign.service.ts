import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import type {
  CreateCreatorCampaignInput,
  UpdateCreatorCampaignInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorCampaignService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async list(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const campaigns = await this.prisma.creatorCampaign.findMany({
      where: { tenantId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            posts: {
              where: { deletedAt: null },
            },
          },
        },
        posts: {
          where: { deletedAt: null },
          select: { status: true },
        },
      },
    });

    return {
      items: campaigns.map((campaign) => this.mapCampaign(campaign)),
    };
  }

  async getById(tenantId: string, id: string) {
    const campaign = await this.prisma.creatorCampaign.findFirst({
      where: { id, tenantId },
      include: {
        _count: {
          select: { posts: { where: { deletedAt: null } } },
        },
        posts: {
          where: { deletedAt: null },
          select: { id: true, title: true, status: true, scheduledAt: true },
          orderBy: { updatedAt: 'desc' },
          take: 20,
        },
      },
    });
    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }
    return this.mapCampaign(campaign, campaign.posts);
  }

  async create(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateCreatorCampaignInput,
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    try {
      const campaign = await this.prisma.creatorCampaign.create({
        data: {
          tenantId,
          name: input.name,
          description: input.description,
          objective: input.objective,
          status: input.status ?? 'draft',
          startsAt: input.startsAt ? new Date(input.startsAt) : null,
          endsAt: input.endsAt ? new Date(input.endsAt) : null,
          color: input.color,
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        },
      });

      await this.audit.log({
        tenantId,
        membershipId,
        action: 'campaign_created',
        resourceType: 'creator_campaign',
        resourceId: campaign.id,
      });

      return this.getById(tenantId, campaign.id);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A campaign with this name already exists.',
        );
      }
      throw error;
    }
  }

  async update(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: UpdateCreatorCampaignInput,
  ) {
    await this.findOrThrow(tenantId, id);
    const updated = await this.prisma.creatorCampaign.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        objective: input.objective,
        status: input.status,
        startsAt:
          input.startsAt === null
            ? null
            : input.startsAt
              ? new Date(input.startsAt)
              : undefined,
        endsAt:
          input.endsAt === null
            ? null
            : input.endsAt
              ? new Date(input.endsAt)
              : undefined,
        color: input.color,
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'campaign_updated',
      resourceType: 'creator_campaign',
      resourceId: updated.id,
    });

    return this.getById(tenantId, id);
  }

  async remove(tenantId: string, id: string, membershipId: string | undefined) {
    await this.findOrThrow(tenantId, id);
    await this.prisma.$transaction([
      this.prisma.creatorPost.updateMany({
        where: { tenantId, campaignId: id },
        data: { campaignId: null },
      }),
      this.prisma.creatorCampaign.delete({ where: { id } }),
    ]);

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'campaign_updated',
      resourceType: 'creator_campaign',
      resourceId: id,
      details: { action: 'deleted' },
    });

    return { success: true };
  }

  private async findOrThrow(tenantId: string, id: string) {
    const campaign = await this.prisma.creatorCampaign.findFirst({
      where: { id, tenantId },
    });
    if (!campaign) {
      throw new NotFoundException('Campaign not found.');
    }
    return campaign;
  }

  private mapCampaign(
    campaign: {
      id: string;
      name: string;
      description: string | null;
      objective: string | null;
      status: string;
      startsAt: Date | null;
      endsAt: Date | null;
      color: string | null;
      metadata: unknown;
      createdAt: Date;
      updatedAt: Date;
      _count: { posts: number };
      posts?: Array<
        | { status: string }
        | {
            id: string;
            title: string | null;
            status: string;
            scheduledAt: Date | null;
          }
      >;
    },
    recentPosts?: Array<{
      id: string;
      title: string | null;
      status: string;
      scheduledAt: Date | null;
    }>,
  ) {
    const statusCounts = (campaign.posts ?? []).reduce(
      (acc, post) => {
        acc[post.status] = (acc[post.status] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      id: campaign.id,
      name: campaign.name,
      description: campaign.description,
      objective: campaign.objective,
      status: campaign.status,
      startsAt: campaign.startsAt,
      endsAt: campaign.endsAt,
      color: campaign.color,
      metadata: campaign.metadata,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
      postCount: campaign._count.posts,
      postStats: statusCounts,
      recentPosts,
    };
  }
}
