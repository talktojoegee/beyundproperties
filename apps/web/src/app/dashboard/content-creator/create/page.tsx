'use client';

import {
  useContentCreatorSocialAccounts,
  useCreateCreatorPost,
  useCreatorPost,
  useCreatorPublishStatus,
  useGenerateCreatorContent,
  useNextCreatorScheduleSlot,
  usePublishCreatorPost,
  useRetryCreatorPost,
  useScheduleCreatorPost,
  useSubmitCreatorPostForReview,
  useContentCreatorSettings,
  useUpdateCreatorPost,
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
  Loader2,
  Rocket,
  Save,
  Sparkles,
  Wand2,
  CalendarClock,
  ImagePlus,
  Send,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import {
  CreatorMediaPicker,
  type CreatorMediaSelection,
} from '../../../../components/content-creator/creator-media-picker';
import { CreatorAiOptionPicker } from '../../../../components/content-creator/creator-ai-option-picker';

type AiFieldMode = 'hook' | 'caption' | 'hashtags' | 'all';
type AiFieldLoading = AiFieldMode | 'all-selected' | 'all-active' | null;

type VariantDraft = {
  platform: CreatorSocialPlatform;
  caption: string;
  hook: string;
  hashtags: string;
};

function CreateContentPageContent() {
  const searchParams = useSearchParams();
  const postId = searchParams.get('id') ?? undefined;
  const router = useRouter();

  const { data: existingPost, isLoading: loadingPost } = useCreatorPost(postId);
  const { data: accounts } = useContentCreatorSocialAccounts();
  const createPost = useCreateCreatorPost();
  const updatePost = useUpdateCreatorPost();
  const generate = useGenerateCreatorContent();
  const schedulePost = useScheduleCreatorPost();
  const publishPost = usePublishCreatorPost();
  const retryPost = useRetryCreatorPost();
  const submitForReview = useSubmitCreatorPostForReview();
  const { data: creatorSettings } = useContentCreatorSettings();
  const { data: nextSlot } = useNextCreatorScheduleSlot(
    undefined,
    Boolean(postId),
  );
  const { data: publishStatus } = useCreatorPublishStatus(postId);

  const [scheduleMode, setScheduleMode] = useState<'custom' | 'slot'>('slot');
  const [scheduledAtLocal, setScheduledAtLocal] = useState('');

  const [title, setTitle] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<
    CreatorSocialPlatform[]
  >(['instagram', 'linkedin', 'x']);
  const [variants, setVariants] = useState<Record<string, VariantDraft>>({});
  const [targetAccountIds, setTargetAccountIds] = useState<string[]>([]);
  const [activePlatform, setActivePlatform] =
    useState<CreatorSocialPlatform>('instagram');
  const [aiTopic, setAiTopic] = useState('');
  const [aiAudiences, setAiAudiences] = useState<string[]>([]);
  const [aiTone, setAiTone] = useState('');
  const [aiCtas, setAiCtas] = useState<string[]>([]);
  const [aiFieldLoading, setAiFieldLoading] = useState<AiFieldLoading>(null);
  const [platformMedia, setPlatformMedia] = useState<
    Record<string, CreatorMediaSelection[]>
  >({});

  useEffect(() => {
    if (!existingPost) return;
    setTitle(existingPost.title ?? '');
    setSelectedPlatforms(
      existingPost.variants.map((v) => v.platform as CreatorSocialPlatform),
    );
    const nextVariants: Record<string, VariantDraft> = {};
    const nextMedia: Record<string, CreatorMediaSelection[]> = {};
    for (const variant of existingPost.variants) {
      nextVariants[variant.platform] = {
        platform: variant.platform as CreatorSocialPlatform,
        caption: variant.caption ?? '',
        hook: variant.hook ?? '',
        hashtags: Array.isArray(variant.hashtags)
          ? (variant.hashtags as string[]).join(' ')
          : '',
      };
      nextMedia[variant.platform] = (variant.media ?? [])
        .map((item) => ({
          mediaAssetId: item.mediaAssetId ?? '',
          url: item.url ?? undefined,
          mimeType: item.mimeType,
        }))
        .filter((item) => item.mediaAssetId);
    }
    setVariants(nextVariants);
    setPlatformMedia(nextMedia);
    setTargetAccountIds(existingPost.targets.map((t) => t.accountId));
    if (existingPost.variants[0]) {
      setActivePlatform(
        existingPost.variants[0].platform as CreatorSocialPlatform,
      );
    }
  }, [existingPost]);

  const activeVariant = useMemo(() => {
    return (
      variants[activePlatform] ?? {
        platform: activePlatform,
        caption: '',
        hook: '',
        hashtags: '',
      }
    );
  }, [variants, activePlatform]);

  const togglePlatform = (platform: CreatorSocialPlatform) => {
    setSelectedPlatforms((current) => {
      if (current.includes(platform)) {
        return current.filter((item) => item !== platform);
      }
      return [...current, platform];
    });
    if (!variants[platform]) {
      setVariants((current) => ({
        ...current,
        [platform]: { platform, caption: '', hook: '', hashtags: '' },
      }));
    }
  };

  const updateActiveVariant = (patch: Partial<VariantDraft>) => {
    setVariants((current) => ({
      ...current,
      [activePlatform]: { ...activeVariant, ...patch },
    }));
  };

  const handleSave = async () => {
    const payload = {
      title: title || 'Untitled',
      status: 'draft',
      variants: selectedPlatforms.map((platform) => {
        const variant = variants[platform] ?? {
          platform,
          caption: '',
          hook: '',
          hashtags: '',
        };
        const media = platformMedia[platform] ?? [];
        return {
          platform,
          caption: variant.caption || undefined,
          hook: variant.hook || undefined,
          hashtags: variant.hashtags
            .split(/[\s,]+/)
            .map((tag) => tag.replace(/^#/, ''))
            .filter(Boolean),
          media: media.length
            ? media.map((item, index) => ({
                mediaAssetId: item.mediaAssetId,
                url: item.url,
                mimeType: item.mimeType ?? undefined,
                sortOrder: index,
              }))
            : undefined,
        };
      }),
      targetAccountIds,
    };

    if (postId) {
      await updatePost.mutateAsync({ id: postId, ...payload });
    } else {
      const created = await createPost.mutateAsync(payload);
      router.replace(`/dashboard/content-creator/create?id=${created.id}`);
    }
  };

  const applyAiResult = (
    items: Array<{
      platform: string;
      caption?: string;
      hook?: string;
      hashtags?: string[];
    }>,
    field: AiFieldMode,
  ) => {
    setVariants((current) => {
      const next = { ...current };
      for (const item of items) {
        const platform = item.platform as CreatorSocialPlatform;
        const existing = next[platform] ?? {
          platform,
          caption: '',
          hook: '',
          hashtags: '',
        };
        next[platform] = {
          ...existing,
          hook:
            field === 'all' || field === 'hook'
              ? (item.hook ?? existing.hook)
              : existing.hook,
          caption:
            field === 'all' || field === 'caption'
              ? (item.caption ?? existing.caption)
              : existing.caption,
          hashtags:
            field === 'all' || field === 'hashtags'
              ? (item.hashtags ?? []).join(' ')
              : existing.hashtags,
        };
      }
      return next;
    });
  };

  const aiPromptTopic = () => title.trim() || aiTopic.trim();

  const handleAiFromTitle = async (
    field: AiFieldMode,
    platformScope: 'active' | 'selected' = 'active',
  ) => {
    const topic = aiPromptTopic();
    if (!topic) return;

    const platforms =
      platformScope === 'selected' ? selectedPlatforms : [activePlatform];

    const loadingKey: AiFieldLoading =
      field === 'all'
        ? platformScope === 'selected'
          ? 'all-selected'
          : 'all-active'
        : field;

    setAiFieldLoading(loadingKey);
    try {
      const mode = field === 'all' ? 'full' : field;
      const result = await generate.mutateAsync({
        topic,
        platforms,
        mode,
        audience: formatCreatorAiSelections(aiAudiences),
        tone: aiTone || undefined,
        callToAction: formatCreatorAiSelections(aiCtas),
        saveAsDraft: false,
      });
      applyAiResult(result.platforms, field);
    } finally {
      setAiFieldLoading(null);
    }
  };

  const handleQuickGenerate = async () => {
    const topic = aiPromptTopic();
    if (!topic) return;
    const result = await generate.mutateAsync({
      topic,
      platforms: selectedPlatforms,
      mode: 'full',
      audience: formatCreatorAiSelections(aiAudiences),
      tone: aiTone || undefined,
      callToAction: formatCreatorAiSelections(aiCtas),
      saveAsDraft: false,
    });

    applyAiResult(result.platforms, 'all');
  };

  const ensureSavedPostId = async (): Promise<string | null> => {
    if (postId) {
      await handleSave();
      return postId;
    }
    const payload = {
      title: title || 'Untitled',
      status: 'draft',
      variants: selectedPlatforms.map((platform) => {
        const variant = variants[platform] ?? {
          platform,
          caption: '',
          hook: '',
          hashtags: '',
        };
        return {
          platform,
          caption: variant.caption || undefined,
          hook: variant.hook || undefined,
          hashtags: variant.hashtags
            .split(/[\s,]+/)
            .map((tag) => tag.replace(/^#/, ''))
            .filter(Boolean),
        };
      }),
      targetAccountIds,
    };
    const created = await createPost.mutateAsync(payload);
    router.replace(`/dashboard/content-creator/create?id=${created.id}`);
    return created.id;
  };

  const handlePublishNow = async () => {
    const id = await ensureSavedPostId();
    if (!id) return;
    await publishPost.mutateAsync({
      id,
      targetIds: targetAccountIds,
    });
  };

  const handleSchedule = async () => {
    const id = await ensureSavedPostId();
    if (!id) return;
    if (scheduleMode === 'slot') {
      await schedulePost.mutateAsync({
        id,
        useNextSlot: true,
        targetIds: targetAccountIds,
      });
      return;
    }
    if (!scheduledAtLocal) return;
    await schedulePost.mutateAsync({
      id,
      scheduledAt: new Date(scheduledAtLocal).toISOString(),
      targetIds: targetAccountIds,
    });
  };

  if (loadingPost && postId) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <ContentCreatorAddonGate
      title={postId ? 'Edit content' : 'Create content'}
      description="Compose once and adapt for each platform."
      action={
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/content-creator/media-studio">
              <ImagePlus className="mr-2 h-4 w-4" />
              Media Studio
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/content-creator/create/ai-writer">
              <Sparkles className="mr-2 h-4 w-4" />
              AI Writer
            </Link>
          </Button>
          <Button
            onClick={handleSave}
            disabled={createPost.isPending || updatePost.isPending}
          >
            {(createPost.isPending || updatePost.isPending) && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <Save className="mr-2 h-4 w-4" />
            Save draft
          </Button>
          {postId && creatorSettings?.requireApproval && (
            <Button
              variant="outline"
              disabled={submitForReview.isPending}
              onClick={async () => {
                await handleSave();
                await submitForReview.mutateAsync(postId);
              }}
            >
              {submitForReview.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Submit for review
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-4">
              <Input
                label="Title"
                placeholder="Internal title for this content"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              {title.trim() ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={Boolean(aiFieldLoading) || generate.isPending}
                    onClick={() => handleAiFromTitle('all', 'selected')}
                  >
                    {aiFieldLoading === 'all-selected' ? (
                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-3 w-3" />
                    )}
                    AI fill all platforms from title
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={Boolean(aiFieldLoading) || generate.isPending}
                    onClick={() => handleAiFromTitle('all', 'active')}
                  >
                    {aiFieldLoading === 'all-active' ? (
                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-3 w-3" />
                    )}
                    AI fill {CREATOR_PLATFORM_LABELS[activePlatform]} from title
                  </Button>
                </div>
              ) : null}
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Platforms
                </p>
                <div className="flex flex-wrap gap-2">
                  {CREATOR_SOCIAL_PLATFORMS.map((platform) => {
                    const selected = selectedPlatforms.includes(platform);
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-sm transition',
                          selected
                            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400',
                        )}
                      >
                        {CREATOR_PLATFORM_LABELS[platform]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                {selectedPlatforms.map((platform) => (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => setActivePlatform(platform)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-sm font-medium',
                      activePlatform === platform
                        ? 'bg-brand-500 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400',
                    )}
                  >
                    {CREATOR_PLATFORM_LABELS[platform]}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Hook
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={
                      !title.trim() ||
                      aiFieldLoading === 'hook' ||
                      generate.isPending
                    }
                    onClick={() => handleAiFromTitle('hook')}
                  >
                    {aiFieldLoading === 'hook' ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-3 w-3" />
                    )}
                    AI from title
                  </Button>
                </div>
                <Textarea
                  rows={2}
                  value={activeVariant.hook}
                  onChange={(event) =>
                    updateActiveVariant({ hook: event.target.value })
                  }
                  placeholder="Opening line optimized for this platform"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Caption
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={
                      !title.trim() ||
                      aiFieldLoading === 'caption' ||
                      generate.isPending
                    }
                    onClick={() => handleAiFromTitle('caption')}
                  >
                    {aiFieldLoading === 'caption' ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-3 w-3" />
                    )}
                    AI from title
                  </Button>
                </div>
                <Textarea
                  rows={8}
                  value={activeVariant.caption}
                  onChange={(event) =>
                    updateActiveVariant({ caption: event.target.value })
                  }
                  placeholder="Platform-native caption"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Hashtags
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={
                      !title.trim() ||
                      aiFieldLoading === 'hashtags' ||
                      generate.isPending
                    }
                    onClick={() => handleAiFromTitle('hashtags')}
                  >
                    {aiFieldLoading === 'hashtags' ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-3 w-3" />
                    )}
                    AI from title
                  </Button>
                </div>
                <Input
                  value={activeVariant.hashtags}
                  onChange={(event) =>
                    updateActiveVariant({ hashtags: event.target.value })
                  }
                  placeholder="#marketing #saas #content"
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Media for {CREATOR_PLATFORM_LABELS[activePlatform]}
                </p>
                <CreatorMediaPicker
                  selected={platformMedia[activePlatform] ?? []}
                  onChange={(next) =>
                    setPlatformMedia((current) => ({
                      ...current,
                      [activePlatform]: next,
                    }))
                  }
                  maxItems={
                    activePlatform === 'instagram' ||
                    activePlatform === 'facebook'
                      ? 10
                      : 4
                  }
                />
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-3">
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-violet-500" />
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Quick AI generate
                </h3>
              </div>
              <Textarea
                label="Topic (optional if title is set)"
                rows={3}
                value={aiTopic}
                onChange={(event) => setAiTopic(event.target.value)}
                placeholder="Extra context beyond the title, or use title alone"
              />
              <CreatorAiOptionPicker
                label="Audience"
                options={CREATOR_AUDIENCE_OPTIONS}
                selected={aiAudiences}
                onChange={setAiAudiences}
              />
              <CreatorAiOptionPicker
                mode="single"
                label="Tone"
                options={CREATOR_TONE_OPTIONS}
                selected={aiTone}
                onChange={setAiTone}
              />
              <CreatorAiOptionPicker
                label="Call to action"
                options={CREATOR_CTA_OPTIONS}
                selected={aiCtas}
                onChange={setAiCtas}
              />
              <Button
                className="w-full"
                variant="outline"
                disabled={generate.isPending || !aiPromptTopic()}
                onClick={handleQuickGenerate}
              >
                {generate.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Generate for selected platforms
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Target accounts
              </h3>
              {(accounts?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  <Link
                    href="/dashboard/content-creator/social-accounts/connect"
                    className="text-brand-600"
                  >
                    Connect accounts
                  </Link>{' '}
                  to choose publish targets.
                </p>
              ) : (
                <div className="space-y-2">
                  {accounts?.map((account) => {
                    const checked = targetAccountIds.includes(account.id);
                    return (
                      <label
                        key={account.id}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setTargetAccountIds((current) =>
                              checked
                                ? current.filter((id) => id !== account.id)
                                : [...current, account.id],
                            )
                          }
                        />
                        <div>
                          <p className="text-sm font-medium">
                            {account.displayName ?? account.username}
                          </p>
                          <p className="text-xs text-slate-500">
                            {
                              CREATOR_PLATFORM_LABELS[
                                account.platform as CreatorSocialPlatform
                              ]
                            }
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Publish & schedule
              </h3>
              {publishStatus ? (
                <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <p className="mb-1 font-medium">
                    Status: {publishStatus.status}
                  </p>
                  <p className="text-slate-500">
                    {publishStatus.summary.published} published ·{' '}
                    {publishStatus.summary.failed} failed ·{' '}
                    {publishStatus.summary.pending} pending
                  </p>
                  {publishStatus.summary.failed > 0 ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      disabled={retryPost.isPending || !postId}
                      onClick={() => postId && retryPost.mutate(postId)}
                    >
                      Retry failed targets
                    </Button>
                  ) : null}
                </div>
              ) : null}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleMode('slot')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-sm',
                    scheduleMode === 'slot'
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-900',
                  )}
                >
                  Next slot
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleMode('custom')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-sm',
                    scheduleMode === 'custom'
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-900',
                  )}
                >
                  Custom time
                </button>
              </div>
              {scheduleMode === 'slot' && nextSlot ? (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Next available:{' '}
                  {new Date(nextSlot.scheduledAt).toLocaleString()}
                  {nextSlot.source === 'fallback' ? ' (fallback)' : ''}
                </p>
              ) : null}
              {scheduleMode === 'custom' ? (
                <Input
                  type="datetime-local"
                  value={scheduledAtLocal}
                  onChange={(event) => setScheduledAtLocal(event.target.value)}
                />
              ) : null}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="flex-1"
                  variant="outline"
                  disabled={
                    schedulePost.isPending ||
                    targetAccountIds.length === 0 ||
                    (scheduleMode === 'custom' && !scheduledAtLocal)
                  }
                  onClick={handleSchedule}
                >
                  {schedulePost.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CalendarClock className="mr-2 h-4 w-4" />
                  )}
                  Schedule
                </Button>
                <Button
                  className="flex-1"
                  disabled={
                    publishPost.isPending || targetAccountIds.length === 0
                  }
                  onClick={handlePublishNow}
                >
                  {publishPost.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Rocket className="mr-2 h-4 w-4" />
                  )}
                  Publish now
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Facebook page publishing is live when connected. Other platforms
                require provider configuration.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Preview — {CREATOR_PLATFORM_LABELS[activePlatform]}
              </p>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                {activeVariant.hook ? (
                  <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {activeVariant.hook}
                  </p>
                ) : null}
                <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                  {activeVariant.caption ||
                    'Your caption preview will appear here.'}
                </p>
                {activeVariant.hashtags ? (
                  <p className="mt-3 text-xs text-brand-600">
                    {activeVariant.hashtags}
                  </p>
                ) : null}
              </div>
              <Badge tone="gray" className="mt-3">
                Approximate preview — not pixel-perfect
              </Badge>
            </CardBody>
          </Card>
        </div>
      </div>
    </ContentCreatorAddonGate>
  );
}

export default function CreateContentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <CreateContentPageContent />
    </Suspense>
  );
}
