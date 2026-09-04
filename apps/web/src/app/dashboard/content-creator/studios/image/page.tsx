'use client';

import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorStudioWorkspace } from '../../../../../components/content-creator/content-creator-studio-workspace';
import type { CreatorStudioFeature } from '@saas/constants';
import { useSearchParams } from 'next/navigation';

export default function ImageStudioPage() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') ?? undefined;
  const sourcePostId = searchParams.get('sourcePostId') ?? undefined;
  const feature = searchParams.get('feature') as CreatorStudioFeature | null;

  return (
    <ContentCreatorAddonGate
      title="Image Studio"
      description="Generate images from prompts or transform existing visuals."
      hideHeader
    >
      <ContentCreatorStudioWorkspace
        domain="Image"
        returnTo={returnTo}
        initialFeature={
          feature === 'imageToImage' || feature === 'textToImage'
            ? feature
            : undefined
        }
        initialSourcePostId={sourcePostId}
      />
    </ContentCreatorAddonGate>
  );
}
