'use client';

import {
  useContentCreatorBrandKit,
  useUpdateContentCreatorBrandKit,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Textarea } from '@saas/ui';
import { Loader2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

export default function BrandKitPage() {
  const { data: brandKit, isLoading } = useContentCreatorBrandKit();
  const update = useUpdateContentCreatorBrandKit();

  const [name, setName] = useState('Default');
  const [tone, setTone] = useState('');
  const [language, setLanguage] = useState('en-NG');
  const [primaryColor, setPrimaryColor] = useState('#6366f1');
  const [forbiddenPhrases, setForbiddenPhrases] = useState('');
  const [preferredPhrases, setPreferredPhrases] = useState('');

  useEffect(() => {
    if (!brandKit) return;
    setName(brandKit.name);
    const voice =
      typeof brandKit.voice === 'object' && brandKit.voice
        ? (brandKit.voice as Record<string, string>)
        : {};
    setTone(voice.tone ?? '');
    setLanguage(voice.language ?? 'en-NG');

    const colors = Array.isArray(brandKit.colors) ? brandKit.colors : [];
    const firstColor =
      typeof colors[0] === 'string'
        ? colors[0]
        : typeof colors[0] === 'object' &&
            colors[0] &&
            'value' in (colors[0] as object)
          ? String((colors[0] as { value: string }).value)
          : '#6366f1';
    setPrimaryColor(firstColor);

    const rules =
      typeof brandKit.contentRules === 'object' && brandKit.contentRules
        ? (brandKit.contentRules as Record<string, unknown>)
        : {};
    setForbiddenPhrases(
      Array.isArray(rules.forbiddenPhrases)
        ? (rules.forbiddenPhrases as string[]).join('\n')
        : '',
    );
    setPreferredPhrases(
      Array.isArray(rules.preferredPhrases)
        ? (rules.preferredPhrases as string[]).join('\n')
        : '',
    );
  }, [brandKit]);

  const handleSave = () => {
    update.mutate({
      name,
      voice: { tone, language },
      colors: [{ name: 'Primary', value: primaryColor }],
      contentRules: {
        forbiddenPhrases: forbiddenPhrases
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        preferredPhrases: preferredPhrases
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      },
    });
  };

  if (isLoading) {
    return (
      <ContentCreatorAddonGate title="Brand kit" description="Loading…">
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      </ContentCreatorAddonGate>
    );
  }

  return (
    <ContentCreatorAddonGate
      title="Brand kit"
      description="Voice, colors, and content rules used by AI generation."
      action={
        <Button onClick={handleSave} disabled={update.isPending}>
          {update.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save brand kit
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <Input
              label="Brand kit name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <Textarea
              label="Brand voice / tone"
              rows={4}
              value={tone}
              onChange={(event) => setTone(event.target.value)}
              placeholder="Professional, confident, conversational, Nigerian English"
            />
            <Input
              label="Language"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            />
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Primary color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(event) => setPrimaryColor(event.target.value)}
                  className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                />
                <Input
                  value={primaryColor}
                  onChange={(event) => setPrimaryColor(event.target.value)}
                />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <Textarea
              label="Preferred phrases (one per line)"
              rows={5}
              value={preferredPhrases}
              onChange={(event) => setPreferredPhrases(event.target.value)}
            />
            <Textarea
              label="Forbidden phrases (one per line)"
              rows={5}
              value={forbiddenPhrases}
              onChange={(event) => setForbiddenPhrases(event.target.value)}
            />
            <p className="text-sm text-slate-500">
              AI content generation automatically applies these rules when
              creating captions and hooks.
            </p>
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}
