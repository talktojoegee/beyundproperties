'use client';

import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { AiCreditWalletBadge } from '../../../../components/ai-credits/ai-credit-wallet';
import { useCreatorStudioJobs } from '@saas/hooks';
import {
  CREATOR_STUDIO_FEATURE_LABELS,
  type CreatorStudioFeature,
} from '@saas/constants';
import Link from 'next/link';
import {
  ArrowRight,
  Clock3,
  ImageIcon,
  Loader2,
  Music,
  Sparkles,
  Video,
} from 'lucide-react';
import { Badge, cn } from '@saas/ui';

const studios = [
  {
    title: 'Image Studio',
    description:
      'Text-to-image, image-to-image, and YouTube thumbnails — product shots, social visuals, and high-CTR covers.',
    href: '/dashboard/content-creator/studios/image',
    icon: ImageIcon,
    accent: 'from-brand-500/15 to-rose-500/10',
    iconBg:
      'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  },
  {
    title: 'Video Studio',
    description:
      'Text-to-video and image-to-video — short clips, motion graphics, and storyboards.',
    href: '/dashboard/content-creator/studios/video',
    icon: Video,
    accent: 'from-sky-500/15 to-cyan-500/10',
    iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  },
  {
    title: 'Audio Studio',
    description:
      'Text-to-music — soundtracks, jingles, and background audio for your content.',
    href: '/dashboard/content-creator/studios/audio',
    icon: Music,
    accent: 'from-emerald-500/15 to-teal-500/10',
    iconBg:
      'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
] as const;

const STATUS_TONE: Record<string, 'green' | 'red' | 'blue' | 'gray'> = {
  completed: 'green',
  failed: 'red',
  processing: 'blue',
  pending: 'blue',
  submitted: 'blue',
};

const DOMAIN_ICON_MAP: Record<string, typeof ImageIcon> = {
  Image: ImageIcon,
  Video: Video,
  Audio: Music,
};

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function StudiosOverviewPage() {
  const {
    data: recentJobs,
    isLoading: loadingJobs,
    isError: jobsError,
    refetch: refetchJobs,
  } = useCreatorStudioJobs({
    limit: 10,
  });
  const jobs = recentJobs?.items ?? [];

  return (
    <ContentCreatorAddonGate
      title="Studios"
      description="Generate images, videos, and audio with registry-approved AI models."
      hideHeader
    >
      <div className="space-y-8 pb-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-slate-900">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              AI Studios
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Create with AI
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-500">
              Pick a studio to generate assets with your registered models. Each
              studio keeps its own library of generations.
            </p>
          </div>
          <AiCreditWalletBadge />
        </header>

        <div className="grid gap-5 md:grid-cols-3">
          {studios.map((studio) => (
            <Link
              key={studio.href}
              href={studio.href}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:border-brand-300 hover:shadow-md dark:border-white/10 dark:bg-slate-950 dark:hover:border-brand-500/40"
            >
              <div
                className={cn(
                  'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60',
                  studio.accent,
                )}
              />
              <div className="relative space-y-4">
                <span
                  className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-2xl',
                    studio.iconBg,
                  )}
                >
                  <studio.icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {studio.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {studio.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 dark:text-brand-300">
                  Open studio
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Recent Generations ── */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <Clock3 className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Recent Generations
                </h2>
                <p className="text-xs text-slate-500">
                  Your last {jobs.length > 0 ? jobs.length : 10} generation jobs
                  across all studios
                </p>
              </div>
            </div>
          </div>

          {loadingJobs ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
              Loading generations…
            </div>
          ) : jobsError ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Couldn’t load recent generations
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Something went wrong fetching your jobs. Try again.
              </p>
              <button
                type="button"
                onClick={() => void refetchJobs()}
                className="mt-4 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300"
              >
                Retry
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
                <Sparkles className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No generations yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Open any studio above and run your first generation — it will
                appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-white/10">
                    <th className="whitespace-nowrap px-6 py-3 text-right">
                      #
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">Asset</th>
                    <th className="whitespace-nowrap px-4 py-3">Feature</th>
                    <th className="whitespace-nowrap px-4 py-3">Studio</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">
                      Credits
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">
                      When
                    </th>
                    <th className="whitespace-nowrap px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {jobs.map((job, index) => {
                    const DomainIcon = DOMAIN_ICON_MAP[job.domain] ?? Sparkles;
                    const hasOutput =
                      job.status === 'completed' &&
                      (job.outputPostId || job.output?.postId);
                    const previewUrl =
                      job.output?.url &&
                      job.output.mimeType?.startsWith('image/')
                        ? job.output.url
                        : null;

                    return (
                      <tr
                        key={job.id}
                        className="group transition hover:bg-slate-50/60 dark:hover:bg-white/[0.02]"
                      >
                        <td className="whitespace-nowrap px-6 py-3 text-right tabular-nums text-slate-400">
                          {index + 1}
                        </td>
                        {/* Thumbnail / icon */}
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-3">
                            {previewUrl ? (
                              <img
                                src={previewUrl}
                                alt=""
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-white/10"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-white/5">
                                <DomainIcon className="h-4 w-4" />
                              </span>
                            )}
                            <span className="max-w-[180px] truncate font-medium text-slate-900 dark:text-white">
                              {job.displayName}
                            </span>
                          </div>
                        </td>
                        {/* Feature */}
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-400">
                          {CREATOR_STUDIO_FEATURE_LABELS[
                            job.featureName as CreatorStudioFeature
                          ] ?? job.featureName}
                        </td>
                        {/* Domain */}
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <DomainIcon className="h-3.5 w-3.5" />
                            {job.domain}
                          </span>
                        </td>
                        {/* Credits */}
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {job.creditsCharged != null
                            ? job.creditsCharged
                            : job.creditsEstimate != null
                              ? `~${job.creditsEstimate}`
                              : '—'}
                        </td>
                        {/* Status */}
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge
                            tone={STATUS_TONE[job.status] ?? 'gray'}
                            className="capitalize"
                          >
                            {job.status}
                          </Badge>
                        </td>
                        {/* When */}
                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-slate-500">
                          {formatRelative(job.createdAt)}
                        </td>
                        {/* Action */}
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {hasOutput ? (
                            <Link
                              href={`/dashboard/content-creator/library/${
                                job.outputPostId ?? job.output?.postId ?? ''
                              }`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 opacity-0 transition group-hover:opacity-100 dark:text-brand-300"
                            >
                              View
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </ContentCreatorAddonGate>
  );
}
