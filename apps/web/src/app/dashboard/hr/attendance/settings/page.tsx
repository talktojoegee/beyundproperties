import { redirect } from 'next/navigation';

export default function HrAttendanceSettingsRedirectPage() {
  redirect('/dashboard/hr/attendance?tab=settings');
}
