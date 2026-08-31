export const CREATOR_SOCIAL_PLATFORMS = [
  'facebook',
  'instagram',
  'linkedin',
  'x',
  'tiktok',
  'youtube',
  'threads',
  'pinterest',
  'bluesky',
] as const;

export type CreatorSocialPlatform = (typeof CREATOR_SOCIAL_PLATFORMS)[number];

export const CREATOR_PLATFORM_LABELS: Record<CreatorSocialPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  threads: 'Threads',
  pinterest: 'Pinterest',
  bluesky: 'Bluesky',
};

export const CREATOR_FEATURE_FLAGS = {
  CONTENT_CREATOR_SUITE: 'CONTENT_CREATOR_SUITE',
  AI_CREATOR_AGENT: 'AI_CREATOR_AGENT',
  SOCIAL_PUBLISHING: 'SOCIAL_PUBLISHING',
  SOCIAL_ANALYTICS: 'SOCIAL_ANALYTICS',
  CONTENT_AUTOMATIONS: 'CONTENT_AUTOMATIONS',
  DM_AUTOMATIONS: 'DM_AUTOMATIONS',
  MEDIA_STUDIO: 'MEDIA_STUDIO',
  AI_VIDEO: 'AI_VIDEO',
  AI_IMAGE: 'AI_IMAGE',
  MCP_AGENT: 'MCP_AGENT',
  ADVANCED_ANALYTICS: 'ADVANCED_ANALYTICS',
  REQUIRE_APPROVAL: 'REQUIRE_APPROVAL',
} as const;

export type CreatorFeatureFlag =
  (typeof CREATOR_FEATURE_FLAGS)[keyof typeof CREATOR_FEATURE_FLAGS];

export const CREATOR_AI_PERMISSION_LEVELS = [
  'read_only',
  'draft',
  'schedule',
  'publish',
  'engagement',
  'full_automation',
] as const;

/** Default for new Content Creator workspaces — must allow AI Writer / ideas. */
export const CREATOR_DEFAULT_AI_PERMISSION_LEVEL: CreatorAiPermissionLevel =
  'draft';

export const CREATOR_AI_PERMISSION_LABELS: Record<
  CreatorAiPermissionLevel,
  string
> = {
  read_only: 'Read only — intelligence & analytics, no AI writing',
  draft: 'Draft — generate and save content (recommended)',
  schedule: 'Schedule — draft plus scheduling posts',
  publish: 'Publish — schedule plus publish to social accounts',
  engagement: 'Engagement — publish plus inbox replies',
  full_automation: 'Full automation — agent acts with minimal confirmation',
};

export type CreatorAiPermissionLevel =
  (typeof CREATOR_AI_PERMISSION_LEVELS)[number];

export interface CreatorPlatformCapabilities {
  publishing: boolean;
  video: boolean;
  images: boolean;
  carousel: boolean;
  comments: boolean;
  dms: boolean;
  analytics: boolean;
  scheduling: boolean;
}

export const CREATOR_PLATFORM_CAPABILITIES: Record<
  CreatorSocialPlatform,
  CreatorPlatformCapabilities
> = {
  facebook: {
    publishing: true,
    video: true,
    images: true,
    carousel: true,
    comments: true,
    dms: true,
    analytics: true,
    scheduling: true,
  },
  instagram: {
    publishing: true,
    video: true,
    images: true,
    carousel: true,
    comments: true,
    dms: true,
    analytics: true,
    scheduling: true,
  },
  linkedin: {
    publishing: true,
    video: true,
    images: true,
    carousel: true,
    comments: true,
    dms: false,
    analytics: true,
    scheduling: true,
  },
  x: {
    publishing: true,
    video: true,
    images: true,
    carousel: false,
    comments: true,
    dms: true,
    analytics: true,
    scheduling: true,
  },
  tiktok: {
    publishing: true,
    video: true,
    images: false,
    carousel: false,
    comments: true,
    dms: false,
    analytics: true,
    scheduling: false,
  },
  youtube: {
    publishing: true,
    video: true,
    images: true,
    carousel: false,
    comments: true,
    dms: false,
    analytics: true,
    scheduling: true,
  },
  threads: {
    publishing: true,
    video: true,
    images: true,
    carousel: false,
    comments: true,
    dms: false,
    analytics: true,
    scheduling: false,
  },
  pinterest: {
    publishing: true,
    video: true,
    images: true,
    carousel: false,
    comments: false,
    dms: false,
    analytics: true,
    scheduling: true,
  },
  bluesky: {
    publishing: true,
    video: false,
    images: true,
    carousel: false,
    comments: true,
    dms: false,
    analytics: false,
    scheduling: false,
  },
};

export interface ContentCreatorNavItem {
  id: string;
  label: string;
  href: string;
  children?: ContentCreatorNavItem[];
}

export const CONTENT_CREATOR_NAV: ContentCreatorNavItem[] = [
  { id: 'creator-dashboard', label: 'Dashboard', href: '/content-creator' },
  {
    id: 'creator-create',
    label: 'Create',
    href: '/content-creator/create',
    children: [
      {
        id: 'creator-create-content',
        label: 'Create Content',
        href: '/content-creator/create',
      },
      {
        id: 'creator-ai-writer',
        label: 'AI Writer',
        href: '/content-creator/create/ai-writer',
      },
      {
        id: 'creator-repurpose',
        label: 'Repurpose Content',
        href: '/content-creator/create/repurpose',
      },
      {
        id: 'creator-from-source',
        label: 'Generate From Source',
        href: '/content-creator/create/from-source',
      },
      {
        id: 'creator-ideas',
        label: 'Content Ideas',
        href: '/content-creator/create/ideas',
      },
    ],
  },
  {
    id: 'creator-content',
    label: 'Content',
    href: '/content-creator/library',
    children: [
      {
        id: 'creator-library',
        label: 'Content Library',
        href: '/content-creator/library',
      },
      {
        id: 'creator-media-studio',
        label: 'Media Studio',
        href: '/content-creator/media-studio',
      },
      {
        id: 'creator-brand-kit',
        label: 'Brand Kit',
        href: '/content-creator/brand-kit',
      },
      {
        id: 'creator-campaigns',
        label: 'Campaigns',
        href: '/content-creator/campaigns',
      },
    ],
  },
  {
    id: 'creator-publishing',
    label: 'Publishing',
    href: '/content-creator/publish',
    children: [
      {
        id: 'creator-social',
        label: 'Social Accounts',
        href: '/content-creator/social-accounts',
        children: [
          {
            id: 'creator-social-connected',
            label: 'Connected Accounts',
            href: '/content-creator/social-accounts',
          },
          {
            id: 'creator-social-connect',
            label: 'Add Account',
            href: '/content-creator/social-accounts/connect',
          },
          {
            id: 'creator-social-groups',
            label: 'Account Groups',
            href: '/content-creator/social-accounts/groups',
          },
          {
            id: 'creator-social-health',
            label: 'Account Health',
            href: '/content-creator/social-accounts/health',
          },
        ],
      },
      {
        id: 'creator-publish',
        label: 'Publish',
        href: '/content-creator/publish',
      },
      {
        id: 'creator-calendar',
        label: 'Content Calendar',
        href: '/content-creator/calendar',
      },
    ],
  },
  {
    id: 'creator-engagement',
    label: 'Engagement',
    href: '/content-creator/engagement',
    children: [
      {
        id: 'creator-engagement-inbox',
        label: 'Inbox',
        href: '/content-creator/engagement',
      },
      {
        id: 'creator-automations',
        label: 'Automations',
        href: '/content-creator/automations',
      },
    ],
  },
  {
    id: 'creator-ai-insights',
    label: 'AI & Insights',
    href: '/content-creator/ai-agent',
    children: [
      {
        id: 'creator-ai-agent',
        label: 'AI Creator Agent',
        href: '/content-creator/ai-agent',
      },
      {
        id: 'creator-intelligence',
        label: 'Content Intelligence',
        href: '/content-creator/intelligence',
      },
      {
        id: 'creator-analytics',
        label: 'Analytics',
        href: '/content-creator/analytics',
      },
    ],
  },
  {
    id: 'creator-workspace',
    label: 'Workspace',
    href: '/content-creator/settings',
    children: [
      {
        id: 'creator-approvals',
        label: 'Approvals',
        href: '/content-creator/approvals',
      },
      {
        id: 'creator-integrations',
        label: 'Integrations',
        href: '/content-creator/integrations',
      },
      {
        id: 'creator-settings',
        label: 'Settings',
        href: '/content-creator/settings',
      },
    ],
  },
];

export function flattenContentCreatorNav(
  items: ContentCreatorNavItem[] = CONTENT_CREATOR_NAV,
): ContentCreatorNavItem[] {
  return items.flatMap((item) =>
    item.children?.length
      ? [{ id: item.id, label: item.label, href: item.href }, ...item.children]
      : [item],
  );
}
