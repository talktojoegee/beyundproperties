export * from './lib/addon-ai-assistant.module';
export { AiProviderRegistry } from './lib/infrastructure/providers/ai-provider.registry';
export { AiCreditService } from './lib/application/ai-credit.service';
export { AiSettingsService } from './lib/application/ai-settings.service';
export { AiConversationService } from './lib/application/ai-conversation.service';
export { AiConfirmationService } from './lib/application/ai-confirmation.service';
export type {
  AiRegisteredTool,
  AiRequestContext,
  AiToolContext,
  AiChatMessage,
  AiCompletionResult,
} from './lib/domain/ai.types';
