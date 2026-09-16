'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetSettingsPanel } from '../../../../components/timesheet/timesheet-settings-panel';

export default function TimesheetSettingsPage() {
  return (
    <TimesheetAddonGate
      title="Timesheet settings"
      description="Set work-week start, overtime thresholds, and approval policy."
    >
      <TimesheetSettingsPanel />
    </TimesheetAddonGate>
  );
}
