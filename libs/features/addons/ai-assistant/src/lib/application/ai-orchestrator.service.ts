import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import { AI_SUGGESTED_PROMPTS } from '@saas/constants';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { AddonEntitlementService } from '@saas/marketplace';
import type { AiChatResponseDto, AiDailyBriefingDto } from '@saas/types';
import type { AiChatInput } from '@saas/validation';
import type { AiChatMessage, AiCompletionResult } from '../domain/ai.types';
import { toAiProviderUnavailableException } from '../infrastructure/providers/ai-provider.errors';
import { AiProviderRegistry } from '../infrastructure/providers/ai-provider.registry';
import { AiAuditService } from './ai-audit.service';
import { AiContextService } from './ai-context.service';
import { AiConversationService } from './ai-conversation.service';
import { AiSettingsService } from './ai-settings.service';
import { AiPermissionGuardService } from './ai-permission-guard.service';
import { formatToolResultsForUser } from './ai-tool-result.formatter';
import {
  isActivityFollowUp,
  resolveFollowUpToolCall,
} from './ai-follow-up.util';
import { AiToolExecutorService } from './ai-tool-executor.service';
import { AiToolRegistryService } from './ai-tool-registry.service';
import { AiCreditService } from './ai-credit.service';
import { AiUsageService } from './ai-usage.service';

@Injectable()
export class AiOrchestratorService {
  private readonly logger = new Logger(AiOrchestratorService.name);

  constructor(
    private readonly config: ConfigService<EnvConfig, true>,
    private readonly context: AiContextService,
    private readonly conversations: AiConversationService,
    private readonly settings: AiSettingsService,
    private readonly usage: AiUsageService,
    private readonly registry: AiToolRegistryService,
    private readonly executor: AiToolExecutorService,
    private readonly permissionGuard: AiPermissionGuardService,
    private readonly providers: AiProviderRegistry,
    private readonly audit: AiAuditService,
    private readonly entitlements: AddonEntitlementService,
    private readonly creditService: AiCreditService,
  ) {}

  async chat(
    user: AuthenticatedUser,
    tenantId: string,
    input: AiChatInput,
  ): Promise<AiChatResponseDto> {
    if (!this.config.get('AI_ENABLED', { infer: true })) {
      throw new ServiceUnavailableException('AI assistant is disabled');
    }

    await this.usage.assertWithinLimits(tenantId);
    await this.creditService.assertSufficientCredits(user.membershipId!);

    const requestContext = await this.context.buildContext(
      user,
      tenantId,
      input.context,
    );
    const tenantAddons = await this.entitlements.getActiveAddonSlugs(tenantId);
    const tenantSettings = await this.settings.getOrCreate(tenantId);

    if (!tenantSettings.enabled) {
      throw new ServiceUnavailableException(
        'AI assistant is disabled for this organization',
      );
    }

    let conversationId = input.conversationId;
    if (!conversationId) {
      const created = await this.conversations.create(
        tenantId,
        user.membershipId!,
        {
          title: input.message.slice(0, 80),
          context: input.context,
        },
      );
      conversationId = created.id;
    }

    await this.conversations.addMessage({
      conversationId,
      tenantId,
      role: 'user',
      content: input.message,
    });

    let focus = await this.conversations.getRecordFocus(
      conversationId,
      tenantId,
    );
    const history = await this.conversations.getRecentMessages(
      conversationId,
      20,
    );
    const messages: AiChatMessage[] = [
      {
        role: 'system',
        content: this.context.buildSystemPrompt(
          requestContext,
          tenantAddons,
          focus,
        ),
      },
      ...history
        .reverse()
        .filter((message) => message.role !== 'system')
        .map((message) => ({
          role: message.role as AiChatMessage['role'],
          content: message.content,
        })),
    ];

    const allowedTools = this.registry.listAvailable({
      addons: tenantAddons,
      permissions: requestContext.permissions,
      allowedTools: tenantSettings.allowedTools,
    });

    const { provider, model } =
      this.settings.resolveActiveProvider(tenantSettings);

    let completion: AiCompletionResult;
    try {
      completion = await this.providers.complete(provider, {
        model,
        messages,
        tools: this.registry.toProviderDefinitions(allowedTools),
      });
    } catch (error) {
      if (
        error instanceof HttpException &&
        !(error instanceof ServiceUnavailableException)
      ) {
        throw error;
      }

      const mapped = toAiProviderUnavailableException(error, this.logger);
      await this.audit.log({
        tenantId,
        membershipId: user.membershipId!,
        conversationId,
        eventType: 'chat_failed',
        provider,
        model,
        success: false,
        errorMessage: error instanceof Error ? error.message : mapped.message,
      });
      throw mapped;
    }

    if (
      completion.toolCalls.length === 0 &&
      isActivityFollowUp(input.message) &&
      focus?.type === 'employee' &&
      focus.id
    ) {
      completion = {
        ...completion,
        toolCalls: [
          {
            id: 'conversation-focus-activity',
            name: 'get_employee_activity',
            arguments: { employeeId: focus.id, periodDays: 30 },
          },
        ],
      };
    }

    const toolResults: Array<{
      toolCallId: string;
      toolName: string;
      output: Record<string, unknown>;
      requiresConfirmation: boolean;
    }> = [];

    let rounds = 0;
    while (completion.toolCalls.length > 0 && rounds < 2) {
      rounds += 1;
      messages.push({
        role: 'assistant',
        content: completion.content || '',
        toolCalls: completion.toolCalls,
      });

      for (const call of completion.toolCalls) {
        const resolved = resolveFollowUpToolCall(call, input.message, focus);
        try {
          const result = await this.executor.execute({
            conversationId,
            toolName: resolved.name,
            toolCallId: call.id,
            arguments: resolved.arguments,
            context: requestContext,
          });

          toolResults.push({
            toolCallId: result.toolCallId,
            toolName: resolved.name,
            output: result.output as Record<string, unknown>,
            requiresConfirmation: result.requiresConfirmation,
          });

          if (result.executed) {
            messages.push({
              role: 'tool',
              name: call.name,
              toolCallId: call.id,
              content: JSON.stringify(result.output),
            });
          }
        } catch (error) {
          if (
            !(error instanceof ForbiddenException) &&
            !(error instanceof BadRequestException)
          ) {
            throw error;
          }

          const message =
            error instanceof Error
              ? error.message
              : 'This action is not available.';
          toolResults.push({
            toolCallId: call.id,
            toolName: resolved.name,
            output: { error: message },
            requiresConfirmation: false,
          });
          messages.push({
            role: 'tool',
            name: call.name,
            toolCallId: call.id,
            content: JSON.stringify({ error: message }),
          });
        }
      }

      await this.conversations.rememberFromToolResults(
        conversationId,
        tenantId,
        toolResults,
      );
      focus = await this.conversations.getRecordFocus(conversationId, tenantId);
      messages[0] = {
        role: 'system',
        content: this.context.buildSystemPrompt(
          requestContext,
          tenantAddons,
          focus,
        ),
      };

      if (!toolResults.some((result) => !result.requiresConfirmation)) {
        break;
      }

      try {
        completion = await this.providers.complete(provider, {
          model,
          messages,
          tools: this.registry.toProviderDefinitions(allowedTools),
        });
      } catch (error) {
        this.logger.error(
          error instanceof Error
            ? error.message
            : 'Follow-up completion failed',
        );
        completion = {
          ...completion,
          content: '',
          toolCalls: [],
        };
        break;
      }
    }

    const lookupSummary = formatToolResultsForUser(
      toolResults.filter((result) => !result.requiresConfirmation),
    );

    const assistantContent = resolveAssistantReply(
      completion.content,
      lookupSummary,
      toolResults.some((result) => result.requiresConfirmation),
    );

    const assistantMessage = await this.conversations.addMessage({
      conversationId,
      tenantId,
      role: 'assistant',
      content: assistantContent,
      model,
      provider,
      promptTokens: completion.usage.promptTokens,
      completionTokens: completion.usage.completionTokens,
      totalTokens: completion.usage.totalTokens,
    });

    await this.usage.recordUsage({
      tenantId,
      membershipId: user.membershipId!,
      conversationId,
      provider,
      model,
      promptTokens: completion.usage.promptTokens,
      completionTokens: completion.usage.completionTokens,
      totalTokens: completion.usage.totalTokens,
      toolExecutions: toolResults.filter(
        (result) => !result.requiresConfirmation,
      ).length,
    });

    const creditResult = await this.creditService.deductCredits(
      tenantId,
      user.membershipId!,
      conversationId,
      toolResults.filter((result) => !result.requiresConfirmation).length,
    );

    await this.audit.log({
      tenantId,
      membershipId: user.membershipId!,
      conversationId,
      eventType: 'chat_completed',
      provider,
      model,
      promptTokens: completion.usage.promptTokens,
      completionTokens: completion.usage.completionTokens,
      success: true,
    });

    const detail = await this.conversations.getDetail(
      tenantId,
      user.membershipId!,
      conversationId,
    );

    return {
      conversationId,
      message: assistantMessage,
      toolCalls: toolResults.map((result) => ({
        id: result.toolCallId,
        toolName: result.toolName,
        classification: 'read',
        input: {},
        output: result.output,
        authorized: true,
        executed: !result.requiresConfirmation,
        errorMessage: null,
        createdAt: new Date().toISOString(),
      })),
      pendingConfirmations: detail.pendingConfirmations,
      usage: completion.usage,
      credits: {
        used: creditResult.creditsUsed,
        balance: creditResult.balanceAfter,
      },
    };
  }

  async getDailyBriefing(
    user: AuthenticatedUser,
    tenantId: string,
  ): Promise<AiDailyBriefingDto> {
    const requestContext = await this.context.buildContext(user, tenantId);
    const tool = this.registry.get('get_daily_briefing');
    if (!tool) {
      throw new BadRequestException('Briefing tool unavailable');
    }

    const output = await tool.handler(
      {},
      this.permissionGuard.toToolContext(requestContext),
    );

    const moduleKey = requestContext.currentModule ?? 'default';
    const prompts =
      AI_SUGGESTED_PROMPTS[moduleKey] ?? AI_SUGGESTED_PROMPTS.default ?? [];

    const hour = new Date().getHours();
    const greeting =
      hour < 12
        ? 'Good morning'
        : hour < 17
          ? 'Good afternoon'
          : 'Good evening';

    return {
      greeting: `${greeting}, ${requestContext.userName.split(' ')[0] ?? 'there'}.`,
      summary: Array.isArray(output['summary'])
        ? (output['summary'] as string[])
        : [],
      insights: Array.isArray(output['insights'])
        ? (output['insights'] as AiDailyBriefingDto['insights'])
        : [],
      suggestedPrompts: prompts,
    };
  }
}

function resolveAssistantReply(
  modelContent: string,
  lookupSummary: string,
  needsConfirmation: boolean,
) {
  if (needsConfirmation && !modelContent.trim()) {
    return 'I prepared an action that requires your confirmation before I can proceed.';
  }

  const generic =
    !modelContent.trim() ||
    /completed the requested lookup|i retrieved the data/i.test(modelContent);

  if (generic) {
    return lookupSummary || 'I could not find anything for that request.';
  }

  return modelContent;
}
