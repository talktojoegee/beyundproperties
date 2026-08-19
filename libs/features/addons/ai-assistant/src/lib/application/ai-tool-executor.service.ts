import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AI_ACTION_CLASSIFICATIONS } from '@saas/constants';
import { AddonEntitlementService } from '@saas/marketplace';
import { PrismaService, Prisma } from '@saas/database';
import type { AiRequestContext } from '../domain/ai.types';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { AiAuditService } from './ai-audit.service';
import { AiConfirmationService } from './ai-confirmation.service';
import { AiContextService } from './ai-context.service';
import { AiPermissionGuardService } from './ai-permission-guard.service';
import { AiSettingsService } from './ai-settings.service';
import { AiToolRegistryService } from './ai-tool-registry.service';

@Injectable()
export class AiToolExecutorService {
  constructor(
    private readonly registry: AiToolRegistryService,
    private readonly permissions: AiPermissionGuardService,
    private readonly settings: AiSettingsService,
    private readonly confirmations: AiConfirmationService,
    private readonly context: AiContextService,
    private readonly audit: AiAuditService,
    private readonly prisma: PrismaService,
    private readonly entitlements: AddonEntitlementService,
  ) {}

  async execute(input: {
    conversationId: string;
    toolName: string;
    toolCallId: string;
    arguments: Record<string, unknown>;
    context: AiRequestContext;
  }) {
    const tool = this.registry.get(input.toolName);
    if (!tool) {
      throw new BadRequestException(`Unknown tool: ${input.toolName}`);
    }

    const tenantAddons = await this.entitlements.getActiveAddonSlugs(
      input.context.tenantId,
    );
    await this.permissions.assertToolAllowed(tool, input.context, tenantAddons);

    const toolContext = this.permissions.toToolContext(input.context);
    const tenantSettings = await this.settings.getOrCreate(input.context.tenantId);
    const needsConfirmation = this.permissions.requiresConfirmation(tool, tenantSettings);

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
        conversationId: input.conversationId,
        eventType: 'tool_confirmation_required',
        toolName: tool.name,
        authorized: true,
        confirmationStatus: confirmation.status,
        metadata: { arguments: input.arguments },
      });

      return {
        executed: false,
        requiresConfirmation: true,
        toolCallId: toolCall.id,
        confirmationId: confirmation.id,
        summary,
        output: {
          status: 'confirmation_required',
          message: summary,
        },
      };
    }

    if (tool.classification === AI_ACTION_CLASSIFICATIONS.DESTRUCTIVE) {
      throw new ForbiddenException('Destructive actions require explicit confirmation');
    }

    try {
      const output = await tool.handler(input.arguments, toolContext);
      await this.prisma.aiToolCall.update({
        where: { id: toolCall.id },
        data: { executed: true, output: output as Prisma.InputJsonValue },
      });

      await this.audit.log({
        tenantId: input.context.tenantId,
        membershipId: input.context.membershipId,
        conversationId: input.conversationId,
        eventType: 'tool_executed',
        toolName: tool.name,
        authorized: true,
        success: true,
        metadata: { arguments: input.arguments },
      });

      return {
        executed: true,
        requiresConfirmation: false,
        toolCallId: toolCall.id,
        output,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Tool execution failed';
      await this.prisma.aiToolCall.update({
        where: { id: toolCall.id },
        data: { executed: false, errorMessage: message },
      });

      await this.audit.log({
        tenantId: input.context.tenantId,
        membershipId: input.context.membershipId,
        conversationId: input.conversationId,
        eventType: 'tool_failed',
        toolName: tool.name,
        authorized: true,
        success: false,
        errorMessage: message,
      });

      throw error;
    }
  }

  async executeConfirmed(
    user: AuthenticatedUser,
    tenantId: string,
    confirmationId: string,
    confirmed: boolean,
  ) {
    const confirmation = await this.confirmations.resolve(
      tenantId,
      user.membershipId!,
      confirmationId,
      confirmed,
    );

    const toolCall = await this.prisma.aiToolCall.findFirst({
      where: { id: confirmation.toolCallId, tenantId },
    });

    if (!toolCall) {
      throw new NotFoundException('Tool call not found');
    }

    if (!confirmed) {
      await this.audit.log({
        tenantId,
        membershipId: user.membershipId!,
        conversationId: toolCall.conversationId,
        eventType: 'tool_confirmation_rejected',
        toolName: toolCall.toolName,
        authorized: true,
        confirmationStatus: 'rejected',
      });
      return { executed: false, message: 'Action cancelled by user' };
    }

    const tool = this.registry.get(toolCall.toolName);
    if (!tool) {
      throw new BadRequestException('Tool no longer available');
    }

    const requestContext = await this.context.buildContext(user, tenantId);
    const activeAddons = await this.entitlements.getActiveAddonSlugs(tenantId);
    await this.permissions.assertToolAllowed(tool, requestContext, activeAddons);

    const output = await tool.handler(
      (toolCall.input as Record<string, unknown>) ?? {},
      this.permissions.toToolContext(requestContext),
    );

    await this.prisma.aiToolCall.update({
      where: { id: toolCall.id },
      data: { executed: true, output: output as Prisma.InputJsonValue },
    });

    await this.audit.log({
      tenantId,
      membershipId: user.membershipId!,
      conversationId: toolCall.conversationId,
      eventType: 'tool_executed',
      toolName: tool.name,
      authorized: true,
      confirmationStatus: 'confirmed',
      success: true,
    });

    return { executed: true, output };
  }
}

function buildConfirmationSummary(
  toolName: string,
  args: Record<string, unknown>,
) {
  return `Confirm execution of "${toolName}" with ${JSON.stringify(args)}`;
}
