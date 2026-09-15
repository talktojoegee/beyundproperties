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
  CREATOR_SOURCE_ANGLES,
  CREATOR_SOURCE_TYPE_OPTIONS,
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
  Lightbulb,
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
  creatorSourceApiFields,
  isValidCreatorSourceUrl,
  type CreatorReferenceSourceType,
} from '../../../../../components/content-creator/creator-source-input.util';

type SourceTab = 'text' | 'post' | 'url';

const PLATFORM_HINTS: Partial<Record<CreatorSocialPlatform, string>> = {
  linkedin: 'Original thought-leadership — depth over duplication',
  x: 'Punchy hooks and fresh angles under 280 chars',
  instagram: 'Visual narrative + discovery hashtags',
  tiktok: 'Hook-first script; speak to camera energy',
  youtube: 'Search-friendly hook + community CTA',
  facebook: 'Community conversation starter',
  threads: 'Casual, authentic thread energy',
  pinterest: 'Keyword-rich, save-worthy framing',
  bluesky: 'Concise, authentic takes',
};

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function FromSourceContentPageInner() {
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
  const [sourceCategory, setSourceCategory] = useState('');
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [audiences, setAudiences] = useState<string[]>([]);
  const [objective, setObjective] = useState(
    'Create original posts inspired by the reference — add unique brand perspective',
  );
  const [tone, setTone] = useState('');
  const [ctas, setCtas] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<CreatorSocialPlatform[]>([
    'linkedin',
    'instagram',
    'x',
  ]);
  const [activeAngleId, setActiveAngleId] = useState<string | null>(null);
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
      setSourceText(creatorPostToSourceText(selectedPost));
      setTitle(selectedPost.title ?? '');
      setSourceOrigin('post');
      if (!sourceCategory) {
        setSourceCategory('Existing social post');
      }
    }
  }, [tab, selectedPost, sourceCategory]);

  const selectSourceTab = (id: SourceTab) => {
    setTab(id);
    setSourceOrigin(id);
    setExtractError('');
  };

  const effectiveSource = sourceText.trim();
  const minWords = 20;
  const hasEnoughText = wordCount(effectiveSource) >= minWords;
  const hasUrlReady = tab === 'url' && isValidCreatorSourceUrl(sourceUrl);
  const canGenerate = platforms.length > 0 && (hasEnoughText || hasUrlReady);

  const resolveSourceText = async (): Promise<string> => {
    if (hasEnoughText) {
      return effectiveSource;
    }
    if (tab === 'url' && isValidCreatorSourceUrl(sourceUrl)) {
      setExtractError('');
      const response = await extract.mutateAsync({ url: sourceUrl.trim() });
      setSourceText(response.text);
      setExtractedTitle(response.title);
      setTitle((current) => current || response.title);
      setResolvedSourceUrl(response.url);
      setSourceOrigin('url');
      if (!sourceCategory) {
        setSourceCategory('Blog article or newsletter');
      }
      const text = response.text.trim();
      if (wordCount(text) < minWords) {
        throw new Error(
          'Not enough readable text at this URL. Paste more content or try another link.',
        );
      }
      return text;
    }
    throw new Error('Add reference material or a valid URL.');
  };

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
    if (!sourceCategory) {
      setSourceCategory('Blog article or newsletter');
    }
  };

  const activeAngle = CREATOR_SOURCE_ANGLES.find(
    (angle) => angle.id === activeAngleId,
  );

  const togglePlatform = (platform: CreatorSocialPlatform) => {
    setPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform],
    );
    setActiveAngleId(null);
  };

  const applyAngle = (angle: (typeof CREATOR_SOURCE_ANGLES)[number]) => {
    setActiveAngleId(angle.id);
    setObjective(angle.objective);
    setTone(angle.tone);
    setPlatforms([...angle.platforms] as CreatorSocialPlatform[]);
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
          : 'Unable to load reference from URL.',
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
      mode: 'from_source',
      topic: topic.trim() || undefined,
      platforms,
      audience: formatCreatorAiSelections(audiences),
      objective: objective || undefined,
      tone: tone || undefined,
      callToAction: formatCreatorAiSelections(ctas),
      title: title || extractedTitle || undefined,
      sourceType: apiSource.sourceType,
      sourceUrl: apiSource.sourceUrl,
      sourcePostId: apiSource.sourcePostId,
      sourceCategory: sourceCategory || undefined,
      sourceAngle: activeAngle?.label ?? undefined,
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
      title="Generate From Source"
      description="Turn articles, URLs, competitor posts, transcripts, and research into original platform-native content — not copy-paste repurposing."
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/content-creator/create/repurpose"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Repurpose instead
          </Link>
          <Link
            href="/dashboard/content-creator/create/ai-writer"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            AI Writer
          </Link>
        </div>
      }
    >
      <div className="mb-4 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
        <p className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-100">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Marketer tip:</strong> Use this for trend-jacking,
            competitor analysis, and thought leadership. Repurpose keeps your
            message intact; Generate From Source creates fresh angles your
            audience hasn&apos;t seen before.
          </span>
        </p>
      </div>

      <div className="mb-6">
        <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
          Content angle
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {CREATOR_SOURCE_ANGLES.map((angle) => (
            <button
              key={angle.id}
              type="button"
              onClick={() => applyAngle(angle)}
              className={cn(
                'rounded-2xl border p-4 text-left transition-colors',
                activeAngleId === angle.id
                  ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/30'
                  : 'border-slate-200 hover:border-brand-300 dark:border-slate-800',
              )}
            >
              <p className="font-semibold text-slate-900 dark:text-white">
                {angle.label}
              </p>
              <p className="mt-1 text-xs text-slate-500">{angle.description}</p>
            </button>
          ))}
        </div>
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
                      label: 'Paste reference',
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

              <CreatorAiOptionPicker
                mode="single"
                label="Source type"
                options={[...CREATOR_SOURCE_TYPE_OPTIONS]}
                selected={sourceCategory}
                onChange={setSourceCategory}
                helperText="What kind of reference material is this?"
              />

              {tab === 'text' ? (
                <>
                  <Textarea
                    label="Reference material"
                    rows={12}
                    value={sourceText}
                    onChange={(event) => setSourceText(event.target.value)}
                    placeholder="Paste an article excerpt, customer quote, research snippet… or use From URL for a live page."
                  />
                  <p className="text-xs text-slate-500">
                    {wordCount(sourceText)} words · AI uses this as research
                    only — output is original copy
                  </p>
                </>
              ) : null}

              {tab === 'post' ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Pick library content as inspiration for new original posts
                    (not a 1:1 rewrite).
                  </p>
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
                      label="Reference preview (editable)"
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
                    placeholder="https://example.com/industry-report"
                  />
                  <p className="text-xs text-slate-500">
                    Paste a public article, landing page, or news link. Extract
                    to preview, or generate directly — we fetch the page
                    automatically when you generate.
                  </p>
                  <div className="flex flex-wrap gap-2">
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
                  </div>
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
                      Public pages only. Paywalled URLs may fail — switch to
                      Paste reference if needed.
                    </p>
                  ) : null}
                  {sourceText ? (
                    <p className="text-xs text-slate-500">
                      {wordCount(sourceText)} words from URL · edit before
                      generating if needed
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <Input
                label="Creative brief (optional)"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. 3 LinkedIn posts on remote hiring trends from this report"
              />
              <Input
                label="Working title (optional)"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Used when saving drafts to the library"
              />
              <CreatorAiOptionPicker
                label="Audience"
                options={CREATOR_AUDIENCE_OPTIONS}
                selected={audiences}
                onChange={setAudiences}
              />
              <Input
                label="Campaign objective"
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                placeholder="What should these original posts achieve?"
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
                    ? 'Fetch URL & generate'
                    : 'Generate original posts'}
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
                    : 'Generate & save draft'}
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Original platform output
              </h3>
              {results.length > 0 ? (
                <Badge tone="green">{results.length} variants</Badge>
              ) : null}
            </div>
            {activeAngle ? (
              <p className="text-xs text-slate-500">
                Angle:{' '}
                <span className="font-medium text-slate-700">
                  {activeAngle.label}
                </span>
              </p>
            ) : null}
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
                <Sparkles className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">
                  Add reference material, pick a content angle, select
                  platforms, and generate. Output respects your brand kit voice
                  when configured.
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

export default function FromSourceContentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <FromSourceContentPageInner />
    </Suspense>
  );
}
