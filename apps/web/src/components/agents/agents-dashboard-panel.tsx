'use client';

import { AGENTS_NAV_OPERATIONS } from '@saas/constants';
import { useAgentsOverview } from '@saas/hooks';
import { Card, CardBody, ColorStatCard } from '@saas/ui';
import { Banknote, ClipboardList, UserCheck, Wallet } from 'lucide-react';
import Link from 'next/link';
import { formatAgentMoney, AgentStatusBadge } from './agents-shared';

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
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Agent</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Accrued</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentCommissions.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="py-2 pr-4 font-medium">{row.reference}</td>
                      <td className="py-2 pr-4">{row.agentName}</td>
                      <td className="py-2 pr-4">
                        {formatAgentMoney(row.commissionAmount)}
                      </td>
                      <td className="py-2 pr-4">
                        <AgentStatusBadge status={row.status} />
                      </td>
                      <td className="py-2 text-slate-500">
                        {new Date(row.accruedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
