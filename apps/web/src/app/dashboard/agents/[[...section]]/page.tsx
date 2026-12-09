'use client';

import { AGENTS_NAV_OPERATIONS } from '@saas/constants';
import { use } from 'react';
import { AgentsAddonGate } from '../../../../components/agents/agents-addon-gate';
import { AgentsAssignmentsPanel } from '../../../../components/agents/agents-assignments-panel';
import { AgentsCommissionsPanel } from '../../../../components/agents/agents-commissions-panel';
import { AgentsDashboardPanel } from '../../../../components/agents/agents-dashboard-panel';
import { AgentsDirectoryPanel } from '../../../../components/agents/agents-directory-panel';
import { AgentsPayoutsPanel } from '../../../../components/agents/agents-payouts-panel';

const SECTION_LABELS = Object.fromEntries(
  AGENTS_NAV_OPERATIONS.map((item) => [
    item.href === '/agents' ? '' : item.href.replace('/agents/', ''),
    item.label,
  ]),
);

const SECTION_DESCRIPTIONS: Record<string, string> = {
  '': 'Sales agents, commissions on payments and property sales, and payout tracking.',
  field:
    'Register agents with default flat or percentage commission terms and bank details for payouts.',
  assignments:
    'Assign agents to listings and properties. Override commission per deal when needed.',
  commissions:
    'Review accrued commissions from CRM payments or closed sales. Approve before payout.',
  payouts: 'Batch approved commissions into payout runs and mark as paid.',
};

function AgentsSectionContent({ sectionPath }: { sectionPath: string }) {
  switch (sectionPath) {
    case '':
      return <AgentsDashboardPanel />;
    case 'field':
      return <AgentsDirectoryPanel />;
    case 'assignments':
      return <AgentsAssignmentsPanel />;
    case 'commissions':
      return <AgentsCommissionsPanel />;
    case 'payouts':
      return <AgentsPayoutsPanel />;
    default:
      return null;
  }
}

export default function AgentsSectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);
  const sectionPath = section?.join('/') ?? '';
  const title = SECTION_LABELS[sectionPath] ?? 'Agents';
  const description =
    SECTION_DESCRIPTIONS[sectionPath] ??
    `Manage ${title.toLowerCase()} across your property portfolio.`;

  return (
    <AgentsAddonGate
      hideHeader={sectionPath === ''}
      title={title}
      description={description}
    >
      <AgentsSectionContent sectionPath={sectionPath} />
    </AgentsAddonGate>
  );
}
