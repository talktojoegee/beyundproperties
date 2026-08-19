import { FileInterceptor } from '@nestjs/platform-express';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import type { TenantContextData } from '@saas/utils';
import {
  aiChatSchema,
  confirmAiActionSchema,
  createAiConversationSchema,
  updateAiConversationSchema,
  updateAiSettingsSchema,
  type AiChatInput,
  type ConfirmAiActionInput,
  type CreateAiConversationInput,
  type UpdateAiConversationInput,
  type UpdateAiSettingsInput,
} from '@saas/validation';
import { AI_ASSISTANT_PERMISSIONS } from '../ai-assistant.addon';
import { AiAuditService } from '../application/ai-audit.service';
import { AiConversationService } from '../application/ai-conversation.service';
import { AiKnowledgeService } from '../application/ai-knowledge.service';
import { AiOrchestratorService } from '../application/ai-orchestrator.service';
import { AiSettingsService } from '../application/ai-settings.service';
import { AiToolExecutorService } from '../application/ai-tool-executor.service';
import { AiUsageService } from '../application/ai-usage.service';

@Controller('ai')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.AI_ASSISTANT)
export class AiController {
  constructor(
    private readonly orchestrator: AiOrchestratorService,
    private readonly conversations: AiConversationService,
    private readonly settings: AiSettingsService,
    private readonly usage: AiUsageService,
    private readonly audit: AiAuditService,
    private readonly executor: AiToolExecutorService,
    private readonly knowledge: AiKnowledgeService,
  ) {}

  @Post('chat')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.CHAT)
  chat(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(aiChatSchema)) body: AiChatInput,
  ) {
    return this.orchestrator.chat(user, tenant.tenantId!, body);
  }

  @Get('briefing')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.READ)
  briefing(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
  ) {
    return this.orchestrator.getDailyBriefing(user, tenant.tenantId!);
  }

  @Get('conversations')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.READ)
  listConversations(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
  ) {
    return this.conversations.list(tenant.tenantId!, user.membershipId!);
  }

  @Post('conversations')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.CHAT)
  createConversation(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createAiConversationSchema)) body: CreateAiConversationInput,
  ) {
    return this.conversations.create(tenant.tenantId!, user.membershipId!, body);
  }

  @Get('conversations/:id')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.READ)
  getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.conversations.getDetail(tenant.tenantId!, user.membershipId!, id);
  }

  @Patch('conversations/:id')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.CHAT)
  updateConversation(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateAiConversationSchema)) body: UpdateAiConversationInput,
  ) {
    return this.conversations.update(tenant.tenantId!, user.membershipId!, id, body);
  }

  @Delete('conversations/:id')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.CHAT)
  async deleteConversation(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.conversations.archive(tenant.tenantId!, user.membershipId!, id);
    return { success: true };
  }

  @Post('actions/:id/confirm')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.CHAT)
  confirmAction(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(confirmAiActionSchema)) body: ConfirmAiActionInput,
  ) {
    return this.executor.executeConfirmed(
      user,
      tenant.tenantId!,
      id,
      body.confirmed,
    );
  }

  @Get('usage')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.READ)
  usageSummary(@CurrentTenant() tenant: TenantContextData) {
    return this.usage.getSummary(tenant.tenantId!);
  }

  @Get('settings')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.MANAGE)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.toDto(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.MANAGE)
  async updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateAiSettingsSchema)) body: UpdateAiSettingsInput,
  ) {
    await this.settings.update(tenant.tenantId!, body);
    return this.settings.toDto(tenant.tenantId!);
  }

  @Get('audit')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.VIEW_AUDIT)
  auditLog(@CurrentTenant() tenant: TenantContextData) {
    return this.audit.listForTenant(tenant.tenantId!);
  }

  @Get('knowledge/documents')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.MANAGE_KNOWLEDGE)
  listKnowledge(@CurrentTenant() tenant: TenantContextData) {
    return this.knowledge.list(tenant.tenantId!);
  }

  @Post('knowledge/documents')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.MANAGE_KNOWLEDGE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadKnowledge(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number; originalname: string },
    @Body() body: { title?: string; category?: string },
  ) {
    return this.knowledge.upload(tenant.tenantId!, user.userId, file, {
      title: body.title,
      category: body.category,
    });
  }

  @Delete('knowledge/documents/:id')
  @RequirePermissions(AI_ASSISTANT_PERMISSIONS.MANAGE_KNOWLEDGE)
  async deleteKnowledge(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.knowledge.remove(tenant.tenantId!, id);
    return { success: true };
  }
}
