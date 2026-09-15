import { redirect } from 'next/navigation';

export default function HrAttendanceRedirectPage() {
  redirect('/dashboard/timesheet');
}
