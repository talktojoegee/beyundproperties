'use client';

import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorStudioWorkspace } from '../../../../../components/content-creator/content-creator-studio-workspace';

export default function AudioStudioPage() {
  return (
    <ContentCreatorAddonGate
      title="Audio Studio"
      description="Generate music and audio tracks from text prompts."
      hideHeader
    >
      <ContentCreatorStudioWorkspace domain="Audio" />
    </ContentCreatorAddonGate>
  );
}
