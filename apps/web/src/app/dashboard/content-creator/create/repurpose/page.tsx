'use client';

import {
  useCreatorPost,
  useCreatorPosts,
  useExtractCreatorSource,
  useGenerateCreatorContent,
} from '@saas/hooks';
import {
  CREATOR_AUDIENCE_OPTIONS,
  CREATOR_CTA_OPTIONS,
  CREATOR_PLATFORM_LABELS,
  CREATOR_SOCIAL_PLATFORMS,
  CREATOR_TONE_OPTIONS,
  CreatorSocialPlatform,
  formatCreatorAiSelections,
} from '@saas/constants';
import { Badge, Button, Card, CardBody, Input, Textarea, cn } from '@saas/ui';
import {
  Copy,
  FileText,
  Globe,
  Layers,
  Link2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { CreatorAiOptionPicker } from '../../../../../components/content-creator/creator-ai-option-picker';
import { creatorPostToSourceText } from '../../../../../components/content-creator/creator-post-source.util';
import {
  assetKindFromMime,
  getPostPrimaryAsset,
} from '../../../../../components/content-creator/creator-asset-utils';
import {
  creatorSourceApiFields,
  isValidCreatorSourceUrl,
  type CreatorReferenceSourceType,
} from '../../../../../components/content-creator/creator-source-input.util';

type SourceTab = 'text' | 'post' | 'url';

type RepurposePreset = {
  id: string;
  label: string;
  description: string;
  objective: string;
  tone: string;
  platforms: CreatorSocialPlatform[];
};

const REPURPOSE_PRESETS: RepurposePreset[] = [
  {
    id: 'b2b',
    label: 'B2B thought leadership',
    description: 'Professional angles for LinkedIn and X',
    objective: 'Establish authority and drive profile visits',
    tone: 'Professional, insightful, credible',
    platforms: ['linkedin', 'x', 'threads'],
  },
  {
    id: 'visual',
    label: 'Visual social bundle',
    description: 'Story-driven captions for image-first platforms',
    objective: 'Drive saves, shares, and profile discovery',
    tone: 'Conversational, aspirational',
    platforms: ['instagram', 'facebook', 'pinterest'],
  },
  {
    id: 'shortform',
    label: 'Short-form video scripts',
    description: 'Hook-first scripts for Reels, TikTok, Shorts',
    objective: 'Maximize watch time and follows',
    tone: 'Energetic, direct, hook-heavy',
    platforms: ['tiktok', 'instagram', 'youtube'],
  },
  {
    id: 'full',
    label: 'Full cross-platform',
    description: 'Adapt across all major channels',
    objective: 'Maximize reach with one core message',
    tone: 'Clear, on-brand, platform-native',
    platforms: ['linkedin', 'instagram', 'x', 'facebook', 'tiktok'],
  },
];

const PLATFORM_HINTS: Partial<Record<CreatorSocialPlatform, string>> = {
  linkedin: 'Professional, 1–3 short paragraphs, line breaks',
  x: 'Punchy, under 280 chars where possible',
  instagram: 'Story + CTA + 5–15 hashtags',
  tiktok: 'Hook in first line, script-style caption',
  youtube: 'Search-friendly hook + community CTA',
  facebook: 'Conversational, community-focused',
  threads: 'Casual thread-style, conversational',
  pinterest: 'Keyword-rich, inspirational',
  bluesky: 'Concise, authentic, under 300 chars',
};

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function RepurposeContentPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPostId = searchParams.get('postId') ?? '';
  const initialUrl = searchParams.get('url') ?? '';

  const generate = useGenerateCreatorContent();
  const extract = useExtractCreatorSource();
  const { data: postsData, isLoading: postsLoading } = useCreatorPosts({
    limit: 50,
    status: 'published',
  });
  const { data: draftPosts } = useCreatorPosts({ limit: 50, status: 'draft' });

  const [tab, setTab] = useState<SourceTab>(
    initialPostId ? 'post' : initialUrl ? 'url' : 'text',
  );
  const [sourceOrigin, setSourceOrigin] = useState<CreatorReferenceSourceType>(
    initialPostId ? 'post' : initialUrl ? 'url' : 'text',
  );
  const [sourceText, setSourceText] = useState('');
  const [sourceUrl, setSourceUrl] = useState(initialUrl);
  const [resolvedSourceUrl, setResolvedSourceUrl] = useState('');
  const [extractedTitle, setExtractedTitle] = useState('');
  const [extractError, setExtractError] = useState('');
  const [selectedPostId, setSelectedPostId] = useState(initialPostId);
  const [title, setTitle] = useState('');
  const [audiences, setAudiences] = useState<string[]>([]);
  const [objective, setObjective] = useState(
    'Repurpose core message for each platform without losing accuracy',
  );
  const [tone, setTone] = useState('');
  const [ctas, setCtas] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<CreatorSocialPlatform[]>([
    'linkedin',
    'instagram',
    'x',
  ]);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);
  const [results, setResults] = useState<
    Array<{
      platform: string;
      caption?: string;
      hook?: string;
      hashtags?: string[];
    }>
  >([]);

  const { data: selectedPost } = useCreatorPost(
    tab === 'post' && selectedPostId ? selectedPostId : undefined,
  );

  const selectedPostAsset = selectedPost
    ? getPostPrimaryAsset(selectedPost)
    : null;
  const selectedAssetKind = selectedPostAsset
    ? assetKindFromMime(selectedPostAsset.mimeType)
    : null;

  const libraryPosts = useMemo(() => {
    const published = postsData?.data ?? [];
    const drafts = draftPosts?.data ?? [];
    const seen = new Set<string>();
    return [...published, ...drafts].filter((post) => {
      if (seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });
  }, [postsData?.data, draftPosts?.data]);

  useEffect(() => {
    if (tab === 'post' && selectedPost) {
      const text = creatorPostToSourceText(selectedPost);
      setSourceText(text);
      setTitle(selectedPost.title ?? '');
      setSourceOrigin('post');
    }
  }, [tab, selectedPost]);

  const selectSourceTab = (id: SourceTab) => {
    setTab(id);
    setSourceOrigin(id);
    setExtractError('');
  };

  const effectiveSource = sourceText.trim();
  const minWords = 40;
  const hasEnoughText = wordCount(effectiveSource) >= minWords;
  const hasUrlReady = tab === 'url' && isValidCreatorSourceUrl(sourceUrl);
  const canGenerate = platforms.length > 0 && (hasEnoughText || hasUrlReady);

  const applyExtractResponse = (response: {
    text: string;
    title: string;
    url: string;
  }) => {
    setSourceText(response.text);
    setExtractedTitle(response.title);
    setTitle((current) => current || response.title);
    setResolvedSourceUrl(response.url);
    setSourceOrigin('url');
    setExtractError('');
  };

  const resolveSourceText = async (): Promise<string> => {
    if (hasEnoughText) {
      return effectiveSource;
    }
    if (tab === 'url' && isValidCreatorSourceUrl(sourceUrl)) {
      setExtractError('');
      const response = await extract.mutateAsync({ url: sourceUrl.trim() });
      applyExtractResponse(response);
      const text = response.text.trim();
      if (wordCount(text) < minWords) {
        throw new Error(
          'Not enough readable text at this URL. Paste more content or try another link.',
        );
      }
      return text;
    }
    throw new Error('Add source content or a valid URL.');
  };

  const togglePlatform = (platform: CreatorSocialPlatform) => {
    setPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform],
    );
    setActivePreset(null);
  };

  const applyPreset = (preset: RepurposePreset) => {
    setActivePreset(preset.id);
    setObjective(preset.objective);
    setTone(preset.tone);
    setPlatforms(preset.platforms);
  };

  const handleExtractUrl = async () => {
    try {
      const response = await extract.mutateAsync({ url: sourceUrl.trim() });
      applyExtractResponse(response);
    } catch (error) {
      setExtractError(
        error instanceof Error
          ? error.message
          : 'Unable to extract URL content.',
      );
    }
  };

  const handleGenerate = async (saveAsDraft: boolean) => {
    let text = effectiveSource;
    let origin = sourceOrigin;
    let urlForApi = resolvedSourceUrl || sourceUrl.trim();

    try {
      if (!hasEnoughText) {
        text = await resolveSourceText();
        origin = 'url';
        urlForApi = resolvedSourceUrl || sourceUrl.trim();
      }
    } catch (error) {
      setExtractError(
        error instanceof Error
          ? error.message
          : 'Unable to load source from URL.',
      );
      return;
    }

    const apiSource = creatorSourceApiFields({
      sourceOrigin: origin,
      sourceUrl: urlForApi,
      resolvedSourceUrl: urlForApi,
      selectedPostId,
    });

    const response = await generate.mutateAsync({
      sourceText: text,
      mode: 'adapt',
      platforms,
      audience: formatCreatorAiSelections(audiences),
      objective: objective || undefined,
      tone: tone || undefined,
      callToAction: formatCreatorAiSelections(ctas),
      title: title || extractedTitle || undefined,
      sourceType: apiSource.sourceType,
      sourceUrl: apiSource.sourceUrl,
      sourcePostId: apiSource.sourcePostId,
      saveAsDraft,
    });
    setResults(response.platforms);
    if (response.savedPost) {
      router.push(
        `/dashboard/content-creator/create?id=${response.savedPost.id}`,
      );
    }
  };

  const copyVariant = async (
    platform: string,
    item: (typeof results)[number],
  ) => {
    const parts = [
      item.hook,
      item.caption,
      item.hashtags?.map((tag) => `#${tag}`).join(' '),
    ].filter(Boolean);
    await navigator.clipboard.writeText(parts.join('\n\n'));
    setCopiedPlatform(platform);
    setTimeout(() => setCopiedPlatform(null), 2000);
  };

  return (
    <ContentCreatorAddonGate
      title="Repurpose Content"
      description="Turn one piece of content into platform-native posts — paste, fetch from a URL, or pick from your library."
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/content-creator/create/ai-writer"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            AI Writer
          </Link>
          <Link
            href="/dashboard/content-creator/create"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Open composer
          </Link>
        </div>
      }
    >
      <div className="mb-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {REPURPOSE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={cn(
              'rounded-2xl border p-4 text-left transition-colors',
              activePreset === preset.id
                ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/30'
                : 'border-slate-200 hover:border-brand-300 dark:border-slate-800',
            )}
          >
            <p className="font-semibold text-slate-900 dark:text-white">
              {preset.label}
            </p>
            <p className="mt-1 text-xs text-slate-500">{preset.description}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      id: 'text' as const,
                      label: 'Paste content',
                      icon: FileText,
                    },
                    {
                      id: 'post' as const,
                      label: 'From library',
                      icon: Layers,
                    },
                    { id: 'url' as const, label: 'From URL', icon: Globe },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectSourceTab(id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm',
                      tab === id
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                        : 'border-slate-200 text-slate-600',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'text' ? (
                <>
                  <Textarea
                    label="Source content"
                    rows={14}
                    value={sourceText}
                    onChange={(event) => setSourceText(event.target.value)}
                    placeholder="Paste a blog post, newsletter, transcript, landing page copy, or long-form caption…"
                  />
                  <p className="text-xs text-slate-500">
                    {wordCount(sourceText)} words · minimum 40 words recommended
                    for quality repurposing
                  </p>
                </>
              ) : null}

              {tab === 'post' ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Select published or draft content from your library to
                    repurpose into new platform variants.
                  </p>
                  {selectedPostAsset ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
                      {selectedAssetKind === 'video' ? (
                        <video
                          src={selectedPostAsset.url}
                          controls
                          className="max-h-48 w-full bg-black object-contain"
                        />
                      ) : selectedAssetKind === 'audio' ? (
                        <div className="p-4">
                          <audio
                            src={selectedPostAsset.url}
                            controls
                            className="w-full"
                          />
                        </div>
                      ) : (
                        <img
                          src={selectedPostAsset.url}
                          alt="Source media"
                          className="max-h-48 w-full object-contain"
                        />
                      )}
                      <p className="border-t border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-800">
                        Source media will be carried into the composer when you
                        save as draft.
                      </p>
                    </div>
                  ) : null}
                  {postsLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                    </div>
                  ) : libraryPosts.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                      No library content yet.{' '}
                      <Link
                        href="/dashboard/content-creator/create"
                        className="text-brand-600"
                      >
                        Create your first post
                      </Link>
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {libraryPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => setSelectedPostId(post.id)}
                          className={cn(
                            'w-full rounded-xl border p-3 text-left transition-colors',
                            selectedPostId === post.id
                              ? 'border-brand-500 bg-brand-50/60 dark:border-brand-500/40 dark:bg-brand-950/50'
                              : 'border-slate-200 hover:border-slate-300',
                          )}
                        >
                          <p className="font-medium text-slate-900 dark:text-white">
                            {post.title ?? 'Untitled'}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {post.status} · {post.variants.length} variant
                            {post.variants.length === 1 ? '' : 's'}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedPost ? (
                    <Textarea
                      label="Extracted source preview"
                      rows={8}
                      value={sourceText}
                      onChange={(event) => setSourceText(event.target.value)}
                    />
                  ) : null}
                </div>
              ) : null}

              {tab === 'url' ? (
                <div className="space-y-3">
                  <Input
                    label="Article or page URL"
                    value={sourceUrl}
                    onChange={(event) => {
                      setSourceUrl(event.target.value);
                      setExtractError('');
                      if (sourceOrigin === 'url') {
                        setResolvedSourceUrl('');
                      }
                    }}
                    placeholder="https://example.com/blog/your-article"
                  />
                  <p className="text-xs text-slate-500">
                    Extract to preview, or repurpose directly — we fetch the
                    page when you generate if needed.
                  </p>
                  <Button
                    variant="outline"
                    disabled={
                      !isValidCreatorSourceUrl(sourceUrl) || extract.isPending
                    }
                    onClick={handleExtractUrl}
                  >
                    {extract.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Link2 className="mr-2 h-4 w-4" />
                    )}
                    Extract content
                  </Button>
                  {extractError ? (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {extractError}
                    </p>
                  ) : null}
                  {extractedTitle ? (
                    <p className="text-sm text-slate-600">
                      Extracted:{' '}
                      <span className="font-medium">{extractedTitle}</span>
                      {resolvedSourceUrl ? (
                        <span className="mt-1 block truncate text-xs text-slate-400">
                          {resolvedSourceUrl}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                  {sourceText ? (
                    <Textarea
                      label="Extracted text (editable)"
                      rows={10}
                      value={sourceText}
                      onChange={(event) => setSourceText(event.target.value)}
                    />
                  ) : null}
                  {!sourceText && !extractError ? (
                    <p className="text-xs text-slate-500">
                      Public pages only. Paywalled URLs may fail — paste
                      manually if needed.
                    </p>
                  ) : null}
                  {sourceText ? (
                    <p className="text-xs text-slate-500">
                      {wordCount(sourceText)} words from URL
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <Input
                label="Working title (optional)"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Used for saved drafts in the library"
              />
              <CreatorAiOptionPicker
                label="Audience"
                options={CREATOR_AUDIENCE_OPTIONS}
                selected={audiences}
                onChange={setAudiences}
              />
              <Input
                label="Repurpose objective"
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                placeholder="What should each platform post achieve?"
              />
              <CreatorAiOptionPicker
                mode="single"
                label="Tone"
                options={CREATOR_TONE_OPTIONS}
                selected={tone}
                onChange={setTone}
              />
              <CreatorAiOptionPicker
                label="Call to action"
                options={CREATOR_CTA_OPTIONS}
                selected={ctas}
                onChange={setCtas}
              />
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Target platforms
                </p>
                <div className="flex flex-wrap gap-2">
                  {CREATOR_SOCIAL_PLATFORMS.map((platform) => (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => togglePlatform(platform)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-sm',
                        platforms.includes(platform)
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                          : 'border-slate-200 text-slate-600',
                      )}
                    >
                      {CREATOR_PLATFORM_LABELS[platform]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={
                    !canGenerate || generate.isPending || extract.isPending
                  }
                  onClick={() => handleGenerate(false)}
                >
                  {generate.isPending || extract.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  {hasUrlReady && !hasEnoughText
                    ? 'Fetch URL & repurpose'
                    : 'Repurpose'}
                </Button>
                <Button
                  variant="outline"
                  disabled={
                    !canGenerate || generate.isPending || extract.isPending
                  }
                  onClick={() => handleGenerate(true)}
                >
                  {hasUrlReady && !hasEnoughText
                    ? 'Fetch URL & save draft'
                    : 'Repurpose & save draft'}
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Platform-native output
              </h3>
              {results.length > 0 ? (
                <Badge tone="green">{results.length} variants</Badge>
              ) : null}
            </div>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
                <Sparkles className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">
                  Add source content, pick platforms, and hit Repurpose. AI
                  adapts your message using your brand kit voice when
                  configured.
                </p>
              </div>
            ) : (
              results.map((item) => (
                <div
                  key={item.platform}
                  className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                        {
                          CREATOR_PLATFORM_LABELS[
                            item.platform as CreatorSocialPlatform
                          ]
                        }
                      </p>
                      {PLATFORM_HINTS[
                        item.platform as CreatorSocialPlatform
                      ] ? (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {
                            PLATFORM_HINTS[
                              item.platform as CreatorSocialPlatform
                            ]
                          }
                        </p>
                      ) : null}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyVariant(item.platform, item)}
                    >
                      <Copy className="mr-1 h-3 w-3" />
                      {copiedPlatform === item.platform ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                  {item.hook ? (
                    <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                      {item.hook}
                    </p>
                  ) : null}
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                    {item.caption}
                  </p>
                  {item.hashtags?.length ? (
                    <p className="mt-2 text-xs text-brand-600">
                      {item.hashtags.map((tag) => `#${tag}`).join(' ')}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}

export default function RepurposeContentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <RepurposeContentPageInner />
    </Suspense>
  );
}
