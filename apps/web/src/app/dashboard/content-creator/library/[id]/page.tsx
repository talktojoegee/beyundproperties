'use client';

import { useParams } from 'next/navigation';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorPostDetailPanel } from '../../../../../components/content-creator/content-creator-post-detail-panel';

export default function ContentLibraryDetailPage() {
  const params = useParams<{ id: string }>();
  const postId = params.id;

  return (
    <ContentCreatorAddonGate
      title="Content details"
      description="Performance, engagement, and publish status for this piece of content."
      hideHeader
    >
      <ContentCreatorPostDetailPanel postId={postId} />
    </ContentCreatorAddonGate>
  );
}
