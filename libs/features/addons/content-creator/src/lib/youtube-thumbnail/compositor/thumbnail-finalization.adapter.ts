import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { FileStorageService } from '../../host/file-storage.service';
import { directorStyleFromUi } from '../validation/brief-validator';
import type { ThumbnailBrandSnapshot } from '../contracts/dai-thumbnail-director.contract';
import type { ThumbnailInput } from '../youtube-thumbnail.brain';
import type { ThumbnailVariationPlan } from '../contracts/dai-thumbnail-director.contract';
import { SharpThumbnailTextCompositor } from '../youtube-thumbnail.adapters';
import { ThumbnailCompositorServiceV24 } from './v2_4/thumbnail-compositor.service.v2_4';
import { ThumbnailTextQualityGuardV24 } from './v2_4/thumbnail-text-quality.guard.v2_4';
import { resolveThumbnailTextV24 } from './v2_4/thumbnail-text-resolver.service.v2_4';
import type {
  BrandFontSnapshot,
  DirectorCompositorPlanV24Like,
  ThumbnailCompositeRequest,
  ThumbnailCompositeResult,
  ThumbnailOutputStyle,
} from './v2_4/thumbnail-compositor.types.v2_4';

export type ThumbnailFinalizationOutcome = {
  state: 'READY' | 'RECOMPOSE_REQUIRED' | 'REGENERATE_REQUIRED' | 'REJECTED';
  rawArtworkAssetId: string | null;
  finalCompositedAssetId: string | null;
  finalPublicUrl: string | null;
  width: number;
  height: number;
  headlineTruncated: boolean;
  textApplied: boolean;
  requiredHeadlineMissing: boolean;
  errorCode: 'COMPOSITING_FAILED' | 'QUALITY_GATE_FAILED' | null;
  publicMessage: string | null;
  diagnostics: Record<string, unknown>;
};

@Injectable()
export class ThumbnailFinalizationAdapter {
  private readonly logger = new Logger(ThumbnailFinalizationAdapter.name);
  private readonly compositor = new ThumbnailCompositorServiceV24();
  private readonly textGuard = new ThumbnailTextQualityGuardV24();

  constructor(
    private readonly storage: FileStorageService,
    private readonly sharpCompositor: SharpThumbnailTextCompositor,
  ) {}

  async finalizeFromArtworkUrl(params: {
    artworkUrl: string;
    userId: string;
    input: ThumbnailInput;
    compositorPlan: ThumbnailVariationPlan['compositorPlan'] | null | undefined;
    brandSnapshot: ThumbnailBrandSnapshot;
    variationId: string;
    selectedHeadline: string | null;
    /** When true, darken typical text zones before overlay so model lettering cannot ghost through. */
    obscureExistingText?: boolean;
  }): Promise<ThumbnailFinalizationOutcome> {
    const canvas =
      params.input.aspectRatio === '16:9'
        ? { width: 1280, height: 720 }
        : { width: 1080, height: 1920 };

    let artwork = await this.downloadArtwork(params.artworkUrl);
    artwork = await sharp(artwork)
      .rotate()
      .resize(canvas.width, canvas.height, { fit: 'cover' })
      .png()
      .toBuffer();

    if (
      params.obscureExistingText &&
      params.input.includeTextOverlay !== false
    ) {
      artwork = await obscureLikelyTextZones(
        artwork,
        canvas,
        params.compositorPlan?.alignment,
      );
    }
    const rawUpload = await this.storage.uploadFile(
      params.userId,
      {
        buffer: artwork,
        size: artwork.length,
        mimetype: 'image/png',
        originalname: `youtube-thumbnail-raw-${params.variationId}.png`,
      },
      'image',
      { publicRead: true },
    );
    const rawArtworkAssetId = await this.storage.ensurePublicUrl(
      rawUpload.fileUrl,
    );

    const includeText = params.input.includeTextOverlay !== false;
    const outputStyle = directorStyleFromUi(
      params.input.style,
    ) as ThumbnailOutputStyle;
    const request: ThumbnailCompositeRequest = {
      artwork,
      outputStyle,
      includeText,
      selectedHeadline: params.selectedHeadline,
      compositorPlan: (params.compositorPlan ??
        {}) as DirectorCompositorPlanV24Like,
      brand: toBrandFontSnapshot(params.brandSnapshot),
      aspectRatio: params.input.aspectRatio,
      variationId: params.variationId,
      showCreatorName: params.input.showCreatorName,
      creatorName: params.input.creatorName,
      creatorPrefix: params.input.creatorPrefix,
      showCreatorRole: params.input.showCreatorRole,
      creatorRole: params.input.creatorRole,
      showSubheadline: params.input.showSubheadline,
      subheadline: params.input.subheadline,
      showBadge: params.input.showBadge,
      badgeText: params.input.badgeText,
    };

    const resolved = resolveThumbnailTextV24(request);
    if (includeText && !resolved.headline) {
      return {
        state: 'RECOMPOSE_REQUIRED',
        rawArtworkAssetId,
        finalCompositedAssetId: null,
        finalPublicUrl: null,
        width: canvas.width,
        height: canvas.height,
        headlineTruncated: false,
        textApplied: false,
        requiredHeadlineMissing: true,
        errorCode: 'QUALITY_GATE_FAILED',
        publicMessage:
          'Include text is on, but no approved headline was available for compositing.',
        diagnostics: {
          selectedHeadline: params.selectedHeadline,
          resolvedText: resolved,
          compositorPlan: params.compositorPlan,
          rawArtworkAssetId,
        },
      };
    }

    let composite: ThumbnailCompositeResult | null = null;
    let compositorPath: 'v2_4' | 'sharp_fallback' = 'v2_4';
    let compositorError: string | null = null;

    try {
      composite = await this.compositor.compose(request);
    } catch (error) {
      compositorError = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `v2.4 compositor failed for ${params.variationId}; trying Sharp SVG fallback: ${compositorError}`,
      );
    }

    if (!composite && includeText && resolved.headline) {
      try {
        const fallback = await this.sharpCompositor.applyHeadline({
          imageUrl: rawArtworkAssetId,
          overlay: {
            headline: resolved.headline,
            position:
              params.compositorPlan?.alignment === 'right'
                ? 'right'
                : params.compositorPlan?.alignment === 'center'
                  ? 'top'
                  : 'left',
            maxLines: 2,
            safeMarginPercent: 5,
            style: params.input.style,
          },
          aspectRatio: params.input.aspectRatio,
          userId: params.userId,
          alignment: params.compositorPlan?.alignment ?? 'left',
          lineBreaks: params.compositorPlan?.lineBreaks,
          logoMaxRelativeWidth:
            params.brandSnapshot.logoMaxRelativeWidth ?? undefined,
        });
        const fallbackBuffer = await this.downloadArtwork(
          await this.storage.ensurePublicUrl(fallback.url),
        );
        compositorPath = 'sharp_fallback';
        composite = {
          image: fallbackBuffer,
          textApplied: true,
          expectedHeadline: resolved.headline,
          renderedHeadline: resolved.headline,
          renderedLines: params.compositorPlan?.lineBreaks?.length
            ? params.compositorPlan.lineBreaks.slice(0, 2)
            : [resolved.headline],
          fontKey: 'SHARP_SVG_FALLBACK',
          fontFamily: 'Arial',
          fontSizePx: null,
          textBox: null,
          expectedByline: resolved.byline,
          renderedByline: null,
          renderedTextLayers: [
            {
              role: 'headline',
              expectedText: resolved.headline,
              renderedText: resolved.headline,
              renderedLines: params.compositorPlan?.lineBreaks?.length
                ? params.compositorPlan.lineBreaks.slice(0, 2)
                : [resolved.headline],
              fontKey: 'SHARP_SVG_FALLBACK',
              fontFamily: 'Arial',
              fontSizePx: 48,
              textBox: { x: 5, y: 10, width: 90, height: 40 },
            },
          ],
          warnings: [
            'V24_COMPOSITOR_FAILED_USED_SHARP_FALLBACK',
            ...(compositorError ? [`V24_ERROR:${compositorError}`] : []),
          ],
          typographyFingerprint: null,
        };
      } catch (fallbackError) {
        const message =
          fallbackError instanceof Error
            ? fallbackError.message
            : String(fallbackError);
        this.logger.warn(
          `Sharp compositor fallback also failed for ${params.variationId}: ${message}`,
        );
        return {
          state: 'RECOMPOSE_REQUIRED',
          rawArtworkAssetId,
          finalCompositedAssetId: null,
          finalPublicUrl: null,
          width: canvas.width,
          height: canvas.height,
          headlineTruncated: false,
          textApplied: false,
          requiredHeadlineMissing: includeText,
          errorCode: 'COMPOSITING_FAILED',
          publicMessage:
            'Headline compositing failed. The raw artwork was kept for revision only.',
          diagnostics: {
            selectedHeadline: params.selectedHeadline,
            resolvedText: resolved,
            compositorPlan: params.compositorPlan,
            rawArtworkAssetId,
            compositorError,
            sharpFallbackError: message,
          },
        };
      }
    }

    if (!composite) {
      return {
        state: 'RECOMPOSE_REQUIRED',
        rawArtworkAssetId,
        finalCompositedAssetId: null,
        finalPublicUrl: null,
        width: canvas.width,
        height: canvas.height,
        headlineTruncated: false,
        textApplied: false,
        requiredHeadlineMissing: includeText,
        errorCode: 'COMPOSITING_FAILED',
        publicMessage:
          'Headline compositing failed. The raw artwork was kept for revision only.',
        diagnostics: {
          selectedHeadline: params.selectedHeadline,
          resolvedText: resolved,
          compositorPlan: params.compositorPlan,
          rawArtworkAssetId,
          compositorError,
        },
      };
    }

    const finalUpload = await this.storage.uploadFile(
      params.userId,
      {
        buffer: composite.image,
        size: composite.image.length,
        mimetype: 'image/png',
        originalname: `youtube-thumbnail-final-${params.variationId}.png`,
      },
      'image',
      { publicRead: true },
    );
    const finalCompositedAssetId = await this.storage.ensurePublicUrl(
      finalUpload.fileUrl,
    );

    const textResult = this.textGuard.evaluate({
      includeText,
      selectedHeadline: params.selectedHeadline,
      requireByline: Boolean(params.input.showCreatorName && resolved.byline),
      expectedByline: resolved.byline,
      composite,
      finalCompositedAssetId,
    });

    if (textResult.decision !== 'PASS') {
      return {
        state:
          textResult.decision === 'FAIL' ? 'REJECTED' : 'RECOMPOSE_REQUIRED',
        rawArtworkAssetId,
        finalCompositedAssetId,
        finalPublicUrl: null,
        width: canvas.width,
        height: canvas.height,
        headlineTruncated: false,
        textApplied: composite.textApplied,
        requiredHeadlineMissing:
          textResult.code === 'MISSING_REQUIRED_HEADLINE',
        errorCode: 'QUALITY_GATE_FAILED',
        publicMessage: textResult.message,
        diagnostics: {
          selectedHeadline: params.selectedHeadline,
          resolvedText: resolved,
          compositorPlan: params.compositorPlan,
          rawArtworkAssetId,
          finalCompositedAssetId,
          renderedTextLayers: composite.renderedTextLayers,
          typographyFingerprint: composite.typographyFingerprint,
          textGuard: textResult,
          compositorPath,
          compositorError,
        },
      };
    }

    return {
      state: 'READY',
      rawArtworkAssetId,
      finalCompositedAssetId,
      finalPublicUrl: finalCompositedAssetId,
      width: canvas.width,
      height: canvas.height,
      headlineTruncated: false,
      textApplied: composite.textApplied,
      requiredHeadlineMissing: false,
      errorCode: null,
      publicMessage: null,
      diagnostics: {
        selectedHeadline: params.selectedHeadline,
        resolvedText: resolved,
        compositorPlan: params.compositorPlan,
        rawArtworkAssetId,
        finalCompositedAssetId,
        renderedTextLayers: composite.renderedTextLayers,
        typographyFingerprint: composite.typographyFingerprint,
        textGuard: textResult,
        compositorPath,
        compositorError,
        warnings: composite.warnings,
      },
    };
  }

  private async downloadArtwork(imageUrl: string): Promise<Buffer> {
    const response = await fetch(imageUrl, {
      signal: AbortSignal.timeout(30_000),
      headers: { Accept: 'image/*' },
    });
    if (!response.ok) {
      throw new Error(
        `[YouTubeThumbnail] Unable to retrieve generated artwork (${response.status}).`,
      );
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > 25 * 1024 * 1024) {
      throw new Error(
        '[YouTubeThumbnail] Generated artwork exceeds the 25 MB limit.',
      );
    }
    return buffer;
  }
}

function toBrandFontSnapshot(brand: ThumbnailBrandSnapshot): BrandFontSnapshot {
  const enabled = brand.brandVaultId !== 'none';
  return {
    enabled,
    allowedFontKeys: brand.allowedFonts,
    preferredFontKey: brand.allowedFonts[0] ?? null,
    preferredHeadlineFontKey: brand.allowedFonts[0] ?? null,
    preferredBylineFontKey:
      brand.allowedFonts[1] ?? brand.allowedFonts[0] ?? null,
    primaryColours: brand.primaryColours,
    accentColours: brand.accentColours,
  };
}

/**
 * Soft-dark plates over typical headline zones so ExactTextFallback never ghosts
 * over model-baked lettering. Used only on the compositor fallback path.
 */
async function obscureLikelyTextZones(
  artwork: Buffer,
  canvas: { width: number; height: number },
  alignment?: 'left' | 'center' | 'right' | null,
): Promise<Buffer> {
  const side = alignment === 'right' ? 'right' : 'left';
  const w = canvas.width;
  const h = canvas.height;
  const plateW = Math.round(w * 0.52);
  const plateH = Math.round(h * 0.55);
  const x = side === 'right' ? w - plateW : 0;
  const svg = Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="${side === 'right' ? 0 : 1}" y2="0">
          <stop offset="0%" stop-color="#05070c" stop-opacity="0.82"/>
          <stop offset="70%" stop-color="#05070c" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect x="${x}" y="0" width="${plateW}" height="${plateH}" fill="url(#g)"/>
      <rect x="${x}" y="0" width="${plateW}" height="${Math.round(h * 0.22)}" fill="#05070c" fill-opacity="0.35"/>
    </svg>`,
  );
  return sharp(artwork)
    .composite([{ input: svg, top: 0, left: 0 }])
    .png()
    .toBuffer();
}
