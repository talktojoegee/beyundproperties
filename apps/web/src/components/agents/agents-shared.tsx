'use client';

import {
  AGENT_ASSIGNMENT_ROLES,
  AGENT_ASSIGNMENT_STATUSES,
  AGENT_COMMISSION_CALC_METHODS,
  AGENT_COMMISSION_STATUSES,
  AGENT_COMMISSION_TRIGGERS,
  AGENT_PAYOUT_STATUSES,
  AGENT_STATUSES,
  AGENT_VISIT_OUTCOMES,
} from '@saas/constants';
import { Badge } from '@saas/ui';

export function formatAgentMoney(value: string | number, currency = 'NGN') {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function previewCommissionAmount(
  baseAmount: number,
  calcMethod: 'flat' | 'rate',
  calcValue: number,
) {
  if (calcMethod === 'flat') return calcValue;
  return Math.round(((baseAmount * calcValue) / 100) * 100) / 100;
}

export function formatCommissionTerms(
  calcMethod: 'flat' | 'rate',
  value: string | number,
) {
  const num = typeof value === 'string' ? Number(value) : value;
  if (calcMethod === 'flat') {
    return formatAgentMoney(num);
  }
  return `${num}%`;
}

const statusTone: Record<string, 'emerald' | 'amber' | 'rose' | 'slate' | 'blue' | 'violet'> = {
  active: 'emerald',
  inactive: 'slate',
  suspended: 'rose',
  accrued: 'amber',
  approved: 'blue',
  paid: 'emerald',
  void: 'slate',
  draft: 'amber',
  completed: 'emerald',
  cancelled: 'rose',
};

export function AgentStatusBadge({ status }: { status: string }) {
  const label =
    AGENT_STATUSES.find((item) => item.value === status)?.label ??
    AGENT_COMMISSION_STATUSES.find((item) => item.value === status)?.label ??
    AGENT_ASSIGNMENT_STATUSES.find((item) => item.value === status)?.label ??
    AGENT_PAYOUT_STATUSES.find((item) => item.value === status)?.label ??
    status;
  return (
    <Badge tone={statusTone[status] ?? 'slate'} className="capitalize">
      {label}
    </Badge>
  );
}

export function CommissionMethodLabel({ method }: { method: string }) {
  return (
    AGENT_COMMISSION_CALC_METHODS.find((item) => item.value === method)?.label ??
    method
  );
}

export function CommissionTriggerLabel({ trigger }: { trigger: string }) {
  return (
    AGENT_COMMISSION_TRIGGERS.find((item) => item.value === trigger)?.label ??
    trigger
  );
}

export function AssignmentRoleLabel({ role }: { role: string }) {
  return (
    AGENT_ASSIGNMENT_ROLES.find((item) => item.value === role)?.label ?? role
  );
}

export function VisitOutcomeLabel({ outcome }: { outcome: string }) {
  return (
    AGENT_VISIT_OUTCOMES.find((item) => item.value === outcome)?.label ??
    outcome
  );
}
