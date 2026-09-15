'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetEntriesPanel } from '../../../../components/timesheet/timesheet-entries-panel';

export default function TimesheetEntriesPage() {
  return (
    <TimesheetAddonGate
      title="Time entries"
      description="Audit clock punches and manual adjustments."
    >
      <TimesheetEntriesPanel />
    </TimesheetAddonGate>
  );
}
