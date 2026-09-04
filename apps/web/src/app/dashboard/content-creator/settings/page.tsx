'use client';

import { cn } from '@saas/ui';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { ContentCreatorBrandKitPanel } from '../../../../components/content-creator/content-creator-brand-kit-panel';
import { ContentCreatorIntegrationsPanel } from '../../../../components/content-creator/content-creator-integrations-panel';
import { ContentCreatorWorkspaceSettingsPanel } from '../../../../components/content-creator/content-creator-workspace-settings-panel';

const TABS = [
  { id: 'brand-kit', label: 'Brand kit' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'workspace', label: 'Workspace' },
] as const;

type SettingsTab = (typeof TABS)[number]['id'];

function isSettingsTab(value: string | null): value is SettingsTab {
  return TABS.some((tab) => tab.id === value);
}

function SettingsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: SettingsTab = isSettingsTab(tabParam)
    ? tabParam
    : 'workspace';

  const setTab = (tab: SettingsTab) => {
    router.replace(`/dashboard/content-creator/settings?tab=${tab}`);
  };

  const descriptions: Record<SettingsTab, string> = {
    'brand-kit': 'Voice, colors, and content rules used by AI generation.',
    integrations: 'Connected social providers, AI, and automation status.',
    workspace: 'Timezone, posting slots, AI permissions, and feature flags.',
  };

  return (
    <ContentCreatorAddonGate
      title="Settings"
      description={descriptions[activeTab]}
    >
      <div className="mb-6 border-b border-slate-200 dark:border-slate-800">
        <nav className="-mb-px flex gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id)}
              className={cn(
                'whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition',
                activeTab === tab.id
                  ? 'border-brand-500 text-brand-600 dark:text-brand-300'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:hover:text-slate-300',
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'brand-kit' ? <ContentCreatorBrandKitPanel /> : null}
      {activeTab === 'integrations' ? (
        <ContentCreatorIntegrationsPanel />
      ) : null}
      {activeTab === 'workspace' ? (
        <ContentCreatorWorkspaceSettingsPanel />
      ) : null}
    </ContentCreatorAddonGate>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageContent />
    </Suspense>
  );
}
