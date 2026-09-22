import { Injectable, Logger } from '@nestjs/common';
import type { ThumbnailReferenceAnalysis } from '../contracts/dai-thumbnail-director.contract';

const PROHIBITED = [
  'people',
  'logo',
  'headline',
  'branding',
  'exact layout',
  'exact artwork',
];

@Injectable()
export class ThumbnailReferenceAnalyzer {
  private readonly logger = new Logger(ThumbnailReferenceAnalyzer.name);

  conservativeAnalysis(referenceAssetId: string): ThumbnailReferenceAnalysis {
    return {
      referenceAssetId,
      subjectPlacement: 'asymmetric-hero-left-or-right',
      crop: 'tight-but-safe-feed-crop',
      textZone: 'opposite-the-hero-with-clean-negative-space',
      contrast: 'high-subject-separation',
      colourMood: 'bold-but-controlled',
      graphicDensity: 'low-to-medium',
      hierarchy: 'hero-then-proof-then-type',
      energyLevel: 'high-but-readable',
      prohibitedCopiedElements: PROHIBITED,
    };
  }

  async analyze(params: {
    referenceAssetId: string;
    imageUrl?: string;
  }): Promise<ThumbnailReferenceAnalysis> {
    this.logger.debug(
      `Persisting abstract reference analysis for ${params.referenceAssetId}`,
    );
    return this.conservativeAnalysis(params.referenceAssetId);
  }
}
