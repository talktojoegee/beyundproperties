'use client';

import { useGenerateCreatorContent } from '@saas/hooks';
import {
  CREATOR_AUDIENCE_OPTIONS,
  CREATOR_CTA_OPTIONS,
  CREATOR_PLATFORM_LABELS,
  CREATOR_SOCIAL_PLATFORMS,
  CREATOR_TONE_OPTIONS,
  CreatorSocialPlatform,
  formatCreatorAiSelections,
} from '@saas/constants';
import { Button, Card, CardBody, Input, Textarea, cn } from '@saas/ui';
import { Loader2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { CreatorAiOptionPicker } from '../../../../../components/content-creator/creator-ai-option-picker';

function AiWriterPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const generate = useGenerateCreatorContent();

  const [topic, setTopic] = useState('');
  const [audiences, setAudiences] = useState<string[]>([]);
  const [objective, setObjective] = useState('');
  const [tone, setTone] = useState('');
  const [ctas, setCtas] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<CreatorSocialPlatform[]>([
    'instagram',
    'linkedin',
    'x',
  ]);
  const [results, setResults] = useState<
    Array<{
      platform: string;
      caption?: string;
      hook?: string;
      hashtags?: string[];
    }>
  >([]);

  useEffect(() => {
    const fromQuery = searchParams.get('topic');
    if (fromQuery) {
      setTopic(fromQuery);
    }
  }, [searchParams]);

  const togglePlatform = (platform: CreatorSocialPlatform) => {
    setPlatforms((current) =>
      current.includes(platform)
        ? current.filter((item) => item !== platform)
        : [...current, platform],
    );
  };

  const handleGenerate = async (saveAsDraft: boolean) => {
    const response = await generate.mutateAsync({
      topic,
      audience: formatCreatorAiSelections(audiences),
      objective: objective || undefined,
      tone: tone || undefined,
      callToAction: formatCreatorAiSelections(ctas),
      platforms,
      mode: 'full',
      saveAsDraft,
      title: topic.slice(0, 255),
    });
    setResults(response.platforms);
    if (response.savedPost) {
      router.push(
        `/dashboard/content-creator/create?id=${response.savedPost.id}`,
      );
    }
  };

  return (
    <ContentCreatorAddonGate
      title="AI Writer"
      description="Generate platform-native captions, hooks, and hashtags."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/create">Open composer</Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <Textarea
              label="Topic"
              rows={3}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. How small businesses in Nigeria can use SaaS to scale"
            />
            <CreatorAiOptionPicker
              label="Audience"
              options={CREATOR_AUDIENCE_OPTIONS}
              selected={audiences}
              onChange={setAudiences}
              helperText="Select one or more target segments. Search or add custom audiences."
            />
            <Input
              label="Objective"
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              placeholder="Generate leads, educate, build authority"
            />
            <CreatorAiOptionPicker
              mode="single"
              label="Tone"
              options={CREATOR_TONE_OPTIONS}
              selected={tone}
              onChange={setTone}
              helperText="Pick a primary tone or add your own custom tone."
            />
            <CreatorAiOptionPicker
              label="Call to action"
              options={CREATOR_CTA_OPTIONS}
              selected={ctas}
              onChange={setCtas}
              helperText="Select CTAs to weave into captions. Multiple CTAs can be combined."
            />
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Platforms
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
                  !topic.trim() || generate.isPending || platforms.length === 0
                }
                onClick={() => handleGenerate(false)}
              >
                {generate.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Generate
              </Button>
              <Button
                variant="outline"
                disabled={
                  !topic.trim() || generate.isPending || platforms.length === 0
                }
                onClick={() => handleGenerate(true)}
              >
                Generate & save draft
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Results
            </h3>
            {results.length === 0 ? (
              <p className="text-sm text-slate-500">
                Generated content will appear here. AI uses your brand kit voice
                when configured.
              </p>
            ) : (
              results.map((item) => (
                <div
                  key={item.platform}
                  className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                    {
                      CREATOR_PLATFORM_LABELS[
                        item.platform as CreatorSocialPlatform
                      ]
                    }
                  </p>
                  {item.hook ? (
                    <p className="mt-2 text-sm font-semibold">{item.hook}</p>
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

export default function AiWriterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      }
    >
      <AiWriterPageInner />
    </Suspense>
  );
}
