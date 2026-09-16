'use client';

import { TimesheetAddonGate } from '../../../../components/timesheet/timesheet-addon-gate';
import { TimesheetApprovalsPanel } from '../../../../components/timesheet/timesheet-approvals-panel';

export default function TimesheetApprovalsPage() {
  return (
    <TimesheetAddonGate
      title="Timesheet approvals"
      description="Review submitted weeks, approve overtime, and send back corrections."
    >
      <TimesheetApprovalsPanel scope="team" />
    </TimesheetAddonGate>
  );
}
