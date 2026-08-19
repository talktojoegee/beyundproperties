'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HrAddonGate } from '../../../../components/hr/hr-addon-gate';
import { HrAttendanceOverviewTab } from '../../../../components/hr/hr-attendance-overview-tab';
import { HrAttendanceSettingsPanel } from '../../../../components/hr/hr-attendance-settings-panel';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'settings', label: 'Settings' },
] as const;

type AttendanceTab = (typeof TABS)[number]['id'];

function AttendanceTabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
        active
          ? 'bg-white text-brand-700 shadow-sm ring-1 ring-brand-500/20 dark:bg-slate-900 dark:text-brand-300'
          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
      }`}
    >
      {label}
    </button>
  );
}

export default function HrAttendancePage() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: AttendanceTab =
    tabParam === 'settings' ? 'settings' : 'overview';
  const [activeTab, setActiveTab] = useState<AttendanceTab>(initialTab);

  useEffect(() => {
    setActiveTab(tabParam === 'settings' ? 'settings' : 'overview');
  }, [tabParam]);

  return (
    <HrAddonGate
      title="Attendance"
      description="Track clock-in sessions, review team attendance, and configure work-day rules"
    >
      <div className="mb-6 overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 dark:bg-slate-800/50">
        <div className="flex w-max min-w-full gap-1">
          {TABS.map((tab) => (
            <AttendanceTabButton
              key={tab.id}
              active={activeTab === tab.id}
              label={tab.label}
              onClick={() => setActiveTab(tab.id)}
            />
          ))}
        </div>
      </div>

      {activeTab === 'overview' ? <HrAttendanceOverviewTab /> : null}
      {activeTab === 'settings' ? <HrAttendanceSettingsPanel /> : null}
    </HrAddonGate>
  );
}
