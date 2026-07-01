'use client';

import {
  useCancelLeaveApplication,
  useUpdateLeaveApplicationStatus,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { HR_LEAVE_APPLICATION_STATUSES } from '@saas/constants';
import type { HrLeaveApplicationDto } from '@saas/types';
import { Button, Dialog, formatDisplayDate } from '@saas/ui';
import { CalendarDays, Check, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatApiError } from '../../lib/format-api-error';

function statusLabel(status: string) {
  return (
    HR_LEAVE_APPLICATION_STATUSES.find((item) => item.value === status)
      ?.label ?? status
  );
}

function statusClassName(status: string) {
  switch (status) {
    case 'approved':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'rejected':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300';
    case 'pending':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';
  }
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 dark:text-slate-100 sm:text-right">
        {children}
      </dd>
    </div>
  );
}

export function LeaveApplicationDetailModal({
  application,
  open,
  onClose,
  onSuccess,
  showApproveReject = false,
}: {
  application: HrLeaveApplicationDto | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  showApproveReject?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const updateStatus = useUpdateLeaveApplicationStatus();
  const cancelApplication = useCancelLeaveApplication();
  const busy = updateStatus.isPending || cancelApplication.isPending;

  useEffect(() => {
    setError(null);
  }, [application?.id, open]);

  if (!application) {
    return null;
  }

  async function handleApprove() {
    setError(null);
    try {
      await updateStatus.mutateAsync({
        id: application!.id,
        input: { status: 'approved' },
      });
      onSuccess?.();
      onClose();
    } catch (actionError) {
      setError(formatApiError(actionError));
    }
  }

  async function handleReject() {
    setError(null);
    try {
      await updateStatus.mutateAsync({
        id: application!.id,
        input: { status: 'rejected' },
      });
      onSuccess?.();
      onClose();
    } catch (actionError) {
      setError(formatApiError(actionError));
    }
  }

  async function handleCancel() {
    setError(null);
    try {
      await cancelApplication.mutateAsync(application!.id);
      onSuccess?.();
      onClose();
    } catch (actionError) {
      setError(
        actionError instanceof ApiError
          ? actionError.message
          : 'Failed to cancel leave request',
      );
    }
  }

  const canCancel = Boolean(application.canCancel);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Leave request details"
      description="Review the application and take action if needed"
      size="lg"
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {application.employeeName}
              </p>
              <p className="text-sm text-slate-500">{application.leaveType}</p>
            </div>
            <span
              className={`ml-auto inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClassName(application.status)}`}
            >
              {statusLabel(application.status)}
            </span>
          </div>

          <dl className="space-y-3">
            <DetailRow label="Leave type">{application.leaveType}</DetailRow>
            <DetailRow label="From">
              {formatDisplayDate(application.startDate)}
            </DetailRow>
            <DetailRow label="To">
              {formatDisplayDate(application.endDate)}
            </DetailRow>
            <DetailRow label="Working days">
              <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-brand-700 dark:text-brand-300">
                <CalendarDays className="h-4 w-4" />
                {application.days} {application.days === 1 ? 'day' : 'days'}
              </span>
            </DetailRow>
            <DetailRow label="Submitted on">
              {formatDisplayDate(application.createdAt)}
            </DetailRow>
            <DetailRow label="Approved by">
              {application.approvedByName || '—'}
            </DetailRow>
            <DetailRow label="Reason">
              <span className="block max-w-sm text-left sm:text-right">
                {application.reason?.trim() || '—'}
              </span>
            </DetailRow>
          </dl>
        </section>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            Close
          </Button>

          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
              disabled={busy}
              onClick={() => void handleCancel()}
            >
              {cancelApplication.isPending ? 'Cancelling…' : 'Cancel request'}
            </Button>
          ) : null}

          {showApproveReject ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                disabled={busy}
                onClick={() => void handleReject()}
              >
                <X className="mr-2 h-4 w-4" />
                {updateStatus.isPending ? 'Rejecting…' : 'Reject'}
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleApprove()}
              >
                <Check className="mr-2 h-4 w-4" />
                {updateStatus.isPending ? 'Approving…' : 'Approve'}
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
