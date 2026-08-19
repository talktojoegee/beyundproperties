'use client';

import {
  getWorkflowTypeCodeFromRouteSlug,
  getWorkflowTypeGuidance,
} from '@saas/constants';
import { use } from 'react';
import { WorkflowTypeRequestsPanel } from '../../../../../components/workflow';

const TYPE_COPY: Record<string, { title: string; description: string }> = {
  PURCHASE_REQUISITION: {
    title: 'Purchase requisitions',
    description:
      getWorkflowTypeGuidance('PURCHASE_REQUISITION') ??
      'Procurement requests routed through departmental and financial approval.',
  },
  EXPENSE_CLAIM: {
    title: 'Expense claims',
    description:
      getWorkflowTypeGuidance('EXPENSE_CLAIM') ??
      'Employee expense reimbursements with authorization limits.',
  },
  PAYMENT_REQUEST: {
    title: 'Payment requests',
    description:
      getWorkflowTypeGuidance('PAYMENT_REQUEST') ??
      'Outgoing payment approvals before funds are released.',
  },
  GENERAL_REQUEST: {
    title: 'General requests',
    description:
      getWorkflowTypeGuidance('GENERAL_REQUEST') ??
      'Administrative and operational requests outside finance.',
  },
};

export default function WorkflowTypePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const typeCode = getWorkflowTypeCodeFromRouteSlug(slug);
  const copy = typeCode ? TYPE_COPY[typeCode] : null;

  if (!typeCode || !copy) {
    return (
      <p className="py-16 text-center text-sm text-slate-500">
        Unknown workflow type.
      </p>
    );
  }

  return (
    <WorkflowTypeRequestsPanel
      typeCode={typeCode}
      title={copy.title}
      description={copy.description}
    />
  );
}
