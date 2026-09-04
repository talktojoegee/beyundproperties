'use client';

import type { PropertyAgentPayoutDto } from '@saas/types';
import { Button, Card, CardBody } from '@saas/ui';
import { Calendar, Hash, UserRound, Wallet } from 'lucide-react';
import { AgentStatusBadge, formatAgentMoney } from './agents-shared';

export function AgentPayoutCard({
  payout,
  onMarkPaid,
  markingPaid,
}: {
  payout: PropertyAgentPayoutDto;
  onMarkPaid?: () => void;
  markingPaid?: boolean;
}) {
  return (
    <Card className="h-full transition hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800">
      <CardBody className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-brand-600">
              <Hash className="h-3.5 w-3.5" />
              {payout.reference}
            </p>
            <h3 className="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
              <UserRound className="h-4 w-4 text-slate-400" />
              <span className="truncate">{payout.agentName}</span>
            </h3>
          </div>
          <AgentStatusBadge status={payout.status} />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Commissions
            </p>
            <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              {payout.commissionCount ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Total payout
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">
              <Wallet className="h-4 w-4" />
              {formatAgentMoney(payout.totalAmount, payout.currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Calendar className="h-3.5 w-3.5" />
          {payout.paidAt
            ? `Paid ${new Date(payout.paidAt).toLocaleDateString()}`
            : `Created ${new Date(payout.createdAt).toLocaleDateString()}`}
        </div>

        {payout.status === 'draft' && onMarkPaid ? (
          <div className="mt-auto flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button size="sm" onClick={onMarkPaid} disabled={markingPaid}>
              Mark paid
            </Button>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
