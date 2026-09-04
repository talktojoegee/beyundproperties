import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '@saas/auth';
import { PermissionsModule } from '@saas/permissions';
import { TenancyModule } from '@saas/tenancy';
import {
  AiAssistantAddon,
  aiAssistantAddonProvider,
} from './ai-assistant.addon';
import { AiAuditService } from './application/ai-audit.service';
import { AiConfirmationService } from './application/ai-confirmation.service';
import { AiContextService } from './application/ai-context.service';
import { AiConversationService } from './application/ai-conversation.service';
import { AiKnowledgeService } from './application/ai-knowledge.service';
import { AiOrchestratorService } from './application/ai-orchestrator.service';
import { AiPermissionGuardService } from './application/ai-permission-guard.service';
import { AiReadToolsService } from './application/ai-read-tools.service';
import { AiSettingsService } from './application/ai-settings.service';
import { AiToolExecutorService } from './application/ai-tool-executor.service';
import { AiToolRegistryService } from './application/ai-tool-registry.service';
import { AiCreditService } from './application/ai-credit.service';
import { AiUsageService } from './application/ai-usage.service';
import { AiWriteToolsService } from './application/ai-write-tools.service';
import { AiProviderRegistry } from './infrastructure/providers/ai-provider.registry';
import { AnthropicProvider } from './infrastructure/providers/anthropic.provider';
import { GoogleAiProvider } from './infrastructure/providers/google.provider';
import { OpenAiProvider } from './infrastructure/providers/openai.provider';
import { AiController } from './presentation/ai.controller';
import { PlatformAiCreditsController } from './presentation/platform-ai-credits.controller';
import { WorkspaceAiCreditsController } from './presentation/workspace-ai-credits.controller';

@Module({
  imports: [ConfigModule, AuthModule, TenancyModule, PermissionsModule],
  controllers: [
    AiController,
    PlatformAiCreditsController,
    WorkspaceAiCreditsController,
  ],
  providers: [
    AiAssistantAddon,
    aiAssistantAddonProvider,
    OpenAiProvider,
    AnthropicProvider,
    GoogleAiProvider,
    AiProviderRegistry,
    AiContextService,
    AiSettingsService,
    AiConversationService,
    AiAuditService,
    AiUsageService,
    AiPermissionGuardService,
    AiReadToolsService,
    AiKnowledgeService,
    AiToolRegistryService,
    AiWriteToolsService,
    AiCreditService,
    AiConfirmationService,
    AiToolExecutorService,
    AiOrchestratorService,
  ],
  exports: [
    aiAssistantAddonProvider,
    AiProviderRegistry,
    AiCreditService,
    AiSettingsService,
    AiConversationService,
    AiConfirmationService,
  ],
})
export class AddonAiAssistantModule {}
