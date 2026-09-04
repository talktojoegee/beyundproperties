'use client';

import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorIntelligencePanel } from '../../../../components/content-creator/content-creator-intelligence-panel';

export default function IntelligencePage() {
  return (
    <ContentCreatorAddonGate
      title="Content Intelligence"
      description="Data-driven recommendations for content gaps, timing, hooks, and growth opportunities."
    >
      <ContentCreatorIntelligencePanel />
    </ContentCreatorAddonGate>
  );
}
