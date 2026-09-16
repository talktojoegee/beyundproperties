export type PlatformEnvFieldType =
  | 'text'
  | 'url'
  | 'email'
  | 'number'
  | 'boolean'
  | 'select';

export interface PlatformEnvFieldDefinition {
  key: string;
  label: string;
  description?: string;
  type?: PlatformEnvFieldType;
  secret?: boolean;
  readonly?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
}

export interface PlatformEnvSectionDefinition {
  id: string;
  label: string;
  description: string;
  fields: PlatformEnvFieldDefinition[];
}

export const PLATFORM_ENV_MASK = '••••••••';

export const PLATFORM_ENV_SECTIONS: PlatformEnvSectionDefinition[] = [
  {
    id: 'application',
    label: 'Application',
    description: 'Core runtime mode and API port.',
    fields: [
      {
        key: 'NODE_ENV',
        label: 'Node environment',
        type: 'select',
        options: [
          { value: 'development', label: 'Development' },
          { value: 'production', label: 'Production' },
          { value: 'test', label: 'Test' },
        ],
      },
      { key: 'PORT', label: 'API port', type: 'number', placeholder: '3002' },
    ],
  },
  {
    id: 'database',
    label: 'Database',
    description: 'Primary PostgreSQL connection.',
    fields: [
      {
        key: 'DATABASE_URL',
        label: 'Database URL',
        secret: true,
        placeholder: 'postgresql://user@localhost:5432/workspace_engine',
      },
    ],
  },
  {
    id: 'redis',
    label: 'Redis',
    description: 'Cache and queue broker.',
    fields: [
      {
        key: 'REDIS_URL',
        label: 'Redis URL',
        placeholder: 'redis://localhost:6379',
      },
    ],
  },
  {
    id: 'jwt',
    label: 'JWT & sessions',
    description: 'Access and refresh token signing secrets.',
    fields: [
      { key: 'JWT_ACCESS_SECRET', label: 'Access secret', secret: true },
      { key: 'JWT_REFRESH_SECRET', label: 'Refresh secret', secret: true },
      {
        key: 'JWT_ACCESS_EXPIRES_IN',
        label: 'Access expiry',
        placeholder: '15m',
      },
      {
        key: 'JWT_REFRESH_EXPIRES_IN',
        label: 'Refresh expiry',
        placeholder: '14d',
      },
      {
        key: 'JWT_REMEMBER_ME_EXPIRES_IN',
        label: 'Remember-me expiry',
        placeholder: '14d',
      },
    ],
  },
  {
    id: 'urls',
    label: 'App URLs',
    description: 'Public URLs used for OAuth redirects and links.',
    fields: [
      {
        key: 'APP_URL',
        label: 'Web app URL',
        type: 'url',
        placeholder: 'http://localhost:4300',
      },
      {
        key: 'API_URL',
        label: 'API URL',
        type: 'url',
        placeholder: 'http://localhost:3002',
      },
      { key: 'ROOT_DOMAIN', label: 'Root domain', placeholder: 'localhost' },
      {
        key: 'NEXT_PUBLIC_API_URL',
        label: 'Frontend API URL',
        type: 'url',
        placeholder: 'http://localhost:3002/api/v1',
      },
      {
        key: 'NEXT_PUBLIC_ROOT_DOMAIN',
        label: 'Frontend root domain',
        placeholder: 'localhost',
      },
    ],
  },
  {
    id: 'email',
    label: 'Email',
    description:
      'Transactional email. Production uses Resend. Local/dev typically uses Mailtrap.',
    fields: [
      {
        key: 'EMAIL_PROVIDER',
        label: 'Provider',
        placeholder: 'resend | mailtrap | log',
      },
      { key: 'RESEND_API_KEY', label: 'Resend API key', secret: true },
      {
        key: 'RESEND_FROM_EMAIL',
        label: 'Resend from email',
        type: 'email',
        placeholder: 'noreply@myworkspace.ng',
      },
      {
        key: 'RESEND_FROM_NAME',
        label: 'Resend from name',
        placeholder: 'MyWorkspace',
      },
      { key: 'MAILTRAP_API_TOKEN', label: 'Mailtrap API token', secret: true },
      { key: 'MAILTRAP_INBOX_ID', label: 'Mailtrap inbox ID' },
      {
        key: 'MAILTRAP_USE_SANDBOX',
        label: 'Use Mailtrap sandbox',
        type: 'boolean',
      },
      {
        key: 'MAILTRAP_FROM_EMAIL',
        label: 'Mailtrap from email',
        type: 'email',
      },
      { key: 'MAILTRAP_FROM_NAME', label: 'Mailtrap from name' },
      { key: 'SMTP_HOST', label: 'SMTP host', placeholder: 'localhost' },
      {
        key: 'SMTP_PORT',
        label: 'SMTP port',
        type: 'number',
        placeholder: '1025',
      },
      { key: 'SMTP_FROM', label: 'SMTP from address', type: 'email' },
    ],
  },
  {
    id: 'payments_stripe',
    label: 'Stripe',
    description: 'Alternate card payments provider.',
    fields: [
      { key: 'STRIPE_SECRET_KEY', label: 'Secret key', secret: true },
      { key: 'STRIPE_WEBHOOK_SECRET', label: 'Webhook secret', secret: true },
    ],
  },
  {
    id: 'payments_paystack',
    label: 'Paystack',
    description: 'Primary checkout and subscriptions for Nigeria.',
    fields: [
      { key: 'PAYSTACK_PUBLIC_KEY', label: 'Public key' },
      { key: 'PAYSTACK_SECRET_KEY', label: 'Secret key', secret: true },
      { key: 'PAYSTACK_WEBHOOK_SECRET', label: 'Webhook secret', secret: true },
      {
        key: 'BILLING_DEFAULT_PROVIDER',
        label: 'Default billing provider',
        type: 'select',
        options: [
          { value: 'paystack', label: 'Paystack' },
          { value: 'stripe', label: 'Stripe' },
        ],
      },
    ],
  },
  {
    id: 'oauth_signin',
    label: 'Sign-in OAuth',
    description: 'Google and Facebook login for workspace users.',
    fields: [
      { key: 'GOOGLE_CLIENT_ID', label: 'Google client ID' },
      {
        key: 'GOOGLE_CLIENT_SECRET',
        label: 'Google client secret',
        secret: true,
      },
      { key: 'FACEBOOK_APP_ID', label: 'Facebook app ID' },
      {
        key: 'FACEBOOK_APP_SECRET',
        label: 'Facebook app secret',
        secret: true,
      },
    ],
  },
  {
    id: 'ai',
    label: 'AI providers',
    description: 'LLM keys for AI Assistant and Content Creator.',
    fields: [
      { key: 'AI_ENABLED', label: 'AI enabled', type: 'boolean' },
      {
        key: 'AI_DEFAULT_PROVIDER',
        label: 'Default provider',
        type: 'select',
        options: [
          { value: 'openai', label: 'OpenAI' },
          { value: 'anthropic', label: 'Anthropic' },
          { value: 'google', label: 'Google' },
        ],
      },
      { key: 'OPENAI_API_KEY', label: 'OpenAI API key', secret: true },
      { key: 'ANTHROPIC_API_KEY', label: 'Anthropic API key', secret: true },
      { key: 'GOOGLE_AI_API_KEY', label: 'Google AI API key', secret: true },
    ],
  },
  {
    id: 'sms',
    label: 'Bulk SMS',
    description: 'KudiSMS gateway for bulk messaging addon.',
    fields: [
      {
        key: 'SMS_DEFAULT_GATEWAY',
        label: 'Default gateway',
        placeholder: 'kudisms',
      },
      { key: 'KUDI_SMS_API_KEY', label: 'KudiSMS API key', secret: true },
      { key: 'KUDI_BASE_URL', label: 'KudiSMS base URL', type: 'url' },
      { key: 'RETAIL_SMS_COST', label: 'Retail SMS cost', type: 'number' },
    ],
  },
  {
    id: 'content_creator',
    label: 'Content Creator',
    description:
      'Social OAuth credentials for Facebook, Instagram, LinkedIn, and other publishing platforms.',
    fields: [
      {
        key: 'CREATOR_TOKEN_ENCRYPTION_KEY',
        label: 'Token encryption key',
        secret: true,
        description:
          'Encrypts stored social tokens. Falls back to JWT access secret if empty.',
      },
      { key: 'CREATOR_FACEBOOK_APP_ID', label: 'Facebook app ID' },
      {
        key: 'CREATOR_FACEBOOK_APP_SECRET',
        label: 'Facebook app secret',
        secret: true,
      },
      {
        key: 'CREATOR_FACEBOOK_OAUTH_SCOPES',
        label: 'Facebook OAuth scopes',
        description:
          'Comma-separated. Default: pages_show_list. For comment sync add pages_read_user_content and pages_read_engagement (plus pages_manage_engagement to reply) after Meta App Review.',
      },
      { key: 'CREATOR_INSTAGRAM_APP_ID', label: 'Instagram app ID' },
      {
        key: 'CREATOR_INSTAGRAM_APP_SECRET',
        label: 'Instagram app secret',
        secret: true,
      },
      {
        key: 'CREATOR_INSTAGRAM_OAUTH_SCOPES',
        label: 'Instagram OAuth scopes',
        description:
          'Comma-separated. Default: instagram_business_basic,instagram_business_content_publish,pages_show_list,pages_read_engagement. Legacy instagram_basic and instagram_content_publish are invalid after Meta’s 2025 scope migration.',
      },
      { key: 'CREATOR_LINKEDIN_CLIENT_ID', label: 'LinkedIn client ID' },
      {
        key: 'CREATOR_LINKEDIN_CLIENT_SECRET',
        label: 'LinkedIn client secret',
        secret: true,
      },
      {
        key: 'CREATOR_LINKEDIN_API_VERSION',
        label: 'LinkedIn API version',
        description:
          'LinkedIn-Version header (YYYYMM, e.g. 202607). Not the Share on LinkedIn product label — use a currently active version from LinkedIn docs.',
      },
      { key: 'CREATOR_X_CLIENT_ID', label: 'X client ID' },
      {
        key: 'CREATOR_X_CLIENT_SECRET',
        label: 'X client secret',
        secret: true,
      },
      { key: 'CREATOR_TIKTOK_CLIENT_KEY', label: 'TikTok client key' },
      {
        key: 'CREATOR_TIKTOK_CLIENT_SECRET',
        label: 'TikTok client secret',
        secret: true,
      },
      { key: 'CREATOR_YOUTUBE_CLIENT_ID', label: 'YouTube client ID' },
      {
        key: 'CREATOR_YOUTUBE_CLIENT_SECRET',
        label: 'YouTube client secret',
        secret: true,
      },
      { key: 'CREATOR_THREADS_APP_ID', label: 'Threads app ID' },
      {
        key: 'CREATOR_THREADS_APP_SECRET',
        label: 'Threads app secret',
        secret: true,
      },
      { key: 'CREATOR_PINTEREST_APP_ID', label: 'Pinterest app ID' },
      {
        key: 'CREATOR_PINTEREST_APP_SECRET',
        label: 'Pinterest app secret',
        secret: true,
      },
      {
        key: 'CREATOR_BLUESKY_SERVICE_URL',
        label: 'Bluesky service URL',
        type: 'url',
      },
    ],
  },
];

export const PLATFORM_ENV_FIELD_MAP = new Map(
  PLATFORM_ENV_SECTIONS.flatMap((section) =>
    section.fields.map(
      (field) => [field.key, { ...field, section: section.id }] as const,
    ),
  ),
);

export const PLATFORM_ENV_ALL_KEYS = [
  ...PLATFORM_ENV_FIELD_MAP.keys(),
] as string[];
