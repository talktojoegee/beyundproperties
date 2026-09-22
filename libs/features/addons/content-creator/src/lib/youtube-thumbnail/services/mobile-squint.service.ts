import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';

export type MobileReadabilityStatus = 'strong' | 'good' | 'needs_improvement';

export type MobileReadabilityResult = {
  status: MobileReadabilityStatus;
  summary: string;
  previewWidth: number;
  previewUrl?: string | null;
  metrics?: {
    edgeDensity: number;
    contrast: number;
    meanLuma: number;
  };
};

/**
 * Mobile Squint Test (v1.3): create a ~150px derivative and score small-feed readability.
 * Uses deterministic image stats; Claude vision can be layered later without changing the contract.
 */
@Injectable()
export class MobileSquintService {
  private readonly logger = new Logger(MobileSquintService.name);
  readonly previewWidth = Number(process.env.THUMBNAIL_SQUINT_WIDTH ?? 150);

  async evaluate(
    image: Buffer,
  ): Promise<{ preview: Buffer; result: MobileReadabilityResult }> {
    const preview = await sharp(image)
      .rotate()
      .resize({ width: this.previewWidth, withoutEnlargement: true })
      .png()
      .toBuffer();

    const { data, info } = await sharp(preview)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = info.width * info.height;
    let sum = 0;
    let sumSq = 0;
    let edge = 0;
    for (let i = 0; i < data.length; i += 3) {
      const luma =
        0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      sum += luma;
      sumSq += luma * luma;
      if (i >= info.width * 3) {
        const prev =
          0.2126 * data[i - info.width * 3] +
          0.7152 * data[i - info.width * 3 + 1] +
          0.0722 * data[i - info.width * 3 + 2];
        if (Math.abs(luma - prev) > 28) edge += 1;
      }
    }
    const meanLuma = sum / Math.max(1, pixels);
    const variance = sumSq / Math.max(1, pixels) - meanLuma * meanLuma;
    const contrast = Math.sqrt(Math.max(0, variance)) / 255;
    const edgeDensity = edge / Math.max(1, pixels);

    // Strong: clear structure + contrast. Needs improvement: flat or overly noisy at feed size.
    let status: MobileReadabilityStatus = 'good';
    if (contrast >= 0.16 && edgeDensity >= 0.04 && edgeDensity <= 0.28)
      status = 'strong';
    else if (contrast < 0.09 || edgeDensity < 0.015 || edgeDensity > 0.38)
      status = 'needs_improvement';

    const summary =
      status === 'strong'
        ? 'Primary hook remains readable and focal subject is clear at feed size.'
        : status === 'good'
          ? 'Subject and hierarchy survive mobile feed size with acceptable clarity.'
          : 'Small-feed clarity is weak — contrast, clutter or focal hierarchy needs improvement.';

    this.logger.debug(
      `Mobile squint status=${status} contrast=${contrast.toFixed(3)} edge=${edgeDensity.toFixed(3)}`,
    );

    return {
      preview,
      result: {
        status,
        summary,
        previewWidth: this.previewWidth,
        metrics: {
          edgeDensity: Number(edgeDensity.toFixed(4)),
          contrast: Number(contrast.toFixed(4)),
          meanLuma: Number(meanLuma.toFixed(2)),
        },
      },
    };
  }
}
