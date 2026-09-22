export type ThumbnailGenerationProgressStage =
  | 'planning'
  | 'generating'
  | 'reviewing'
  | 'refining'
  | 'completed'
  | 'failed';

export type ThumbnailGenerationProgress = {
  stage: ThumbnailGenerationProgressStage;
  message: string;
  progressPercent: number;
  currentVariation?: number;
  totalVariations?: number;
  updatedAt: string;
};

const STAGE_COPY: Record<ThumbnailGenerationProgressStage, string> = {
  planning:
    'Understanding your thumbnail — planning the hook, hierarchy and composition.',
  generating:
    'Designing the thumbnail — creating artwork and integrated typography together.',
  reviewing:
    'Checking readability & composition — reviewing style, balance and mobile-size clarity.',
  refining:
    'Refining if needed — one corrective pass only when the result needs it.',
  completed: 'Thumbnail ready.',
  failed: 'Thumbnail generation failed.',
};

const STAGE_PERCENT: Record<ThumbnailGenerationProgressStage, number> = {
  planning: 12,
  generating: 45,
  reviewing: 72,
  refining: 88,
  completed: 100,
  failed: 100,
};

export function buildGenerationProgress(
  stage: ThumbnailGenerationProgressStage,
  extras?: Partial<
    Pick<
      ThumbnailGenerationProgress,
      'currentVariation' | 'totalVariations' | 'message'
    >
  >,
): ThumbnailGenerationProgress {
  return {
    stage,
    message: extras?.message ?? STAGE_COPY[stage],
    progressPercent: STAGE_PERCENT[stage],
    currentVariation: extras?.currentVariation,
    totalVariations: extras?.totalVariations,
    updatedAt: new Date().toISOString(),
  };
}
