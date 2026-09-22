'use client';

import {
  useAiCreditBalance,
  useSuggestYoutubeThumbnailHeadlines,
  useSubmitYoutubeThumbnail,
  useUploadTenantMediaFiles,
  useYoutubeThumbnailCatalog,
  useYoutubeThumbnailJob,
  type YoutubeThumbnailSubmitInput,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { AiCreditWalletInline } from '../ai-credits/ai-credit-wallet';
import {
  Badge,
  Button,
  Dialog,
  Input,
  SearchableSelect,
  Textarea,
  cn,
} from '@saas/ui';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  ImagePlus,
  Loader2,
  MonitorPlay,
  Sparkles,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveApiAssetUrl } from '../../lib/property-utils';

const FALLBACK_EMOTIONS = [
  'Curious',
  'Excited',
  'Surprised',
  'Inspired',
] as const;
const FALLBACK_STYLES = [
  'Bold Viral',
  'Face Reaction',
  'Clean Premium',
  'Business Authority',
  'Educational Explainer',
  'Dramatic Story',
  'Luxury / Cinematic',
  'Product Focus',
  'Comparison / Before-After',
] as const;
const FALLBACK_ASPECT_RATIOS = [
  { value: '16:9', label: 'YouTube · 16:9' },
  { value: '9:16', label: 'Shorts Cover · 9:16' },
] as const;
const FALLBACK_VARIATIONS = [1, 2, 4] as const;

type SelectOption = { value: string; label: string };

function normalizeAspectRatioOptions(
  raw: Array<string | { ratio?: string; label?: string }> | undefined,
): SelectOption[] {
  if (!raw?.length) return [...FALLBACK_ASPECT_RATIOS];
  const options: SelectOption[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      options.push({ value: item.trim(), label: item.trim() });
      continue;
    }
    if (item && typeof item === 'object') {
      const value = typeof item.ratio === 'string' ? item.ratio.trim() : '';
      if (!value) continue;
      const label =
        typeof item.label === 'string' && item.label.trim()
          ? item.label.trim()
          : value;
      options.push({ value, label });
    }
  }
  return options.length ? options : [...FALLBACK_ASPECT_RATIOS];
}

type AssetSlot = 'person' | 'logo' | 'reference';

type UploadedAsset = {
  url: string;
  previewUrl: string;
  fileName: string;
};

function newRequestKey() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `yt-thumb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export function YoutubeThumbnailStudioPanel() {
  const queryClient = useQueryClient();
  const { data: catalog, isLoading: catalogLoading } =
    useYoutubeThumbnailCatalog();
  const suggestHeadlines = useSuggestYoutubeThumbnailHeadlines();
  const submitThumbnail = useSubmitYoutubeThumbnail();
  const uploadMedia = useUploadTenantMediaFiles();
  const { data: creditBalance } = useAiCreditBalance();

  const aspectRatioOptions = useMemo(
    () => normalizeAspectRatioOptions(catalog?.aspectRatios),
    [catalog?.aspectRatios],
  );
  const emotionOptions = useMemo(
    () =>
      (catalog?.emotions?.length
        ? catalog.emotions
        : [...FALLBACK_EMOTIONS]
      ).map((item) => ({ value: item, label: item })),
    [catalog?.emotions],
  );
  const styleOptions = useMemo(
    () =>
      (catalog?.styles?.length ? catalog.styles : [...FALLBACK_STYLES]).map(
        (item) => ({ value: item, label: item }),
      ),
    [catalog?.styles],
  );
  const variationOptions = useMemo(
    () =>
      (catalog?.variationCounts?.length
        ? catalog.variationCounts
        : [...FALLBACK_VARIATIONS]
      ).map((count) => ({
        value: String(count),
        label: `${count}×`,
        description:
          count === 1 ? 'Single thumbnail' : `${count} alternate layouts`,
      })),
    [catalog?.variationCounts],
  );
  const creditsPerVariation = catalog?.creditsPerVariationEstimate ?? 1;
  const suggestTitleCredits = catalog?.suggestTitleCredits ?? 0.1;

  const [topic, setTopic] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [emotion, setEmotion] = useState<string>(FALLBACK_EMOTIONS[0]);
  const [style, setStyle] = useState<string>(FALLBACK_STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<string>('16:9');
  const [variations, setVariations] = useState<1 | 2 | 4>(2);
  const [headline, setHeadline] = useState('');
  const [titleOptions, setTitleOptions] = useState<
    Array<{ text: string; role: string; reason: string }>
  >([]);
  const [originalTitleSnapshot, setOriginalTitleSnapshot] = useState<
    string | null
  >(null);
  const [selectedTitleKey, setSelectedTitleKey] = useState<
    'original' | string | null
  >(null);
  const [includeTextOverlay, setIncludeTextOverlay] = useState(true);
  const [preservePerson, setPreservePerson] = useState(true);
  const [userNotes, setUserNotes] = useState('');
  const [personAsset, setPersonAsset] = useState<UploadedAsset | null>(null);
  const [logoAsset, setLogoAsset] = useState<UploadedAsset | null>(null);
  const [referenceAsset, setReferenceAsset] = useState<UploadedAsset | null>(
    null,
  );
  const [uploadSlot, setUploadSlot] = useState<AssetSlot | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const personInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);

  const { data: activeJob } = useYoutubeThumbnailJob(activeJobId);

  useEffect(() => {
    if (!catalog) return;
    if (
      emotionOptions.length &&
      !emotionOptions.some((option) => option.value === emotion)
    ) {
      setEmotion(emotionOptions[0].value);
    }
    if (
      styleOptions.length &&
      !styleOptions.some((option) => option.value === style)
    ) {
      setStyle(styleOptions[0].value);
    }
    if (
      aspectRatioOptions.length &&
      !aspectRatioOptions.some((option) => option.value === aspectRatio)
    ) {
      setAspectRatio(aspectRatioOptions[0].value);
    }
    if (
      variationOptions.length &&
      !variationOptions.some((option) => option.value === String(variations))
    ) {
      const next = Number(variationOptions[0].value);
      if (next === 1 || next === 2 || next === 4) {
        setVariations(next);
      }
    }
  }, [
    catalog,
    emotion,
    style,
    aspectRatio,
    variations,
    emotionOptions,
    styleOptions,
    aspectRatioOptions,
    variationOptions,
  ]);

  const estimatedCredits = variations * creditsPerVariation;
  const walletBalance = Number(creditBalance?.balance ?? 0);
  const insufficientCredits =
    estimatedCredits > 0 && walletBalance < estimatedCredits;
  const insufficientSuggestCredits =
    suggestTitleCredits > 0 && walletBalance < suggestTitleCredits;

  const activeTitle = videoTitle.trim() || headline.trim();

  const applyTitleSelection = useCallback(
    (text: string, key: 'original' | string) => {
      const next = text.trim();
      setVideoTitle(next);
      if (includeTextOverlay) {
        setHeadline(next);
      }
      setSelectedTitleKey(key);
      setSuggestError(null);
    },
    [includeTextOverlay],
  );

  const isBusy =
    suggestHeadlines.isPending ||
    submitThumbnail.isPending ||
    uploadMedia.isPending ||
    activeJob?.status === 'queued' ||
    activeJob?.status === 'processing';

  const outputUrls = useMemo(() => {
    const fromJob = activeJob?.outputUrls?.filter(Boolean) ?? [];
    if (fromJob.length) return fromJob;
    return (
      activeJob?.variations
        ?.filter((v) => v.status === 'READY' && v.outputAssetId)
        .map((v) => v.outputAssetId as string) ?? []
    );
  }, [activeJob]);

  // Finished thumbnails are written to the creator library, so refresh it
  // (and the credit balance) once the job settles.
  useEffect(() => {
    if (activeJob?.status !== 'completed') return;
    void queryClient.invalidateQueries({ queryKey: ['ai', 'credits'] });
    void queryClient.invalidateQueries({
      queryKey: ['content-creator', 'posts'],
    });
  }, [activeJob?.status, queryClient]);

  const previewUrls = useMemo(
    () => outputUrls.map((url) => resolveApiAssetUrl(url) || url),
    [outputUrls],
  );
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Keep the lightbox valid when a new job replaces the current outputs.
  useEffect(() => {
    setPreviewIndex(null);
  }, [activeJobId]);

  const showPreviewAt = useCallback(
    (index: number) => {
      if (!previewUrls.length) return;
      const total = previewUrls.length;
      setPreviewIndex(((index % total) + total) % total);
    },
    [previewUrls.length],
  );

  useEffect(() => {
    if (previewIndex === null || previewUrls.length < 2) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') showPreviewAt(previewIndex - 1);
      if (event.key === 'ArrowRight') showPreviewAt(previewIndex + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewIndex, previewUrls.length, showPreviewAt]);

  const handleUpload = useCallback(
    async (slot: AssetSlot, files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setUploadError('Please upload an image file (PNG, JPG, WebP).');
        return;
      }
      setUploadSlot(slot);
      setUploadError(null);
      try {
        const uploaded = await uploadMedia.mutateAsync({ files: [file] });
        const asset = uploaded[0];
        if (!asset?.url) {
          setUploadError('Upload succeeded but no URL was returned.');
          return;
        }
        const absoluteUrl = resolveApiAssetUrl(asset.url) || asset.url;
        const next: UploadedAsset = {
          url: absoluteUrl,
          previewUrl: absoluteUrl,
          fileName: asset.fileName ?? file.name,
        };
        if (slot === 'person') setPersonAsset(next);
        if (slot === 'logo') setLogoAsset(next);
        if (slot === 'reference') setReferenceAsset(next);
      } catch (error) {
        setUploadError(errorMessage(error, 'Could not upload image.'));
      } finally {
        setUploadSlot(null);
        const ref =
          slot === 'person'
            ? personInputRef
            : slot === 'logo'
              ? logoInputRef
              : referenceInputRef;
        if (ref.current) ref.current.value = '';
      }
    },
    [uploadMedia],
  );

  const handleSuggestTitles = async () => {
    const trimmed = topic.trim();
    if (!trimmed) {
      setSuggestError('Enter a topic before suggesting titles.');
      return;
    }
    if (insufficientSuggestCredits) {
      setSuggestError(
        `Not enough credits. Suggesting titles costs ${suggestTitleCredits} credits.`,
      );
      return;
    }
    setSuggestError(null);
    setFormError(null);
    const snapshot = activeTitle;
    try {
      const result = await suggestHeadlines.mutateAsync({
        topic: trimmed,
        style,
        emotion,
        videoTitle: snapshot || undefined,
        intent: snapshot ? 'refine' : 'suggest',
        existingHeadline: snapshot || undefined,
      });
      const options = (result.options ?? [])
        .slice(0, 3)
        .filter((option) => option.text?.trim());
      setTitleOptions(options);
      setOriginalTitleSnapshot(snapshot || null);
      setSelectedTitleKey(null);
      const primary =
        options.find((o) => o.role === 'primary')?.text ?? options[0]?.text;
      if (primary && !snapshot) {
        applyTitleSelection(primary, primary);
      }
    } catch (error) {
      setSuggestError(
        errorMessage(error, 'Could not suggest titles. Try again.'),
      );
    }
  };

  const handleGenerate = async () => {
    const trimmedTopic = topic.trim();
    if (!trimmedTopic) {
      setFormError('Topic is required.');
      return;
    }
    const overlayHeadline = (headline.trim() || videoTitle.trim()).trim();
    if (includeTextOverlay && !overlayHeadline) {
      setFormError('Add a title, or turn off overlay before generating.');
      return;
    }
    if (insufficientCredits) {
      setFormError(
        `Not enough credits. This run needs ~${estimatedCredits} credits.`,
      );
      return;
    }

    setFormError(null);
    const mode: YoutubeThumbnailSubmitInput['mode'] = personAsset
      ? 'image'
      : 'idea';
    const payload: YoutubeThumbnailSubmitInput = {
      mode,
      topic: trimmedTopic,
      emotion,
      style,
      aspectRatio,
      variations,
      includeTextOverlay,
      headline: includeTextOverlay ? overlayHeadline : undefined,
      headlineMode: 'exact',
      videoTitle: videoTitle.trim() || overlayHeadline || undefined,
      userNotes: userNotes.trim() || undefined,
      imageUrl: personAsset?.url,
      logoUrl: logoAsset?.url,
      referenceImageUrl: referenceAsset?.url,
      referenceType: referenceAsset ? 'object' : undefined,
      textRendering: 'model',
      preservePerson: Boolean(personAsset) && preservePerson,
      requestKey: newRequestKey(),
    };

    try {
      const submitted = await submitThumbnail.mutateAsync(payload);
      setActiveJobId(submitted.jobId);
    } catch (error) {
      setFormError(
        errorMessage(error, 'Could not start thumbnail generation.'),
      );
    }
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div className="min-w-0 space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="mb-4 flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
              <MonitorPlay className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Thumbnail brief
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Describe the video idea. We generate high-CTR artwork with
                integrated typography.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Topic <span className="text-red-500">*</span>
              </span>
              <Textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                rows={3}
                placeholder="e.g. Why Nigerian markets are flooded with Chinese goods"
                disabled={isBusy}
                className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <SearchableSelect
                label="Emotion"
                value={emotion}
                onChange={setEmotion}
                options={emotionOptions}
                placeholder="Select emotion…"
                searchPlaceholder="Search emotions…"
                emptyMessage="No matching emotions"
                disabled={isBusy || catalogLoading}
              />
              <SearchableSelect
                label="Style"
                value={style}
                onChange={setStyle}
                options={styleOptions}
                placeholder="Select style…"
                searchPlaceholder="Search styles…"
                emptyMessage="No matching styles"
                disabled={isBusy || catalogLoading}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SearchableSelect
                label="Aspect ratio"
                value={aspectRatio}
                onChange={setAspectRatio}
                options={aspectRatioOptions}
                placeholder="Select aspect ratio…"
                searchPlaceholder="Search ratios…"
                emptyMessage="No matching aspect ratios"
                disabled={isBusy}
              />
              <SearchableSelect
                label="Variations"
                value={String(variations)}
                onChange={(value) => {
                  const next = Number(value);
                  if (next === 1 || next === 2 || next === 4) {
                    setVariations(next);
                  }
                }}
                options={variationOptions}
                placeholder="Select variations…"
                searchPlaceholder="Search…"
                emptyMessage="No matching options"
                disabled={isBusy}
              />
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Creative notes (optional)
              </span>
              <Textarea
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                rows={2}
                placeholder="Must include red accent, avoid busy backgrounds…"
                disabled={isBusy}
                className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <Type className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Title
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Write your own, or generate up to 3 AI titles and pick one.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  className="rounded border-slate-300"
                  checked={includeTextOverlay}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setIncludeTextOverlay(enabled);
                    if (enabled && !headline.trim() && videoTitle.trim()) {
                      setHeadline(videoTitle);
                    }
                  }}
                  disabled={isBusy}
                />
                Overlay on thumbnail
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full text-xs"
                onClick={() => void handleSuggestTitles()}
                disabled={
                  isBusy ||
                  !topic.trim() ||
                  insufficientSuggestCredits ||
                  suggestHeadlines.isPending
                }
              >
                {suggestHeadlines.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                Suggest titles
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {suggestTitleCredits > 0
                  ? `Suggest titles costs ${suggestTitleCredits} credit${
                      suggestTitleCredits === 1 ? '' : 's'
                    }`
                  : 'Suggest titles is free'}
              </span>
              {insufficientSuggestCredits ? (
                <span className="text-amber-600 dark:text-amber-400">
                  Top up credits to suggest titles
                </span>
              ) : null}
            </div>

            <Input
              value={videoTitle}
              onChange={(e) => {
                setVideoTitle(e.target.value);
                setSelectedTitleKey(null);
                if (includeTextOverlay) {
                  setHeadline(e.target.value);
                }
              }}
              placeholder="Your video title — or click Suggest titles"
              disabled={isBusy}
              className="border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
            />

            {includeTextOverlay ? (
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Overlay text
                  </span>
                  {headline.trim() &&
                  videoTitle.trim() &&
                  headline.trim() !== videoTitle.trim() ? (
                    <button
                      type="button"
                      className="text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-300"
                      disabled={isBusy}
                      onClick={() => setHeadline(videoTitle)}
                    >
                      Match title
                    </button>
                  ) : null}
                </div>
                <Textarea
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  rows={2}
                  placeholder={
                    videoTitle.trim() ||
                    'Shown on the thumbnail — keep it short and punchy'
                  }
                  disabled={isBusy}
                  className="resize-none border-slate-200/80 bg-slate-50/50 dark:border-white/10 dark:bg-white/5"
                />
              </label>
            ) : null}

            {suggestError ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {suggestError}
              </p>
            ) : null}

            {titleOptions.length > 0 || originalTitleSnapshot ? (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Choose a title
                </p>
                {originalTitleSnapshot ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      applyTitleSelection(originalTitleSnapshot, 'original')
                    }
                    className={cn(
                      'flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                      selectedTitleKey === 'original'
                        ? 'border-brand-500 bg-brand-50/80 dark:border-brand-400 dark:bg-brand-500/10'
                        : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20',
                    )}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-white/15">
                      {selectedTitleKey === 'original' ? (
                        <Check className="h-3 w-3 text-brand-600" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="mb-1 inline-flex">
                        <Badge tone="gray" className="text-[10px]">
                          Your original
                        </Badge>
                      </span>
                      <span className="block text-sm font-medium text-slate-900 dark:text-white">
                        {originalTitleSnapshot}
                      </span>
                    </span>
                  </button>
                ) : null}
                {titleOptions.map((option) => {
                  const active = selectedTitleKey === option.text;
                  return (
                    <button
                      key={`${option.role}-${option.text}`}
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        applyTitleSelection(option.text, option.text)
                      }
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition',
                        active
                          ? 'border-brand-500 bg-brand-50/80 dark:border-brand-400 dark:bg-brand-500/10'
                          : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20',
                      )}
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-white/15">
                        {active ? (
                          <Check className="h-3 w-3 text-brand-600" />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 inline-flex">
                          <Badge tone="gray" className="capitalize text-[10px]">
                            {option.role}
                          </Badge>
                        </span>
                        <span className="block text-sm font-medium text-slate-900 dark:text-white">
                          {option.text}
                        </span>
                        {option.reason ? (
                          <span className="mt-1 block text-xs text-slate-500">
                            {option.reason}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="mb-4 flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
              <ImagePlus className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Reference assets
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Optional. Add a face, product, or logo for the model to include.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <AssetUploadCard
              label="Person / face"
              asset={personAsset}
              uploading={uploadSlot === 'person'}
              disabled={isBusy}
              inputRef={personInputRef}
              onPick={() => personInputRef.current?.click()}
              onClear={() => setPersonAsset(null)}
              onChange={(files) => void handleUpload('person', files)}
            />
            <AssetUploadCard
              label="Logo"
              asset={logoAsset}
              uploading={uploadSlot === 'logo'}
              disabled={isBusy}
              inputRef={logoInputRef}
              onPick={() => logoInputRef.current?.click()}
              onClear={() => setLogoAsset(null)}
              onChange={(files) => void handleUpload('logo', files)}
            />
            <AssetUploadCard
              label="Style / object"
              asset={referenceAsset}
              uploading={uploadSlot === 'reference'}
              disabled={isBusy}
              inputRef={referenceInputRef}
              onPick={() => referenceInputRef.current?.click()}
              onClear={() => setReferenceAsset(null)}
              onChange={(files) => void handleUpload('reference', files)}
            />
          </div>

          {personAsset ? (
            <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                className="rounded border-slate-300"
                checked={preservePerson}
                onChange={(e) => setPreservePerson(e.target.checked)}
                disabled={isBusy}
              />
              Preserve person likeness
            </label>
          ) : null}

          {uploadError ? (
            <p className="mt-3 text-sm text-red-600 dark:text-red-400">
              {uploadError}
            </p>
          ) : null}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-slate-900 dark:text-white">
                ~{estimatedCredits} credit
                {estimatedCredits === 1 ? '' : 's'}
              </span>
              <span className="text-slate-400">·</span>
              <AiCreditWalletInline />
            </div>
            {insufficientCredits ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Wallet balance is too low for this run.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                {variations} variation{variations === 1 ? '' : 's'} ×{' '}
                {creditsPerVariation} credit each
              </p>
            )}
          </div>
          <Button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={isBusy || insufficientCredits || !topic.trim()}
            className="min-w-[10rem]"
          >
            {submitThumbnail.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Generate thumbnail
          </Button>
        </div>

        {formError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {formError}
          </p>
        ) : null}
      </div>

      <div className="min-w-0 space-y-5 xl:sticky xl:top-4">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-950">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Results
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Polls automatically while generation is in progress.
              </p>
            </div>
            {activeJob ? <JobStatusPill status={activeJob.status} /> : null}
          </div>

          {!activeJobId ? (
            <div className="flex min-h-[16rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-6 text-center dark:border-white/10 dark:bg-white/5">
              <MonitorPlay className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No thumbnail yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Fill the brief, pick a headline, and generate. Outputs appear
                here as each variation finishes.
              </p>
            </div>
          ) : activeJob?.status === 'queued' ||
            activeJob?.status === 'processing' ||
            (!activeJob && submitThumbnail.isPending) ? (
            <div className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-xl bg-slate-50 dark:bg-white/5">
              <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {activeJob?.progress?.message ??
                    (activeJob?.status === 'queued'
                      ? 'Queued…'
                      : 'Generating thumbnail…')}
                </p>
                {activeJob?.progress?.currentVariation &&
                activeJob?.progress?.totalVariations ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Variation {activeJob.progress.currentVariation} of{' '}
                    {activeJob.progress.totalVariations}
                  </p>
                ) : null}
              </div>
            </div>
          ) : activeJob?.status === 'failed' ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {activeJob.error ??
                'Thumbnail generation failed. Adjust the brief and try again.'}
            </div>
          ) : outputUrls.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {outputUrls.map((url, index) => {
                const displayUrl = previewUrls[index] ?? url;
                return (
                  <div
                    key={`${url}-${index}`}
                    className="group overflow-hidden rounded-xl border border-slate-200 dark:border-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => showPreviewAt(index)}
                      aria-label={`View variation ${index + 1} full size`}
                      className="relative block w-full cursor-zoom-in overflow-hidden"
                    >
                      <img
                        src={displayUrl}
                        alt={`YouTube thumbnail variation ${index + 1}`}
                        className="aspect-video w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100">
                        <Expand className="h-7 w-7 text-white drop-shadow" />
                      </span>
                    </button>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 dark:border-white/10">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Variation {index + 1}
                      </span>
                      <a
                        href={displayUrl}
                        download={`youtube-thumbnail-${index + 1}.png`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-300"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-6 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Job finished without public output URLs. Try generating again.
            </div>
          )}

          {activeJob?.variations?.some(
            (v) => v.status !== 'READY' && v.publicMessage,
          ) ? (
            <ul className="mt-3 space-y-1 text-xs text-slate-500">
              {activeJob.variations
                .filter((v) => v.publicMessage)
                .map((v) => (
                  <li key={v.variationId}>
                    {v.variationId}: {v.publicMessage}
                  </li>
                ))}
            </ul>
          ) : null}
        </section>
      </div>

      <Dialog
        open={previewIndex !== null}
        onClose={() => setPreviewIndex(null)}
        title={
          previewIndex !== null
            ? `Variation ${previewIndex + 1} of ${previewUrls.length}`
            : undefined
        }
        size="2xl"
      >
        {previewIndex !== null && previewUrls[previewIndex] ? (
          <div className="space-y-4">
            <div className="relative">
              <img
                src={previewUrls[previewIndex]}
                alt={`YouTube thumbnail variation ${previewIndex + 1}`}
                className="max-h-[70vh] w-full rounded-xl bg-slate-100 object-contain dark:bg-slate-900/40"
              />
              {previewUrls.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous variation"
                    onClick={() => showPreviewAt(previewIndex - 1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/60 p-2 text-white transition hover:bg-slate-900/80"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next variation"
                    onClick={() => showPreviewAt(previewIndex + 1)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/60 p-2 text-white transition hover:bg-slate-900/80"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={previewUrls[previewIndex]}
                download={`youtube-thumbnail-${previewIndex + 1}.png`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
              >
                <Download className="h-4 w-4" />
                Download
              </a>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

function AssetUploadCard({
  label,
  asset,
  uploading,
  disabled,
  inputRef,
  onPick,
  onClear,
  onChange,
}: {
  label: string;
  asset: UploadedAsset | null;
  uploading: boolean;
  disabled?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onPick: () => void;
  onClear: () => void;
  onChange: (files: FileList | null) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </span>
        {asset ? (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label={`Remove ${label}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onChange(e.target.files)}
      />
      {asset ? (
        <div className="overflow-hidden rounded-lg bg-slate-100 dark:bg-white/5">
          <img
            src={asset.previewUrl}
            alt={asset.fileName}
            className="aspect-square w-full object-cover"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onPick}
          disabled={disabled || uploading}
          className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-slate-500 transition hover:border-brand-400 hover:text-brand-600 dark:border-white/15 dark:hover:border-brand-400"
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
          <span className="text-[11px] font-medium">Upload</span>
        </button>
      )}
    </div>
  );
}

function JobStatusPill({ status }: { status: string }) {
  const tone =
    status === 'completed'
      ? 'green'
      : status === 'failed'
        ? 'red'
        : status === 'processing' || status === 'queued'
          ? 'blue'
          : 'gray';
  return (
    <Badge tone={tone} className="capitalize">
      {status}
    </Badge>
  );
}
