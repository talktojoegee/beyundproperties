'use client';

import { PageHeader } from '@saas/navigation';
import { cn } from '@saas/ui';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import { ComposeTab } from './compose-tab';
import { HistoryTab } from './history-tab';
import { PhoneGroupsTab } from './phone-groups-tab';
import { ScheduledTab } from './scheduled-tab';
import { SenderIdsTab } from './sender-ids-tab';
import { WalletTab } from './wallet-tab';

const TABS = [
  { id: 'compose', label: 'Compose' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'history', label: 'History' },
  { id: 'phone-groups', label: 'Phone Groups' },
  { id: 'sender-ids', label: 'Sender IDs' },
  { id: 'wallet', label: 'Wallet' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function isTabId(value: string | null): value is TabId {
  return TABS.some((tab) => tab.id === value);
}

export function BulkSmsShell() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const rawTab = searchParams.get('tab');
  const activeTab: TabId = isTabId(rawTab) ? rawTab : 'compose';

  const setTab = useCallback(
    (tab: TabId) => {
      const params = new URLSearchParams(searchParams.toString());
      if (tab === 'compose') {
        params.delete('tab');
      } else {
        params.set('tab', tab);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  return (
    <>
      <PageHeader
        title="Bulk SMS"
        description="Compose, schedule, and track SMS. Top up your wallet under Wallet."
      />
      <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex w-max min-w-full gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                activeTab === tab.id
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'compose' && (
        <ComposeTab onGoWallet={() => setTab('wallet')} />
      )}
      {activeTab === 'scheduled' && <ScheduledTab />}
      {activeTab === 'history' && <HistoryTab />}
      {activeTab === 'phone-groups' && <PhoneGroupsTab />}
      {activeTab === 'sender-ids' && <SenderIdsTab />}
      {activeTab === 'wallet' && <WalletTab />}
    </>
  );
}
