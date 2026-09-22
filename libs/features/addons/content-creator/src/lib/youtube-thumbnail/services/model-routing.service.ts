import { Injectable } from '@nestjs/common';
import type { ThumbnailInput } from '../youtube-thumbnail.brain';
import { normalizeThumbnailStyle } from '../config/thumbnail-styles.v13';

export type ThumbnailModelTier = 'auto' | 'standard' | 'pro';
export type ResolvedThumbnailModelTier = 'standard' | 'pro';

/**
 * Deterministic Auto → Standard/Pro routing (v1.3).
 * Provider model IDs stay server-side / env-overridable.
 */
@Injectable()
export class ThumbnailModelRoutingService {
  resolve(
    input: ThumbnailInput,
    requested: ThumbnailModelTier = 'auto',
  ): ResolvedThumbnailModelTier {
    if (requested === 'standard' || requested === 'pro') return requested;

    const style = normalizeThumbnailStyle(input.style);
    const assetCount =
      input.assets?.filter((a) => a.url || a.assetId).length ?? 0;
    const hasMainImage =
      Boolean(input.imageUrl?.trim()) || input.mode === 'image';
    const hasReference = Boolean(
      input.referenceThumbnailUrl?.trim() ||
        input.styleReferenceImageUrl?.trim() ||
        input.assets?.some((a) => a.role === 'reference_thumbnail'),
    );
    const exactHeadline =
      input.headlineMode === 'exact' ||
      (input.includeTextOverlay &&
        Boolean(input.headline?.trim()) &&
        input.textMode === 'custom');
    const brandActive = Boolean(
      input.brandVaultId && input.brandVaultId !== 'none',
    );
    const comparison = style === 'Comparison / Before-After';
    const multiAssets =
      assetCount >= 2 ||
      Boolean(input.referenceImageUrl?.trim() && input.imageUrl?.trim()) ||
      Boolean(
        input.logoUrl?.trim() && (input.imageUrl || input.referenceImageUrl),
      );

    if (
      hasReference ||
      hasMainImage ||
      exactHeadline ||
      multiAssets ||
      brandActive ||
      comparison
    ) {
      return 'pro';
    }
    return 'standard';
  }

  resolveProviderModelHint(tier: ResolvedThumbnailModelTier): string {
    if (tier === 'pro') {
      return process.env['POYO_THUMBNAIL_MODEL_PRO']?.trim() || 'gpt-image-2';
    }
    return (
      process.env['POYO_THUMBNAIL_MODEL_STANDARD']?.trim() || 'gpt-image-2'
    );
  }
}
