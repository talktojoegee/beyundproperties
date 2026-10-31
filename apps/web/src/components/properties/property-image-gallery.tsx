'use client';

import { MAX_PROPERTY_IMAGES } from '../../lib/property-constants';
import { Label } from '@saas/ui';
import { ImagePlus, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import { PropertyImageWatermark } from './property-image-watermark';

export interface PropertyImageGalleryProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

export function PropertyImageGallery({
  files,
  onChange,
  disabled = false,
}: PropertyImageGalleryProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const previews = files.map((file) => ({
    file,
    url: URL.createObjectURL(file),
  }));

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const next = [...files];
      for (const file of Array.from(incoming)) {
        if (!file.type.startsWith('image/')) {
          continue;
        }
        if (next.length >= MAX_PROPERTY_IMAGES) {
          break;
        }
        next.push(file);
      }
      onChange(next);
    },
    [files, onChange],
  );

  const removeAt = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (!disabled && event.dataTransfer.files.length) {
            addFiles(event.dataTransfer.files);
          }
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
          dragOver
            ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20'
            : 'border-slate-200 bg-slate-50/50 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-800/30'
        } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        <Upload className="mb-3 h-8 w-8 text-slate-400" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Drag & drop images here or click to browse
        </p>
        <p className="mt-1 text-xs text-slate-500">
          (max {MAX_PROPERTY_IMAGES} images, 5MB each)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          disabled={disabled}
          onChange={(event) => {
            if (event.target.files?.length) {
              addFiles(event.target.files);
              event.target.value = '';
            }
          }}
        />
      </div>

      <p className="text-sm text-slate-500">
        {files.length} / {MAX_PROPERTY_IMAGES} selected
      </p>

      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {previews.map((preview, index) => (
            <div
              key={`${preview.file.name}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              <Image
                src={preview.url}
                alt={preview.file.name}
                fill
                unoptimized
                className="object-cover"
                onLoad={() => URL.revokeObjectURL(preview.url)}
              />
              <PropertyImageWatermark size="sm" />
              {!disabled && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    removeAt(index);
                  }}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {files.length < MAX_PROPERTY_IMAGES && !disabled && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-slate-400 transition-colors hover:border-brand-300 hover:text-brand-600 dark:border-slate-700"
            >
              <ImagePlus className="h-6 w-6" />
              <span className="mt-1 text-xs">Add more</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function PropertyImagesCard({
  files,
  onChange,
  disabled,
}: PropertyImageGalleryProps) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
        <Upload className="h-4 w-4 text-brand-600" />
        Property Images
      </Label>
      <PropertyImageGallery
        files={files}
        onChange={onChange}
        disabled={disabled}
      />
    </div>
  );
}
