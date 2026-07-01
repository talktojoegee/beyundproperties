'use client';

import { ImagePlus, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Label } from './label';
import { cn } from './utils';

export type ImageUploadPreview = 'square' | 'wide' | 'icon';

export interface ImageUploadFieldProps {
  label: string;
  description?: string;
  value?: string;
  previewUrl?: string;
  accept?: string;
  disabled?: boolean;
  loading?: boolean;
  preview?: ImageUploadPreview;
  onUpload: (file: File) => Promise<void>;
  onRemove?: () => void;
}

const previewClasses: Record<ImageUploadPreview, string> = {
  square: 'aspect-square max-w-[220px]',
  wide: 'aspect-[1200/630] max-w-[320px]',
  icon: 'h-16 w-16',
};

export function ImageUploadField({
  label,
  description,
  value,
  previewUrl,
  accept = 'image/*',
  disabled = false,
  loading = false,
  preview = 'square',
  onUpload,
  onRemove,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedPreview = previewUrl ?? value;
  const busy = disabled || loading;

  async function handleFiles(files: FileList | File[]) {
    const file = Array.from(files).find((entry) =>
      entry.type.startsWith('image/'),
    );
    if (!file) {
      setError('Please choose an image file.');
      return;
    }

    setError(null);
    try {
      await onUpload(file);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : 'Upload failed.',
      );
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {description && <p className="text-xs text-slate-500">{description}</p>}

      {resolvedPreview ? (
        <div className="space-y-3">
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl border border-white/50 bg-white/40 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-white/5',
              previewClasses[preview],
              preview === 'icon' && 'rounded-lg',
            )}
          >
            <img
              src={resolvedPreview}
              alt={label}
              className={cn(
                'h-full w-full object-cover',
                preview === 'icon' && 'object-contain p-2',
              )}
            />
            {!busy && onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white transition hover:bg-black/80"
                aria-label={`Remove ${label}`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" />
            Replace image
          </button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={busy ? -1 : 0}
          onKeyDown={(event) => {
            if (!busy && (event.key === 'Enter' || event.key === ' ')) {
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy) {
              setDragOver(true);
            }
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            if (!busy && event.dataTransfer.files.length) {
              void handleFiles(event.dataTransfer.files);
            }
          }}
          onClick={() => !busy && inputRef.current?.click()}
          className={cn(
            'flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-all duration-300',
            dragOver
              ? 'border-brand-400/60 bg-brand-500/10 shadow-inner'
              : 'border-white/60 bg-white/40 hover:border-brand-300/60 hover:bg-white/55 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/8',
            busy && 'cursor-not-allowed opacity-60',
          )}
        >
          {loading ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          ) : (
            <Upload className="mb-2 h-7 w-7 text-slate-400" />
          )}
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {loading ? 'Uploading...' : 'Drag & drop or click to upload'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PNG, JPG, WEBP{accept.includes('icon') ? ', ICO' : ''}
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={busy}
        onChange={(event) => {
          if (event.target.files?.length) {
            void handleFiles(event.target.files);
            event.target.value = '';
          }
        }}
      />

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
