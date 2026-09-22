import type { ThumbnailCompositeResult } from './thumbnail-compositor.types.v2_4';
import { normalizeHeadline } from './thumbnail-typography-policy.v2_4';

export type TextQualityDecision = 'PASS' | 'RECOMPOSE' | 'FAIL';
export interface TextQualityResult {
  decision: TextQualityDecision;
  code: string | null;
  message: string;
}

export class ThumbnailTextQualityGuardV24 {
  evaluate(params: {
    includeText: boolean;
    selectedHeadline: string | null;
    requireByline?: boolean;
    expectedByline?: string | null;
    composite: ThumbnailCompositeResult;
    finalCompositedAssetId?: string | null;
  }): TextQualityResult {
    const p = params;

    if (p.includeText && p.selectedHeadline) {
      if (!p.composite.textApplied || !p.composite.renderedHeadline) {
        return {
          decision: 'RECOMPOSE',
          code: 'MISSING_REQUIRED_HEADLINE',
          message:
            'Text was requested but the final headline was not composited.',
        };
      }
      const expected = normalizeHeadline(p.selectedHeadline);
      const rendered = normalizeHeadline(p.composite.renderedHeadline);
      if (expected !== rendered) {
        return {
          decision: 'RECOMPOSE',
          code: 'HEADLINE_MISMATCH',
          message:
            'Rendered headline does not match the approved selected headline.',
        };
      }
      if (
        !p.composite.renderedLines.length ||
        p.composite.renderedLines.length > 4
      ) {
        return {
          decision: 'RECOMPOSE',
          code: 'HEADLINE_LAYOUT_INVALID',
          message:
            'Headline line layout is missing or exceeds safe thumbnail line limits.',
        };
      }
    }

    if (p.requireByline && p.expectedByline) {
      if (!p.composite.renderedByline) {
        return {
          decision: 'RECOMPOSE',
          code: 'MISSING_REQUIRED_BYLINE',
          message: 'Creator/byline text was requested but was not composited.',
        };
      }
      if (
        normalizeHeadline(p.expectedByline) !==
        normalizeHeadline(p.composite.renderedByline)
      ) {
        return {
          decision: 'RECOMPOSE',
          code: 'BYLINE_MISMATCH',
          message:
            'Rendered byline does not match the resolved creator byline.',
        };
      }
    }

    if (!p.finalCompositedAssetId) {
      return {
        decision: 'FAIL',
        code: 'FINAL_COMPOSITED_ASSET_MISSING',
        message:
          'A final compositor output asset must be persisted before READY.',
      };
    }

    return {
      decision: 'PASS',
      code: null,
      message: 'Required deterministic thumbnail text layers are present.',
    };
  }
}
