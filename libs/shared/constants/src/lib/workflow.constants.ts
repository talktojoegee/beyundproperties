export const WORKFLOW_REQUEST_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'pending_approval', label: 'Pending approval' },
  { value: 'returned', label: 'Returned' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'approved', label: 'Approved' },
  { value: 'finally_approved', label: 'Finally approved' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
] as const;

export const WORKFLOW_ACTION_TYPES = [
  { value: 'submit', label: 'Submitted' },
  { value: 'approve', label: 'Approved' },
  { value: 'reject', label: 'Rejected' },
  { value: 'return', label: 'Returned' },
  { value: 'request_clarification', label: 'Clarification requested' },
  { value: 'delegate', label: 'Delegated' },
  { value: 'reassign', label: 'Reassigned' },
  { value: 'cancel', label: 'Cancelled' },
  { value: 'final_approve', label: 'Finally approved' },
  { value: 'resubmit', label: 'Resubmitted' },
] as const;

export const WORKFLOW_ROUTING_MODES = [
  { value: 'dynamic', label: 'Dynamic routing' },
  { value: 'configured', label: 'Configured routing' },
  { value: 'conditional', label: 'Conditional routing' },
] as const;

export type WorkflowNavItem = {
  id: string;
  label: string;
  href: string;
  children?: WorkflowNavItem[];
};

/** Maps workflow type codes to URL slugs under /workflow/types/[slug]. */
export const WORKFLOW_TYPE_ROUTE_SLUGS = {
  PURCHASE_REQUISITION: 'purchase-requisition',
  EXPENSE_CLAIM: 'expense-claim',
  PAYMENT_REQUEST: 'payment-request',
  GENERAL_REQUEST: 'general-request',
} as const;

export type WorkflowTypeRouteSlug =
  (typeof WORKFLOW_TYPE_ROUTE_SLUGS)[keyof typeof WORKFLOW_TYPE_ROUTE_SLUGS];

export function getWorkflowTypeCodeFromRouteSlug(
  slug: string,
): keyof typeof WORKFLOW_TYPE_ROUTE_SLUGS | null {
  const entry = Object.entries(WORKFLOW_TYPE_ROUTE_SLUGS).find(
    ([, value]) => value === slug,
  );
  return (entry?.[0] as keyof typeof WORKFLOW_TYPE_ROUTE_SLUGS | undefined) ??
    null;
}

export function getWorkflowTypeRouteSlug(
  code: string,
): WorkflowTypeRouteSlug | null {
  return (
    WORKFLOW_TYPE_ROUTE_SLUGS[
      code as keyof typeof WORKFLOW_TYPE_ROUTE_SLUGS
    ] ?? null
  );
}

const WORKFLOW_TYPE_NAV_ITEMS: WorkflowNavItem[] = [
  {
    id: 'workflow-type-pr',
    label: 'Purchase requisitions',
    href: `/workflow/types/${WORKFLOW_TYPE_ROUTE_SLUGS.PURCHASE_REQUISITION}`,
  },
  {
    id: 'workflow-type-exp',
    label: 'Expense claims',
    href: `/workflow/types/${WORKFLOW_TYPE_ROUTE_SLUGS.EXPENSE_CLAIM}`,
  },
  {
    id: 'workflow-type-pay',
    label: 'Payment requests',
    href: `/workflow/types/${WORKFLOW_TYPE_ROUTE_SLUGS.PAYMENT_REQUEST}`,
  },
  {
    id: 'workflow-type-gen',
    label: 'General requests',
    href: `/workflow/types/${WORKFLOW_TYPE_ROUTE_SLUGS.GENERAL_REQUEST}`,
  },
];

/** Workflow sidebar — single parent module with structured sub-navigation. */
export const WORKFLOW_NAV_OPERATIONS: WorkflowNavItem[] = [
  { id: 'workflow-overview', label: 'Overview', href: '/workflow' },
  {
    id: 'workflow-my-requests',
    label: 'My requests',
    href: '/workflow/my-requests',
  },
  {
    id: 'workflow-manage-requests',
    label: 'Manage requests',
    href: '/workflow/manage',
  },
  {
    id: 'workflow-new-request',
    label: 'New request',
    href: '/workflow/requests/new',
  },
  {
    id: 'workflow-request-types',
    label: 'Request types',
    href: '/workflow/requests',
    children: WORKFLOW_TYPE_NAV_ITEMS,
  },
  {
    id: 'workflow-administration',
    label: 'Administration',
    href: '/workflow/admin/types',
    children: [
      {
        id: 'workflow-admin-types',
        label: 'Workflow types',
        href: '/workflow/admin/types',
      },
    ],
  },
];

export function flattenWorkflowNav(
  items: WorkflowNavItem[] = WORKFLOW_NAV_OPERATIONS,
): WorkflowNavItem[] {
  return items.flatMap((item) =>
    item.children?.length
      ? [{ id: item.id, label: item.label, href: item.href }, ...item.children]
      : [item],
  );
}

export function getWorkflowRequestStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    WORKFLOW_REQUEST_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getWorkflowActionTypeLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    WORKFLOW_ACTION_TYPES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export const DEFAULT_WORKFLOW_TYPE_SEEDS = [
  {
    code: 'PURCHASE_REQUISITION',
    name: 'Purchase requisition',
    description:
      'Request approval to buy goods or services before committing spend — for vendor quotes, materials, equipment, or supplies.',
    category: 'Procurement',
    referencePrefix: 'PR',
    requiresFinancialProcessing: true,
    requiresAccountingAddon: true,
  },
  {
    code: 'EXPENSE_CLAIM',
    name: 'Expense claim',
    description:
      'Submit out-of-pocket or staff-paid costs for reimbursement after the expense was incurred. Include receipts and line items.',
    category: 'Finance',
    referencePrefix: 'EXP',
    requiresFinancialProcessing: true,
    requiresAccountingAddon: true,
  },
  {
    code: 'PAYMENT_REQUEST',
    name: 'Payment request',
    description:
      'Request approval to release funds to a vendor, supplier, or payee — typically for an invoice, contract, or approved obligation.',
    category: 'Finance',
    referencePrefix: 'PAY',
    requiresFinancialProcessing: true,
    requiresAccountingAddon: true,
  },
  {
    code: 'GENERAL_REQUEST',
    name: 'General request',
    description:
      'Non-financial administrative requests such as policy exceptions, access approvals, or operational sign-offs.',
    category: 'Administration',
    referencePrefix: 'GEN',
    requiresFinancialProcessing: false,
    requiresAccountingAddon: false,
  },
] as const;

/** Brief helper copy shown when selecting a workflow type (fallback if DB description is empty). */
export const WORKFLOW_TYPE_GUIDANCE: Record<string, string> = {
  PURCHASE_REQUISITION:
    'Request approval to buy goods or services before committing spend — for vendor quotes, materials, equipment, or supplies.',
  EXPENSE_CLAIM:
    'Submit out-of-pocket or staff-paid costs for reimbursement after the expense was incurred. Include receipts and line items.',
  PAYMENT_REQUEST:
    'Request approval to release funds to a vendor, supplier, or payee — typically for an invoice, contract, or approved obligation.',
  GENERAL_REQUEST:
    'Non-financial administrative requests such as policy exceptions, access approvals, or operational sign-offs.',
};

export function getWorkflowTypeGuidance(
  code: string,
  description?: string | null,
): string | null {
  const trimmed = description?.trim();
  if (trimmed) {
    return trimmed;
  }
  return WORKFLOW_TYPE_GUIDANCE[code] ?? null;
}

export const WORKFLOW_PERMISSIONS = {
  READ: 'workflow:read',
  CREATE: 'workflow:create',
  SUBMIT: 'workflow:submit',
  APPROVE: 'workflow:approve',
  FINAL_APPROVE: 'workflow:final_approve',
  REJECT: 'workflow:reject',
  RETURN: 'workflow:return',
  DELEGATE: 'workflow:delegate',
  REASSIGN: 'workflow:reassign',
  MANAGE: 'workflow:manage',
  MANAGE_TYPES: 'workflow:manage_types',
  MANAGE_AUTHORIZATION: 'workflow:manage_authorization',
  VIEW_AUDIT: 'workflow:view_audit',
} as const;

export const WORKFLOW_PERMISSION_LABELS = [
  {
    slug: WORKFLOW_PERMISSIONS.READ,
    name: 'Read workflows',
    description: 'View workflow requests, types, and approval queues',
  },
  {
    slug: WORKFLOW_PERMISSIONS.CREATE,
    name: 'Create workflows',
    description: 'Create and edit draft workflow requests',
  },
  {
    slug: WORKFLOW_PERMISSIONS.SUBMIT,
    name: 'Submit workflows',
    description: 'Submit draft or returned requests for approval',
  },
  {
    slug: WORKFLOW_PERMISSIONS.APPROVE,
    name: 'Approve workflows',
    description: 'Approve requests and route to the next officer',
  },
  {
    slug: WORKFLOW_PERMISSIONS.FINAL_APPROVE,
    name: 'Final approve workflows',
    description: 'Provide final approval on workflow requests',
  },
  {
    slug: WORKFLOW_PERMISSIONS.REJECT,
    name: 'Reject workflows',
    description: 'Reject workflow requests with a reason',
  },
  {
    slug: WORKFLOW_PERMISSIONS.RETURN,
    name: 'Return workflows',
    description: 'Return requests to the requester for revision',
  },
  {
    slug: WORKFLOW_PERMISSIONS.DELEGATE,
    name: 'Delegate workflows',
    description: 'Delegate approval authority on active steps',
  },
  {
    slug: WORKFLOW_PERMISSIONS.REASSIGN,
    name: 'Reassign workflows',
    description: 'Reassign active workflow steps to another officer',
  },
  {
    slug: WORKFLOW_PERMISSIONS.MANAGE,
    name: 'Manage workflows',
    description: 'Full workflow administration access',
  },
  {
    slug: WORKFLOW_PERMISSIONS.MANAGE_TYPES,
    name: 'Manage workflow types',
    description: 'Configure workflow type definitions and rules',
  },
  {
    slug: WORKFLOW_PERMISSIONS.MANAGE_AUTHORIZATION,
    name: 'Manage authorization limits',
    description: 'Configure approval limits and delegations',
  },
  {
    slug: WORKFLOW_PERMISSIONS.VIEW_AUDIT,
    name: 'View workflow audit',
    description: 'View immutable workflow action history',
  },
] as const;

export const DEFAULT_WORKFLOW_RULES = {
  requesterCanChooseFirstApprover: true,
  approverCanChooseNext: true,
  requiresFinalApproval: true,
  allowReject: true,
  allowReturn: true,
  allowDelegation: true,
  allowReassignment: true,
  commentsMandatory: false,
  attachmentsMandatory: false,
  allowCancelByRequester: true,
  preventSelfApproval: true,
  preventRequesterFinalApproval: true,
  preventConsecutiveSameApprover: false,
  maxApprovalStages: 20,
} as const;
