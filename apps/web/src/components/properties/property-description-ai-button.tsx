'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess, useGeneratePropertyDescription } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import type { GeneratePropertyDescriptionInput } from '@saas/validation';
import { showAlert } from '@saas/ui';
import { Loader2, PenLine } from 'lucide-react';
import { useState } from 'react';
import { sanitizePropertyHtml } from '../../lib/property-utils';

const MAX_AI_IMAGES = 3;
const MAX_IMAGE_EDGE = 1280;

export type PropertyDescriptionAiFacts = Omit<
  GeneratePropertyDescriptionInput,
  'images'
>;

async function fileToJpegBase64(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    return null;
  }
  const scale = Math.min(
    1,
    MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height),
  );
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    return null;
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : null;
}

async function urlToJpegBase64(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) {
      return null;
    }
    const file = new File([blob], 'property.jpg', {
      type: blob.type || 'image/jpeg',
    });
    return fileToJpegBase64(file);
  } catch {
    return null;
  }
}

async function collectImages(
  files: File[] | undefined,
  urls: string[] | undefined,
): Promise<NonNullable<GeneratePropertyDescriptionInput['images']>> {
  const images: NonNullable<GeneratePropertyDescriptionInput['images']> = [];

  for (const file of files ?? []) {
    if (images.length >= MAX_AI_IMAGES) {
      break;
    }
    if (!file.type.startsWith('image/')) {
      continue;
    }
    const dataBase64 = await fileToJpegBase64(file);
    if (dataBase64) {
      images.push({ mimeType: 'image/jpeg', dataBase64 });
    }
  }

  for (const url of urls ?? []) {
    if (images.length >= MAX_AI_IMAGES) {
      break;
    }
    const dataBase64 = await urlToJpegBase64(url);
    if (dataBase64) {
      images.push({ mimeType: 'image/jpeg', dataBase64 });
    }
  }

  return images;
}

function hasEnoughFacts(
  facts: PropertyDescriptionAiFacts,
  imageCount: number,
): boolean {
  return Boolean(
    facts.title?.trim() ||
      facts.kind?.trim() ||
      facts.category?.trim() ||
      facts.addressLine1?.trim() ||
      facts.city?.trim() ||
      facts.amenities?.length ||
      imageCount > 0 ||
      facts.bedrooms != null ||
      facts.listingPrice != null ||
      facts.rentalPrice != null,
  );
}

export function PropertyDescriptionAiButton({
  facts,
  files,
  existingImageUrls,
  currentDescription,
  disabled,
  onGenerated,
}: {
  facts: PropertyDescriptionAiFacts;
  files?: File[];
  existingImageUrls?: string[];
  currentDescription?: string;
  disabled?: boolean;
  onGenerated: (html: string) => void;
}) {
  const { hasAccess, isLoading } = useAddonAccess(ADDON_SLUGS.AI_ASSISTANT);
  const generate = useGeneratePropertyDescription();
  const [preparing, setPreparing] = useState(false);
  const busy = disabled || preparing || generate.isPending;

  if (isLoading || !hasAccess) {
    return null;
  }

  async function handleGenerate() {
    setPreparing(true);
    try {
      const images = await collectImages(files, existingImageUrls);
      if (!hasEnoughFacts(facts, images.length)) {
        showAlert({
          type: 'info',
          message:
            'Add a title, photos, amenities, or other details first, then generate the description.',
        });
        return;
      }

      const existing = currentDescription?.replace(/<[^>]+>/g, '').trim();
      if (
        existing &&
        !window.confirm('Replace the current description with an AI draft?')
      ) {
        return;
      }

      const result = await generate.mutateAsync({
        ...facts,
        existingDescription: existing || undefined,
        images: images.length ? images : undefined,
      });
      onGenerated(sanitizePropertyHtml(result.description));
      showAlert({ type: 'success', message: 'Description drafted.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : 'Could not generate a description.',
      });
    } finally {
      setPreparing(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void handleGenerate()}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 transition hover:bg-white/80 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-brand-300"
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <PenLine className="h-3.5 w-3.5" />
      )}
      {busy ? 'Writing…' : 'Write with AI'}
    </button>
  );
}

export function optionalAiNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}
