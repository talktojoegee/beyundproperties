'use client';

import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorStudioWorkspace } from '../../../../../components/content-creator/content-creator-studio-workspace';
import type { CreatorStudioFeature } from '@saas/constants';
import { useSearchParams } from 'next/navigation';

export default function VideoStudioPage() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') ?? undefined;
  const sourcePostId = searchParams.get('sourcePostId') ?? undefined;
  const feature = searchParams.get('feature') as CreatorStudioFeature | null;

  return (
    <ContentCreatorAddonGate
      title="Video Studio"
      description="Generate short-form videos from prompts or reference images."
      hideHeader
    >
      <ContentCreatorStudioWorkspace
        domain="Video"
        returnTo={returnTo}
        initialFeature={
          feature === 'imageToVideo' || feature === 'textToVideo'
            ? feature
            : undefined
        }
        initialSourcePostId={sourcePostId}
      />
    </ContentCreatorAddonGate>
  );
}
