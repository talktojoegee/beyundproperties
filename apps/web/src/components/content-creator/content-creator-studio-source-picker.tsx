'use client';

import type { CreatorPostDto } from '@saas/hooks';
import { Button, Dialog, Input, cn } from '@saas/ui';
import {
  CheckCircle2,
  FolderOpen,
  ImageIcon,
  Loader2,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getPostPromptExcerpt } from './creator-asset-utils';

function getPostImagePreview(post: CreatorPostDto) {
  return post.variants
    .flatMap((variant) => variant.media)
    .find((media) => media.url && media.mimeType?.startsWith('image/'));
}

export interface StudioSourcePreview {
  url: string;
  label: string;
  origin: 'upload' | 'library';
}

interface ContentCreatorStudioSourcePickerProps {
  preview: StudioSourcePreview | null;
  libraryPosts: CreatorPostDto[];
  selectedPostId: string | null;
  uploadPending: boolean;
  uploadError: string | null;
  onUploadClick: () => void;
  onSelectLibraryPost: (postId: string) => void;
  onClear: () => void;
}

export function ContentCreatorStudioSourcePicker({
  preview,
  libraryPosts,
  selectedPostId,
  uploadPending,
  uploadError,
  onUploadClick,
  onSelectLibraryPost,
  onClear,
}: ContentCreatorStudioSourcePickerProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pendingPostId, setPendingPostId] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return libraryPosts;
    }
    return libraryPosts.filter((post) => {
      const excerpt = getPostPromptExcerpt(post, 200).toLowerCase();
      const title = (post.title ?? '').toLowerCase();
      return excerpt.includes(query) || title.includes(query);
    });
  }, [libraryPosts, search]);

  const openLibrary = () => {
    setPendingPostId(selectedPostId);
    setSearch('');
    setLibraryOpen(true);
  };

  const confirmLibrarySelection = () => {
    if (pendingPostId) {
      onSelectLibraryPost(pendingPostId);
    }
    setLibraryOpen(false);
  };

  if (preview) {
    return (
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950/5 dark:border-white/10">
          <div className="relative">
            <img
              src={preview.url}
              alt={preview.label}
              className="max-h-72 w-full object-contain"
            />
            <span
              className={cn(
                'absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider shadow-sm',
                preview.origin === 'upload'
                  ? 'bg-white/95 text-slate-700 dark:bg-slate-900/95 dark:text-slate-200'
                  : 'bg-brand-600 text-white',
              )}
            >
              {preview.origin === 'upload' ? 'Uploaded' : 'Studio'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-900">
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
              {preview.label}
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadPending}
                onClick={onUploadClick}
              >
                {uploadPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                )}
                Upload
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openLibrary}
              >
                <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
                Studio
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={onClear}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {uploadError ? (
          <p className="text-sm text-rose-600">{uploadError}</p>
        ) : null}

        <LibraryPickerDialog
          open={libraryOpen}
          onClose={() => setLibraryOpen(false)}
          posts={filteredPosts}
          allPostsCount={libraryPosts.length}
          search={search}
          onSearchChange={setSearch}
          pendingPostId={pendingPostId}
          onSelectPost={setPendingPostId}
          onConfirm={confirmLibrarySelection}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onUploadClick}
          disabled={uploadPending}
          className={cn(
            'group flex flex-col items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 text-left transition hover:border-brand-300 hover:bg-brand-50/40 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40',
            uploadPending && 'pointer-events-none opacity-70',
          )}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300">
            {uploadPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Upload className="h-5 w-5" />
            )}
          </span>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              Upload image
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              PNG, JPG, or WebP from your device
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={openLibrary}
          disabled={libraryPosts.length === 0}
          className={cn(
            'group flex flex-col items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 text-left transition hover:border-brand-300 hover:bg-brand-50/40 dark:border-white/10 dark:bg-white/5 dark:hover:border-brand-500/40',
            libraryPosts.length === 0 && 'cursor-not-allowed opacity-50',
          )}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300">
            <FolderOpen className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              Studio library
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {libraryPosts.length > 0
                ? `${libraryPosts.length} image${libraryPosts.length === 1 ? '' : 's'} available`
                : 'No studio images yet'}
            </p>
          </div>
        </button>
      </div>

      {uploadError ? (
        <p className="text-sm text-rose-600">{uploadError}</p>
      ) : null}

      <LibraryPickerDialog
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        posts={filteredPosts}
        allPostsCount={libraryPosts.length}
        search={search}
        onSearchChange={setSearch}
        pendingPostId={pendingPostId}
        onSelectPost={setPendingPostId}
        onConfirm={confirmLibrarySelection}
      />
    </div>
  );
}

function LibraryPickerDialog({
  open,
  onClose,
  posts,
  allPostsCount,
  search,
  onSearchChange,
  pendingPostId,
  onSelectPost,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  posts: CreatorPostDto[];
  allPostsCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  pendingPostId: string | null;
  onSelectPost: (postId: string) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Image studio library"
      description="Select a previously generated image to use as the source for this generation."
      size="2xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by prompt or title…"
            className="pl-9"
          />
        </div>

        {allPostsCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-16 text-center dark:border-white/10">
            <ImageIcon className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              No images in this studio yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Generate images in Image Studio or upload a file to use as a
              source.
            </p>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500 dark:border-white/10">
            No images match your search.
          </div>
        ) : (
          <div className="grid max-h-[min(56vh,480px)] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const preview = getPostImagePreview(post);
              const selected = pendingPostId === post.id;
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onSelectPost(post.id)}
                  className={cn(
                    'group overflow-hidden rounded-xl border text-left transition',
                    selected
                      ? 'border-brand-500 ring-2 ring-brand-500/25'
                      : 'border-slate-200/80 hover:border-brand-300 dark:border-white/10',
                  )}
                >
                  {preview?.url ? (
                    <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <img
                        src={preview.url}
                        alt=""
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                      {selected ? (
                        <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white shadow-md">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-slate-50 dark:bg-white/5">
                      <ImageIcon className="h-8 w-8 text-slate-300" />
                    </div>
                  )}
                  <p className="line-clamp-2 px-3 py-2.5 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                    {getPostPromptExcerpt(post, 80)}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={!pendingPostId}>
            Use selected image
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
