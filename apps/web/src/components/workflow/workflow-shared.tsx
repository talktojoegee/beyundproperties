import {
  getWorkflowActionTypeLabel,
  getWorkflowRequestStatusLabel,
} from '@saas/constants';
import { Badge } from '@saas/ui';

export function WorkflowStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'finally_approved' || status === 'approved' || status === 'completed'
      ? 'green'
      : status === 'pending_approval' || status === 'submitted'
        ? 'amber'
        : status === 'returned' || status === 'on_hold'
          ? 'blue'
          : status === 'rejected' || status === 'cancelled' || status === 'expired'
            ? 'red'
            : 'gray';

  return (
    <Badge tone={tone}>
      {getWorkflowRequestStatusLabel(status) ?? status.replace(/_/g, ' ')}
    </Badge>
  );
}

export function WorkflowActionBadge({ actionType }: { actionType: string }) {
  const tone =
    actionType === 'final_approve' || actionType === 'approve'
      ? 'green'
      : actionType === 'reject'
        ? 'red'
        : actionType === 'return' || actionType === 'request_clarification'
          ? 'amber'
          : 'gray';

  return (
    <Badge tone={tone}>
      {getWorkflowActionTypeLabel(actionType) ?? actionType.replace(/_/g, ' ')}
    </Badge>
  );
}

export function formatWorkflowAmount(
  amount: string | null | undefined,
  currency: string,
) {
  if (!amount) return '—';
  const value = Number(amount);
  if (Number.isNaN(value)) return amount;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency || 'NGN',
    maximumFractionDigits: 2,
  }).format(value);
}
