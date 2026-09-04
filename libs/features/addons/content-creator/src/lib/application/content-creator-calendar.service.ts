import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import type { ListCreatorCalendarInput } from '@saas/validation';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorCalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
  ) {}

  async getCalendar(tenantId: string, query: ListCreatorCalendarInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const from = new Date(query.from);
    const to = new Date(query.to);

    const posts = await this.prisma.creatorPost.findMany({
      where: {
        tenantId,
        deletedAt: null,
        OR: [
          { scheduledAt: { gte: from, lte: to } },
          { publishedAt: { gte: from, lte: to } },
          {
            status: {
              in: ['draft', 'scheduled', 'pending_review', 'approved'],
            },
            updatedAt: { gte: from, lte: to },
          },
        ],
      },
      include: {
        variants: { select: { platform: true } },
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
        publishJobs: {
          where: {
            status: {
              in: ['pending', 'queued', 'processing', 'retrying', 'failed'],
            },
          },
          select: {
            id: true,
            status: true,
            scheduledFor: true,
            lastError: true,
            accountId: true,
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { updatedAt: 'desc' }],
    });

    return {
      from,
      to,
      items: posts.map((post) => ({
        id: post.id,
        title: post.title,
        status: post.status,
        contentType: post.contentType,
        scheduledAt: post.scheduledAt,
        publishedAt: post.publishedAt,
        updatedAt: post.updatedAt,
        platforms: post.variants.map((variant) => variant.platform),
        targets: post.targets.map((target) => ({
          id: target.id,
          accountId: target.accountId,
          platform: target.platform,
          status: target.status,
          errorMessage: target.errorMessage,
          account: target.account,
        })),
        pendingJobs: post.publishJobs,
      })),
    };
  }
}
