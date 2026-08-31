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
import {
  AiConversationService,
  AiCreditService,
  AiProviderRegistry,
  AiRequestContext,
  AiSettingsService,
  AiChatMessage,
  AiCompletionResult,
} from '@saas/addon-ai-assistant';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { CreatorAiPermissionLevel } from '@saas/constants';
import type { AiChatResponseDto, AiConversationDetailDto } from '@saas/types';
import type { AiChatInput, ConfirmAiActionInput } from '@saas/validation';
import { PrismaService } from '@saas/database';
import { RoleService } from '@saas/permissions';
import { ContentCreatorSettingsService } from './content-creator-settings.service';
import {
  ContentCreatorAgentToolRegistryService,
  CREATOR_AGENT_MODULE,
} from './content-creator-agent-tool-registry.service';
import { ContentCreatorAgentToolExecutorService } from './content-creator-agent-tool-executor.service';

const SUGGESTED_PROMPTS = [
  'Generate a LinkedIn post about our latest product update',
  'Show my scheduled content for this week',
  'Create draft posts for Instagram and X from this topic',
  'What does our brand kit say about tone and voice?',
];

@Injectable()
export class ContentCreatorAgentService {
  private readonly logger = new Logger(ContentCreatorAgentService.name);

  constructor(
    private readonly config: ConfigService<EnvConfig, true>,
    private readonly prisma: PrismaService,
    private readonly roles: RoleService,
    private readonly conversations: AiConversationService,
    private readonly settings: AiSettingsService,
    private readonly creatorSettings: ContentCreatorSettingsService,
    private readonly registry: ContentCreatorAgentToolRegistryService,
    private readonly executor: ContentCreatorAgentToolExecutorService,
    private readonly providers: AiProviderRegistry,
    private readonly credits: AiCreditService,
  ) {}

  getSuggestedPrompts() {
    return SUGGESTED_PROMPTS;
  }

  async listConversations(tenantId: string, membershipId: string) {
    const rows = await this.prisma.aiConversation.findMany({
      where: {
        tenantId,
        membershipId,
        archivedAt: null,
        contextModule: CREATOR_AGENT_MODULE,
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { content: true, role: true, createdAt: true },
        },
      },
      take: 50,
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      messageCount: row._count.messages,
      lastMessagePreview: row.messages[0]?.content?.slice(0, 120) ?? null,
      lastMessageAt:
        row.messages[0]?.createdAt.toISOString() ?? row.updatedAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      contextModule: row.contextModule,
    }));
  }

  async getConversation(
    tenantId: string,
    membershipId: string,
    conversationId: string,
  ): Promise<AiConversationDetailDto> {
    await this.ensureCreatorConversation(
      tenantId,
      membershipId,
      conversationId,
    );
    return this.conversations.getDetail(tenantId, membershipId, conversationId);
  }

  async chat(
    user: AuthenticatedUser,
    tenantId: string,
    input: AiChatInput,
  ): Promise<AiChatResponseDto> {
    if (!this.config.get('AI_ENABLED', { infer: true })) {
      throw new ServiceUnavailableException(
        'AI is disabled on this workspace.',
      );
    }

    await this.credits.assertSufficientCredits(user.membershipId!);

    const workspace = await this.creatorSettings.getSettings(tenantId);
    const aiPermissionLevel = (workspace.aiPermissionLevel ??
      'draft') as CreatorAiPermissionLevel;
    if (
      aiPermissionLevel === 'read_only' &&
      this.isWriteIntent(input.message)
    ) {
      throw new BadRequestException(
        'Your AI permission level is read-only. Ask for insights or upgrade permissions in settings.',
      );
    }

    const requestContext = await this.buildContext(user, tenantId);
    const tenantSettings = await this.settings.getOrCreate(tenantId);
    if (!tenantSettings.enabled) {
      throw new ServiceUnavailableException(
        'AI assistant is disabled for this organization.',
      );
    }

    let conversationId = input.conversationId;
    if (conversationId) {
      await this.ensureCreatorConversation(
        tenantId,
        user.membershipId!,
        conversationId,
      );
    } else {
      const created = await this.conversations.create(
        tenantId,
        user.membershipId!,
        {
          title: input.message.slice(0, 80),
          context: { module: CREATOR_AGENT_MODULE },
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

    const history = await this.conversations.getRecentMessages(
      conversationId,
      20,
    );
    const allowedTools = this.registry.listAvailable({
      permissions: requestContext.permissions,
      aiPermissionLevel,
    });

    const messages: AiChatMessage[] = [
      {
        role: 'system',
        content: this.buildSystemPrompt(requestContext, aiPermissionLevel),
      },
      ...history
        .reverse()
        .filter((message) => message.role !== 'system')
        .map((message) => ({
          role: message.role as AiChatMessage['role'],
          content: message.content,
        })),
    ];

    const { provider, model } =
      this.settings.resolveActiveProvider(tenantSettings);

    let completion: AiCompletionResult;
    try {
      completion = await this.providers.complete(provider, {
        model,
        messages,
        tools: this.registry.toProviderDefinitions(allowedTools),
        temperature: 0.6,
        maxTokens: 4096,
      });
    } catch (error) {
      if (
        error instanceof HttpException &&
        !(error instanceof ServiceUnavailableException)
      ) {
        throw error;
      }
      throw new ServiceUnavailableException(
        error instanceof Error
          ? error.message
          : 'The AI provider is unavailable.',
      );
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
        try {
          const result = await this.executor.execute({
            conversationId,
            toolName: call.name,
            toolCallId: call.id,
            arguments: call.arguments,
            context: requestContext,
            aiPermissionLevel,
          });

          toolResults.push({
            toolCallId: result.toolCallId,
            toolName: call.name,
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
            toolName: call.name,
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

      if (toolResults.some((result) => result.requiresConfirmation)) {
        break;
      }

      if (completion.toolCalls.length === 0) {
        break;
      }

      try {
        completion = await this.providers.complete(provider, {
          model,
          messages,
          tools: this.registry.toProviderDefinitions(allowedTools),
        });
      } catch {
        completion = { ...completion, content: '', toolCalls: [] };
        break;
      }
    }

    const needsConfirmation = toolResults.some(
      (result) => result.requiresConfirmation,
    );
    const assistantContent = resolveAssistantReply(
      completion.content,
      toolResults.filter((result) => !result.requiresConfirmation),
      needsConfirmation,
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

    const creditResult = await this.credits.deductCredits(
      tenantId,
      user.membershipId!,
      conversationId,
      toolResults.filter((result) => !result.requiresConfirmation).length,
    );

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

  async confirmAction(
    user: AuthenticatedUser,
    tenantId: string,
    confirmationId: string,
    input: ConfirmAiActionInput,
  ) {
    const context = await this.buildContext(user, tenantId);
    const result = await this.executor.executeConfirmed(
      context,
      confirmationId,
      input.confirmed,
    );

    if (result.executed && result.output && result.conversationId) {
      await this.conversations.addMessage({
        conversationId: result.conversationId,
        tenantId,
        role: 'assistant',
        content: `Action completed:\n\`\`\`json\n${JSON.stringify(result.output, null, 2)}\n\`\`\``,
      });
    }

    return result;
  }

  private async buildContext(
    user: AuthenticatedUser,
    tenantId: string,
  ): Promise<AiRequestContext> {
    const [tenant, auth, userRecord] = await Promise.all([
      this.prisma.tenant.findUniqueOrThrow({
        where: { id: tenantId },
        select: { name: true, config: true },
      }),
      this.roles.getMembershipAuthorization(user.membershipId!),
      this.prisma.user.findUnique({
        where: { id: user.userId },
        select: { firstName: true, lastName: true, email: true },
      }),
    ]);

    const config =
      tenant.config && typeof tenant.config === 'object'
        ? (tenant.config as Record<string, unknown>)
        : {};

    const userName =
      [userRecord?.firstName, userRecord?.lastName].filter(Boolean).join(' ') ||
      user.email;

    return {
      tenantId,
      tenantName: tenant.name,
      membershipId: user.membershipId!,
      userId: user.userId,
      userName,
      email: userRecord?.email ?? user.email,
      permissions: auth.permissions,
      roleSlugs: auth.roleSlugs,
      departmentId: null,
      departmentName: null,
      employeeId: null,
      currentModule: CREATOR_AGENT_MODULE,
      currentRecordType: null,
      currentRecordId: null,
      currency:
        typeof config['currency'] === 'string' ? config['currency'] : 'NGN',
      country: typeof config['country'] === 'string' ? config['country'] : 'NG',
    };
  }

  private buildSystemPrompt(
    context: AiRequestContext,
    aiPermissionLevel: CreatorAiPermissionLevel,
  ): string {
    return [
      'You are the AI Creator Agent for a multi-tenant content creation workspace.',
      'Help users plan, generate, schedule, and publish social content using the provided tools.',
      'Never invent post IDs, account IDs, or metrics — only use data returned by tools.',
      'Respect the workspace AI permission level and do not attempt actions above it.',
      `Current user: ${context.userName} (${context.email})`,
      `Organization: ${context.tenantName}`,
      `AI permission level: ${aiPermissionLevel}`,
      'When generating content, prefer creator_generate_content. When saving, use creator_create_draft_post.',
      'Schedule and publish actions require user confirmation — explain what will happen clearly.',
      'Write helpful markdown replies with concise next steps.',
    ].join('\n');
  }

  private async ensureCreatorConversation(
    tenantId: string,
    membershipId: string,
    conversationId: string,
  ) {
    const row = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, tenantId, membershipId },
    });
    if (!row) {
      throw new BadRequestException('Conversation not found');
    }
    if (row.contextModule !== CREATOR_AGENT_MODULE) {
      throw new BadRequestException('Not a Content Creator agent conversation');
    }
  }

  private isWriteIntent(message: string): boolean {
    return /\b(create|publish|schedule|post|draft|update)\b/i.test(message);
  }
}

function resolveAssistantReply(
  modelContent: string,
  executedResults: Array<{ toolName: string; output: Record<string, unknown> }>,
  needsConfirmation: boolean,
) {
  if (needsConfirmation) {
    return (
      modelContent.trim() ||
      'I prepared an action that requires your confirmation before I can proceed.'
    );
  }

  if (modelContent.trim()) {
    return modelContent;
  }

  if (executedResults.length === 0) {
    return 'How can I help with your content today?';
  }

  return executedResults
    .map((result) => {
      const payload = JSON.stringify(result.output, null, 2);
      return `**${result.toolName}**\n\`\`\`json\n${payload}\n\`\`\``;
    })
    .join('\n\n');
}
