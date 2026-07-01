'use client';

import { useHrEmployeeProfile } from '@saas/hooks';
import { useParams } from 'next/navigation';
import { EmployeeProfileView } from '../../../../../components/hr/employee-profile-view';
import { HrAddonGate } from '../../../../../components/hr/hr-addon-gate';

export default function HrEmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const { data: profile, isLoading } = useHrEmployeeProfile(params.id);

  return (
    <HrAddonGate title="Employee profile" description="" hideHeader>
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">
            Loading employee profile…
          </p>
        </div>
      ) : profile ? (
        <EmployeeProfileView profile={profile} />
      ) : (
        <p className="text-sm text-red-600">Employee not found</p>
      )}
    </HrAddonGate>
  );
}
