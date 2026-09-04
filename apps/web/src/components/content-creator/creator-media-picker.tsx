'use client';

import {
  useCreatorMediaAssets,
  useUploadTenantMediaFiles,
  type CreatorMediaAssetDto,
} from '@saas/hooks';
import { Button, Dialog, Input, cn } from '@saas/ui';
import { Check, ImagePlus, Loader2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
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

export function CreatorMediaPicker({
  selected,
  onChange,
  maxItems = 10,
  compact = false,
}: CreatorMediaPickerProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pendingIds, setPendingIds] = useState<string[]>(
    selected.map((item) => item.mediaAssetId),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadTenantMediaFiles();
  const { data, isLoading, refetch } = useCreatorMediaAssets(
    { page: 1, limit: 48, search: search || undefined, mimeCategory: 'visual' },
    dialogOpen,
  );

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
    const assets = data?.data ?? [];
    const externalItems = selected.filter((item) => item.isExternal);
    const next = pendingIds
      .map((id) => {
        const existing = selected.find((item) => item.mediaAssetId === id);
        if (existing) return existing;
        const asset = assets.find((item) => item.id === id);
        if (!asset) {
          return null;
        }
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

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const uploaded = await upload.mutateAsync({ files: Array.from(files) });
    await refetch();
    const newIds = uploaded.map((file) => file.id);
    setPendingIds((current) => {
      const merged = [...current];
      for (const id of newIds) {
        if (!merged.includes(id) && merged.length < maxItems) {
          merged.push(id);
        }
      }
      return merged;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((item) => (
            <div
              key={item.mediaAssetId}
              className="group relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
            >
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
                    alt={item.fileName ?? 'Media'}
                    className="h-full w-full object-cover"
                  />
                )
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <ImagePlus className="h-5 w-5" />
                </div>
              )}
              <button
                type="button"
                onClick={() => removeItem(item.mediaAssetId)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'default'}
        onClick={() => {
          setPendingIds(
            selected
              .filter((item) => !item.isExternal)
              .map((item) => item.mediaAssetId),
          );
          setDialogOpen(true);
        }}
      >
        <ImagePlus className="mr-2 h-4 w-4" />
        {selected.length > 0 ? 'Edit media' : 'Add media'}
      </Button>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Select media"
        description={`Choose up to ${maxItems} images or videos from your library.`}
        size="xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search files…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-[200px] flex-1"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(event) => handleUpload(event.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={upload.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {upload.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              Upload
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : (data?.data.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No media files yet. Upload images or videos to get started.
            </p>
          ) : (
            <div className="grid max-h-[360px] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
              {data?.data.map((asset) => {
                const isSelected = pendingIds.includes(asset.id);
                const isVideo = asset.mimeType?.startsWith('video/');
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleAsset(asset)}
                    className={cn(
                      'relative aspect-square overflow-hidden rounded-lg border-2 transition',
                      isSelected
                        ? 'border-brand-500 ring-2 ring-brand-500/30'
                        : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600',
                    )}
                  >
                    {isVideo ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-500 dark:bg-slate-800">
                        Video
                      </div>
                    ) : (
                      <img
                        src={resolveApiAssetUrl(asset.url)}
                        alt={asset.fileName}
                        className="h-full w-full object-cover"
                      />
                    )}
                    {isSelected && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-brand-500 p-0.5 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applySelection}>
              Attach {pendingIds.length} item
              {pendingIds.length === 1 ? '' : 's'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
