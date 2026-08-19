'use client';

import { use } from 'react';
import { AgentFormView } from '../../../../../../components/agents/agent-form-view';
import { AgentsAddonGate } from '../../../../../../components/agents/agents-addon-gate';

export default function EditAgentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <AgentsAddonGate title="" description="" hideHeader>
      <AgentFormView mode="edit" agentId={id} />
    </AgentsAddonGate>
  );
}
