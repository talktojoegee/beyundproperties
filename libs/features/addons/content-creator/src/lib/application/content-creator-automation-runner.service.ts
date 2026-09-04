import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import {
  CreatorTokenCryptoService,
  SocialProviderRegistry,
} from '../infrastructure/social-provider.registry';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorAutomationService } from './content-creator-automation.service';

export type AutomationRunResult = {
  automationId: string;
  automationName: string;
  status: 'success' | 'failed' | 'skipped';
  message?: string;
};

@Injectable()
export class ContentCreatorAutomationRunnerService {
  private readonly logger = new Logger(
    ContentCreatorAutomationRunnerService.name,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: ContentCreatorAuditService,
    private readonly automations: ContentCreatorAutomationService,
    private readonly providers: SocialProviderRegistry,
    private readonly tokenCrypto: CreatorTokenCryptoService,
  ) {}

  async processNewEngagementItems(
    tenantId: string,
    membershipId: string | undefined,
    engagementItemIds: string[],
  ): Promise<AutomationRunResult[]> {
    if (engagementItemIds.length === 0) {
      return [];
    }

    const { items: rules } = await this.automations.list(tenantId);
    const activeRules = rules.filter((rule) => rule.isActive);
    if (activeRules.length === 0) {
      return [];
    }

    const items = await this.prisma.creatorEngagementItem.findMany({
      where: {
        tenantId,
        id: { in: engagementItemIds },
        status: 'unread',
      },
    });

    const results: AutomationRunResult[] = [];

    for (const item of items) {
      for (const rule of activeRules) {
        if (!this.matchesTrigger(rule, item)) {
          continue;
        }

        const dedupeKey = `${rule.id}:${item.id}`;
        const alreadyRan = await this.prisma.creatorAuditLog.findFirst({
          where: {
            tenantId,
            action: 'automation_executed',
            resourceId: dedupeKey,
          },
        });
        if (alreadyRan) {
          results.push({
            automationId: rule.id,
            automationName: rule.name,
            status: 'skipped',
            message: 'Already executed for this engagement item.',
          });
          continue;
        }

        try {
          const message = await this.executeAction(
            tenantId,
            membershipId,
            rule,
            item.id,
          );

          await this.audit.log({
            tenantId,
            membershipId,
            action: 'automation_executed',
            resourceType: 'creator_automation',
            resourceId: dedupeKey,
            details: {
              automationId: rule.id,
              automationName: rule.name,
              engagementItemId: item.id,
              actionType: rule.actionType,
              status: 'success',
              message,
            },
          });

          results.push({
            automationId: rule.id,
            automationName: rule.name,
            status: 'success',
            message,
          });
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Automation failed.';

          await this.audit.log({
            tenantId,
            membershipId,
            action: 'automation_executed',
            resourceType: 'creator_automation',
            resourceId: dedupeKey,
            details: {
              automationId: rule.id,
              automationName: rule.name,
              engagementItemId: item.id,
              actionType: rule.actionType,
              status: 'failed',
              error: errorMessage,
            },
          });

          results.push({
            automationId: rule.id,
            automationName: rule.name,
            status: 'failed',
            message: errorMessage,
          });

          this.logger.warn(
            `Automation ${rule.id} failed for engagement ${item.id}: ${errorMessage}`,
          );
        }
      }
    }

    return results;
  }

  async listRecentRuns(tenantId: string, limit = 20) {
    const logs = await this.prisma.creatorAuditLog.findMany({
      where: { tenantId, action: 'automation_executed' },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return logs.map((log) => {
      const details =
        typeof log.details === 'object' &&
        log.details &&
        !Array.isArray(log.details)
          ? (log.details as Record<string, unknown>)
          : {};

      return {
        id: log.id,
        automationId: String(details.automationId ?? ''),
        automationName: String(details.automationName ?? 'Automation'),
        engagementItemId: details.engagementItemId
          ? String(details.engagementItemId)
          : null,
        actionType: String(details.actionType ?? ''),
        status: String(details.status ?? 'success') as
          | 'success'
          | 'failed'
          | 'skipped',
        message:
          typeof details.message === 'string'
            ? details.message
            : typeof details.error === 'string'
              ? details.error
              : null,
        createdAt: log.createdAt,
      };
    });
  }

  private matchesTrigger(
    rule: {
      triggerType: string;
      conditions: unknown;
    },
    item: { type: string; message: string },
  ): boolean {
    const conditions =
      typeof rule.conditions === 'object' &&
      rule.conditions &&
      !Array.isArray(rule.conditions)
        ? (rule.conditions as Record<string, unknown>)
        : {};

    if (rule.triggerType === 'engagement_comment') {
      return item.type === 'comment' || item.type === 'reply';
    }

    if (rule.triggerType === 'engagement_keyword') {
      const keywords = Array.isArray(conditions.keywords)
        ? conditions.keywords
            .map((keyword) => String(keyword).trim().toLowerCase())
            .filter(Boolean)
        : [];
      if (keywords.length === 0) return false;

      const haystack = item.message.toLowerCase();
      const matchMode = String(conditions.matchMode ?? 'any');
      if (matchMode === 'all') {
        return keywords.every((keyword) => haystack.includes(keyword));
      }
      return keywords.some((keyword) => haystack.includes(keyword));
    }

    return false;
  }

  private async executeAction(
    tenantId: string,
    membershipId: string | undefined,
    rule: {
      id: string;
      actionType: string;
      actionConfig: unknown;
    },
    engagementItemId: string,
  ): Promise<string> {
    const actionConfig =
      typeof rule.actionConfig === 'object' &&
      rule.actionConfig &&
      !Array.isArray(rule.actionConfig)
        ? (rule.actionConfig as Record<string, unknown>)
        : {};

    if (rule.actionType === 'reply_comment') {
      const message = String(actionConfig.message ?? '').trim();
      if (!message) {
        throw new Error('Automation reply message is empty.');
      }

      await this.replyToEngagementItem(
        tenantId,
        engagementItemId,
        membershipId,
        message,
      );
      return `Replied: "${message.slice(0, 80)}${message.length > 80 ? '…' : ''}"`;
    }

    if (rule.actionType === 'notify_team') {
      const note = String(
        actionConfig.message ?? 'New engagement matched an automation rule.',
      );
      await this.audit.log({
        tenantId,
        membershipId,
        action: 'automation_executed',
        resourceType: 'creator_engagement',
        resourceId: engagementItemId,
        details: { notify: note, automationId: rule.id },
      });
      return note;
    }

    if (rule.actionType === 'send_dm') {
      throw new Error(
        'DM automations require provider DM APIs — use reply_comment or notify_team for now.',
      );
    }

    throw new Error(`Unsupported automation action: ${rule.actionType}`);
  }

  private async replyToEngagementItem(
    tenantId: string,
    itemId: string,
    membershipId: string | undefined,
    message: string,
  ) {
    const item = await this.prisma.creatorEngagementItem.findFirst({
      where: { id: itemId, tenantId },
    });
    if (!item) {
      throw new NotFoundException('Engagement item not found.');
    }
    if (item.status === 'replied') {
      throw new BadRequestException('This item has already been replied to.');
    }

    const account = await this.prisma.creatorSocialAccount.findFirst({
      where: { id: item.accountId, tenantId, status: 'connected' },
    });
    if (!account?.accessTokenEnc) {
      throw new BadRequestException('Social account is disconnected.');
    }

    const provider = this.providers.get(item.platform as CreatorSocialPlatform);
    if (!provider.capabilities.comments || !provider.replyToEngagement) {
      throw new BadRequestException(
        `${CREATOR_PLATFORM_LABELS[item.platform as CreatorSocialPlatform]} does not support replies through the API yet.`,
      );
    }

    const accessToken = this.tokenCrypto.decrypt(account.accessTokenEnc);
    const accountMetadata =
      typeof account.metadata === 'object' &&
      account.metadata &&
      !Array.isArray(account.metadata)
        ? (account.metadata as Record<string, unknown>)
        : {};

    const result = await provider.replyToEngagement(
      accessToken,
      account.externalAccountId,
      item.externalId,
      message,
      accountMetadata,
    );

    await this.prisma.creatorEngagementItem.update({
      where: { id: item.id },
      data: {
        status: 'replied',
        replyMessage: message,
        repliedAt: new Date(),
        repliedByMembershipId: membershipId,
        metadata: {
          ...(typeof item.metadata === 'object' && item.metadata
            ? (item.metadata as Record<string, unknown>)
            : {}),
          externalReplyId: result.externalReplyId,
          automated: true,
        } as Prisma.InputJsonValue,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'engagement_replied',
      resourceType: 'creator_engagement',
      resourceId: item.id,
      details: { externalReplyId: result.externalReplyId, automated: true },
    });
  }
}
