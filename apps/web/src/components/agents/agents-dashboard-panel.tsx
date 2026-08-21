'use client';

import { AGENTS_NAV_OPERATIONS } from '@saas/constants';
import { useAgentsOverview } from '@saas/hooks';
import { Card, CardBody, ColorStatCard } from '@saas/ui';
import { Banknote, ClipboardList, UserCheck, Wallet } from 'lucide-react';
import Link from 'next/link';
import { formatAgentMoney } from './agents-shared';
import { AgentCommissionCard } from './agent-commission-card';

export function AgentsDashboardPanel() {
  const { data: overview, isLoading } = useAgentsOverview(true);

  const quickLinks = AGENTS_NAV_OPERATIONS.filter(
    (item) => item.id !== 'agents-overview',
  );

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Active agents"
          value={isLoading ? '—' : String(overview?.activeAgents ?? 0)}
          hint="Ready for assignments"
          color="blue"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Active assignments"
          value={isLoading ? '—' : String(overview?.activeAssignments ?? 0)}
          hint="Listings & properties"
          color="indigo"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Accrued commission"
          value={
            isLoading
              ? '—'
              : formatAgentMoney(overview?.accruedCommissions.total ?? '0')
          }
          hint={`${overview?.accruedCommissions.count ?? 0} pending approval`}
          color="amber"
          icon={<Banknote className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Paid this month"
          value={
            isLoading
              ? '—'
              : formatAgentMoney(overview?.paidThisMonth.total ?? '0')
          }
          hint={`${overview?.paidThisMonth.count ?? 0} commissions`}
          color="emerald"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((link) => (
          <Link key={link.id} href={`/dashboard${link.href}`}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <CardBody>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {link.label}
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Manage {link.label.toLowerCase()}
                </p>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
            Recent commissions
          </h3>
          {overview?.recentCommissions.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {overview.recentCommissions.map((row) => (
                <AgentCommissionCard key={row.id} commission={row} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Commissions appear here when payments are received or sales close.
            </p>
          )}
        </CardBody>
      </Card>
    </>
  );
}
