export type WorkflowRequestStatusValue =
  | 'draft'
  | 'submitted'
  | 'pending_approval'
  | 'returned'
  | 'rejected'
  | 'approved'
  | 'finally_approved'
  | 'cancelled'
  | 'expired'
  | 'on_hold'
  | 'processing'
  | 'completed';

export const WORKFLOW_EDITABLE_STATUSES: WorkflowRequestStatusValue[] = [
  'draft',
  'returned',
];

export const WORKFLOW_CANCELLABLE_STATUSES: WorkflowRequestStatusValue[] = [
  'draft',
  'returned',
  'pending_approval',
];

export const WORKFLOW_APPROVAL_STATUSES: WorkflowRequestStatusValue[] = [
  'pending_approval',
];

export function assertWorkflowTransition(
  from: WorkflowRequestStatusValue,
  to: WorkflowRequestStatusValue,
) {
  const allowed = WORKFLOW_ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new Error(`Invalid workflow transition from ${from} to ${to}`);
  }
}

export const WORKFLOW_ALLOWED_TRANSITIONS: Record<
  WorkflowRequestStatusValue,
  WorkflowRequestStatusValue[]
> = {
  draft: ['submitted', 'pending_approval', 'cancelled'],
  submitted: ['pending_approval', 'cancelled'],
  pending_approval: [
    'pending_approval',
    'finally_approved',
    'rejected',
    'returned',
    'cancelled',
    'on_hold',
  ],
  returned: ['pending_approval', 'cancelled', 'draft'],
  rejected: [],
  approved: ['finally_approved', 'processing', 'completed'],
  finally_approved: ['processing', 'completed'],
  cancelled: [],
  expired: [],
  on_hold: ['pending_approval', 'cancelled'],
  processing: ['completed'],
  completed: [],
};

export function canEditWorkflowRequest(status: string) {
  return WORKFLOW_EDITABLE_STATUSES.includes(
    status as WorkflowRequestStatusValue,
  );
}

export function canCancelWorkflowRequest(status: string) {
  return WORKFLOW_CANCELLABLE_STATUSES.includes(
    status as WorkflowRequestStatusValue,
  );
}

export function canActOnWorkflowApproval(status: string) {
  return WORKFLOW_APPROVAL_STATUSES.includes(
    status as WorkflowRequestStatusValue,
  );
}
