import type { AiActionClassification } from '@saas/constants';

export type AiProviderId = 'openai' | 'anthropic' | 'google';

export interface AiChatImagePart {
  mimeType: string;
  dataBase64: string;
}

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  name?: string;
  toolCalls?: AiToolCallRequest[];
  images?: AiChatImagePart[];
}

export interface AiToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface AiToolCallRequest {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  thoughtSignature?: string;
}

export interface AiCompletionUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AiCompletionResult {
  content: string;
  toolCalls: AiToolCallRequest[];
  usage: AiCompletionUsage;
  finishReason: string | null;
}

export interface AiCompletionOptions {
  model: string;
  messages: AiChatMessage[];
  tools?: AiToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}

export interface AiProviderInterface {
  readonly id: AiProviderId;
  isConfigured(): boolean;
  complete(options: AiCompletionOptions): Promise<AiCompletionResult>;
}

export interface AiToolContext {
  tenantId: string;
  membershipId: string;
  userId: string;
  permissions: string[];
  roleSlugs: string[];
  departmentId: string | null;
  employeeId: string | null;
}

export interface AiRegisteredTool {
  name: string;
  description: string;
  classification: AiActionClassification;
  requiredPermissions: string[];
  requiredAddon?: string;
  inputSchema: Record<string, unknown>;
  confirmationRequired?: boolean;
  handler: (
    input: Record<string, unknown>,
    context: AiToolContext,
  ) => Promise<Record<string, unknown>>;
}

export interface AiRequestContext {
  tenantId: string;
  tenantName: string;
  membershipId: string;
  userId: string;
  userName: string;
  email: string;
  permissions: string[];
  roleSlugs: string[];
  departmentId: string | null;
  departmentName: string | null;
  employeeId: string | null;
  currentModule: string | null;
  currentRecordType: string | null;
  currentRecordId: string | null;
  currency: string;
  country: string;
}
