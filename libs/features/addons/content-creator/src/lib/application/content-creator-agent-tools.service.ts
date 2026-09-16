import { Injectable } from '@nestjs/common';
import {
  CREATOR_SOCIAL_PLATFORMS,
  CreatorSocialPlatform,
} from '@saas/constants';
import type { AiToolContext } from '@saas/addon-ai-assistant';
import type { ListCreatorPostsInput } from '@saas/validation';
import { ContentCreatorAiService } from './content-creator-ai.service';
import { ContentCreatorBrandKitService } from './content-creator-brand-kit.service';
import { ContentCreatorCalendarService } from './content-creator-calendar.service';
import { ContentCreatorPostService } from './content-creator-post.service';
import { ContentCreatorPublishService } from './content-creator-publish.service';
import { ContentCreatorSocialAccountService } from './content-creator-social-account.service';

@Injectable()
export class ContentCreatorAgentToolsService {
  constructor(
    private readonly brandKit: ContentCreatorBrandKitService,
    private readonly posts: ContentCreatorPostService,
    private readonly ai: ContentCreatorAiService,
    private readonly socialAccounts: ContentCreatorSocialAccountService,
    private readonly calendar: ContentCreatorCalendarService,
    private readonly publish: ContentCreatorPublishService,
  ) {}

  async getBrandKit(_input: Record<string, unknown>, context: AiToolContext) {
    const kit = await this.brandKit.getBrandKit(context.tenantId);
    return {
      id: kit.id,
      name: kit.name,
      voice: kit.voice,
      contentRules: kit.contentRules,
      colors: kit.colors,
    };
  }

  async listPosts(input: Record<string, unknown>, context: AiToolContext) {
    const result = await this.posts.list(context.tenantId, {
      page: Number(input['page'] ?? 1),
      limit: Math.min(Number(input['limit'] ?? 10), 25),
      search: typeof input['search'] === 'string' ? input['search'] : undefined,
      status:
        typeof input['status'] === 'string'
          ? (input['status'] as ListCreatorPostsInput['status'])
          : undefined,
      // Assistant "content library" should exclude studio media generations.
      origin: 'library',
    });
    return {
      items: result.items.map((post) => ({
        id: post.id,
        title: post.title,
        status: post.status,
        scheduledAt: post.scheduledAt,
        platforms: post.variants.map((variant) => variant.platform),
        updatedAt: post.updatedAt,
      })),
      total: result.total,
    };
  }

  async getPost(input: Record<string, unknown>, context: AiToolContext) {
    const postId = String(input['postId'] ?? '');
    const post = await this.posts.getById(context.tenantId, postId);
    return {
      id: post.id,
      title: post.title,
      status: post.status,
      scheduledAt: post.scheduledAt,
      variants: post.variants.map((variant) => ({
        platform: variant.platform,
        caption: variant.caption,
        hook: variant.hook,
        hashtags: variant.hashtags,
      })),
      targets: post.targets.map((target) => ({
        id: target.id,
        accountId: target.accountId,
        platform: target.platform,
        status: target.status,
      })),
    };
  }

  async generateContent(
    input: Record<string, unknown>,
    context: AiToolContext,
  ) {
    const platforms = Array.isArray(input['platforms'])
      ? (input['platforms'] as string[]).filter(
          (platform): platform is CreatorSocialPlatform =>
            CREATOR_SOCIAL_PLATFORMS.includes(
              platform as CreatorSocialPlatform,
            ),
        )
      : (['instagram', 'linkedin', 'x'] as CreatorSocialPlatform[]);

    const result = await this.ai.generate(
      context.tenantId,
      context.membershipId,
      {
        topic: String(input['topic'] ?? ''),
        platforms,
        mode:
          (input['mode'] as
            | 'full'
            | 'caption'
            | 'hook'
            | 'hashtags'
            | 'adapt') ?? 'full',
        title: typeof input['title'] === 'string' ? input['title'] : undefined,
        audience:
          typeof input['audience'] === 'string' ? input['audience'] : undefined,
        objective:
          typeof input['objective'] === 'string'
            ? input['objective']
            : undefined,
        saveAsDraft: Boolean(input['saveAsDraft']),
      },
    );

    return {
      platforms: result.platforms,
      creditsUsed: result.creditsUsed,
      balanceAfter: result.balanceAfter,
      savedPostId: result.savedPost?.id ?? null,
    };
  }

  async createDraftPost(
    input: Record<string, unknown>,
    context: AiToolContext,
  ) {
    const variants = Array.isArray(input['variants'])
      ? (input['variants'] as Array<Record<string, unknown>>)
      : [];
    const post = await this.posts.create(
      context.tenantId,
      context.membershipId,
      {
        title: String(input['title'] ?? 'Untitled'),
        contentType: 'post',
        status: 'draft',
        variants: variants.map((variant) => ({
          platform: variant['platform'] as CreatorSocialPlatform,
          caption:
            typeof variant['caption'] === 'string'
              ? variant['caption']
              : undefined,
          hook:
            typeof variant['hook'] === 'string' ? variant['hook'] : undefined,
          hashtags: Array.isArray(variant['hashtags'])
            ? (variant['hashtags'] as string[])
            : [],
        })),
        targetAccountIds: Array.isArray(input['targetAccountIds'])
          ? (input['targetAccountIds'] as string[])
          : [],
      },
    );
    return { id: post.id, title: post.title, status: post.status };
  }

  async updatePost(input: Record<string, unknown>, context: AiToolContext) {
    const postId = String(input['postId'] ?? '');
    const post = await this.posts.update(
      context.tenantId,
      postId,
      context.membershipId,
      {
        title: typeof input['title'] === 'string' ? input['title'] : undefined,
        variants: Array.isArray(input['variants'])
          ? (input['variants'] as Array<Record<string, unknown>>).map(
              (variant) => ({
                platform: variant['platform'] as CreatorSocialPlatform,
                caption:
                  typeof variant['caption'] === 'string'
                    ? variant['caption']
                    : undefined,
                hook:
                  typeof variant['hook'] === 'string'
                    ? variant['hook']
                    : undefined,
                hashtags: Array.isArray(variant['hashtags'])
                  ? (variant['hashtags'] as string[])
                  : undefined,
              }),
            )
          : undefined,
        targetAccountIds: Array.isArray(input['targetAccountIds'])
          ? (input['targetAccountIds'] as string[])
          : undefined,
      },
    );
    return { id: post.id, title: post.title, status: post.status };
  }

  async listSocialAccounts(
    _input: Record<string, unknown>,
    context: AiToolContext,
  ) {
    const accounts = await this.socialAccounts.listAccounts(context.tenantId);
    return {
      accounts: accounts.map((account) => ({
        id: account.id,
        platform: account.platform,
        displayName: account.displayName,
        username: account.username,
        status: account.status,
      })),
    };
  }

  async getCalendar(input: Record<string, unknown>, context: AiToolContext) {
    const from = String(input['from'] ?? new Date().toISOString());
    const to =
      typeof input['to'] === 'string'
        ? input['to']
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const calendar = await this.calendar.getCalendar(context.tenantId, {
      from,
      to,
    });
    return {
      from: calendar.from,
      to: calendar.to,
      items: calendar.items.map((item) => ({
        id: item.id,
        title: item.title,
        status: item.status,
        scheduledAt: item.scheduledAt,
        platforms: item.platforms,
      })),
    };
  }

  async schedulePost(input: Record<string, unknown>, context: AiToolContext) {
    const postId = String(input['postId'] ?? '');
    const result = await this.publish.schedule(
      context.tenantId,
      postId,
      context.membershipId,
      {
        scheduledAt:
          typeof input['scheduledAt'] === 'string'
            ? input['scheduledAt']
            : undefined,
        useNextSlot: Boolean(input['useNextSlot']),
        targetIds: Array.isArray(input['targetIds'])
          ? (input['targetIds'] as string[])
          : undefined,
      },
    );
    return {
      postId: result.postId,
      status: result.status,
      scheduledAt: result.scheduledAt,
      summary: result.summary,
    };
  }

  async publishPost(input: Record<string, unknown>, context: AiToolContext) {
    const postId = String(input['postId'] ?? '');
    const result = await this.publish.publishNow(
      context.tenantId,
      postId,
      context.membershipId,
      {
        targetIds: Array.isArray(input['targetIds'])
          ? (input['targetIds'] as string[])
          : undefined,
        processImmediately: true,
      },
    );
    return {
      postId: result.postId,
      status: result.status,
      summary: result.summary,
      targets: result.targets,
    };
  }
}
