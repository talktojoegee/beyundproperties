'use client';

import {
  useCreatorMediaAssets,
  useUploadTenantMediaFiles,
  type CreatorMediaAssetDto,
} from '@saas/hooks';
import { Button, Dialog, Input, cn } from '@saas/ui';
import {
  Check,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveApiAssetUrl } from '../../lib/property-utils';

export type CreatorMediaSelection = {
  mediaAssetId: string;
  url?: string;
  mimeType?: string | null;
  fileName?: string;
  /** Studio / external URL media without a tenant media library record */
  isExternal?: boolean;
};

type CreatorMediaPickerProps = {
  selected: CreatorMediaSelection[];
  onChange: (next: CreatorMediaSelection[]) => void;
  maxItems?: number;
  compact?: boolean;
};

const SKELETON_TILES = 8;

export function CreatorMediaPicker({
  selected,
  onChange,
  maxItems = 10,
  compact = false,
}: CreatorMediaPickerProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [pendingIds, setPendingIds] = useState<string[]>(
    selected.map((item) => item.mediaAssetId),
  );
  const [inlineDragging, setInlineDragging] = useState(false);
  const [dialogDragging, setDialogDragging] = useState(false);

  const inlineInputRef = useRef<HTMLInputElement>(null);
  const dialogInputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadTenantMediaFiles();

  // Typing shouldn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, refetch } = useCreatorMediaAssets(
    { page: 1, limit: 48, search: search || undefined, mimeCategory: 'image' },
    dialogOpen,
  );

  // Searching swaps out the result page, so remember every asset we've seen —
  // otherwise applying a selection would drop items filtered out by the query.
  const assetCache = useRef(new Map<string, CreatorMediaAssetDto>());
  useEffect(() => {
    for (const asset of data?.data ?? []) {
      assetCache.current.set(asset.id, asset);
    }
  }, [data]);

  const assets = data?.data ?? [];
  const remainingSlots = Math.max(0, maxItems - selected.length);

  const openDialog = () => {
    setPendingIds(
      selected
        .filter((item) => !item.isExternal)
        .map((item) => item.mediaAssetId),
    );
    setDialogOpen(true);
  };

  const toggleAsset = (asset: CreatorMediaAssetDto) => {
    setPendingIds((current) => {
      if (current.includes(asset.id)) {
        return current.filter((id) => id !== asset.id);
      }
      if (current.length >= maxItems) {
        return current;
      }
      return [...current, asset.id];
    });
  };

  const applySelection = () => {
    const externalItems = selected.filter((item) => item.isExternal);
    const next = pendingIds
      .map((id) => {
        const existing = selected.find((item) => item.mediaAssetId === id);
        if (existing) return existing;
        const asset = assetCache.current.get(id);
        if (!asset) return null;
        return {
          mediaAssetId: asset.id,
          url: asset.url,
          mimeType: asset.mimeType,
          fileName: asset.fileName,
        };
      })
      .filter(Boolean) as CreatorMediaSelection[];
    onChange([...externalItems, ...next]);
    setDialogOpen(false);
  };

  const removeItem = (mediaAssetId: string) => {
    onChange(selected.filter((item) => item.mediaAssetId !== mediaAssetId));
  };

  /** Dropping onto the composer uploads and attaches in one step. */
  const uploadAndAttach = async (files: FileList | File[] | null) => {
    const images = imageFilesFrom(files).slice(0, remainingSlots);
    if (!images.length) return;
    const uploaded = await upload.mutateAsync({ files: images });
    onChange([
      ...selected,
      ...uploaded.map((file) => ({
        mediaAssetId: file.id,
        url: file.url ?? undefined,
        mimeType: file.mimeType,
        fileName: file.fileName,
      })),
    ]);
  };

  /** Uploading from inside the dialog stages the files as pending selections. */
  const uploadIntoDialog = async (files: FileList | File[] | null) => {
    const images = imageFilesFrom(files);
    if (!images.length) return;
    const uploaded = await upload.mutateAsync({ files: images });
    await refetch();
    setPendingIds((current) => {
      const merged = [...current];
      for (const file of uploaded) {
        if (!merged.includes(file.id) && merged.length < maxItems) {
          merged.push(file.id);
        }
      }
      return merged;
    });
    if (dialogInputRef.current) {
      dialogInputRef.current.value = '';
    }
  };

  const hasSelection = selected.length > 0;

  return (
    <div className="space-y-3">
      <input
        ref={inlineInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          void uploadAndAttach(event.target.files);
          event.target.value = '';
        }}
      />

      {hasSelection ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setInlineDragging(true);
          }}
          onDragLeave={() => setInlineDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setInlineDragging(false);
            void uploadAndAttach(event.dataTransfer.files);
          }}
          className={cn(
            'rounded-xl border border-dashed p-2 transition',
            inlineDragging
              ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10'
              : 'border-transparent',
          )}
        >
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {selected.map((item, index) => (
              <SelectedTile
                key={item.mediaAssetId}
                item={item}
                isCover={index === 0}
                onRemove={() => removeItem(item.mediaAssetId)}
              />
            ))}

            {selected.length < maxItems && (
              <button
                type="button"
                onClick={openDialog}
                className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 transition hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-brand-500 dark:hover:bg-brand-500/10"
              >
                <Plus className="h-5 w-5" />
                <span className="text-xs font-medium">Add</span>
              </button>
            )}
          </div>

          <p className="mt-2 px-1 text-xs text-slate-500 dark:text-slate-400">
            {selected.length} of {maxItems} selected
            {selected.length > 1 ? ' · first image is the cover' : ''}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={openDialog}
          onDragOver={(event) => {
            event.preventDefault();
            setInlineDragging(true);
          }}
          onDragLeave={() => setInlineDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setInlineDragging(false);
            void uploadAndAttach(event.dataTransfer.files);
          }}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition',
            compact ? 'py-6' : 'py-9',
            inlineDragging
              ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
              : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-brand-500 dark:hover:bg-slate-800/50',
          )}
        >
          <span className="rounded-full bg-slate-100 p-2.5 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {upload.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
          </span>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {inlineDragging
              ? 'Drop to upload'
              : upload.isPending
                ? 'Uploading…'
                : 'Add images'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Drag &amp; drop, or click to browse your library · up to {maxItems}
          </span>
        </button>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Select images"
        description={`Choose up to ${maxItems} images from your library, or upload new ones.`}
        size="2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search images…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="pl-9 pr-9"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchInput('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <input
              ref={dialogInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => void uploadIntoDialog(event.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={upload.isPending}
              onClick={() => dialogInputRef.current?.click()}
            >
              {upload.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              Upload
            </Button>
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDialogDragging(true);
            }}
            onDragLeave={() => setDialogDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDialogDragging(false);
              void uploadIntoDialog(event.dataTransfer.files);
            }}
            className={cn(
              'relative min-h-[240px] rounded-xl border-2 border-dashed p-3 transition',
              dialogDragging
                ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-500/10'
                : 'border-slate-200 dark:border-slate-800',
            )}
          >
            {dialogDragging && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/80 text-sm font-medium text-brand-600 dark:bg-slate-900/80 dark:text-brand-300">
                Drop images to upload
              </div>
            )}

            {isLoading ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {Array.from({ length: SKELETON_TILES }).map((_, index) => (
                  <div
                    key={index}
                    className="aspect-square animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : assets.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                <span className="rounded-full bg-slate-100 p-3 text-slate-400 dark:bg-slate-800">
                  <ImagePlus className="h-6 w-6" />
                </span>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {search ? 'No images match your search' : 'No images yet'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {search
                    ? 'Try a different name, or upload a new image.'
                    : 'Drag & drop images here, or use Upload to add your first one.'}
                </p>
              </div>
            ) : (
              <div className="grid max-h-[380px] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
                {assets.map((asset) => (
                  <AssetTile
                    key={asset.id}
                    asset={asset}
                    order={pendingIds.indexOf(asset.id)}
                    disabled={
                      pendingIds.length >= maxItems &&
                      !pendingIds.includes(asset.id)
                    }
                    onToggle={() => toggleAsset(asset)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {pendingIds.length}
              </span>{' '}
              of {maxItems} selected
            </p>
            <div className="flex items-center gap-2">
              {pendingIds.length > 0 && (
                <Button variant="ghost" onClick={() => setPendingIds([])}>
                  Clear
                </Button>
              )}
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={applySelection}
                disabled={pendingIds.length === 0 && selected.length === 0}
              >
                {pendingIds.length === 0
                  ? 'Done'
                  : `Attach ${pendingIds.length} image${
                      pendingIds.length === 1 ? '' : 's'
                    }`}
              </Button>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function SelectedTile({
  item,
  isCover,
  onRemove,
}: {
  item: CreatorMediaSelection;
  isCover: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
      {item.url ? (
        item.mimeType?.startsWith('video/') ? (
          <video
            src={resolveApiAssetUrl(item.url)}
            className="h-full w-full object-cover"
            muted
          />
        ) : (
          <img
            src={resolveApiAssetUrl(item.url)}
            alt={item.fileName ?? 'Selected media'}
            className="h-full w-full object-cover"
          />
        )
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-400">
          <ImagePlus className="h-5 w-5" />
        </div>
      )}

      {isCover && (
        <span className="absolute left-1.5 top-1.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
          Cover
        </span>
      )}

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${item.fileName ?? 'image'}`}
        className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/70 p-1 text-white opacity-0 transition hover:bg-slate-900 focus-visible:opacity-100 group-hover:opacity-100"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

function AssetTile({
  asset,
  order,
  disabled,
  onToggle,
}: {
  asset: CreatorMediaAssetDto;
  order: number;
  disabled: boolean;
  onToggle: () => void;
}) {
  const isSelected = order >= 0;
  const src = useMemo(() => resolveApiAssetUrl(asset.url), [asset.url]);

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={isSelected}
      className={cn(
        'group relative aspect-square overflow-hidden rounded-xl border-2 transition',
        isSelected
          ? 'border-brand-500 ring-2 ring-brand-500/25'
          : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600',
        disabled && 'cursor-not-allowed opacity-40',
      )}
    >
      <img
        src={src}
        alt={asset.fileName}
        className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
      />

      <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-5 text-left text-[10px] text-white opacity-0 transition group-hover:opacity-100">
        {asset.fileName}
      </span>

      <span
        className={cn(
          'absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold transition',
          isSelected
            ? 'bg-brand-500 text-white'
            : 'border border-white/70 bg-black/20 text-transparent group-hover:bg-black/40',
        )}
      >
        {isSelected ? order + 1 : <Check className="h-3 w-3" />}
      </span>
    </button>
  );
}

function imageFilesFrom(files: FileList | File[] | null): File[] {
  if (!files) return [];
  return Array.from(files).filter((file) => file.type.startsWith('image/'));
}
