import { Injectable } from '@nestjs/common';
import sharp from 'sharp';

export type DeterministicUpscaleResult = {
  image: Buffer;
  width: number;
  height: number;
  scale: number;
  method: 'sharp_lanczos3_sharpen';
  integrityPassed: boolean;
  integrityNote: string;
};

/**
 * Upscale is deterministic Sharp/Lanczos resize + sharpen — never generative redraw (v1.3).
 */
@Injectable()
export class DeterministicUpscaleService {
  async upscale(image: Buffer, scale = 2): Promise<DeterministicUpscaleResult> {
    const safeScale = Math.min(4, Math.max(1.25, scale));
    const meta = await sharp(image).metadata();
    const width = Math.round((meta.width ?? 1280) * safeScale);
    const height = Math.round((meta.height ?? 720) * safeScale);

    const upscaled = await sharp(image)
      .resize({
        width,
        height,
        kernel: sharp.kernel.lanczos3,
        fit: 'fill',
      })
      .sharpen({ sigma: 0.8, m1: 0.8, m2: 0.4 })
      .png()
      .toBuffer();

    // Perceptual integrity: downscale back and compare mean absolute difference.
    const recon = await sharp(upscaled)
      .resize({
        width: meta.width,
        height: meta.height,
        kernel: sharp.kernel.lanczos3,
      })
      .removeAlpha()
      .raw()
      .toBuffer();
    const original = await sharp(image).removeAlpha().raw().toBuffer();
    const n = Math.min(recon.length, original.length);
    let mad = 0;
    for (let i = 0; i < n; i += 1) mad += Math.abs(recon[i] - original[i]);
    mad = mad / Math.max(1, n);
    const integrityPassed = mad < 28;

    return {
      image: upscaled,
      width,
      height,
      scale: safeScale,
      method: 'sharp_lanczos3_sharpen',
      integrityPassed,
      integrityNote: integrityPassed
        ? 'Upscale retained perceptual structure versus the source.'
        : 'Upscale integrity check failed; keep the original available to the creator.',
    };
  }
}
