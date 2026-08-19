'use client';

import { use } from 'react';
import { AgentProfileView } from '../../../../../components/agents/agent-profile-view';
import { AgentsAddonGate } from '../../../../../components/agents/agents-addon-gate';

export default function AgentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <AgentsAddonGate title="" description="" hideHeader>
      <AgentProfileView agentId={id} />
    </AgentsAddonGate>
  );
}
