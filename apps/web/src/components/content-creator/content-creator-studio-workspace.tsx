'use client';

import {
  useCreatorPosts,
  useCreatorStudioJob,
  useCreatorStudioJobs,
  useCreatorStudioModels,
  useEnhanceCreatorStudioPrompt,
  useSubmitCreatorStudioGeneration,
  useAiCreditBalance,
  useUploadTenantMediaFiles,
} from '@saas/hooks';
import {
  CREATOR_STUDIO_FEATURE_LABELS,
  type CreatorStudioFeature,
} from '@saas/constants';
import { ApiError } from '@saas/api-client';
import {
  AiCreditWalletBadge,
  AiCreditWalletInline,
} from '../ai-credits/ai-credit-wallet';
import { Badge, Button, Input, SearchableSelect, Textarea, cn } from '@saas/ui';
import {
  ArrowRight,
  Clock3,
  ImageIcon,
  Layers,
  Loader2,
  Music,
  Sparkles,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import { CreatorAssetViewer } from './creator-asset-viewer';
import { ContentCreatorStudioSourcePicker } from './content-creator-studio-source-picker';
import { assetKindFromMime, getPostPromptExcerpt } from './creator-asset-utils';

type StudioDomain = 'Image' | 'Video' | 'Audio';

const DOMAIN_FEATURES: Record<StudioDomain, CreatorStudioFeature[]> = {
  Image: ['textToImage', 'imageToImage'],
  Video: ['textToVideo', 'imageToVideo'],
  Audio: ['textToMusic'],
};

const DOMAIN_ICONS = {
  Image: ImageIcon,
  Video: Video,
  Audio: Music,
} as const;

const DOMAIN_THEMES: Record<
  StudioDomain,
  { accent: string; soft: string; ring: string; label: string }
> = {
  Image: {
    accent: 'text-brand-600 dark:text-brand-300',
    soft: 'bg-brand-50 dark:bg-brand-500/10',
    ring: 'ring-brand-500/30',
    label: 'Image generation',
  },
  Video: {
    accent: 'text-sky-600 dark:text-sky-300',
    soft: 'bg-sky-50 dark:bg-sky-500/10',
    ring: 'ring-sky-500/30',
    label: 'Video generation',
  },
  Audio: {
    accent: 'text-emerald-600 dark:text-emerald-300',
    soft: 'bg-emerald-50 dark:bg-emerald-500/10',
    ring: 'ring-emerald-500/30',
    label: 'Audio generation',
  },
};

interface ContentCreatorStudioWorkspaceProps {
  domain: StudioDomain;
  returnTo?: string;
  initialFeature?: CreatorStudioFeature;
  initialSourcePostId?: string;
}

export function ContentCreatorStudioWorkspace({
  domain,
  returnTo,
  initialFeature,
  initialSourcePostId,
}: ContentCreatorStudioWorkspaceProps) {
  const features = DOMAIN_FEATURES[domain];
  const theme = DOMAIN_THEMES[domain];
  const [featureName, setFeatureName] = useState<CreatorStudioFeature>(
    initialFeature && features.includes(initialFeature)
      ? initialFeature
      : features[0],
  );
  const [prompt, setPrompt] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [musicMode, setMusicMode] = useState<'aiLyrics' | 'customLyrics'>(
    'aiLyrics',
  );
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [durationSec, setDurationSec] = useState('8');
  const [sourcePostId, setSourcePostId] = useState<string | null>(
    initialSourcePostId ?? null,
  );
  const [sourceMediaAssetId, setSourceMediaAssetId] = useState<string | null>(
    null,
  );
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [sourceUploadError, setSourceUploadError] = useState<string | null>(
    null,
  );
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const sourceFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSourcePostId) {
      setSourcePostId(initialSourcePostId);
      setSourceMediaAssetId(null);
      setSourcePreviewUrl(null);
      setSourceFileName(null);
    }
  }, [initialSourcePostId]);

  useEffect(() => {
    if (initialFeature && features.includes(initialFeature)) {
      setFeatureName(initialFeature);
    }
  }, [initialFeature, features]);

  const { data: modelsData, isLoading: loadingModels } = useCreatorStudioModels(
    domain,
    featureName,
  );
  const { data: libraryPosts } = useCreatorPosts(
    { page: 1, limit: 48, contentType: 'image' },
    domain === 'Image' || featureName === 'imageToVideo',
  );
  const submitGeneration = useSubmitCreatorStudioGeneration();
  const uploadSourceImage = useUploadTenantMediaFiles();
  const enhancePrompt = useEnhanceCreatorStudioPrompt();
  const queryClient = useQueryClient();
  const { data: creditBalance } = useAiCreditBalance();
  const { data: activeJob } = useCreatorStudioJob(activeJobId);
  const { data: recentJobs } = useCreatorStudioJobs({ domain, limit: 6 });

  const models = modelsData?.items ?? [];
  const aspectRatios = modelsData?.aspectRatios ?? [];
  const selectedModel = useMemo(
    () => models.find((model) => model.id === selectedModelId) ?? models[0],
    [models, selectedModelId],
  );
  const maxDurationSec = selectedModel?.maxDurationSec ?? 0;
  const estimatedGenerationCost = selectedModel?.creditsPerGen ?? 0;
  const walletBalance = Number(creditBalance?.balance ?? 0);
  const hasInsufficientCredits =
    estimatedGenerationCost > 0 && walletBalance < estimatedGenerationCost;

  useEffect(() => {
    if (models.length === 0) {
      setSelectedModelId(null);
      return;
    }
    if (
      !selectedModelId ||
      !models.some((model) => model.id === selectedModelId)
    ) {
      setSelectedModelId(models[0].id);
    }
  }, [models, selectedModelId]);

  useEffect(() => {
    if (
      aspectRatios[0] &&
      !aspectRatios.some((item) => item.ratio === aspectRatio)
    ) {
      setAspectRatio(aspectRatios[0].ratio);
    }
  }, [aspectRatios, aspectRatio]);

  useEffect(() => {
    if (maxDurationSec > 0 && Number(durationSec) > maxDurationSec) {
      setDurationSec(String(maxDurationSec));
    }
  }, [maxDurationSec, durationSec]);

  useEffect(() => {
    if (activeJob?.status === 'completed' && activeJob.creditsCharged != null) {
      void queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    }
  }, [activeJob?.status, activeJob?.creditsCharged, queryClient]);

  const needsSourceImage =
    featureName === 'imageToImage' || featureName === 'imageToVideo';
  const needsDuration =
    featureName === 'textToVideo' || featureName === 'imageToVideo';
  const isMusic = featureName === 'textToMusic';
  const musicUsesCustomLyrics = isMusic && musicMode === 'customLyrics';
  const musicUsesAiLyrics = isMusic && musicMode === 'aiLyrics';

  useEffect(() => {
    if (!isMusic) {
      return;
    }
    // Sensible default when switching into custom-lyrics duration control.
    if (musicMode === 'customLyrics' && Number(durationSec) < 10) {
      setDurationSec(
        maxDurationSec > 0 ? String(Math.min(120, maxDurationSec)) : '120',
      );
    }
  }, [isMusic, musicMode, durationSec, maxDurationSec]);

  const clearSourceImage = () => {
    setSourcePostId(null);
    setSourceMediaAssetId(null);
    setSourcePreviewUrl(null);
    setSourceFileName(null);
    setSourceUploadError(null);
    if (sourceFileInputRef.current) {
      sourceFileInputRef.current.value = '';
    }
  };

  const selectLibrarySource = (postId: string) => {
    setSourcePostId(postId);
    setSourceMediaAssetId(null);
    setSourcePreviewUrl(null);
    setSourceFileName(null);
    setSourceUploadError(null);
    if (sourceFileInputRef.current) {
      sourceFileInputRef.current.value = '';
    }
  };

  const handleSourceUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setSourceUploadError(
        'Please upload an image file (PNG, JPG, WebP, etc.).',
      );
      return;
    }

    setSourceUploadError(null);
    try {
      const uploaded = await uploadSourceImage.mutateAsync({ files: [file] });
      const asset = uploaded[0];
      if (!asset) {
        return;
      }

      setSourceMediaAssetId(asset.id);
      setSourcePostId(null);
      setSourcePreviewUrl(
        asset.url ? resolveApiAssetUrl(asset.url) : URL.createObjectURL(file),
      );
      setSourceFileName(asset.fileName ?? file.name);
    } catch (error) {
      setSourceUploadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not upload image. Try again.',
      );
    } finally {
      if (sourceFileInputRef.current) {
        sourceFileInputRef.current.value = '';
      }
    }
  };

  const libraryImagePosts = useMemo(
    () =>
      (libraryPosts?.items ?? []).filter((post) =>
        post.variants.some((variant) =>
          variant.media.some(
            (media) => media.url && media.mimeType?.startsWith('image/'),
          ),
        ),
      ),
    [libraryPosts?.items],
  );

  const activeSourcePreview = useMemo(() => {
    if (sourcePreviewUrl || sourceMediaAssetId) {
      return {
        url: sourcePreviewUrl ?? '',
        label: sourceFileName ?? 'Uploaded image',
        origin: 'upload' as const,
      };
    }

    if (!sourcePostId) {
      return null;
    }

    const post = libraryImagePosts.find((item) => item.id === sourcePostId);
    const preview = post?.variants
      .flatMap((variant) => variant.media)
      .find((media) => media.url && media.mimeType?.startsWith('image/'));

    if (!preview?.url) {
      return null;
    }

    return {
      url: preview.url,
      label: getPostPromptExcerpt(post!, 64),
      origin: 'library' as const,
    };
  }, [
    libraryImagePosts,
    sourceFileName,
    sourceMediaAssetId,
    sourcePostId,
    sourcePreviewUrl,
  ]);

  const hasSourceImage = Boolean(sourcePostId || sourceMediaAssetId);

  const aspectRatioOptions = useMemo(
    () =>
      aspectRatios.map((item) => ({
        value: item.ratio,
        label: `${item.name} (${item.ratio})`,
        description: item.usage || item.ratio,
      })),
    [aspectRatios],
  );

  const modelOptions = useMemo(
    () =>
      models.map((model) => {
        const details = [
          `${model.creditsPerGen} credits`,
          `~${model.avgGenTimeSec}s`,
          model.maxResolution,
          model.maxDurationSec > 0 ? `max ${model.maxDurationSec}s` : null,
        ]
          .filter(Boolean)
          .join(' · ');

        return {
          value: model.id,
          label: model.displayName,
          description: details,
        };
      }),
    [models],
  );

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) {
      return;
    }

    setEnhanceError(null);
    try {
      const result = await enhancePrompt.mutateAsync({
        prompt: prompt.trim(),
        featureName,
        domain,
        ...(aspectRatio ? { aspectRatio } : {}),
        ...(selectedModel?.displayName
          ? { modelDisplayName: selectedModel.displayName }
          : {}),
      });
      setPrompt(result.prompt);
    } catch (error) {
      setEnhanceError(
        'Could not enhance your prompt right now. Please try again.',
      );
    }
  };

  const handleGenerate = async () => {
    if (!selectedModel) {
      return;
    }

    const parsedDuration = Number(durationSec);
    if (isMusic && musicUsesCustomLyrics) {
      if (!lyrics.trim()) {
        setGenerateError('Paste your lyrics, or switch to AI lyrics mode.');
        return;
      }
      if (
        maxDurationSec > 0 &&
        !Number.isNaN(parsedDuration) &&
        parsedDuration > maxDurationSec
      ) {
        return;
      }
    } else if (
      needsDuration &&
      maxDurationSec > 0 &&
      (Number.isNaN(parsedDuration) || parsedDuration > maxDurationSec)
    ) {
      return;
    }

    setGenerateError(null);

    const input: Record<string, unknown> = isMusic
      ? musicUsesCustomLyrics
        ? {
            musicMode: 'customLyrics',
            prompt: prompt.trim(),
            lyrics: lyrics.trim(),
            ...(trackTitle.trim()
              ? { title: trackTitle.trim().slice(0, 80) }
              : {}),
            ...(maxDurationSec > 0 &&
            !Number.isNaN(parsedDuration) &&
            parsedDuration >= 10
              ? { durationSec: parsedDuration }
              : {}),
          }
        : {
            musicMode: 'aiLyrics',
            prompt: prompt.trim(),
          }
      : {
          prompt,
          ...(aspectRatio ? { aspectRatio } : {}),
          ...(needsDuration ? { durationSec: parsedDuration } : {}),
          ...(needsSourceImage && sourcePostId ? { sourcePostId } : {}),
          ...(needsSourceImage && sourceMediaAssetId
            ? { sourceMediaAssetId }
            : {}),
        };

    try {
      const result = await submitGeneration.mutateAsync({
        registryEntryId: selectedModel.id,
        featureName,
        input,
      });
      setActiveJobId(result.id);
    } catch (error) {
      setGenerateError(
        error instanceof ApiError
          ? error.message
          : 'Generation could not be started. Please try again.',
      );
    }
  };

  const DomainIcon = DOMAIN_ICONS[domain];
  const isGenerating =
    activeJob &&
    ['submitted', 'processing', 'pending'].includes(activeJob.status);

  const generateDisabled =
    !selectedModel ||
    !prompt.trim() ||
    submitGeneration.isPending ||
    enhancePrompt.isPending ||
    hasInsufficientCredits ||
    (needsSourceImage && !hasSourceImage) ||
    (musicUsesCustomLyrics && !lyrics.trim()) ||
    (needsDuration &&
      maxDurationSec > 0 &&
      Number(durationSec) > maxDurationSec) ||
    (musicUsesCustomLyrics &&
      maxDurationSec > 0 &&
      Number(durationSec) > maxDurationSec);

  return (
    <div className="space-y-8 pb-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider dark:border-white/10 dark:bg-slate-900">
            <span
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full',
                theme.soft,
                theme.accent,
              )}
            >
              <DomainIcon className="h-3.5 w-3.5" />
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              {theme.label}
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {domain} Studio
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
              Craft prompts, pick a model, and generate assets that land in your
              Content Library as drafts — ready to publish or remix.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AiCreditWalletBadge />
          {returnTo ? (
            <Button asChild variant="outline" size="sm">
              <Link href={returnTo}>Back</Link>
            </Button>
          ) : null}
        </div>
      </header>

      <nav
        className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-slate-900/80"
        role="tablist"
        aria-label={`${domain} studio modes`}
      >
        {features.map((feature) => {
          const isActive = featureName === feature;
          return (
            <button
              key={feature}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setFeatureName(feature);
                if (feature !== 'imageToImage' && feature !== 'imageToVideo') {
                  clearSourceImage();
                }
              }}
              className={cn(
                'rounded-xl px-4 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5',
              )}
            >
              {CREATOR_STUDIO_FEATURE_LABELS[feature]}
            </button>
          );
        })}
      </nav>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-5">
          <StudioPanel title="Model" icon={<Zap className="h-4 w-4" />}>
            {loadingModels ? (
              <div className="flex items-center gap-2 py-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                Loading models…
              </div>
            ) : models.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active models for this feature. Add models in the admin
                console registry.
              </p>
            ) : (
              <div className="space-y-3">
                <SearchableSelect
                  value={selectedModelId ?? ''}
                  onChange={setSelectedModelId}
                  options={modelOptions}
                  placeholder="Select a model…"
                  searchPlaceholder="Search by name, credits, or limits…"
                  emptyMessage="No matching models"
                />
                {selectedModel ? (
                  <div className="flex flex-wrap gap-2">
                    <MetaPill
                      label="Credits"
                      value={String(selectedModel.creditsPerGen)}
                    />
                    <MetaPill
                      label="Est. time"
                      value={`~${selectedModel.avgGenTimeSec}s`}
                    />
                    <MetaPill
                      label="Resolution"
                      value={selectedModel.maxResolution}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </StudioPanel>

          {isMusic ? (
            <StudioPanel
              title="How should the song be written?"
              description="Choose whether Suno invents lyrics from your idea, or sings lyrics you provide."
              icon={<Music className="h-4 w-4" />}
            >
              <div
                className="grid gap-2 sm:grid-cols-2"
                role="tablist"
                aria-label="Music lyrics mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={musicUsesAiLyrics}
                  onClick={() => setMusicMode('aiLyrics')}
                  className={cn(
                    'rounded-xl border px-4 py-3 text-left transition',
                    musicUsesAiLyrics
                      ? 'border-brand-500 bg-brand-50 shadow-sm dark:border-brand-400 dark:bg-brand-500/10'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-white/5',
                  )}
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    AI writes lyrics
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Give a title or description. Suno creates the lyrics and
                    melody.
                  </p>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={musicUsesCustomLyrics}
                  onClick={() => setMusicMode('customLyrics')}
                  className={cn(
                    'rounded-xl border px-4 py-3 text-left transition',
                    musicUsesCustomLyrics
                      ? 'border-brand-500 bg-brand-50 shadow-sm dark:border-brand-400 dark:bg-brand-500/10'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-white/5',
                  )}
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    I have lyrics
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Paste your lyrics and style. Optionally set track length.
                  </p>
                </button>
              </div>
            </StudioPanel>
          ) : null}

          <StudioPanel
            title={
              isMusic
                ? musicUsesCustomLyrics
                  ? 'Style & vibe'
                  : 'Title or description'
                : 'Prompt'
            }
            description={
              isMusic
                ? musicUsesCustomLyrics
                  ? 'Genre, mood, and production style for your lyrics.'
                  : 'Describe the song you want. Suno will write lyrics from this.'
                : undefined
            }
            icon={<Sparkles className="h-4 w-4" />}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full text-xs"
                onClick={handleEnhancePrompt}
                disabled={!prompt.trim() || enhancePrompt.isPending}
              >
                {enhancePrompt.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                Enhance
              </Button>
            }
          >
            <Textarea
              value={prompt}
              onChange={(event) => {
                setPrompt(event.target.value);
                if (enhanceError) {
                  setEnhanceError(null);
                }
              }}
              rows={isMusic ? 4 : 5}
              className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
              placeholder={
                isMusic
                  ? musicUsesCustomLyrics
                    ? 'Romantic R&B, soft piano, warm evening atmosphere…'
                    : 'Cool evening love song about city lights and quiet promises…'
                  : 'Describe what you want to generate in vivid detail…'
              }
            />
            {enhanceError ? (
              <p className="text-xs text-rose-600">{enhanceError}</p>
            ) : null}
          </StudioPanel>

          {musicUsesCustomLyrics ? (
            <>
              <StudioPanel
                title="Track title"
                description="Optional — shown on the generated track."
                icon={<Music className="h-4 w-4" />}
              >
                <Input
                  value={trackTitle}
                  onChange={(event) => setTrackTitle(event.target.value)}
                  maxLength={80}
                  placeholder="Evening Promises"
                />
              </StudioPanel>
              <StudioPanel
                title="Your lyrics"
                description="These words are sung exactly as written."
                icon={<Music className="h-4 w-4" />}
              >
                <Textarea
                  value={lyrics}
                  onChange={(event) => {
                    setLyrics(event.target.value);
                    if (generateError) {
                      setGenerateError(null);
                    }
                  }}
                  rows={8}
                  className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
                  placeholder={`[Verse]\nCity lights fade into gold…\n\n[Chorus]\nStay with me tonight…`}
                />
              </StudioPanel>
            </>
          ) : null}

          {needsSourceImage ? (
            <StudioPanel
              title="Source image"
              icon={<ImageIcon className="h-4 w-4" />}
              description="Upload a file or choose from your content library"
            >
              <input
                ref={sourceFileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  void handleSourceUpload(event.target.files);
                }}
              />
              <ContentCreatorStudioSourcePicker
                preview={activeSourcePreview}
                libraryPosts={libraryImagePosts}
                selectedPostId={sourcePostId}
                uploadPending={uploadSourceImage.isPending}
                uploadError={sourceUploadError}
                onUploadClick={() => sourceFileInputRef.current?.click()}
                onSelectLibraryPost={selectLibrarySource}
                onClear={clearSourceImage}
              />
            </StudioPanel>
          ) : null}

          {!isMusic ? (
            <StudioPanel
              title="Output settings"
              icon={<Layers className="h-4 w-4" />}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Aspect ratio
                  </label>
                  {aspectRatios.length > 0 ? (
                    <SearchableSelect
                      value={aspectRatio}
                      onChange={setAspectRatio}
                      options={aspectRatioOptions}
                      placeholder="Select aspect ratio…"
                      searchPlaceholder="Search ratios…"
                      emptyMessage="No matching aspect ratios"
                    />
                  ) : (
                    <Input
                      value={aspectRatio}
                      onChange={(event) => setAspectRatio(event.target.value)}
                      placeholder="1:1"
                    />
                  )}
                </div>
                {needsDuration ? (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Duration (sec)
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={maxDurationSec > 0 ? maxDurationSec : undefined}
                      value={durationSec}
                      onChange={(event) => setDurationSec(event.target.value)}
                    />
                    {maxDurationSec > 0 ? (
                      <p className="text-xs text-slate-500">
                        Max {maxDurationSec}s for {selectedModel?.displayName}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </StudioPanel>
          ) : musicUsesCustomLyrics ? (
            <StudioPanel
              title="Output settings"
              icon={<Layers className="h-4 w-4" />}
            >
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Duration (sec)
                </label>
                <Input
                  type="number"
                  min={10}
                  max={maxDurationSec > 0 ? maxDurationSec : undefined}
                  value={durationSec}
                  onChange={(event) => setDurationSec(event.target.value)}
                />
                <p className="text-xs text-slate-500">
                  Optional. Max {maxDurationSec > 0 ? maxDurationSec : 360}s for{' '}
                  {selectedModel?.displayName ?? 'this model'}.
                </p>
              </div>
            </StudioPanel>
          ) : (
            <StudioPanel
              title="Output settings"
              icon={<Layers className="h-4 w-4" />}
            >
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Suno will invent lyrics from your description and choose a
                natural track length. Switch to{' '}
                <button
                  type="button"
                  className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                  onClick={() => setMusicMode('customLyrics')}
                >
                  I have lyrics
                </button>{' '}
                if you want to control the words or duration.
              </p>
            </StudioPanel>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
            <AiCreditWalletInline
              estimatedCost={estimatedGenerationCost}
              costLabel="Generation estimate"
            />
            <Button
              className="mt-4 w-full rounded-xl py-6 text-base font-semibold shadow-lg shadow-brand-500/20"
              onClick={handleGenerate}
              disabled={generateDisabled}
            >
              {submitGeneration.isPending ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-5 w-5" />
              )}
              Generate
            </Button>
            {hasInsufficientCredits ? (
              <p className="mt-2 text-center text-xs text-rose-600">
                Insufficient credits — top up to continue.
              </p>
            ) : null}
            {generateError ? (
              <p className="mt-2 text-center text-xs text-rose-600">
                {generateError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
          <section
            className={cn(
              'overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-slate-950',
              isGenerating && 'ring-2 ring-brand-500/30',
            )}
          >
            <div className="border-b border-slate-100 px-5 py-4 dark:border-white/10">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Canvas
              </h2>
              <p className="text-xs text-slate-500">
                Live preview of your latest generation
              </p>
            </div>

            <div className="p-5">
              {!activeJob ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 text-center dark:border-white/10 dark:bg-white/5">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                    <Sparkles className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-sm font-medium text-slate-900 dark:text-white">
                    Ready when you are
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Configure your prompt and hit Generate. Results appear here
                    with download and library actions.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <JobStatusBadge status={activeJob.status} />
                    <span className="text-sm text-slate-500">
                      {activeJob.displayName}
                    </span>
                  </div>

                  {isGenerating ? (
                    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl bg-slate-50 dark:bg-white/5">
                      <div className="relative">
                        <div className="h-14 w-14 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
                        <Sparkles className="absolute inset-0 m-auto h-5 w-5 text-brand-600" />
                      </div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Generating your asset…
                      </p>
                      <p className="text-xs text-slate-500">
                        Usually up to {activeJob.estimatedSeconds ?? 60} seconds
                      </p>
                    </div>
                  ) : null}

                  {activeJob.status === 'completed' && activeJob.output ? (
                    <div className="space-y-3">
                      <CreatorAssetViewer
                        url={activeJob.output.url}
                        mimeType={activeJob.output.mimeType}
                        fileName={activeJob.output.fileName}
                        title={activeJob.displayName}
                        postId={
                          activeJob.outputPostId ??
                          activeJob.output.postId ??
                          null
                        }
                        contentType={
                          activeJob.domain === 'Image'
                            ? 'image'
                            : activeJob.domain === 'Video'
                              ? 'video'
                              : activeJob.domain === 'Audio'
                                ? 'audio'
                                : undefined
                        }
                        metadata={[
                          { label: 'Model', value: activeJob.displayName },
                          {
                            label: 'Feature',
                            value:
                              CREATOR_STUDIO_FEATURE_LABELS[
                                activeJob.featureName as CreatorStudioFeature
                              ] ?? activeJob.featureName,
                          },
                          ...(activeJob.creditsCharged != null
                            ? [
                                {
                                  label: 'Credits',
                                  value: String(activeJob.creditsCharged),
                                },
                              ]
                            : []),
                        ]}
                      />
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full"
                      >
                        <Link
                          href={`/dashboard/content-creator/library/${
                            activeJob.outputPostId ??
                            activeJob.output.postId ??
                            ''
                          }`}
                        >
                          Open in library
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  ) : null}

                  {activeJob.errorMessage ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
                      {activeJob.errorMessage}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Recent jobs
                </h2>
                <p className="text-xs text-slate-500">
                  Click to revisit output
                </p>
              </div>
              <Clock3 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="space-y-1 p-3">
              {(recentJobs?.items ?? []).length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-slate-500">
                  No generations yet.
                </p>
              ) : (
                (recentJobs?.items ?? []).map((job) => {
                  const outputKind = job.output?.mimeType
                    ? assetKindFromMime(job.output.mimeType)
                    : null;
                  const isActive = activeJobId === job.id;

                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => setActiveJobId(job.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
                        isActive
                          ? 'bg-brand-50 ring-1 ring-brand-500/20 dark:bg-brand-500/10'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5',
                      )}
                    >
                      {job.output?.url && outputKind === 'image' ? (
                        <img
                          src={job.output.url}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-white/10"
                        />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-white/5">
                          <DomainIcon className="h-4 w-4" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">
                          {job.displayName}
                        </span>
                        <span className="text-xs capitalize text-slate-500">
                          {job.featureName.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </span>
                      <JobStatusBadge status={job.status} compact />
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StudioPanel({
  title,
  description,
  icon,
  action,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {icon ? (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              {icon}
            </span>
          ) : null}
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            ) : null}
          </div>
        </div>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function MetaPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs dark:border-white/10 dark:bg-white/5">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold text-slate-700 dark:text-slate-200">
        {value}
      </span>
    </span>
  );
}

function JobStatusBadge({
  status,
  compact,
}: {
  status: string;
  compact?: boolean;
}) {
  const tone =
    status === 'completed'
      ? 'green'
      : status === 'failed'
        ? 'red'
        : status === 'processing' ||
            status === 'pending' ||
            status === 'submitted'
          ? 'blue'
          : 'gray';

  return (
    <Badge tone={tone} className={cn('capitalize', compact && 'text-[10px]')}>
      {status}
    </Badge>
  );
}
