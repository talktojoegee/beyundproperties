'use client';

import {
  useCreatorPosts,
  useDeleteCreatorPost,
  useDuplicateCreatorPost,
  type CreatorPostDto,
} from '@saas/hooks';
import { Pagination, cn } from '@saas/ui';
import {
  Copy,
  Download,
  ImageIcon,
  Loader2,
  Music,
  Pause,
  Play,
  Send,
  Trash2,
  UserRound,
  Video,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  assetKindFromMime,
  buildStudioReuseUrl,
  defaultAssetFileName,
  downloadCreatorAsset,
  getPostPrimaryAsset,
  getPostPromptExcerpt,
  parseStudioMetadata,
  truncateText,
} from './creator-asset-utils';

type StudioDomain = 'Image' | 'Video' | 'Audio';

const PAGE_SIZE = 12;
const GALLERY_AUDIO_PLAY_EVENT = 'creator-studio-gallery-audio-play';

const DOMAIN_CONFIG: Record<
  StudioDomain,
  {
    contentType: 'image' | 'video' | 'audio';
    plural: string;
    icon: typeof ImageIcon;
    emptyHint: string;
  }
> = {
  Image: {
    contentType: 'image',
    plural: 'images',
    icon: ImageIcon,
    emptyHint: 'Switch to Generate to create your first image.',
  },
  Video: {
    contentType: 'video',
    plural: 'videos',
    icon: Video,
    emptyHint: 'Switch to Generate to create your first video.',
  },
  Audio: {
    contentType: 'audio',
    plural: 'tracks',
    icon: Music,
    emptyHint: 'Switch to Generate to create your first track.',
  },
};

interface ContentCreatorStudioLibraryProps {
  domain: StudioDomain;
  className?: string;
  /** Bump when a generation completes so the list refreshes immediately. */
  refreshKey?: string | number | null;
  /** Compact sidebar presentation for split studio layout. */
  compact?: boolean;
}

export function ContentCreatorStudioLibrary({
  domain,
  className,
  refreshKey,
  compact = false,
}: ContentCreatorStudioLibraryProps) {
  const config = DOMAIN_CONFIG[domain];
  const DomainIcon = config.icon;
  const [page, setPage] = useState(1);
  const remove = useDeleteCreatorPost();
  const duplicate = useDuplicateCreatorPost();

  useEffect(() => {
    setPage(1);
  }, [refreshKey, domain]);

  const { data, isLoading, isFetching, refetch } = useCreatorPosts({
    page,
    limit: PAGE_SIZE,
    contentType: config.contentType,
    origin: 'studio',
  });

  useEffect(() => {
    if (refreshKey == null) return;
    void refetch();
  }, [refreshKey, refetch]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <section
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-slate-950',
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
            <DomainIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {domain} library
            </h2>
            {total > 0 ? (
              <p className="text-[11px] tabular-nums text-slate-500">
                {total}{' '}
                {total === 1 ? config.plural.slice(0, -1) : config.plural}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
            Loading…
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-16 text-center dark:border-white/10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
              <DomainIcon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              No {config.plural} yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {config.emptyHint}
            </p>
          </div>
        ) : (
          <div
            className={cn(
              'grid gap-4',
              compact
                ? 'grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
              isFetching && 'opacity-70 transition-opacity',
            )}
          >
            {items.map((post) => (
              <StudioGalleryCard
                key={post.id}
                post={post}
                domain={domain}
                deleting={remove.isPending}
                duplicating={duplicate.isPending}
                onDelete={() => remove.mutate(post.id)}
                onDuplicate={() => duplicate.mutate(post.id)}
              />
            ))}
          </div>
        )}
      </div>

      {total > 0 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          className="shrink-0"
        />
      ) : null}
    </section>
  );
}

function getGalleryCardCopy(post: CreatorPostDto): {
  title: string;
  excerpt: string | null;
} {
  const studio = parseStudioMetadata(post.metadata);
  const title =
    studio?.trackTitle?.trim() ||
    post.title?.trim() ||
    domainFallbackTitle(studio?.featureName) ||
    'Untitled';

  const prompt = studio?.generationPrompt?.trim() || null;
  if (!prompt) {
    const fallback = getPostPromptExcerpt(post, 96);
    if (
      !fallback ||
      fallback === 'Untitled' ||
      fallback.toLowerCase() === title.toLowerCase()
    ) {
      return { title, excerpt: null };
    }
    return { title, excerpt: fallback };
  }

  if (prompt.toLowerCase() === title.toLowerCase()) {
    return { title, excerpt: null };
  }

  // Prefer a short prompt snippet — never dump full lyrics/prompt.
  return { title, excerpt: truncateText(prompt, 96) };
}

function domainFallbackTitle(featureName?: string): string | null {
  switch (featureName) {
    case 'textToMusic':
      return 'Studio track';
    case 'generateMusicCover':
      return 'Music cover';
    case 'createMusicVideo':
      return 'Music video';
    case 'generatePersona':
      return 'Music persona';
    case 'youtubeThumbnail':
      return 'YouTube thumbnail';
    default:
      return null;
  }
}

function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function StudioGalleryCard({
  post,
  domain,
  deleting,
  duplicating,
  onDelete,
  onDuplicate,
}: {
  post: CreatorPostDto;
  domain: StudioDomain;
  deleting: boolean;
  duplicating: boolean;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const asset = getPostPrimaryAsset(post);
  const detailHref = `/dashboard/content-creator/library/${post.id}`;
  const reuseUrl = buildStudioReuseUrl(post.contentType, post.id);
  const dateLabel = new Date(post.createdAt).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const { title, excerpt } = getGalleryCardCopy(post);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const canPlayAudio = Boolean(
    domain === 'Audio' && asset?.kind === 'audio' && asset.url,
  );

  const handleDownload = () => {
    if (!asset && !post.id) return;
    void downloadCreatorAsset({
      url: asset?.url,
      fileName: defaultAssetFileName(
        asset ? assetKindFromMime(asset.mimeType) : 'other',
        post.title,
      ),
      mediaAssetId: asset?.mediaAssetId,
      postId: post.id,
    }).catch(() => {
      // Keep gallery UX quiet — never navigate to a raw S3 URL.
    });
  };

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-sm transition hover:border-brand-300 hover:shadow-md dark:border-white/10 dark:bg-slate-900 dark:hover:border-brand-500/40">
      <div className="relative aspect-square overflow-hidden">
        <Link
          href={detailHref}
          className="absolute inset-0 block"
          aria-label={`Open ${title}`}
        >
          {asset ? (
            asset.kind === 'image' ? (
              <img
                src={asset.url}
                alt=""
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            ) : asset.kind === 'video' ? (
              <video
                src={asset.url}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-emerald-950/40 dark:to-slate-900">
                <Music className="h-10 w-10 text-emerald-500 transition duration-300 group-hover:scale-95 group-hover:opacity-40" />
              </div>
            )
          ) : (
            <div className="flex h-full items-center justify-center text-slate-300">
              {domain === 'Audio' ? (
                <Music className="h-10 w-10" />
              ) : domain === 'Video' ? (
                <Video className="h-10 w-10" />
              ) : (
                <ImageIcon className="h-10 w-10" />
              )}
            </div>
          )}
        </Link>

        {/* Date — kept, subtle */}
        <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          {dateLabel}
        </span>

        {/* Hover preview: short title/extract + mini player */}
        <div
          className={cn(
            'pointer-events-none absolute inset-0 z-10 flex flex-col justify-end',
            'bg-gradient-to-t from-black/85 via-black/45 to-black/10',
            'opacity-0 transition duration-200 ease-out',
            'group-hover:opacity-100 group-focus-within:opacity-100',
            audioPlaying && 'opacity-100',
          )}
        >
          <div className="pointer-events-auto space-y-2.5 p-3 pb-[3.25rem]">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-snug text-white">
                {title}
              </p>
              {excerpt ? (
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/75">
                  {excerpt}
                </p>
              ) : null}
            </div>

            {canPlayAudio && asset?.url ? (
              <GalleryMiniAudioPlayer
                src={asset.url}
                label={title}
                onPlayingChange={setAudioPlaying}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Gallery action icons — match detail hero actions */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-1.5 p-2.5">
        <GalleryIconButton
          href={`/dashboard/content-creator/publish?postId=${post.id}`}
          label="Post"
          primary
        >
          <Send className="h-3.5 w-3.5" />
        </GalleryIconButton>

        {reuseUrl ? (
          <GalleryIconButton
            href={reuseUrl}
            label={domain === 'Audio' ? 'Persona' : 'Remix'}
          >
            {domain === 'Audio' ? (
              <UserRound className="h-3.5 w-3.5" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
          </GalleryIconButton>
        ) : null}

        <GalleryIconButton
          label="Download"
          disabled={!asset}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
        </GalleryIconButton>

        <GalleryIconButton
          label="Duplicate"
          disabled={duplicating}
          onClick={onDuplicate}
        >
          <Copy className="h-3.5 w-3.5" />
        </GalleryIconButton>

        <GalleryIconButton
          label="Delete"
          disabled={deleting}
          onClick={onDelete}
          danger
        >
          <Trash2 className="h-3.5 w-3.5" />
        </GalleryIconButton>
      </div>
    </article>
  );
}

function GalleryMiniAudioPlayer({
  src,
  label,
  onPlayingChange,
}: {
  src: string;
  label: string;
  onPlayingChange?: (playing: boolean) => void;
}) {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const updatePlaying = (next: boolean) => {
    setPlaying(next);
    onPlayingChange?.(next);
  };

  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string }>).detail;
      if (!detail || detail.id === playerId) return;
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      setPlaying(false);
      onPlayingChange?.(false);
    };
    window.addEventListener(GALLERY_AUDIO_PLAY_EVENT, onOtherPlay);
    return () => {
      window.removeEventListener(GALLERY_AUDIO_PLAY_EVENT, onOtherPlay);
    };
  }, [playerId, onPlayingChange]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      onPlayingChange?.(false);
    };
  }, [onPlayingChange]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      updatePlaying(false);
      return;
    }

    window.dispatchEvent(
      new CustomEvent(GALLERY_AUDIO_PLAY_EVENT, {
        detail: { id: playerId },
      }),
    );

    try {
      await audio.play();
      updatePlaying(true);
    } catch {
      updatePlaying(false);
    }
  };

  return (
    <div
      className="rounded-xl border border-white/15 bg-black/35 p-2 shadow-lg backdrop-blur-md"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration || 0);
        }}
        onTimeUpdate={(event) => {
          setCurrentTime(event.currentTarget.currentTime || 0);
        }}
        onEnded={() => {
          updatePlaying(false);
          setCurrentTime(0);
        }}
        onPause={() => updatePlaying(false)}
        onPlay={() => updatePlaying(true)}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void togglePlayback()}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm transition hover:bg-emerald-50"
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        >
          {playing ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current pl-0.5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            aria-label={`Seek ${label}`}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/25 accent-emerald-400 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
            style={{
              background: `linear-gradient(to right, rgb(52 211 153) ${progress * 100}%, rgba(255,255,255,0.25) ${progress * 100}%)`,
            }}
            onChange={(event) => {
              const next = Number(event.target.value);
              const audio = audioRef.current;
              if (audio) {
                audio.currentTime = next;
              }
              setCurrentTime(next);
            }}
          />
          <div className="mt-1 flex justify-between text-[10px] tabular-nums text-white/65">
            <span>{formatPlayerTime(currentTime)}</span>
            <span>{formatPlayerTime(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GalleryIconButton({
  href,
  label,
  children,
  onClick,
  disabled,
  primary,
  danger,
}: {
  href?: string;
  label: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const className = cn(
    'inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition',
    primary
      ? 'border-brand-500/40 bg-brand-600 text-white hover:bg-brand-500'
      : danger
        ? 'border-white/20 bg-white/90 text-rose-600 hover:bg-rose-50 dark:bg-slate-950/80'
        : 'border-white/25 bg-white/90 text-slate-700 hover:bg-white dark:bg-slate-950/80 dark:text-slate-200',
    disabled && 'pointer-events-none opacity-40',
  );

  if (href) {
    return (
      <Link href={href} className={className} title={label} aria-label={label}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}
