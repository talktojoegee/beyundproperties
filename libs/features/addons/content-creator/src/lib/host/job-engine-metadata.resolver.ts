import { Injectable } from '@nestjs/common';
import { AspectRatioEnum, ImageQualityEnum } from './prisma-client';

@Injectable()
export class JobEngineMetadataResolver {
  async resolveForImageJob(
    modelKey: string,
    _feature: string,
    aspectRatio: AspectRatioEnum,
    quality: ImageQualityEnum,
    _options?: { enhancePrompt?: boolean; africanPreset?: boolean },
  ): Promise<{
    studioId: string;
    aspectRatioId: string;
    resolutionId: string;
    daiModel: null;
    payloadExtras: Record<string, never>;
  }> {
    return {
      studioId: 'portable-image-studio',
      aspectRatioId: `aspect-${aspectRatio}`,
      resolutionId: `quality-${quality}`,
      daiModel: null,
      payloadExtras: {},
    };
  }
}
