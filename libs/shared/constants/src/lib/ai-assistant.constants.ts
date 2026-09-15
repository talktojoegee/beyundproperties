export const AI_ASSISTANT_PERMISSIONS = {
  READ: 'ai-assistant:read',
  CHAT: 'ai-assistant:chat',
  MANAGE: 'ai-assistant:manage',
  VIEW_AUDIT: 'ai-assistant:view_audit',
  MANAGE_KNOWLEDGE: 'ai-assistant:manage_knowledge',
} as const;

export const AI_ASSISTANT_PERMISSION_LABELS = [
  {
    slug: AI_ASSISTANT_PERMISSIONS.READ,
    name: 'View AI Assistant',
    description: 'Access the AI assistant interface and insights',
  },
  {
    slug: AI_ASSISTANT_PERMISSIONS.CHAT,
    name: 'Use AI Chat',
    description: 'Send messages and use AI tools within permission limits',
  },
  {
    slug: AI_ASSISTANT_PERMISSIONS.MANAGE,
    name: 'Manage AI Settings',
    description: 'Configure AI provider, limits, and tool policies',
  },
  {
    slug: AI_ASSISTANT_PERMISSIONS.VIEW_AUDIT,
    name: 'View AI Audit Log',
    description: 'Inspect AI activity and tool executions',
  },
  {
    slug: AI_ASSISTANT_PERMISSIONS.MANAGE_KNOWLEDGE,
    name: 'Manage Knowledge Base',
    description: 'Upload and manage organization knowledge documents',
  },
] as const;

export const AI_ACTION_CLASSIFICATIONS = {
  READ: 'read',
  PREPARE: 'prepare',
  WRITE: 'write',
  SENSITIVE: 'sensitive',
  DESTRUCTIVE: 'destructive',
} as const;

export type AiActionClassification =
  (typeof AI_ACTION_CLASSIFICATIONS)[keyof typeof AI_ACTION_CLASSIFICATIONS];

export const AI_DEFAULT_MODELS = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  google: 'gemini-3.6-flash',
} as const;

const RETIRED_GOOGLE_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-001',
  'models/gemini-2.0-flash',
  'gemini-2.5-flash',
  'models/gemini-2.5-flash',
]);

export function resolveAiModel(
  provider: keyof typeof AI_DEFAULT_MODELS,
  model?: string | null,
) {
  if (!model) {
    return AI_DEFAULT_MODELS[provider];
  }

  const normalized = model.startsWith('models/')
    ? model.slice('models/'.length)
    : model;

  if (provider === 'google' && RETIRED_GOOGLE_MODELS.has(normalized)) {
    return AI_DEFAULT_MODELS.google;
  }

  return normalized;
}

export const AI_SUGGESTED_PROMPTS: Record<string, string[]> = {
  workflow: [
    'Show my pending approvals',
    'Explain this workflow request',
    'Summarize approval performance this month',
  ],
  crm: [
    'Show overdue invoices above ₦1 million',
    'Which customers have unpaid invoices?',
    "Summarize this month's sales activity",
  ],
  hr: [
    'Show upcoming contract expirations',
    'Summarize leave activity this month',
    'List employees by department',
  ],
  accounting: [
    "Summarize this month's expenses",
    'Show recent journal entries',
    'Generate a financial summary',
  ],
  payroll: [
    "Summarize this month's payroll activity",
    'Look up an employee salary if I have permission',
  ],
  leave: [
    'Summarize leave activity this month',
    'Prepare a leave request draft',
  ],
  default: [
    'Give me my daily briefing',
    'What needs my attention today?',
    'Help me find a record',
  ],
};
