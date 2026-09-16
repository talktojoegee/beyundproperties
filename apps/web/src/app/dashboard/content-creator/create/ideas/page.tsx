'use client';

import {
  useCreatorIntelligence,
  useGenerateCreatorContent,
  useGenerateCreatorContentIdeas,
  type CreatorContentIdeaDto,
} from '@saas/hooks';
import {
  CREATOR_AUDIENCE_OPTIONS,
  CREATOR_IDEA_BRAINSTORM_MODES,
  CREATOR_PLATFORM_LABELS,
  CREATOR_SOCIAL_PLATFORMS,
  CREATOR_TONE_OPTIONS,
  CreatorIdeaBrainstormMode,
  CreatorSocialPlatform,
  formatCreatorAiSelections,
} from '@saas/constants';
import { Badge, Button, Card, CardBody, Input, Textarea, cn } from '@saas/ui';
import {
  BookmarkPlus,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lightbulb,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { CreatorAiOptionPicker } from '../../../../../components/content-creator/creator-ai-option-picker';

function priorityTone(priority: string): 'red' | 'amber' | 'gray' {
  if (priority === 'high') return 'red';
  if (priority === 'medium') return 'amber';
  return 'gray';
}

function buildWriterTopic(idea: CreatorContentIdeaDto): string {
  return [
    idea.title,
    idea.hook ? `Hook: ${idea.hook}` : '',
    idea.angle ? `Angle: ${idea.angle}` : '',
    idea.rationale ? `Why: ${idea.rationale}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export default function ContentIdeasPage() {
  const generateIdeas = useGenerateCreatorContentIdeas();
  const writeDraft = useGenerateCreatorContent();
  const { data: intelligence } = useCreatorIntelligence();

  const [niche, setNiche] = useState('');
  const [audiences, setAudiences] = useState<string[]>([]);
  const [objective, setObjective] = useState('');
  const [tone, setTone] = useState('');
  const [keywords, setKeywords] = useState('');
  const [platforms, setPlatforms] = useState<CreatorSocialPlatform[]>([
    'linkedin',
    'instagram',
    'x',
  ]);
  const [ideaCount, setIdeaCount] = useState(12);
  const [brainstormMode, setBrainstormMode] =
    useState<CreatorIdeaBrainstormMode>('balanced');
  const [includeIntelligence, setIncludeIntelligence] = useState(true);
  const [ideas, setIdeas] = useState<CreatorContentIdeaDto[]>([]);
  const [themes, setThemes] = useState<
    Array<{ name: string; description: string; ideaIds: string[] }>
  >([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<
    Record<string, { postId: string; title: string }>
  >({});
  const [filterPriority, setFilterPriority] = useState<
    'all' | 'high' | 'medium' | 'low'
  >('all');

  const activeMode = CREATOR_IDEA_BRAINSTORM_MODES.find(
    (mode) => mode.id === brainstormMode,
  );

  const gapSuggestions = useMemo(
    () => intelligence?.contentGaps?.slice(0, 4) ?? [],
    [intelligence?.contentGaps],
  );

  const filteredIdeas = useMemo(() => {
    if (filterPriority === 'all') return ideas;
    return ideas.filter((idea) => idea.priority === filterPriority);
  }, [ideas, filterPriority]);

  const ideasByTheme = useMemo(() => {
    const map = new Map<string, CreatorContentIdeaDto[]>();
    for (const theme of themes) {
      const themeIdeas = theme.ideaIds
        .map((id) => ideas.find((idea) => idea.id === id))
        .filter((idea): idea is CreatorContentIdeaDto => Boolean(idea));
      if (themeIdeas.length) {
        map.set(theme.name, themeIdeas);
      }
    }
    return map;
  }, [themes, ideas]);

  const ungroupedIdeas = useMemo(() => {
    if (themes.length === 0) return filteredIdeas;
    const themedIds = new Set(themes.flatMap((theme) => theme.ideaIds));
    return filteredIdeas.filter((idea) => !themedIds.has(idea.id));
  }, [filteredIdeas, themes]);

  const togglePlatform = (platform: CreatorSocialPlatform) => {
    setPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform],
    );
  };

  const applyBrainstormMode = (modeId: CreatorIdeaBrainstormMode) => {
    setBrainstormMode(modeId);
    const preset = CREATOR_IDEA_BRAINSTORM_MODES.find((m) => m.id === modeId);
    if (preset && !objective.trim()) {
      setObjective(preset.objective);
    }
  };

  const applyGapSuggestion = (label: string, description: string) => {
    setNiche((current) =>
      current.trim()
        ? `${current} — ${label}`
        : `Content for ${label}: ${description}`,
    );
    if (!platforms.includes(label.toLowerCase() as CreatorSocialPlatform)) {
      const match = CREATOR_SOCIAL_PLATFORMS.find(
        (p) => CREATOR_PLATFORM_LABELS[p].toLowerCase() === label.toLowerCase(),
      );
      if (match && !platforms.includes(match)) {
        setPlatforms((current) => [...current, match]);
      }
    }
  };

  const handleGenerate = async () => {
    const keywordList = keywords
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const response = await generateIdeas.mutateAsync({
      niche: niche.trim(),
      audience: formatCreatorAiSelections(audiences),
      objective: objective || activeMode?.objective,
      tone: tone || undefined,
      keywords: keywordList.length ? keywordList : undefined,
      platforms,
      ideaCount,
      brainstormMode,
      includeIntelligence,
    });
    setIdeas(response.ideas);
    setThemes(response.themes);
  };

  const copyIdea = async (idea: CreatorContentIdeaDto) => {
    const text = [
      idea.title,
      idea.hook,
      `Format: ${idea.format}`,
      `Platforms: ${idea.platforms.map((p) => CREATOR_PLATFORM_LABELS[p as CreatorSocialPlatform] ?? p).join(', ')}`,
      idea.angle,
      idea.rationale,
      idea.suggestedCta ? `CTA: ${idea.suggestedCta}` : '',
      idea.hashtags.length
        ? idea.hashtags.map((tag) => `#${tag}`).join(' ')
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    await navigator.clipboard.writeText(text);
    setCopiedId(idea.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const saveIdeaAsDraft = async (idea: CreatorContentIdeaDto) => {
    setSavingId(idea.id);
    try {
      const targetPlatforms = (
        idea.platforms.length ? idea.platforms : platforms
      ).filter((p): p is CreatorSocialPlatform =>
        CREATOR_SOCIAL_PLATFORMS.includes(p as CreatorSocialPlatform),
      );

      const response = await writeDraft.mutateAsync({
        topic: buildWriterTopic(idea),
        platforms: targetPlatforms.length ? targetPlatforms : platforms,
        mode: 'full',
        objective: idea.rationale,
        callToAction: idea.suggestedCta,
        tone: tone || undefined,
        audience: formatCreatorAiSelections(audiences),
        title: idea.title.slice(0, 255),
        saveAsDraft: true,
      });
      if (response.savedPost) {
        setSavedDrafts((current) => ({
          ...current,
          [idea.id]: {
            postId: response.savedPost!.id,
            title: response.savedPost!.title ?? idea.title,
          },
        }));
      }
    } finally {
      setSavingId(null);
    }
  };

  const renderIdeaCard = (idea: CreatorContentIdeaDto) => (
    <div
      key={idea.id}
      className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-slate-900 dark:text-white">
              {idea.title}
            </h4>
            <Badge tone={priorityTone(idea.priority)}>{idea.priority}</Badge>
            {idea.seriesName ? (
              <Badge tone="brand">{idea.seriesName}</Badge>
            ) : null}
          </div>
          <p className="mt-2 text-sm font-medium text-brand-700 dark:text-brand-400">
            {idea.hook}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone="gray">{idea.format}</Badge>
        {idea.platforms.map((platform) => (
          <Badge key={`${idea.id}-${platform}`} tone="brand">
            {CREATOR_PLATFORM_LABELS[platform as CreatorSocialPlatform] ??
              platform}
          </Badge>
        ))}
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">
        {idea.angle}
      </p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {idea.rationale}
      </p>
      {idea.suggestedCta ? (
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          <span className="font-medium">CTA:</span> {idea.suggestedCta}
        </p>
      ) : null}
      {idea.hashtags.length ? (
        <p className="mt-2 text-xs text-brand-600">
          {idea.hashtags.map((tag) => `#${tag}`).join(' ')}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => copyIdea(idea)}>
          <Copy className="mr-1 h-3 w-3" />
          {copiedId === idea.id ? 'Copied' : 'Copy'}
        </Button>
        {savedDrafts[idea.id] ? (
          <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Saved to library
            <Link
              href={`/dashboard/content-creator/library/${savedDrafts[idea.id].postId}`}
              className="underline underline-offset-2 hover:text-emerald-900 dark:hover:text-emerald-100"
            >
              View
            </Link>
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={savingId === idea.id || writeDraft.isPending}
            onClick={() => saveIdeaAsDraft(idea)}
          >
            {savingId === idea.id ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <BookmarkPlus className="mr-1 h-3 w-3" />
            )}
            Save as draft
          </Button>
        )}
        <Button asChild size="sm" variant="ghost">
          <Link
            href={`/dashboard/content-creator/create/ai-writer?topic=${encodeURIComponent(buildWriterTopic(idea))}`}
          >
            <Wand2 className="mr-1 h-3 w-3" />
            AI Writer
            <ExternalLink className="ml-1 h-3 w-3 opacity-50" />
          </Link>
        </Button>
      </div>
    </div>
  );

  return (
    <ContentCreatorAddonGate
      title="Content Ideas"
      description="AI-powered brainstorming for hooks, formats, and platform-native angles — informed by your brand kit and content intelligence."
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/content-creator/intelligence"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Content Intelligence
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
      <div className="mb-4 rounded-2xl border border-brand-200/60 bg-brand-50/40 p-4 dark:border-brand-900/40 dark:bg-brand-950/20">
        <p className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            Start with your niche and audience. Pick a brainstorm mode, generate
            a batch of ideas, then send winners to AI Writer or save as drafts
            in one click.
          </span>
        </p>
      </div>

      <div className="mb-6">
        <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
          Brainstorm mode
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {CREATOR_IDEA_BRAINSTORM_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => applyBrainstormMode(mode.id)}
              className={cn(
                'rounded-2xl border p-4 text-left transition-colors',
                brainstormMode === mode.id
                  ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/30'
                  : 'border-slate-200 hover:border-brand-300 dark:border-slate-800',
              )}
            >
              <p className="font-semibold text-slate-900 dark:text-white">
                {mode.label}
              </p>
              <p className="mt-1 text-xs text-slate-500">{mode.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-4">
              <Textarea
                label="Niche / brand focus"
                rows={3}
                value={niche}
                onChange={(event) => setNiche(event.target.value)}
                placeholder="e.g. B2B SaaS for property managers in Nigeria — tenant communication & rent collection"
              />
              {gapSuggestions.length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500">
                    Quick-fill from content gaps
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {gapSuggestions.map((gap) => (
                      <button
                        key={gap.platform}
                        type="button"
                        onClick={() =>
                          applyGapSuggestion(gap.label, gap.description)
                        }
                        className="rounded-full border border-dashed border-brand-300 px-3 py-1 text-xs text-brand-700 hover:bg-brand-50"
                      >
                        {gap.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <CreatorAiOptionPicker
                label="Audience"
                options={CREATOR_AUDIENCE_OPTIONS}
                selected={audiences}
                onChange={setAudiences}
              />
              <Input
                label="Objective"
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                placeholder={
                  activeMode?.objective ??
                  'What should this content batch achieve?'
                }
              />
              <CreatorAiOptionPicker
                mode="single"
                label="Tone"
                options={CREATOR_TONE_OPTIONS}
                selected={tone}
                onChange={setTone}
              />
              <Input
                label="Seed keywords (comma-separated)"
                value={keywords}
                onChange={(event) => setKeywords(event.target.value)}
                placeholder="property management, rent reminders, tenant portal"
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
              <div>
                <label className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
                  <span>Number of ideas</span>
                  <span className="text-brand-600">{ideaCount}</span>
                </label>
                <input
                  type="range"
                  min={3}
                  max={24}
                  step={1}
                  value={ideaCount}
                  onChange={(event) => setIdeaCount(Number(event.target.value))}
                  className="w-full accent-brand-600"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={includeIntelligence}
                  onChange={(event) =>
                    setIncludeIntelligence(event.target.checked)
                  }
                  className="rounded border-slate-300 text-brand-600"
                />
                Use Content Intelligence (gaps, performance, recommendations)
              </label>
              <Button
                disabled={
                  !niche.trim() ||
                  platforms.length === 0 ||
                  generateIdeas.isPending
                }
                onClick={handleGenerate}
              >
                {generateIdeas.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Generate {ideaCount} ideas
              </Button>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Idea bank
              </h3>
              {ideas.length > 0 ? (
                <Badge tone="green">{ideas.length} ideas</Badge>
              ) : null}
            </div>
            {ideas.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {(['all', 'high', 'medium', 'low'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFilterPriority(level)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs capitalize',
                      filterPriority === level
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                        : 'border-slate-200 text-slate-600',
                    )}
                  >
                    {level === 'all' ? 'All' : level}
                  </button>
                ))}
              </div>
            ) : null}
            {ideas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
                <Sparkles className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">
                  Describe your niche, choose platforms, and generate a batch of
                  scroll-stopping concepts ready for production.
                </p>
              </div>
            ) : (
              <div className="max-h-[70vh] space-y-6 overflow-y-auto pr-1">
                {Array.from(ideasByTheme.entries()).map(
                  ([themeName, themeIdeas]) => {
                    const themeMeta = themes.find((t) => t.name === themeName);
                    return (
                      <div key={themeName}>
                        <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                          Series: {themeName}
                        </p>
                        {themeMeta?.description ? (
                          <p className="mb-3 text-xs text-slate-500">
                            {themeMeta.description}
                          </p>
                        ) : null}
                        <div className="space-y-3">
                          {themeIdeas.map(renderIdeaCard)}
                        </div>
                      </div>
                    );
                  },
                )}
                {ungroupedIdeas.length > 0 ? (
                  <div className="space-y-3">
                    {themes.length > 0 ? (
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Standalone ideas
                      </p>
                    ) : null}
                    {ungroupedIdeas.map(renderIdeaCard)}
                  </div>
                ) : null}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}
