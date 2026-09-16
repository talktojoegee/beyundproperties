'use client';

import type { CreatorPostDto } from '@saas/hooks';
import { Badge, Button, Dialog, cn } from '@saas/ui';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Download,
  Expand,
  Layers,
  Mic2,
  Music,
  Pencil,
  Send,
  Sparkles,
  UserRound,
  Video,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  assetKindFromMime,
  buildMusicVideoUrl,
  buildSaveAsPersonaUrl,
  buildStudioReuseUrl,
  defaultAssetFileName,
  downloadCreatorAsset,
  getPostFullPrompt,
  getPostPrimaryAsset,
  parseStudioMetadata,
} from './creator-asset-utils';

function statusTone(
  status: string,
): 'gray' | 'green' | 'blue' | 'red' | 'amber' {
  switch (status) {
    case 'published':
      return 'green';
    case 'scheduled':
      return 'blue';
    case 'failed':
      return 'red';
    case 'pending_review':
      return 'amber';
    default:
      return 'gray';
  }
}

const CONTENT_LABELS: Record<string, { accent: string; label: string }> = {
  image: {
    accent: 'text-violet-600 dark:text-violet-300',
    label: 'Image asset',
  },
  video: {
    accent: 'text-sky-600 dark:text-sky-300',
    label: 'Video asset',
  },
  audio: {
    accent: 'text-emerald-600 dark:text-emerald-300',
    label: 'Audio asset',
  },
  post: {
    accent: 'text-brand-600 dark:text-brand-300',
    label: 'Social post',
  },
};

interface ContentCreatorLibraryDetailHeroProps {
  post: CreatorPostDto;
  onDuplicate: () => void;
  duplicatePending?: boolean;
}

export function ContentCreatorLibraryDetailHero({
  post,
  onDuplicate,
  duplicatePending,
}: ContentCreatorLibraryDetailHeroProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLyrics, setCopiedLyrics] = useState(false);

  const primaryAsset = getPostPrimaryAsset(post);
  const fullPrompt = getPostFullPrompt(post);
  const studioMeta = parseStudioMetadata(post.metadata);
  const lyrics = studioMeta?.lyrics?.trim() ?? '';
  const canSaveAsPersona =
    post.contentType === 'audio' &&
    Boolean(studioMeta?.externalTaskId || studioMeta?.generationJobId);
  const contentLabel = CONTENT_LABELS[post.contentType] ?? CONTENT_LABELS.post;
  const kind = primaryAsset ? assetKindFromMime(primaryAsset.mimeType) : null;
  const reuseUrl = buildStudioReuseUrl(post.contentType, post.id);
  const saveAsPersonaUrl = canSaveAsPersona
    ? buildSaveAsPersonaUrl(post.id)
    : null;
  const musicVideoUrl = canSaveAsPersona ? buildMusicVideoUrl(post.id) : null;

  const studioBackHref =
    studioMeta?.domain === 'Image'
      ? '/dashboard/content-creator/studios/image'
      : studioMeta?.domain === 'Video'
        ? '/dashboard/content-creator/studios/video'
        : studioMeta?.domain === 'Audio'
          ? '/dashboard/content-creator/studios/audio'
          : post.contentType === 'image'
            ? '/dashboard/content-creator/studios/image'
            : post.contentType === 'video'
              ? '/dashboard/content-creator/studios/video'
              : post.contentType === 'audio'
                ? '/dashboard/content-creator/studios/audio'
                : null;

  const backHref = studioMeta
    ? (studioBackHref ?? '/dashboard/content-creator/studios')
    : '/dashboard/content-creator/library';
  const backLabel = studioMeta
    ? `${studioMeta.domain ?? contentLabel.label} Studio`
    : 'Content library';

  const handleDownload = () => {
    if (!primaryAsset && !post.id) return;
    void downloadCreatorAsset({
      url: primaryAsset?.url,
      fileName: defaultAssetFileName(kind ?? 'other', post.title),
      mediaAssetId: primaryAsset?.mediaAssetId,
      postId: post.id,
    }).catch(() => {
      // Swallow — button stays enabled; avoid opening a new tab on failure.
    });
  };

  const handleCopyPrompt = async () => {
    if (!fullPrompt) return;
    await navigator.clipboard.writeText(fullPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLyrics = async () => {
    if (!lyrics) return;
    await navigator.clipboard.writeText(lyrics);
    setCopiedLyrics(true);
    window.setTimeout(() => setCopiedLyrics(false), 2000);
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-950">
      <div className="p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(post.status)} className="capitalize">
              {post.status.replace(/_/g, ' ')}
            </Badge>
            <span
              className={cn(
                'rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider dark:border-white/10 dark:bg-white/5',
                contentLabel.accent,
              )}
            >
              {contentLabel.label}
            </span>
            {studioMeta?.featureName ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <Sparkles className="h-3 w-3" />
                Studio
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(post.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </p>

            {primaryAsset ? (
              <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 shadow-lg dark:border-white/10 dark:bg-slate-900">
                {kind === 'image' ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="block w-full cursor-zoom-in"
                  >
                    <img
                      src={primaryAsset.url}
                      alt="Creative asset"
                      className="max-h-[min(68vh,620px)] w-full object-contain"
                    />
                  </button>
                ) : kind === 'video' ? (
                  <video
                    src={primaryAsset.url}
                    controls
                    className="max-h-[min(68vh,620px)] w-full bg-black"
                  />
                ) : kind === 'audio' ? (
                  <div className="flex min-h-[220px] items-center justify-center bg-slate-900 p-8">
                    <audio src={primaryAsset.url} controls className="w-full" />
                  </div>
                ) : null}

                <div className="absolute inset-x-0 bottom-0 flex translate-y-2 flex-wrap gap-2 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-4 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                  {kind === 'image' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                      onClick={() => setLightboxOpen(true)}
                    >
                      <Expand className="mr-2 h-4 w-4" />
                      Full screen
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                    onClick={handleDownload}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 dark:border-slate-700 dark:bg-slate-900/30">
                <p className="text-sm text-slate-500">No media attached</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
              <ActionTile
                href={`/dashboard/content-creator/create?id=${post.id}`}
                icon={<Send className="h-5 w-5" />}
                label="Post"
                description="Publish to social"
                primary
              />
              {saveAsPersonaUrl ? (
                <ActionTile
                  href={saveAsPersonaUrl}
                  icon={<UserRound className="h-5 w-5" />}
                  label="Save persona"
                  description="Reuse this voice"
                />
              ) : reuseUrl ? (
                <ActionTile
                  href={reuseUrl}
                  icon={<Wand2 className="h-5 w-5" />}
                  label="Remix"
                  description="Continue creating"
                />
              ) : (
                <ActionTile
                  href={`/dashboard/content-creator/create?id=${post.id}`}
                  icon={<Pencil className="h-5 w-5" />}
                  label="Edit"
                  description="Open composer"
                />
              )}
              <ActionTile
                onClick={handleDownload}
                icon={<Download className="h-5 w-5" />}
                label="Download"
                description="Save locally"
                disabled={!primaryAsset}
              />
              <ActionTile
                onClick={onDuplicate}
                icon={<Copy className="h-5 w-5" />}
                label="Duplicate"
                description="Clone asset"
                disabled={duplicatePending}
              />
            </div>

            {lyrics ? (
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mic2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Lyrics
                    </h2>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={() => void handleCopyLyrics()}
                  >
                    {copiedLyrics ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {lyrics}
                </pre>
              </div>
            ) : post.contentType === 'audio' && studioMeta ? (
              <div className="rounded-2xl border border-dashed border-slate-200/80 bg-slate-50 p-5 dark:border-white/10 dark:bg-slate-900/50">
                <div className="mb-1 flex items-center gap-2">
                  <Music className="h-4 w-4 text-slate-400" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    Lyrics
                  </h2>
                </div>
                <p className="text-sm text-slate-500">
                  No lyrics were saved with this track. Use Custom lyrics next
                  time, or Generate lyrics before creating the song.
                </p>
              </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-5 dark:border-white/10 dark:bg-slate-900/50">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-500" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    Generation prompt
                  </h2>
                </div>
                {fullPrompt ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={() => void handleCopyPrompt()}
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                ) : null}
              </div>
              {fullPrompt ? (
                <p className="max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {fullPrompt}
                </p>
              ) : (
                <p className="text-sm text-slate-500">No prompt recorded.</p>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <MetaChip label="Variants" value={String(post.variants.length)} />
              <MetaChip label="Targets" value={String(post.targets.length)} />
              {studioMeta?.featureName ? (
                <MetaChip label="Feature" value={studioMeta.featureName} />
              ) : null}
              {studioMeta?.domain ? (
                <MetaChip label="Domain" value={studioMeta.domain} />
              ) : null}
            </div>

            <div className="mt-auto flex flex-wrap gap-2">
              {saveAsPersonaUrl ? (
                <Button asChild size="sm">
                  <Link href={saveAsPersonaUrl}>
                    <UserRound className="mr-2 h-4 w-4" />
                    Save as persona
                  </Link>
                </Button>
              ) : null}
              {musicVideoUrl ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={musicVideoUrl}>
                    <Video className="mr-2 h-4 w-4" />
                    Create music video
                  </Link>
                </Button>
              ) : null}
              <Button asChild variant="outline" size="sm">
                <Link href={`/dashboard/content-creator/create?id=${post.id}`}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Open in composer
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/dashboard/content-creator/create/repurpose?postId=${post.id}`}
                >
                  Repurpose
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title="Creative preview"
        size="2xl"
      >
        {primaryAsset?.url ? (
          <div className="space-y-4">
            <img
              src={primaryAsset.url}
              alt="Creative asset"
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              {reuseUrl ? (
                <Button asChild>
                  <Link href={reuseUrl}>
                    <Wand2 className="mr-2 h-4 w-4" />
                    Remix in studio
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Dialog>
    </section>
  );
}

function ActionTile({
  href,
  onClick,
  icon,
  label,
  description,
  primary,
  disabled,
}: {
  href?: string;
  onClick?: () => void;
  icon: React.ReactNode;
  label: string;
  description: string;
  primary?: boolean;
  disabled?: boolean;
}) {
  const className = cn(
    'flex flex-col gap-2 rounded-2xl border p-4 text-left transition',
    primary
      ? 'border-transparent bg-brand-600 text-white shadow-lg shadow-brand-500/20 hover:bg-brand-700'
      : 'border-slate-200/80 bg-white hover:border-brand-300 hover:bg-white dark:border-white/10 dark:bg-slate-900 dark:hover:border-brand-500/40',
    disabled && 'pointer-events-none opacity-50',
  );

  const content = (
    <>
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-xl',
          primary
            ? 'bg-white/15'
            : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
        )}
      >
        {icon}
      </span>
      <div>
        <p
          className={cn(
            'font-semibold',
            primary ? 'text-white' : 'text-slate-900 dark:text-white',
          )}
        >
          {label}
        </p>
        <p
          className={cn(
            'text-xs',
            primary ? 'text-white/80' : 'text-slate-500',
          )}
        >
          {description}
        </p>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {content}
    </button>
  );
}

function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-slate-900/50">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 truncate text-sm font-semibold capitalize text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}
