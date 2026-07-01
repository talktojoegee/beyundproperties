'use client';

import { HR_EMPLOYEE_DOCUMENT_TYPES } from '@saas/constants';
import { useUploadHrEmployeeDocument } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Label } from '@saas/ui';
import { useRef, useState } from 'react';

export function EmployeeDocumentUpload({
  employeeId,
  disabled = false,
}: {
  employeeId: string;
  disabled?: boolean;
}) {
  const uploadDocument = useUploadHrEmployeeDocument();
  const [error, setError] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  async function handleUpload(type: string, file: File | undefined) {
    if (!file) {
      return;
    }

    setError(null);
    setUploadingType(type);
    try {
      await uploadDocument.mutateAsync({ employeeId, type, file });
    } catch (uploadError) {
      setError(
        uploadError instanceof ApiError
          ? uploadError.message
          : 'Failed to upload document',
      );
    } finally {
      setUploadingType(null);
      const input = inputRefs.current[type];
      if (input) {
        input.value = '';
      }
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          Employee documents
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Upload a profile photo, resume, or supporting HR files. JPEG, PNG,
          WebP, and GIF up to 5MB for photos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {HR_EMPLOYEE_DOCUMENT_TYPES.map((documentType) => (
          <div key={documentType.value}>
            <Label htmlFor={`document-${documentType.value}`}>
              {documentType.label}
            </Label>
            <input
              id={`document-${documentType.value}`}
              ref={(element) => {
                inputRefs.current[documentType.value] = element;
              }}
              type="file"
              disabled={disabled || uploadDocument.isPending}
              accept={
                documentType.value === 'profile_picture'
                  ? 'image/*'
                  : documentType.value === 'resume'
                    ? '.pdf,.doc,.docx,application/pdf'
                    : undefined
              }
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
              onChange={(event) =>
                void handleUpload(documentType.value, event.target.files?.[0])
              }
            />
            {uploadingType === documentType.value ? (
              <p className="mt-1 text-xs text-slate-500">Uploading…</p>
            ) : null}
          </div>
        ))}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || uploadDocument.isPending}
        onClick={() => setError(null)}
      >
        Clear upload errors
      </Button>
    </div>
  );
}
