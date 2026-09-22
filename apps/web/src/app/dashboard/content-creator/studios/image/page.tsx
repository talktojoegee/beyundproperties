'use client';

import { Suspense } from 'react';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorStudioWorkspace } from '../../../../../components/content-creator/content-creator-studio-workspace';
import type { CreatorStudioFeature } from '@saas/constants';
import { useSearchParams } from 'next/navigation';

function ImageStudioPage() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') ?? undefined;
  const sourcePostId = searchParams.get('sourcePostId') ?? undefined;
  const feature = searchParams.get('feature') as CreatorStudioFeature | null;

  return (
    <ContentCreatorAddonGate
      title="Image Studio"
      description="Generate images from prompts, transform existing visuals, or create high-CTR YouTube thumbnails."
      hideHeader
    >
      <ContentCreatorStudioWorkspace
        domain="Image"
        returnTo={returnTo}
        initialFeature={
          feature === 'imageToImage' ||
          feature === 'textToImage' ||
          feature === 'youtubeThumbnail'
            ? feature
            : undefined
        }
        initialSourcePostId={sourcePostId}
      />
    </ContentCreatorAddonGate>
  );
}

export default function ImageStudioRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <ImageStudioPage />
    </Suspense>
  );
}
