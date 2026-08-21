'use client';

import type { PropertyAgentCommissionDto } from '@saas/types';
import { Button, Card, CardBody } from '@saas/ui';
import { Banknote, Calendar, UserRound } from 'lucide-react';
import {
  AgentStatusBadge,
  formatAgentMoney,
  formatCommissionTerms,
} from './agents-shared';

export function AgentCommissionCard({
  commission,
  onApprove,
  onVoid,
  approving,
  voiding,
}: {
  commission: PropertyAgentCommissionDto;
  onApprove?: () => void;
  onVoid?: () => void;
  approving?: boolean;
  voiding?: boolean;
}) {
  const dealLabel =
    commission.listingTitle ??
    commission.propertyName ??
    commission.description ??
    '—';

  return (
    <Card className="h-full transition hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800">
      <CardBody className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-brand-600">
              {commission.reference}
            </p>
            <h3 className="mt-1 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {dealLabel}
            </h3>
            <p className="mt-0.5 text-xs capitalize text-slate-500">
              {commission.sourceType.replace(/_/g, ' ')}
            </p>
          </div>
          <AgentStatusBadge status={commission.status} />
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <UserRound className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{commission.agentName}</span>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Base
            </p>
            <p className="mt-0.5 text-sm font-medium">
              {formatAgentMoney(commission.baseAmount, commission.currency)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Rate
            </p>
            <p className="mt-0.5 text-sm font-medium">
              {formatCommissionTerms(
                commission.calcMethod,
                commission.calcValue,
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Commission
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-brand-700 dark:text-brand-400">
              <Banknote className="h-3.5 w-3.5" />
              {formatAgentMoney(
                commission.commissionAmount,
                commission.currency,
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Calendar className="h-3.5 w-3.5" />
          Accrued {new Date(commission.accruedAt).toLocaleDateString()}
        </div>

        {commission.status === 'accrued' || commission.status === 'approved' ? (
          <div className="mt-auto flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {commission.status === 'accrued' && onApprove ? (
              <Button size="sm" onClick={onApprove} disabled={approving}>
                Approve
              </Button>
            ) : null}
            {onVoid ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={onVoid}
                disabled={voiding}
              >
                Void
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
