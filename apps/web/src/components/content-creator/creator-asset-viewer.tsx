'use client';

import { Badge, Button, Dialog, cn } from '@saas/ui';
import {
  Download,
  Expand,
  ImageIcon,
  Music,
  Pencil,
  Send,
  Video,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  assetKindFromMime,
  buildStudioReuseUrl,
  defaultAssetFileName,
  downloadCreatorAsset,
  type CreatorAssetKind,
} from './creator-asset-utils';

export interface CreatorAssetViewerProps {
  url: string;
  mimeType?: string | null;
  fileName?: string | null;
  title?: string | null;
  postId?: string | null;
  mediaAssetId?: string | null;
  contentType?: string;
  compact?: boolean;
  className?: string;
  metadata?: Array<{ label: string; value: string }>;
}

function AssetMedia({
  url,
  kind,
  fileName,
  compact,
  className,
  onClick,
}: {
  url: string;
  kind: CreatorAssetKind;
  mimeType?: string | null;
  fileName?: string | null;
  compact?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const interactive = Boolean(onClick);

  if (kind === 'image') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'group relative block w-full overflow-hidden rounded-xl bg-slate-100/80 dark:bg-slate-900/40',
          interactive &&
            'cursor-zoom-in transition hover:ring-2 hover:ring-brand-500/20',
          className,
        )}
      >
        <img
          src={url}
          alt={fileName ?? 'Creative asset'}
          className={cn(
            'w-full object-contain',
            compact ? 'max-h-16' : 'max-h-80',
          )}
        />
        {interactive ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100">
            <Expand className="h-8 w-8 text-white drop-shadow" />
          </span>
        ) : null}
      </button>
    );
  }

  if (kind === 'video') {
    return (
      <video
        src={url}
        controls
        className={cn('w-full rounded-xl bg-black', className)}
        onClick={onClick}
      />
    );
  }

  if (kind === 'audio') {
    return (
      <audio
        src={url}
        controls
        className={cn('w-full', className)}
        onClick={onClick}
      />
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-sm text-primary underline"
    >
      Open asset
    </a>
  );
}

export function CreatorAssetViewer({
  url,
  mimeType,
  fileName,
  title,
  postId,
  mediaAssetId,
  contentType,
  compact = false,
  className,
  metadata = [],
}: CreatorAssetViewerProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const kind = assetKindFromMime(mimeType);
  const downloadName = defaultAssetFileName(kind, fileName ?? title);
  const reuseUrl =
    postId && contentType ? buildStudioReuseUrl(contentType, postId) : null;

  const handleDownload = () => {
    void downloadCreatorAsset({
      url,
      fileName: downloadName,
      mediaAssetId,
      postId,
    }).catch(() => {
      // Never open raw S3 URLs in a new tab.
    });
  };

  return (
    <div className={cn('space-y-3', className)}>
      <AssetMedia
        url={url}
        kind={kind}
        mimeType={mimeType}
        fileName={fileName ?? title}
        compact={compact}
        className={className}
        onClick={kind === 'image' ? () => setLightboxOpen(true) : undefined}
      />

      {!compact ? (
        <div className="flex flex-wrap gap-2">
          {kind === 'image' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLightboxOpen(true)}
            >
              <Expand className="mr-2 h-4 w-4" />
              View full size
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleDownload}
          >
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          {reuseUrl ? (
            <Button asChild size="sm" variant="outline">
              <Link href={reuseUrl}>
                <Wand2 className="mr-2 h-4 w-4" />
                {contentType === 'image'
                  ? 'Reuse in Image Studio'
                  : 'Reuse in Video Studio'}
              </Link>
            </Button>
          ) : null}
          {postId ? (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href={`/dashboard/content-creator/create?id=${postId}`}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit post
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link
                  href={`/dashboard/content-creator/publish?postId=${postId}`}
                >
                  <Send className="mr-2 h-4 w-4" />
                  Post
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      {metadata.length > 0 && !compact ? (
        <dl className="grid gap-3 rounded-xl bg-slate-50/80 p-4 text-xs sm:grid-cols-2 dark:bg-white/5">
          {metadata.map((item) => (
            <div key={item.label}>
              <dt className="font-medium text-slate-400">{item.label}</dt>
              <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={title ?? fileName ?? 'Asset preview'}
        size="2xl"
      >
        <div className="space-y-4">
          <img
            src={url}
            alt={fileName ?? title ?? 'Asset'}
            className="max-h-[70vh] w-full rounded-xl object-contain"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            {reuseUrl ? (
              <Button asChild variant="outline">
                <Link href={reuseUrl} onClick={() => setLightboxOpen(false)}>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Reuse in studio
                </Link>
              </Button>
            ) : null}
            {postId ? (
              <Button asChild>
                <Link
                  href={`/dashboard/content-creator/publish?postId=${postId}`}
                >
                  <Send className="mr-2 h-4 w-4" />
                  Post
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export function CreatorAssetThumbnail({
  asset,
  alt,
  className,
}: {
  asset: { url: string; kind: CreatorAssetKind };
  alt: string;
  className?: string;
}) {
  if (asset.kind === 'image') {
    return (
      <img
        src={asset.url}
        alt={alt}
        className={cn(
          'h-12 w-12 shrink-0 rounded-lg border border-border/70 object-cover',
          className,
        )}
      />
    );
  }

  const Icon =
    asset.kind === 'video' ? Video : asset.kind === 'audio' ? Music : ImageIcon;

  return (
    <div
      className={cn(
        'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground',
        className,
      )}
    >
      <Icon className="h-5 w-5" />
    </div>
  );
}

export function CreatorContentTypeBadge({
  contentType,
}: {
  contentType: string;
}) {
  const tone =
    contentType === 'image'
      ? 'brand'
      : contentType === 'video'
        ? 'violet'
        : contentType === 'audio'
          ? 'blue'
          : 'gray';

  return (
    <Badge tone={tone} className="capitalize">
      {contentType}
    </Badge>
  );
}
