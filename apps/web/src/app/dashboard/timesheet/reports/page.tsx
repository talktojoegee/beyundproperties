'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetReportsPanel } from '../../../../components/timesheet/timesheet-reports-panel';

export default function TimesheetReportsPage() {
  return (
    <TimesheetAddonGate
      title="Timesheet reports"
      description="Summarize regular and overtime hours for payroll handoff."
    >
      <TimesheetReportsPanel />
    </TimesheetAddonGate>
  );
}
