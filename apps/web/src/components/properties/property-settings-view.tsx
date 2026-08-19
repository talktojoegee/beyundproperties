'use client';

import { cn } from '@saas/ui';
import { Layers, Shapes, Tags } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PropertiesAddonGate } from './properties-addon-gate';
import { PropertyStatusSettingsPanel } from './property-status-settings-panel';
import {
  PropertyCategoryOptionsPanel,
  PropertyKindOptionsPanel,
} from './property-lookup-options-panel';

type SettingsTab = 'status' | 'types' | 'categories';

const TABS: Array<{
  id: SettingsTab;
  label: string;
  icon: typeof Layers;
}> = [
  { id: 'status', label: 'Status', icon: Layers },
  { id: 'types', label: 'Property Types', icon: Shapes },
  { id: 'categories', label: 'Property Categories', icon: Tags },
];

function SettingsTabButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Layers;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-600/25'
          : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

export function PropertySettingsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab: SettingsTab =
    tabParam === 'types' || tabParam === 'categories' ? tabParam : 'status';

  function setTab(next: SettingsTab) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'status') {
      params.delete('tab');
    } else {
      params.set('tab', next);
    }
    const query = params.toString();
    router.replace(
      `/dashboard/properties/settings${query ? `?${query}` : ''}`,
      { scroll: false },
    );
  }

  return (
    <PropertiesAddonGate
      title="Property settings"
      description="Statuses, types, and categories for your property portfolio"
    >
      <div className="mb-6 flex gap-2 overflow-x-auto rounded-2xl border border-white/50 bg-white/50 p-2 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
        {TABS.map((item) => (
          <SettingsTabButton
            key={item.id}
            active={tab === item.id}
            label={item.label}
            icon={item.icon}
            onClick={() => setTab(item.id)}
          />
        ))}
      </div>

      {tab === 'status' ? <PropertyStatusSettingsPanel /> : null}
      {tab === 'types' ? (
        <PropertyKindOptionsPanel />
      ) : null}
      {tab === 'categories' ? (
        <PropertyCategoryOptionsPanel />
      ) : null}
    </PropertiesAddonGate>
  );
}
