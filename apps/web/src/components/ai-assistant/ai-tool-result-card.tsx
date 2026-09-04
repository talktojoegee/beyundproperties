'use client';

import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { cn } from '@saas/ui';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Palette,
  Share2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  isCreatorPlatform,
  SOCIAL_PLATFORM_ACCENTS,
} from '../content-creator/social-platform-ui';

const TOOL_META: Record<
  string,
  { label: string; subtitle: string; icon: typeof Palette }
> = {
  creator_get_brand_kit: {
    label: 'Brand kit',
    subtitle: 'Voice, colors & content rules',
    icon: Palette,
  },
  creator_list_social_accounts: {
    label: 'Connected accounts',
    subtitle: 'Profiles available for publishing',
    icon: Share2,
  },
  creator_list_posts: {
    label: 'Content library',
    subtitle: 'Posts in your workspace',
    icon: FileText,
  },
  creator_get_post: {
    label: 'Post details',
    subtitle: 'Variants and publish targets',
    icon: FileText,
  },
  creator_get_calendar: {
    label: 'Content calendar',
    subtitle: 'Scheduled and published items',
    icon: CalendarDays,
  },
  creator_generate_content: {
    label: 'Generated content',
    subtitle: 'AI-written platform variants',
    icon: Wand2,
  },
  creator_create_draft_post: {
    label: 'Draft created',
    subtitle: 'Saved to your content library',
    icon: FileText,
  },
  creator_update_post: {
    label: 'Post updated',
    subtitle: 'Changes saved',
    icon: FileText,
  },
  creator_schedule_post: {
    label: 'Post scheduled',
    subtitle: 'Queued for publishing',
    icon: CalendarDays,
  },
  creator_publish_post: {
    label: 'Post published',
    subtitle: 'Sent to connected accounts',
    icon: CheckCircle2,
  },
};

function toolMeta(toolName: string) {
  return (
    TOOL_META[toolName] ?? {
      label: toolName.replace(/^creator_/, '').replace(/_/g, ' '),
      subtitle: 'Tool result',
      icon: Sparkles,
    }
  );
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function statusTone(status: string) {
  switch (status) {
    case 'connected':
    case 'published':
      return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'failed':
    case 'error':
    case 'expired':
      return 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300';
    case 'scheduled':
    case 'publishing':
      return 'text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-300';
    default:
      return 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300';
  }
}

function BrandKitBody({ data }: { data: Record<string, unknown> }) {
  const colors = asRecord(data.colors);

  return (
    <div className="space-y-3">
      {asString(data.name) ? (
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          {asString(data.name)}
        </p>
      ) : null}
      {asString(data.voice) ? (
        <div className="rounded-xl bg-white/70 p-3 dark:bg-slate-950/40">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Brand voice
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {asString(data.voice)}
          </p>
        </div>
      ) : null}
      {colors && Object.keys(colors).length > 0 ? (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Colors
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(colors).map(([key, value]) => {
              const hex = asString(value);
              if (!hex) return null;
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <span
                    className="h-5 w-5 rounded-md border border-black/10 shadow-inner"
                    style={{ backgroundColor: hex }}
                  />
                  <div>
                    <p className="text-[10px] font-medium capitalize text-slate-500">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <p className="font-mono text-xs text-slate-800 dark:text-slate-100">
                      {hex}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
      {asArray(data.contentRules).length > 0 ? (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Content rules
          </p>
          <ul className="space-y-1.5">
            {asArray(data.contentRules)
              .filter((rule): rule is string => typeof rule === 'string')
              .map((rule) => (
                <li
                  key={rule}
                  className="flex gap-2 text-sm text-slate-700 dark:text-slate-200"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>{rule}</span>
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function SocialAccountsBody({ data }: { data: Record<string, unknown> }) {
  const accounts = asArray(data.accounts) as Array<Record<string, unknown>>;

  if (accounts.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No social accounts connected yet.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {accounts.map((account) => {
        const platform = asString(account.platform) ?? 'unknown';
        const displayName =
          asString(account.displayName) ??
          asString(account.username) ??
          'Account';
        const status = asString(account.status) ?? 'unknown';
        const platformKey = isCreatorPlatform(platform) ? platform : null;
        const accent = platformKey
          ? SOCIAL_PLATFORM_ACCENTS[platformKey]
          : null;
        const label = platformKey
          ? CREATOR_PLATFORM_LABELS[platformKey as CreatorSocialPlatform]
          : capitalize(platform);

        return (
          <div
            key={String(account.id ?? `${platform}-${displayName}`)}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950/40"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold text-white shadow-sm',
                  accent?.bg ?? 'bg-slate-500',
                )}
              >
                {label.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize',
                statusTone(status),
              )}
            >
              {status}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PostsListBody({ data }: { data: Record<string, unknown> }) {
  const items = asArray(data.items) as Array<Record<string, unknown>>;

  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No posts found.</p>;
  }

  return (
    <div className="space-y-2">
      {items.slice(0, 6).map((item) => (
        <div
          key={String(item.id)}
          className="rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/40"
        >
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {asString(item.title) ?? 'Untitled'}
          </p>
          <p className="mt-0.5 text-xs capitalize text-slate-500">
            {asString(item.status) ?? 'draft'}
          </p>
        </div>
      ))}
    </div>
  );
}

function GenericBody({ data }: { data: Record<string, unknown> }) {
  if (data.error) {
    return (
      <p className="text-sm text-rose-600 dark:text-rose-300">
        {String(data.error)}
      </p>
    );
  }

  const title = asString(data.title);
  const status = asString(data.status);

  return (
    <div className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
      {title ? (
        <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
      ) : null}
      {status ? (
        <p className="capitalize text-slate-500">Status: {status}</p>
      ) : null}
      {!title && !status ? (
        <p className="text-slate-500">Action completed successfully.</p>
      ) : null}
    </div>
  );
}

function ToolResultBody({
  toolName,
  data,
}: {
  toolName: string;
  data: Record<string, unknown>;
}) {
  switch (toolName) {
    case 'creator_get_brand_kit':
      return <BrandKitBody data={data} />;
    case 'creator_list_social_accounts':
      return <SocialAccountsBody data={data} />;
    case 'creator_list_posts':
    case 'creator_get_calendar':
      return <PostsListBody data={data} />;
    default:
      return <GenericBody data={data} />;
  }
}

export function AiToolResultCard({
  toolName,
  data,
}: {
  toolName: string;
  data: Record<string, unknown>;
}) {
  const meta = toolMeta(toolName);
  const Icon = meta.icon;
  const count =
    toolName === 'creator_list_social_accounts'
      ? asArray(data.accounts).length
      : toolName === 'creator_list_posts' || toolName === 'creator_get_calendar'
        ? asArray(data.items).length
        : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-100/80 bg-gradient-to-br from-brand-50/70 via-white to-slate-50 shadow-sm dark:border-brand-900/40 dark:from-brand-950/25 dark:via-slate-900 dark:to-slate-950/40">
      <div className="flex items-center gap-3 border-b border-brand-100/70 bg-brand-50/50 px-4 py-3 dark:border-brand-900/30 dark:bg-brand-950/20">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/20">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {meta.label}
            {count !== null ? (
              <span className="ml-2 text-xs font-medium text-brand-600 dark:text-brand-300">
                {count}
              </span>
            ) : null}
          </p>
          <p className="text-xs text-slate-500">{meta.subtitle}</p>
        </div>
      </div>
      <div className="p-4">
        <ToolResultBody toolName={toolName} data={data} />
      </div>
    </div>
  );
}
