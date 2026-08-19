'use client';

import { CalendarAddonGate } from '../../../components/calendar/calendar-addon-gate';
import { CalendarApp } from '../../../components/calendar/calendar-app';

export default function CalendarPage() {
  return (
    <CalendarAddonGate
      title="Calendar"
      description="Shared events and reminders for your property team."
    >
      <CalendarApp />
    </CalendarAddonGate>
  );
}
