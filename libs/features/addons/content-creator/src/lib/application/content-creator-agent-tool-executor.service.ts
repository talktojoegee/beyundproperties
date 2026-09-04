import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AiConfirmationService,
  AiRequestContext,
  AiToolContext,
} from '@saas/addon-ai-assistant';
import { CreatorAiPermissionLevel } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import {
  ContentCreatorAgentToolRegistryService,
  CreatorAgentToolDefinition,
} from './content-creator-agent-tool-registry.service';

@Injectable()
export class ContentCreatorAgentToolExecutorService {
  constructor(
    private readonly registry: ContentCreatorAgentToolRegistryService,
    private readonly confirmations: AiConfirmationService,
    private readonly audit: ContentCreatorAuditService,
    private readonly prisma: PrismaService,
  ) {}

  toToolContext(context: AiRequestContext): AiToolContext {
    return {
      tenantId: context.tenantId,
      membershipId: context.membershipId,
      userId: context.userId,
      permissions: context.permissions,
      roleSlugs: context.roleSlugs,
      departmentId: context.departmentId,
      employeeId: context.employeeId,
    };
  }

  requiresConfirmation(
    tool: CreatorAgentToolDefinition,
    aiPermissionLevel: CreatorAiPermissionLevel,
  ): boolean {
    if (aiPermissionLevel === 'full_automation') {
      return false;
    }
    return Boolean(tool.confirmationRequired);
  }

  async execute(input: {
    conversationId: string;
    toolName: string;
    toolCallId: string;
    arguments: Record<string, unknown>;
    context: AiRequestContext;
    aiPermissionLevel: CreatorAiPermissionLevel;
  }) {
    const tool = this.registry.get(input.toolName);
    if (!tool) {
      throw new BadRequestException(`Unknown creator tool: ${input.toolName}`);
    }

    if (
      !tool.requiredPermissions.every((permission) =>
        input.context.permissions.includes(permission),
      )
    ) {
      throw new ForbiddenException(
        'You do not have permission for this action.',
      );
    }

    const toolCall = await this.prisma.aiToolCall.create({
      data: {
        conversationId: input.conversationId,
        tenantId: input.context.tenantId,
        toolName: tool.name,
        classification: tool.classification,
        input: input.arguments as Prisma.InputJsonValue,
        authorized: true,
        executed: false,
      },
    });

    const needsConfirmation = this.requiresConfirmation(
      tool,
      input.aiPermissionLevel,
    );
    if (needsConfirmation) {
      const summary = buildConfirmationSummary(tool.name, input.arguments);
      const confirmation = await this.confirmations.createPending({
        tenantId: input.context.tenantId,
        membershipId: input.context.membershipId,
        toolCallId: toolCall.id,
        summary,
      });

      await this.audit.log({
        tenantId: input.context.tenantId,
        membershipId: input.context.membershipId,
        action: 'agent_confirmation_required',
        resourceType: 'ai_tool_call',
        resourceId: toolCall.id,
        details: { toolName: tool.name, summary },
      });

      return {
        executed: false,
        requiresConfirmation: true,
        toolCallId: toolCall.id,
        confirmationId: confirmation.id,
        summary,
        output: { status: 'confirmation_required', message: summary },
      };
    }

    try {
      const output = await tool.handler(
        input.arguments,
        this.toToolContext(input.context),
      );
      await this.prisma.aiToolCall.update({
        where: { id: toolCall.id },
        data: { executed: true, output: output as Prisma.InputJsonValue },
      });

      await this.audit.log({
        tenantId: input.context.tenantId,
        membershipId: input.context.membershipId,
        action: 'agent_tool_executed',
        resourceType: 'ai_tool_call',
        resourceId: toolCall.id,
        details: { toolName: tool.name },
      });

      return {
        executed: true,
        requiresConfirmation: false,
        toolCallId: toolCall.id,
        output,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Tool execution failed';
      await this.prisma.aiToolCall.update({
        where: { id: toolCall.id },
        data: { executed: false, errorMessage: message },
      });
      throw error;
    }
  }

  async executeConfirmed(
    context: AiRequestContext,
    confirmationId: string,
    confirmed: boolean,
  ) {
    const confirmation = await this.confirmations.resolve(
      context.tenantId,
      context.membershipId,
      confirmationId,
      confirmed,
    );

    const toolCall = await this.prisma.aiToolCall.findFirst({
      where: { id: confirmation.toolCallId, tenantId: context.tenantId },
    });
    if (!toolCall) {
      throw new NotFoundException('Tool call not found');
    }

    if (!confirmed) {
      return { executed: false, message: 'Action cancelled by user' };
    }

    const tool = this.registry.get(toolCall.toolName);
    if (!tool) {
      throw new BadRequestException('Tool no longer available');
    }

    const output = await tool.handler(
      (toolCall.input as Record<string, unknown>) ?? {},
      this.toToolContext(context),
    );

    await this.prisma.aiToolCall.update({
      where: { id: toolCall.id },
      data: { executed: true, output: output as Prisma.InputJsonValue },
    });

    await this.audit.log({
      tenantId: context.tenantId,
      membershipId: context.membershipId,
      action: 'agent_tool_executed',
      resourceType: 'ai_tool_call',
      resourceId: toolCall.id,
      details: { toolName: tool.name, confirmed: true },
    });

    return { executed: true, output, conversationId: toolCall.conversationId };
  }
}

function buildConfirmationSummary(
  toolName: string,
  args: Record<string, unknown>,
) {
  if (toolName === 'creator_schedule_post') {
    return `Schedule post ${args['postId']} ${
      args['useNextSlot']
        ? 'at the next available slot'
        : `for ${args['scheduledAt']}`
    }`;
  }
  if (toolName === 'creator_publish_post') {
    return `Publish post ${args['postId']} now to connected accounts`;
  }
  return `Confirm "${toolName}"`;
}
