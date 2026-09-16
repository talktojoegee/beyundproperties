import { redirect } from 'next/navigation';

export default function HrAttendanceSettingsRedirectPage() {
  redirect('/dashboard/timesheet/settings');
}
