/**
 * Minimal Prisma-compatible types used by YoutubeThumbnailService.
 * Replace with real @prisma/client in production hosts if preferred.
 */

export enum JobEngineStatus {
  Pending = 'Pending',
  Processing = 'Processing',
  Completed = 'Completed',
  Failed = 'Failed',
}

export enum AspectRatioEnum {
  AR_16_9 = 'AR_16_9',
  AR_9_16 = 'AR_9_16',
}

export enum ImageQualityEnum {
  K1 = 'K1',
  K2 = 'K2',
  K4 = 'K4',
}

export * as Prisma from './prisma-json';
