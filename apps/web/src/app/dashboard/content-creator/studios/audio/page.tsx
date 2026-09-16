'use client';

import { Suspense } from 'react';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorStudioWorkspace } from '../../../../../components/content-creator/content-creator-studio-workspace';
import type { CreatorStudioFeature } from '@saas/constants';
import { useSearchParams } from 'next/navigation';

const AUDIO_FEATURES: CreatorStudioFeature[] = [
  'textToMusic',
  'generatePersona',
  'createMusicVideo',
  'generateMusicCover',
];

function AudioStudioPage() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') ?? undefined;
  const feature = searchParams.get('feature') as CreatorStudioFeature | null;

  return (
    <ContentCreatorAddonGate
      title="Audio Studio"
      description="Generate music, lyrics, personas, covers, and music videos."
      hideHeader
    >
      <ContentCreatorStudioWorkspace
        domain="Audio"
        returnTo={returnTo}
        initialFeature={
          feature && AUDIO_FEATURES.includes(feature) ? feature : undefined
        }
        initialSourcePostId={searchParams.get('sourcePostId') ?? undefined}
      />
    </ContentCreatorAddonGate>
  );
}

export default function AudioStudioRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <AudioStudioPage />
    </Suspense>
  );
}
