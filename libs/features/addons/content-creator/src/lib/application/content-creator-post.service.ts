import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import type {
  CreateCreatorPostInput,
  ListCreatorPostsInput,
  UpdateCreatorPostInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorMediaService } from './content-creator-media.service';

const postInclude = {
  variants: {
    include: {
      media: { orderBy: { sortOrder: 'asc' as const } },
    },
    orderBy: { platform: 'asc' as const },
  },
  targets: {
    include: {
      account: {
        select: {
          id: true,
          platform: true,
          displayName: true,
          username: true,
          profileImageUrl: true,
        },
      },
    },
  },
} satisfies Prisma.CreatorPostInclude;

@Injectable()
export class ContentCreatorPostService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
    private readonly media: ContentCreatorMediaService,
  ) {}

  async list(tenantId: string, query: ListCreatorPostsInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const { page, limit, search, status, platform, contentType, origin } =
      query;
    const skip = (page - 1) * limit;

    const where: Prisma.CreatorPostWhereInput = {
      tenantId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(contentType ? { contentType } : {}),
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
      ...(platform ? { variants: { some: { platform } } } : {}),
      ...(origin === 'studio'
        ? {
            OR: [
              { metadata: { path: ['source'], equals: 'studio' } },
              {
                AND: [
                  { contentType: { in: ['image', 'video', 'audio'] } },
                  {
                    metadata: {
                      path: ['generationJobId'],
                      string_contains: '-',
                    },
                  },
                ],
              },
            ],
          }
        : origin === 'library'
          ? {
              NOT: {
                OR: [
                  { metadata: { path: ['source'], equals: 'studio' } },
                  {
                    AND: [
                      { contentType: { in: ['image', 'video', 'audio'] } },
                      {
                        metadata: {
                          path: ['generationJobId'],
                          string_contains: '-',
                        },
                      },
                    ],
                  },
                ],
              },
            }
          : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.creatorPost.findMany({
        where,
        include: postInclude,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.creatorPost.count({ where }),
    ]);

    return {
      items: items.map((post) => this.mapPost(post)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getById(tenantId: string, postId: string) {
    const post = await this.findPostOrThrow(tenantId, postId);
    return this.mapPost(post);
  }

  async create(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateCreatorPostInput,
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    await this.validateTargetAccounts(tenantId, input.targetAccountIds);

    const variants = await this.resolveVariantsForWrite(
      tenantId,
      input.variants,
    );

    const post = await this.prisma.creatorPost.create({
      data: {
        tenantId,
        title: input.title,
        campaignId: input.campaignId ?? undefined,
        contentType: input.contentType,
        status: input.status,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
        createdByMembershipId: membershipId,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        variants: {
          create: variants.map((variant) => ({
            platform: variant.platform,
            caption: variant.caption,
            hook: variant.hook,
            hashtags: (variant.hashtags ?? []) as Prisma.InputJsonValue,
            platformSettings: (variant.platformSettings ??
              {}) as Prisma.InputJsonValue,
            media: variant.media?.length
              ? {
                  create: variant.media.map((item, index) => ({
                    mediaAssetId: item.mediaAssetId,
                    url: item.url,
                    mimeType: item.mimeType,
                    sortOrder: item.sortOrder ?? index,
                    metadata: (item.metadata ?? {}) as Prisma.InputJsonValue,
                  })),
                }
              : undefined,
          })),
        },
        targets: input.targetAccountIds?.length
          ? {
              create: await this.buildTargets(tenantId, input.targetAccountIds),
            }
          : undefined,
      },
      include: postInclude,
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_created',
      resourceType: 'creator_post',
      resourceId: post.id,
    });

    return this.mapPost(post);
  }

  async update(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
    input: UpdateCreatorPostInput,
  ) {
    await this.findPostOrThrow(tenantId, postId);

    if (input.targetAccountIds) {
      await this.validateTargetAccounts(tenantId, input.targetAccountIds);
    }

    if (input.variants) {
      await this.prisma.creatorPostVariant.deleteMany({ where: { postId } });
    }

    if (input.targetAccountIds) {
      await this.prisma.creatorPostTarget.deleteMany({ where: { postId } });
    }

    const resolvedVariants = input.variants
      ? await this.resolveVariantsForWrite(tenantId, input.variants)
      : undefined;

    const post = await this.prisma.creatorPost.update({
      where: { id: postId },
      data: {
        title: input.title,
        campaignId:
          input.campaignId === null
            ? null
            : input.campaignId === undefined
              ? undefined
              : input.campaignId,
        contentType: input.contentType,
        status: input.status,
        scheduledAt:
          input.scheduledAt === null
            ? null
            : input.scheduledAt
              ? new Date(input.scheduledAt)
              : undefined,
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
        variants: resolvedVariants
          ? {
              create: resolvedVariants.map((variant) => ({
                platform: variant.platform,
                caption: variant.caption,
                hook: variant.hook,
                hashtags: (variant.hashtags ?? []) as Prisma.InputJsonValue,
                platformSettings: (variant.platformSettings ??
                  {}) as Prisma.InputJsonValue,
                media: variant.media?.length
                  ? {
                      create: variant.media.map((item, index) => ({
                        mediaAssetId: item.mediaAssetId,
                        url: item.url,
                        mimeType: item.mimeType,
                        sortOrder: item.sortOrder ?? index,
                        metadata: (item.metadata ??
                          {}) as Prisma.InputJsonValue,
                      })),
                    }
                  : undefined,
              })),
            }
          : undefined,
        targets: input.targetAccountIds?.length
          ? {
              create: await this.buildTargets(tenantId, input.targetAccountIds),
            }
          : undefined,
      },
      include: postInclude,
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_updated',
      resourceType: 'creator_post',
      resourceId: post.id,
    });

    return this.mapPost(post);
  }

  async duplicate(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
  ) {
    const source = await this.findPostOrThrow(tenantId, postId);

    return this.create(tenantId, membershipId, {
      title: source.title ? `${source.title} (copy)` : 'Untitled (copy)',
      contentType: source.contentType,
      status: 'draft',
      variants: source.variants.map((variant) => ({
        platform: variant.platform as CreatorSocialPlatform,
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
        media: variant.media.map((item) => ({
          mediaAssetId: item.mediaAssetId ?? undefined,
          url: item.url ?? undefined,
          mimeType: item.mimeType ?? undefined,
          sortOrder: item.sortOrder,
        })),
      })),
      targetAccountIds: source.targets.map((target) => target.accountId),
      metadata:
        typeof source.metadata === 'object' &&
        source.metadata &&
        !Array.isArray(source.metadata)
          ? (source.metadata as Record<string, unknown>)
          : {},
    });
  }

  async remove(
    tenantId: string,
    postId: string,
    membershipId: string | undefined,
  ) {
    await this.findPostOrThrow(tenantId, postId);
    await this.prisma.creatorPost.update({
      where: { id: postId },
      data: { deletedAt: new Date(), status: 'cancelled' },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'post_updated',
      resourceType: 'creator_post',
      resourceId: postId,
      details: { action: 'archived' },
    });

    return { success: true };
  }

  private async findPostOrThrow(tenantId: string, postId: string) {
    const post = await this.prisma.creatorPost.findFirst({
      where: { id: postId, tenantId, deletedAt: null },
      include: postInclude,
    });
    if (!post) {
      throw new NotFoundException('Content not found.');
    }
    return post;
  }

  private async validateTargetAccounts(
    tenantId: string,
    accountIds?: string[],
  ) {
    if (!accountIds?.length) {
      return;
    }

    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: {
        tenantId,
        id: { in: accountIds },
        deletedAt: null,
        status: 'connected',
      },
      select: { id: true },
    });

    if (accounts.length !== accountIds.length) {
      throw new BadRequestException(
        'One or more target accounts are invalid or disconnected.',
      );
    }
  }

  private async resolveVariantsForWrite(
    tenantId: string,
    variants: CreateCreatorPostInput['variants'],
  ) {
    const resolved = await Promise.all(
      variants.map(async (variant) => ({
        ...variant,
        media: variant.media?.length
          ? await this.media.resolveMediaItems(tenantId, variant.media)
          : undefined,
      })),
    );

    const sharedMedia = resolved.find(
      (variant) => variant.media?.length,
    )?.media;
    if (!sharedMedia?.length) {
      return resolved;
    }

    return resolved.map((variant) => ({
      ...variant,
      media: variant.media?.length ? variant.media : sharedMedia,
    }));
  }

  private async buildTargets(tenantId: string, accountIds: string[]) {
    const accounts = await this.prisma.creatorSocialAccount.findMany({
      where: { tenantId, id: { in: accountIds }, deletedAt: null },
      select: { id: true, platform: true },
    });

    return accounts.map((account) => ({
      accountId: account.id,
      platform: account.platform,
      status: 'draft' as const,
    }));
  }

  private mapPost(
    post: Prisma.CreatorPostGetPayload<{ include: typeof postInclude }>,
  ) {
    return {
      id: post.id,
      title: post.title,
      status: post.status,
      contentType: post.contentType,
      scheduledAt: post.scheduledAt,
      publishedAt: post.publishedAt,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      metadata: post.metadata,
      variants: post.variants.map((variant) => ({
        id: variant.id,
        platform: variant.platform,
        platformLabel:
          CREATOR_PLATFORM_LABELS[variant.platform as CreatorSocialPlatform],
        caption: variant.caption,
        hook: variant.hook,
        hashtags: variant.hashtags,
        platformSettings: variant.platformSettings,
        contentScore: variant.contentScore,
        version: variant.version,
        media: variant.media.map((item) => ({
          id: item.id,
          mediaAssetId: item.mediaAssetId,
          url: item.url,
          mimeType: item.mimeType,
          sortOrder: item.sortOrder,
        })),
      })),
      targets: post.targets.map((target) => ({
        id: target.id,
        accountId: target.accountId,
        platform: target.platform,
        status: target.status,
        errorMessage: target.errorMessage,
        publishedAt: target.publishedAt,
        account: target.account,
      })),
    };
  }
}
