'use client';

import { CRM_CONTACT_PROFILE_PHOTO_ACCEPT } from '@saas/constants';
import { Button } from '@saas/ui';
import { Camera, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveContactImageUrl } from '../../lib/crm-utils';

const MAX_BYTES = 5 * 1024 * 1024;

export function CrmContactPhotoPicker({
  existingUrl,
  file,
  onChange,
  disabled,
}: {
  existingUrl?: string | null;
  file?: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const objectUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  const previewSrc =
    objectUrl ?? (file === null ? null : resolveContactImageUrl(existingUrl));
  const hasPhoto = Boolean(previewSrc);

  function handleSelect(selected?: File) {
    setError(null);
    if (!selected) {
      return;
    }
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(selected.type)) {
      setError('Choose a JPEG or PNG image.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError('Photo must be 5MB or smaller.');
      return;
    }
    onChange(selected);
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt="Contact photo preview"
            className="h-full w-full object-cover"
          />
        ) : (
          <Camera className="h-8 w-8" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          Profile photo
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Optional. JPEG or PNG up to 5MB.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="h-4 w-4" />
            {hasPhoto ? 'Change photo' : 'Upload photo'}
          </Button>
          {hasPhoto ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                setError(null);
                onChange(null);
                if (inputRef.current) {
                  inputRef.current.value = '';
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </Button>
          ) : null}
        </div>
        {error ? <p className="mt-2 text-xs text-rose-600">{error}</p> : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={CRM_CONTACT_PROFILE_PHOTO_ACCEPT}
        className="hidden"
        disabled={disabled}
        onChange={(event) => handleSelect(event.target.files?.[0])}
      />
    </div>
  );
}
