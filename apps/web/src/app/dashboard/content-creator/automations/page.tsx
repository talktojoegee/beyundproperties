'use client';

import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorAutomationsPanel } from '../../../../components/content-creator/content-creator-automations-panel';

export default function AutomationsPage() {
  return (
    <ContentCreatorAddonGate
      title="Automations"
      description="Auto-reply to comments, capture leads from keywords, and notify your team — triggered after each inbox sync."
    >
      <ContentCreatorAutomationsPanel />
    </ContentCreatorAddonGate>
  );
}
