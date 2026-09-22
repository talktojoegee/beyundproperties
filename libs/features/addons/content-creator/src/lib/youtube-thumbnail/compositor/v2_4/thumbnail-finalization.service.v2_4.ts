import type { ThumbnailCompositeRequest } from './thumbnail-compositor.types.v2_4';
import { ThumbnailCompositorServiceV24 } from './thumbnail-compositor.service.v2_4';
import { ThumbnailTextQualityGuardV24 } from './thumbnail-text-quality.guard.v2_4';
import { resolveThumbnailTextV24 } from './thumbnail-text-resolver.service.v2_4';

export interface ThumbnailAssetStore {
  save(params: {
    buffer: Buffer;
    kind: 'raw_artwork' | 'final_thumbnail';
    variationId: string;
  }): Promise<string>;
}

export interface ThumbnailVisionQualityGate {
  evaluate(params: { finalImage: Buffer; variationId: string }): Promise<{
    decision: 'PASS' | 'RECOMPOSE' | 'REGENERATE' | 'REJECT';
    reasons: string[];
  }>;
}

/**
 * Must run after paid artwork rendering and before READY.
 * Raw artwork is never creator-facing when any required text layer is enabled.
 */
export class ThumbnailFinalizationServiceV24 {
  constructor(
    private readonly compositor: ThumbnailCompositorServiceV24,
    private readonly textGuard: ThumbnailTextQualityGuardV24,
    private readonly assets: ThumbnailAssetStore,
    private readonly visionGate: ThumbnailVisionQualityGate,
  ) {}

  async finalize(request: ThumbnailCompositeRequest): Promise<{
    rawArtworkAssetId: string;
    finalCompositedAssetId: string;
    finalAssetId: string;
    state: 'READY' | 'RECOMPOSE_REQUIRED' | 'REGENERATE_REQUIRED' | 'REJECTED';
    diagnostics: unknown;
  }> {
    const rawArtworkAssetId = await this.assets.save({
      buffer: request.artwork,
      kind: 'raw_artwork',
      variationId: request.variationId,
    });
    const composite = await this.compositor.compose(request);
    const finalCompositedAssetId = await this.assets.save({
      buffer: composite.image,
      kind: 'final_thumbnail',
      variationId: request.variationId,
    });
    const resolved = resolveThumbnailTextV24(request);

    const textResult = this.textGuard.evaluate({
      includeText: request.includeText,
      selectedHeadline: request.selectedHeadline,
      requireByline: Boolean(request.showCreatorName && resolved.byline),
      expectedByline: resolved.byline,
      composite,
      finalCompositedAssetId,
    });

    if (textResult.decision !== 'PASS') {
      return {
        rawArtworkAssetId,
        finalCompositedAssetId,
        finalAssetId: finalCompositedAssetId,
        state:
          textResult.decision === 'FAIL' ? 'REJECTED' : 'RECOMPOSE_REQUIRED',
        diagnostics: {
          textResult,
          resolvedText: resolved,
          compositeMeta: composite,
        },
      };
    }

    const vision = await this.visionGate.evaluate({
      finalImage: composite.image,
      variationId: request.variationId,
    });
    const state =
      vision.decision === 'PASS'
        ? 'READY'
        : vision.decision === 'RECOMPOSE'
          ? 'RECOMPOSE_REQUIRED'
          : vision.decision === 'REGENERATE'
            ? 'REGENERATE_REQUIRED'
            : 'REJECTED';

    return {
      rawArtworkAssetId,
      finalCompositedAssetId,
      finalAssetId: finalCompositedAssetId,
      state,
      diagnostics: {
        textResult,
        vision,
        resolvedText: resolved,
        compositeMeta: composite,
      },
    };
  }
}
