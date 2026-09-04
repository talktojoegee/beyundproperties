import {
  CREATOR_PLATFORM_CAPABILITIES,
  CREATOR_PLATFORM_LABELS,
  CREATOR_SOCIAL_PLATFORMS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { ContentCreatorSocialProviderDto } from '@saas/hooks';
import { cn } from '@saas/ui';

export const SOCIAL_PLATFORM_ACCENTS: Record<
  CreatorSocialPlatform,
  { ring: string; bg: string; text: string }
> = {
  facebook: {
    ring: 'ring-blue-200 dark:ring-blue-900/50',
    bg: 'bg-blue-600',
    text: 'text-white',
  },
  instagram: {
    ring: 'ring-pink-200 dark:ring-pink-900/50',
    bg: 'bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]',
    text: 'text-white',
  },
  linkedin: {
    ring: 'ring-sky-200 dark:ring-sky-900/50',
    bg: 'bg-[#0A66C2]',
    text: 'text-white',
  },
  x: {
    ring: 'ring-slate-300 dark:ring-slate-700',
    bg: 'bg-slate-900 dark:bg-slate-100',
    text: 'text-white dark:text-slate-900',
  },
  tiktok: {
    ring: 'ring-slate-300 dark:ring-slate-700',
    bg: 'bg-slate-950',
    text: 'text-white',
  },
  youtube: {
    ring: 'ring-red-200 dark:ring-red-900/50',
    bg: 'bg-red-600',
    text: 'text-white',
  },
  threads: {
    ring: 'ring-slate-300 dark:ring-slate-700',
    bg: 'bg-slate-900',
    text: 'text-white',
  },
  pinterest: {
    ring: 'ring-red-200 dark:ring-red-900/50',
    bg: 'bg-[#E60023]',
    text: 'text-white',
  },
  bluesky: {
    ring: 'ring-sky-200 dark:ring-sky-900/50',
    bg: 'bg-[#0085FF]',
    text: 'text-white',
  },
};

export const SOCIAL_PLATFORM_DESCRIPTIONS: Record<
  CreatorSocialPlatform,
  string
> = {
  facebook: 'Publish to your Facebook Page and manage comments.',
  instagram: 'Share posts and reels to your Instagram Business profile.',
  linkedin: 'Post updates to your personal or company LinkedIn profile.',
  x: 'Publish tweets and threads to your X account.',
  tiktok: 'Upload and schedule short-form video content.',
  youtube: 'Publish videos and community posts to your channel.',
  threads: 'Share text and media to your Threads profile.',
  pinterest: 'Pin images and ideas to your boards.',
  bluesky: 'Post to the decentralized Bluesky network.',
};

export function buildFallbackSocialProviders(): ContentCreatorSocialProviderDto[] {
  return CREATOR_SOCIAL_PLATFORMS.map((platform) => ({
    platform,
    label: CREATOR_PLATFORM_LABELS[platform],
    configured: false,
    missingEnvVars: [],
    capabilities: CREATOR_PLATFORM_CAPABILITIES[platform] as Record<
      string,
      boolean
    >,
  }));
}

export function mergeSocialProviders(
  apiProviders?: ContentCreatorSocialProviderDto[],
): ContentCreatorSocialProviderDto[] {
  const byPlatform = new Map(
    buildFallbackSocialProviders().map((item) => [item.platform, item]),
  );

  for (const provider of apiProviders ?? []) {
    byPlatform.set(provider.platform, {
      ...byPlatform.get(provider.platform),
      ...provider,
      capabilities: {
        ...(byPlatform.get(provider.platform)?.capabilities ?? {}),
        ...provider.capabilities,
      },
    });
  }

  return CREATOR_SOCIAL_PLATFORMS.map((platform) => byPlatform.get(platform)!);
}

export function isCreatorPlatform(
  value: string,
): value is CreatorSocialPlatform {
  return value in CREATOR_PLATFORM_LABELS;
}

export function formatSocialAccountStatus(status: string): string {
  switch (status) {
    case 'connected':
      return 'Connected';
    case 'expired':
      return 'Needs reconnect';
    case 'error':
      return 'Connection issue';
    case 'disconnected':
      return 'Disconnected';
    default:
      return status.replace(/_/g, ' ');
  }
}

export function socialAccountStatusTone(
  status: string,
): 'green' | 'red' | 'gray' | 'amber' {
  switch (status) {
    case 'connected':
      return 'green';
    case 'expired':
    case 'error':
      return 'red';
    case 'disconnected':
      return 'gray';
    default:
      return 'amber';
  }
}

export function getPlatformLabel(platform: CreatorSocialPlatform): string {
  return CREATOR_PLATFORM_LABELS[platform];
}

export function formatSocialDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    date,
  );
}

export function formatSocialDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatSocialRelativeTime(
  value: string | null | undefined,
): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = date.getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

  const diffMinutes = Math.round(diffMs / (60 * 1000));
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, 'minute');
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, 'hour');
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return rtf.format(diffDays, 'day');
  }

  return formatSocialDate(value);
}

export function getCapabilityLabels(platform: CreatorSocialPlatform): string[] {
  const caps = CREATOR_PLATFORM_CAPABILITIES[platform];
  const labels: string[] = [];
  if (caps.publishing) labels.push('Publishing');
  if (caps.scheduling) labels.push('Scheduling');
  if (caps.images) labels.push('Images');
  if (caps.video) labels.push('Video');
  if (caps.comments) labels.push('Comments');
  if (caps.analytics) labels.push('Analytics');
  return labels;
}

export function SocialPlatformIcon({
  platform,
  className,
}: {
  platform: CreatorSocialPlatform;
  className?: string;
}) {
  const accent = SOCIAL_PLATFORM_ACCENTS[platform];
  const label = CREATOR_PLATFORM_LABELS[platform];

  return (
    <div
      className={cn(
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold shadow-sm ring-2',
        accent.bg,
        accent.text,
        accent.ring,
        className,
      )}
      aria-hidden
    >
      {label.slice(0, 2).toUpperCase()}
    </div>
  );
}
