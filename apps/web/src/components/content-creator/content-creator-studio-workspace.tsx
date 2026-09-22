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
  Disc3,
  FolderOpen,
  ImageIcon,
  Layers,
  Loader2,
  Mic2,
  Music,
  Sparkles,
  UserRound,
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
import { ContentCreatorStudioLibrary } from './content-creator-studio-library';
import { YoutubeThumbnailStudioPanel } from './youtube-thumbnail-studio-panel';
import {
  assetKindFromMime,
  getPostPrimaryAsset,
  getPostPromptExcerpt,
} from './creator-asset-utils';

type StudioDomain = 'Image' | 'Video' | 'Audio';

const DOMAIN_FEATURES: Record<StudioDomain, CreatorStudioFeature[]> = {
  Image: ['textToImage', 'imageToImage', 'youtubeThumbnail'],
  Video: ['textToVideo', 'imageToVideo'],
  Audio: [
    'textToMusic',
    'generatePersona',
    'createMusicVideo',
    'generateMusicCover',
  ],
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
  const [musicMode, setMusicMode] = useState<
    'aiLyrics' | 'customLyrics' | 'instrumental'
  >('aiLyrics');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [durationSec, setDurationSec] = useState('8');
  const [vocalGender, setVocalGender] = useState<'' | 'm' | 'f'>('');
  const [negativeTags, setNegativeTags] = useState('');
  const [styleWeight, setStyleWeight] = useState('0.65');
  const [weirdnessConstraint, setWeirdnessConstraint] = useState('0.35');
  const [audioWeight, setAudioWeight] = useState('0.65');
  const [personaId, setPersonaId] = useState('');
  const [personaModel, setPersonaModel] = useState<
    '' | 'style_persona' | 'voice_persona'
  >('');
  const [showMusicAdvanced, setShowMusicAdvanced] = useState(false);
  const [personaName, setPersonaName] = useState('');
  const [personaDescription, setPersonaDescription] = useState('');
  const [sourceTrackPostId, setSourceTrackPostId] = useState<string | null>(
    null,
  );
  const [musicVideoAuthor, setMusicVideoAuthor] = useState('');
  const [musicVideoDomain, setMusicVideoDomain] = useState('');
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
  const [isDraftingLyrics, setIsDraftingLyrics] = useState(false);
  const [studioTab, setStudioTab] = useState<'generate' | 'library'>(
    'generate',
  );
  const sourceFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSourcePostId) {
      setSourcePostId(initialSourcePostId);
      setSourceTrackPostId(initialSourcePostId);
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
    featureName !== 'youtubeThumbnail',
  );
  const { data: libraryPosts } = useCreatorPosts(
    { page: 1, limit: 48, contentType: 'image', origin: 'studio' },
    domain === 'Image' || featureName === 'imageToVideo',
  );
  const { data: audioLibrary } = useCreatorPosts(
    { page: 1, limit: 48, contentType: 'audio', origin: 'studio' },
    domain === 'Audio',
  );
  const libraryContentType =
    domain === 'Image' ? 'image' : domain === 'Video' ? 'video' : 'audio';
  const { data: libraryMeta } = useCreatorPosts({
    page: 1,
    limit: 1,
    contentType: libraryContentType,
    origin: 'studio',
  });
  const libraryTotal = libraryMeta?.total ?? 0;
  const submitGeneration = useSubmitCreatorStudioGeneration();
  const uploadSourceImage = useUploadTenantMediaFiles();
  const enhancePrompt = useEnhanceCreatorStudioPrompt();
  const queryClient = useQueryClient();
  const { data: creditBalance } = useAiCreditBalance();
  const { data: activeJob } = useCreatorStudioJob(activeJobId);
  const { data: recentJobs } = useCreatorStudioJobs({ domain, limit: 6 });
  const { data: savedPersonaJobs } = useCreatorStudioJobs(
    {
      domain: 'Audio',
      featureName: 'generatePersona',
      status: 'completed',
      limit: 50,
    },
    domain === 'Audio',
  );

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
    if (activeJob?.status === 'completed') {
      void queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
      void queryClient.invalidateQueries({
        queryKey: ['content-creator', 'posts'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['content-creator', 'studio-jobs'],
      });
    }
  }, [activeJob?.status, activeJob?.outputPostId, queryClient]);

  const libraryRefreshKey =
    activeJob?.status === 'completed'
      ? (activeJob.outputPostId ?? activeJob.id)
      : null;

  const needsSourceImage =
    featureName === 'imageToImage' || featureName === 'imageToVideo';
  const needsDuration =
    featureName === 'textToVideo' || featureName === 'imageToVideo';
  const isMusic = featureName === 'textToMusic';
  const isGenerateLyrics = featureName === 'generateLyrics';
  const isGeneratePersona = featureName === 'generatePersona';
  const isMusicVideo = featureName === 'createMusicVideo';
  const isMusicCover = featureName === 'generateMusicCover';
  const isYoutubeThumbnail = featureName === 'youtubeThumbnail';
  const musicUsesCustomLyrics = isMusic && musicMode === 'customLyrics';
  const musicUsesInstrumental = isMusic && musicMode === 'instrumental';
  const musicUsesCustomMode = musicUsesCustomLyrics || musicUsesInstrumental;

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

  useEffect(() => {
    if (
      activeJob?.status === 'completed' &&
      activeJob.featureName === 'generatePersona' &&
      activeJob.outputPersonaId
    ) {
      setPersonaId(activeJob.outputPersonaId);
      if (activeJob.personaName?.trim()) {
        setPersonaName(activeJob.personaName.trim());
      }
      void queryClient.invalidateQueries({
        queryKey: ['content-creator', 'studio-jobs'],
      });
    }
  }, [
    activeJob?.status,
    activeJob?.featureName,
    activeJob?.outputPersonaId,
    activeJob?.personaName,
    queryClient,
  ]);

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

  const handleGenerateLyricsFromTheme = async () => {
    const theme = prompt.trim();
    if (!theme) {
      setEnhanceError(
        'Add a theme or description first, then generate lyrics.',
      );
      return;
    }

    setEnhanceError(null);
    setIsDraftingLyrics(true);

    // Lyrics drafting uses chat enhance — no registry model required.
    try {
      const result = await enhancePrompt.mutateAsync({
        prompt: theme,
        featureName: 'textToMusic',
        domain: 'Audio',
        target: 'lyrics',
        ...(selectedModel?.displayName
          ? { modelDisplayName: selectedModel.displayName }
          : {}),
      });
      const generated = result.prompt.trim();
      if (!generated) {
        setEnhanceError('Lyrics generation returned an empty result.');
        return;
      }
      setLyrics(generated);
      setMusicMode('customLyrics');
    } catch (error) {
      setEnhanceError(
        error instanceof ApiError
          ? error.message
          : 'Could not generate lyrics right now. Please try again.',
      );
    } finally {
      setIsDraftingLyrics(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedModel) {
      return;
    }

    const parsedDuration = Number(durationSec);
    if (isMusic && musicUsesCustomLyrics) {
      if (!lyrics.trim()) {
        setGenerateError(
          'Paste your lyrics, or generate them from your theme.',
        );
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

    const weightOrUndefined = (value: string) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    };

    const musicAdvanced = musicUsesCustomMode
      ? {
          ...(vocalGender ? { vocalGender } : {}),
          ...(negativeTags.trim() ? { negativeTags: negativeTags.trim() } : {}),
          ...(weightOrUndefined(styleWeight) != null
            ? { styleWeight: weightOrUndefined(styleWeight) }
            : {}),
          ...(weightOrUndefined(weirdnessConstraint) != null
            ? {
                weirdnessConstraint: weightOrUndefined(weirdnessConstraint),
              }
            : {}),
          ...(weightOrUndefined(audioWeight) != null
            ? { audioWeight: weightOrUndefined(audioWeight) }
            : {}),
          ...(personaId.trim()
            ? {
                personaId: personaId.trim(),
                ...(personaModel ? { personaModel } : {}),
              }
            : {}),
        }
      : {};

    let input: Record<string, unknown>;

    if (isMusic) {
      if (musicUsesInstrumental) {
        input = {
          musicMode: 'instrumental',
          prompt: prompt.trim(),
          title: (trackTitle.trim() || prompt.trim()).slice(0, 80),
          style: prompt.trim(),
          ...(maxDurationSec > 0 &&
          !Number.isNaN(parsedDuration) &&
          parsedDuration >= 10
            ? { durationSec: parsedDuration }
            : {}),
          ...musicAdvanced,
        };
      } else if (musicUsesCustomLyrics) {
        input = {
          musicMode: 'customLyrics',
          prompt: prompt.trim(),
          lyrics: lyrics.trim(),
          title: (trackTitle.trim() || prompt.trim()).slice(0, 80),
          style: prompt.trim(),
          ...(maxDurationSec > 0 &&
          !Number.isNaN(parsedDuration) &&
          parsedDuration >= 10
            ? { durationSec: parsedDuration }
            : {}),
          ...musicAdvanced,
        };
      } else {
        input = {
          musicMode: 'aiLyrics',
          prompt: prompt.trim(),
        };
      }
    } else if (isGenerateLyrics) {
      input = { prompt: prompt.trim() };
    } else if (isGeneratePersona) {
      input = {
        prompt: personaDescription.trim() || prompt.trim(),
        name: personaName.trim(),
        description: personaDescription.trim(),
        ...(prompt.trim() ? { style: prompt.trim() } : {}),
        ...(sourceTrackPostId ? { sourcePostId: sourceTrackPostId } : {}),
      };
    } else if (isMusicVideo) {
      input = {
        prompt: 'Music video',
        ...(sourceTrackPostId ? { sourcePostId: sourceTrackPostId } : {}),
        ...(musicVideoAuthor.trim() ? { author: musicVideoAuthor.trim() } : {}),
        ...(musicVideoDomain.trim()
          ? { domainName: musicVideoDomain.trim() }
          : {}),
      };
    } else if (isMusicCover) {
      input = {
        prompt: 'Music cover',
        ...(sourceTrackPostId ? { sourcePostId: sourceTrackPostId } : {}),
      };
    } else {
      input = {
        prompt,
        ...(aspectRatio ? { aspectRatio } : {}),
        ...(needsDuration ? { durationSec: parsedDuration } : {}),
        ...(needsSourceImage && sourcePostId ? { sourcePostId } : {}),
        ...(needsSourceImage && sourceMediaAssetId
          ? { sourceMediaAssetId }
          : {}),
      };
    }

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

  const audioTracks = useMemo(() => {
    return (audioLibrary?.items ?? []).filter(
      (post) => post.contentType === 'audio',
    );
  }, [audioLibrary?.items]);

  const personaSelectOptions = useMemo(() => {
    const options: Array<{
      value: string;
      label: string;
      description?: string;
    }> = [{ value: 'none', label: 'No persona' }];
    const seen = new Set<string>();

    for (const job of savedPersonaJobs?.items ?? []) {
      const id = job.outputPersonaId?.trim();
      if (!id || seen.has(id)) {
        continue;
      }
      seen.add(id);
      options.push({
        value: id,
        label: job.personaName?.trim() || 'Saved persona',
        description: `ID ${id.slice(0, 10)}…`,
      });
    }

    // Keep the currently selected persona visible even if it is not in history yet.
    if (personaId.trim() && !seen.has(personaId.trim())) {
      options.push({
        value: personaId.trim(),
        label: personaName.trim() || 'Current persona',
        description: `ID ${personaId.trim().slice(0, 10)}…`,
      });
    }

    return options;
  }, [savedPersonaJobs?.items, personaId, personaName]);

  useEffect(() => {
    if (!sourceTrackPostId || !isGeneratePersona) {
      return;
    }
    const track = audioTracks.find((item) => item.id === sourceTrackPostId);
    if (!track) {
      return;
    }
    if (!personaName.trim()) {
      setPersonaName((track.title || 'Studio persona').slice(0, 120));
    }
    if (!personaDescription.trim()) {
      const excerpt = getPostPromptExcerpt(track, 280);
      if (excerpt) {
        setPersonaDescription(excerpt);
      }
    }
  }, [
    sourceTrackPostId,
    isGeneratePersona,
    audioTracks,
    personaName,
    personaDescription,
  ]);

  const generateDisabled =
    !selectedModel ||
    submitGeneration.isPending ||
    enhancePrompt.isPending ||
    hasInsufficientCredits ||
    (needsSourceImage && !hasSourceImage) ||
    (isMusic && !prompt.trim()) ||
    (isGenerateLyrics && !prompt.trim()) ||
    (isGeneratePersona &&
      (!personaName.trim() ||
        !personaDescription.trim() ||
        !sourceTrackPostId)) ||
    ((isMusicVideo || isMusicCover) && !sourceTrackPostId) ||
    (!isMusic &&
      !isGenerateLyrics &&
      !isGeneratePersona &&
      !isMusicVideo &&
      !isMusicCover &&
      !prompt.trim()) ||
    (musicUsesCustomLyrics && !lyrics.trim()) ||
    (needsDuration &&
      maxDurationSec > 0 &&
      Number(durationSec) > maxDurationSec) ||
    (musicUsesCustomMode &&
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
              Switch between Generate and your {domain.toLowerCase()} library to
              create, remix, download, or publish assets.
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

      <div
        className="flex w-full max-w-lg flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-slate-900/80"
        role="tablist"
        aria-label={`${domain} studio sections`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'generate'}
          onClick={() => setStudioTab('generate')}
          className={cn(
            'inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition',
            studioTab === 'generate'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5',
          )}
        >
          <Sparkles className="h-4 w-4" />
          Generate
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioTab === 'library'}
          onClick={() => setStudioTab('library')}
          className={cn(
            'inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition',
            studioTab === 'library'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5',
          )}
        >
          <FolderOpen className="h-4 w-4" />
          {domain} library
          {libraryTotal > 0 ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                studioTab === 'library'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
              )}
            >
              {libraryTotal}
            </span>
          ) : null}
        </button>
      </div>

      {studioTab === 'generate' ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-950 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Generation mode
                </p>
                <p className="mt-0.5 text-sm text-slate-500">
                  Choose how you want to create in this studio
                </p>
              </div>
            </div>
            <nav
              className="flex w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5"
              role="tablist"
              aria-label={`${domain} generation modes`}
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
                      if (
                        feature !== 'imageToImage' &&
                        feature !== 'imageToVideo'
                      ) {
                        clearSourceImage();
                      }
                    }}
                    className={cn(
                      'flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition sm:flex-none sm:min-w-[9.5rem]',
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white',
                    )}
                  >
                    {CREATOR_STUDIO_FEATURE_LABELS[feature]}
                  </button>
                );
              })}
            </nav>
          </div>

          {isYoutubeThumbnail ? (
            <YoutubeThumbnailStudioPanel />
          ) : (
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="min-w-0 space-y-5">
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
                            value={selectedModel.maxResolution ?? '—'}
                          />
                        </div>
                      ) : null}
                    </div>
                  )}
                </StudioPanel>

                {isMusic ? (
                  <StudioPanel
                    title="How should the song be written?"
                    description="Choose AI lyrics, your own lyrics, or a pure instrumental."
                    icon={<Music className="h-4 w-4" />}
                  >
                    <div
                      className="grid gap-2 sm:grid-cols-3"
                      role="tablist"
                      aria-label="Music generation mode"
                    >
                      {(
                        [
                          {
                            id: 'aiLyrics' as const,
                            title: 'AI writes lyrics',
                            body: 'Describe the song. AI invents lyrics and melody.',
                          },
                          {
                            id: 'customLyrics' as const,
                            title: 'Custom lyrics',
                            body: 'Paste or generate lyrics, then control style & vocals.',
                          },
                          {
                            id: 'instrumental' as const,
                            title: 'Instrumental',
                            body: 'Custom mode without vocals — style & title only.',
                          },
                        ] as const
                      ).map((mode) => {
                        const selected = musicMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setMusicMode(mode.id)}
                            className={cn(
                              'rounded-xl border px-4 py-3 text-left transition',
                              selected
                                ? 'border-brand-500 bg-brand-50 shadow-sm dark:border-brand-400 dark:bg-brand-500/10'
                                : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-white/5',
                            )}
                          >
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {mode.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              {mode.body}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </StudioPanel>
                ) : null}

                {isGeneratePersona || isMusicVideo || isMusicCover ? (
                  <StudioPanel
                    title="Source track"
                    description="Pick a completed studio track. Task and audio IDs are resolved automatically."
                    icon={<Disc3 className="h-4 w-4" />}
                  >
                    {audioTracks.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No studio tracks yet. Generate music in{' '}
                        <button
                          type="button"
                          className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                          onClick={() => setFeatureName('textToMusic')}
                        >
                          Text to Music
                        </button>{' '}
                        first.
                      </p>
                    ) : (
                      <div className="grid max-h-64 gap-2 overflow-y-auto">
                        {audioTracks.map((post) => {
                          const selected = sourceTrackPostId === post.id;
                          const asset = getPostPrimaryAsset(post);
                          const excerpt = getPostPromptExcerpt(post);
                          return (
                            <button
                              key={post.id}
                              type="button"
                              onClick={() => setSourceTrackPostId(post.id)}
                              className={cn(
                                'flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                                selected
                                  ? 'border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10'
                                  : 'border-slate-200/80 hover:border-slate-300 dark:border-white/10',
                              )}
                            >
                              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <Music className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">
                                  {post.title ||
                                    asset?.fileName ||
                                    'Studio track'}
                                </span>
                                {excerpt ? (
                                  <span className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                    {excerpt}
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </StudioPanel>
                ) : null}

                {isGeneratePersona ? (
                  <>
                    <StudioPanel
                      title="Persona name"
                      description="A short label you can reuse in Text to Music custom mode."
                      icon={<UserRound className="h-4 w-4" />}
                    >
                      <Input
                        value={personaName}
                        onChange={(event) => setPersonaName(event.target.value)}
                        maxLength={120}
                        placeholder="Midnight Neo-Soul Vocalist"
                      />
                    </StudioPanel>
                    <StudioPanel
                      title="Persona description"
                      description="Describe vocal tone, genre leanings, and signature style."
                      icon={<Mic2 className="h-4 w-4" />}
                    >
                      <Textarea
                        value={personaDescription}
                        onChange={(event) =>
                          setPersonaDescription(event.target.value)
                        }
                        rows={4}
                        className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
                        placeholder="Warm mid-range vocals, intimate neo-soul phrasing, soft falsetto, late-night production…"
                      />
                    </StudioPanel>
                    <StudioPanel
                      title="Optional style hint"
                      description="Helps steer the persona extraction."
                      icon={<Sparkles className="h-4 w-4" />}
                    >
                      <Input
                        value={prompt}
                        onChange={(event) => setPrompt(event.target.value)}
                        placeholder="Neo-soul, R&B, intimate"
                      />
                    </StudioPanel>
                  </>
                ) : null}

                {isMusicVideo ? (
                  <StudioPanel
                    title="Watermark (optional)"
                    description="Author and domain overlays on the generated music video."
                    icon={<Video className="h-4 w-4" />}
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Author
                        </label>
                        <Input
                          value={musicVideoAuthor}
                          onChange={(event) =>
                            setMusicVideoAuthor(event.target.value)
                          }
                          maxLength={50}
                          placeholder="Artist name"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Domain
                        </label>
                        <Input
                          value={musicVideoDomain}
                          onChange={(event) =>
                            setMusicVideoDomain(event.target.value)
                          }
                          maxLength={50}
                          placeholder="yourbrand.com"
                        />
                      </div>
                    </div>
                  </StudioPanel>
                ) : null}

                {isMusicCover ? (
                  <StudioPanel
                    title="Music cover"
                    description="Creates a new interpretation of the selected track. One cover per original task."
                    icon={<Disc3 className="h-4 w-4" />}
                  >
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Select a source track above, then generate. The cover
                      keeps the core identity while introducing a fresh style
                      variation.
                    </p>
                  </StudioPanel>
                ) : null}

                {!isGeneratePersona && !isMusicVideo && !isMusicCover ? (
                  <StudioPanel
                    title={
                      isMusic
                        ? musicUsesCustomMode
                          ? 'Style & vibe'
                          : 'Title or description'
                        : isGenerateLyrics
                          ? 'Lyrics theme'
                          : 'Prompt'
                    }
                    description={
                      isMusic
                        ? musicUsesCustomMode
                          ? 'Genre, mood, and production style (required in custom mode).'
                          : 'Describe the song you want. AI will write lyrics from this.'
                        : isGenerateLyrics
                          ? 'Theme, mood, genre feel, and story — up to ~200 characters works best.'
                          : undefined
                    }
                    icon={<Sparkles className="h-4 w-4" />}
                    action={
                      <div className="flex flex-wrap items-center gap-2">
                        {isMusic ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-full text-xs"
                            onClick={handleGenerateLyricsFromTheme}
                            disabled={
                              !prompt.trim() ||
                              isDraftingLyrics ||
                              enhancePrompt.isPending
                            }
                          >
                            {isDraftingLyrics ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Mic2 className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            Generate lyrics
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-full text-xs"
                          onClick={handleEnhancePrompt}
                          disabled={
                            !prompt.trim() ||
                            enhancePrompt.isPending ||
                            isDraftingLyrics
                          }
                        >
                          {enhancePrompt.isPending && !isDraftingLyrics ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Enhance
                        </Button>
                      </div>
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
                      rows={isMusic || isGenerateLyrics ? 4 : 5}
                      className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
                      placeholder={
                        isMusic
                          ? musicUsesCustomMode
                            ? 'Romantic R&B, soft piano, warm evening atmosphere…'
                            : 'Cool evening love song about city lights and quiet promises…'
                          : isGenerateLyrics
                            ? 'Upbeat pop song about summer love and late-night drives…'
                            : 'Describe what you want to generate in vivid detail…'
                      }
                    />
                    {enhanceError ? (
                      <p className="text-xs text-rose-600">{enhanceError}</p>
                    ) : null}
                  </StudioPanel>
                ) : null}

                {musicUsesCustomLyrics || musicUsesInstrumental ? (
                  <StudioPanel
                    title="Track title"
                    description="Required in custom mode — shown on the generated track."
                    icon={<Music className="h-4 w-4" />}
                  >
                    <Input
                      value={trackTitle}
                      onChange={(event) => setTrackTitle(event.target.value)}
                      maxLength={80}
                      placeholder="Evening Promises"
                    />
                  </StudioPanel>
                ) : null}

                {musicUsesCustomLyrics ? (
                  <StudioPanel
                    title="Your lyrics"
                    description="These words are sung as written. Use Generate lyrics above to draft them from your style theme."
                    icon={<Mic2 className="h-4 w-4" />}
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
                ) : null}

                {musicUsesCustomMode ? (
                  <StudioPanel
                    title="Custom controls"
                    description="Fine-tune vocals, style adherence, and optional persona."
                    icon={<Layers className="h-4 w-4" />}
                    action={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => setShowMusicAdvanced((open) => !open)}
                      >
                        {showMusicAdvanced ? 'Hide' : 'Show'}
                      </Button>
                    }
                  >
                    {showMusicAdvanced ? (
                      <div className="space-y-4">
                        {!musicUsesInstrumental ? (
                          <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Vocal gender
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {(
                                [
                                  { id: '' as const, label: 'Auto' },
                                  { id: 'm' as const, label: 'Male' },
                                  { id: 'f' as const, label: 'Female' },
                                ] as const
                              ).map((option) => (
                                <button
                                  key={option.label}
                                  type="button"
                                  onClick={() => setVocalGender(option.id)}
                                  className={cn(
                                    'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                                    vocalGender === option.id
                                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-200'
                                      : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300',
                                  )}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                            <p className="text-xs text-slate-500">
                              Increases probability only — not a hard guarantee.
                            </p>
                          </div>
                        ) : null}
                        <div className="grid gap-3 sm:grid-cols-3">
                          {(
                            [
                              {
                                label: 'Style weight',
                                value: styleWeight,
                                set: setStyleWeight,
                              },
                              {
                                label: 'Weirdness',
                                value: weirdnessConstraint,
                                set: setWeirdnessConstraint,
                              },
                              {
                                label: 'Audio weight',
                                value: audioWeight,
                                set: setAudioWeight,
                              },
                            ] as const
                          ).map((field) => (
                            <div key={field.label} className="space-y-2">
                              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                {field.label}
                              </label>
                              <Input
                                type="number"
                                min={0}
                                max={1}
                                step={0.01}
                                value={field.value}
                                onChange={(event) =>
                                  field.set(event.target.value)
                                }
                              />
                            </div>
                          ))}
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Negative tags
                          </label>
                          <Input
                            value={negativeTags}
                            onChange={(event) =>
                              setNegativeTags(event.target.value)
                            }
                            placeholder="screaming, distorted vocals, harsh noise"
                          />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Persona
                            </label>
                            <SearchableSelect
                              value={personaId.trim() ? personaId : 'none'}
                              onChange={(value) => {
                                if (value === 'none') {
                                  setPersonaId('');
                                  return;
                                }
                                setPersonaId(value);
                                const selected = personaSelectOptions.find(
                                  (option) => option.value === value,
                                );
                                if (
                                  selected &&
                                  selected.value !== 'none' &&
                                  selected.label !== 'Current persona'
                                ) {
                                  setPersonaName(selected.label);
                                }
                              }}
                              options={personaSelectOptions}
                              placeholder="Select a saved persona…"
                              searchPlaceholder="Search personas…"
                              emptyMessage="No saved personas yet"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Persona model
                            </label>
                            <SearchableSelect
                              value={personaModel || 'none'}
                              onChange={(value) =>
                                setPersonaModel(
                                  value === 'none'
                                    ? ''
                                    : (value as
                                        | 'style_persona'
                                        | 'voice_persona'),
                                )
                              }
                              options={[
                                { value: 'none', label: 'None' },
                                {
                                  value: 'style_persona',
                                  label: 'Style persona',
                                },
                                {
                                  value: 'voice_persona',
                                  label: 'Voice persona',
                                },
                              ]}
                              placeholder="Optional"
                              searchPlaceholder="Search…"
                              emptyMessage="No options"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Vocal gender, style weights, negative tags, and persona
                        reuse. Expand to edit.
                      </p>
                    )}
                  </StudioPanel>
                ) : null}

                {needsSourceImage ? (
                  <StudioPanel
                    title="Source image"
                    icon={<ImageIcon className="h-4 w-4" />}
                    description="Upload a file or choose from your Image Studio library"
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

                {!isMusic &&
                !isGenerateLyrics &&
                !isGeneratePersona &&
                !isMusicVideo &&
                !isMusicCover ? (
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
                            onChange={(event) =>
                              setAspectRatio(event.target.value)
                            }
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
                            max={
                              maxDurationSec > 0 ? maxDurationSec : undefined
                            }
                            value={durationSec}
                            onChange={(event) =>
                              setDurationSec(event.target.value)
                            }
                          />
                          {maxDurationSec > 0 ? (
                            <p className="text-xs text-slate-500">
                              Max {maxDurationSec}s for{' '}
                              {selectedModel?.displayName}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </StudioPanel>
                ) : musicUsesCustomMode ? (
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
                        Optional (V5.5). Max{' '}
                        {maxDurationSec > 0 ? maxDurationSec : 360}s for{' '}
                        {selectedModel?.displayName ?? 'this model'}.
                      </p>
                    </div>
                  </StudioPanel>
                ) : isMusic ? (
                  <StudioPanel
                    title="Output settings"
                    icon={<Layers className="h-4 w-4" />}
                  >
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      AI invents lyrics from your description and chooses a
                      natural track length. Switch to{' '}
                      <button
                        type="button"
                        className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                        onClick={() => setMusicMode('customLyrics')}
                      >
                        Custom lyrics
                      </button>{' '}
                      or{' '}
                      <button
                        type="button"
                        className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                        onClick={() => setMusicMode('instrumental')}
                      >
                        Instrumental
                      </button>{' '}
                      for full custom control.
                    </p>
                  </StudioPanel>
                ) : null}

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
                    {isGeneratePersona
                      ? 'Save persona'
                      : isMusicVideo
                        ? 'Create music video'
                        : isMusicCover
                          ? 'Generate cover'
                          : isGenerateLyrics
                            ? 'Generate lyrics'
                            : 'Generate'}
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

              <div className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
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
                          Configure your prompt and hit Generate. Results appear
                          here and are saved to this studio&apos;s library. Open
                          the Library tab anytime to browse them.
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
                              Usually up to {activeJob.estimatedSeconds ?? 60}{' '}
                              seconds
                            </p>
                          </div>
                        ) : null}

                        {activeJob.status === 'completed' &&
                        activeJob.outputText ? (
                          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                Generated lyrics
                              </p>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setLyrics(activeJob.outputText ?? '');
                                  setMusicMode('customLyrics');
                                  setFeatureName('textToMusic');
                                }}
                              >
                                Use in Text to Music
                              </Button>
                            </div>
                            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                              {activeJob.outputText}
                            </pre>
                          </div>
                        ) : null}

                        {activeJob.status === 'completed' &&
                        activeJob.outputPersonaId ? (
                          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              Persona saved
                            </p>
                            <div className="space-y-1">
                              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                {activeJob.personaName?.trim() ||
                                  personaName.trim() ||
                                  'Saved persona'}
                              </p>
                              <code className="block break-all rounded-lg bg-white px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                                {activeJob.outputPersonaId}
                              </code>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPersonaId(activeJob.outputPersonaId ?? '');
                                if (activeJob.personaName?.trim()) {
                                  setPersonaName(activeJob.personaName.trim());
                                }
                                setFeatureName('textToMusic');
                                setMusicMode('customLyrics');
                                setShowMusicAdvanced(true);
                              }}
                            >
                              Use in Text to Music
                            </Button>
                          </div>
                        ) : null}

                        {activeJob.status === 'completed' &&
                        activeJob.output ? (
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
                              mediaAssetId={
                                activeJob.output.mediaAssetId ?? null
                              }
                              contentType={
                                activeJob.featureName === 'createMusicVideo'
                                  ? 'video'
                                  : activeJob.featureName ===
                                      'generateMusicCover'
                                    ? 'image'
                                    : activeJob.domain === 'Image'
                                      ? 'image'
                                      : activeJob.domain === 'Video'
                                        ? 'video'
                                        : activeJob.domain === 'Audio'
                                          ? 'audio'
                                          : undefined
                              }
                              metadata={[
                                {
                                  label: 'Model',
                                  value: activeJob.displayName,
                                },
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
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => setStudioTab('library')}
                              >
                                <FolderOpen className="mr-2 h-4 w-4" />
                                Open library
                              </Button>
                              <Button asChild size="sm" className="flex-1">
                                <Link
                                  href={`/dashboard/content-creator/library/${
                                    activeJob.outputPostId ??
                                    activeJob.output.postId ??
                                    ''
                                  }`}
                                >
                                  View details
                                  <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                              </Button>
                            </div>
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
                                {job.featureName
                                  .replace(/([A-Z])/g, ' $1')
                                  .trim()}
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
          )}
        </div>
      ) : (
        <ContentCreatorStudioLibrary
          domain={domain}
          refreshKey={libraryRefreshKey}
        />
      )}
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
