'use client';

import { AgentFormView } from '../../../../../components/agents/agent-form-view';
import { AgentsAddonGate } from '../../../../../components/agents/agents-addon-gate';

export default function NewAgentPage() {
  return (
    <AgentsAddonGate title="" description="" hideHeader>
      <AgentFormView mode="create" />
    </AgentsAddonGate>
  );
}
