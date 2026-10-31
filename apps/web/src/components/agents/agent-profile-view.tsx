'use client';

import { usePropertyAgentProfile } from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  ArrowLeft,
  Banknote,
  Building2,
  Pencil,
  Receipt,
  User,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AgentStatusBadge, formatAgentMoney } from './agents-shared';
import { propertyHref } from '../../lib/property-utils';

function ProfileField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-slate-100 py-4 last:border-0 dark:border-slate-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
        {children}
      </dd>
    </div>
  );
}

export function AgentProfileView({ agentId }: { agentId: string }) {
  const { data: profile, isLoading } = usePropertyAgentProfile(agentId);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-10 w-72 rounded bg-slate-100 dark:bg-slate-800" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardBody className="py-12 text-center">
          <p className="text-slate-600">Agent not found.</p>
          <Link href="/dashboard/agents/field" className="mt-4 inline-block">
            <Button variant="secondary">Back to Agents</Button>
          </Link>
        </CardBody>
      </Card>
    );
  }

  const { agent, stats, employee, properties } = profile;
  const rateLabel =
    stats.commissionRate != null
      ? `${stats.commissionRate.toFixed(2)}%`
      : agent.commissionCalcMethod === 'rate'
        ? `${Number(agent.commissionValue).toFixed(2)}%`
        : formatAgentMoney(agent.commissionValue);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Agent Details: {agent.fullName}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/dashboard/agents/field/${agentId}/edit`}>
            <Button variant="secondary">
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
          </Link>
          <Link href="/dashboard/agents/field">
            <Button>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Agents
            </Button>
          </Link>
          <p className="text-sm text-slate-500">
            Agents <span className="mx-1">»</span> {agent.fullName}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ColorStatCard
          label="Total Commission Earned"
          value={formatAgentMoney(stats.totalCommissionEarned)}
          hint="Estimated total earnings"
          color="emerald"
          icon={<Wallet className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Pending Commission"
          value={formatAgentMoney(stats.pendingCommission)}
          hint="Awaiting settlement"
          color="amber"
          icon={<Banknote className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Paid Commission"
          value={formatAgentMoney(stats.paidCommission)}
          hint="Total paid out"
          color="blue"
          icon={<Receipt className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody>
            <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              Agent Information
            </h2>
            <dl>
              <ProfileField label="Name">{agent.fullName}</ProfileField>
              <ProfileField label="Email">
                {agent.email ? (
                  <a
                    href={`mailto:${agent.email}`}
                    className="text-brand-600 hover:underline"
                  >
                    {agent.email}
                  </a>
                ) : (
                  '—'
                )}
              </ProfileField>
              <ProfileField label="Phone">
                {agent.phone ? (
                  <a
                    href={`tel:${agent.phone}`}
                    className="text-brand-600 hover:underline"
                  >
                    {agent.phone}
                  </a>
                ) : (
                  '—'
                )}
              </ProfileField>
              <ProfileField label="Commission Rate">{rateLabel}</ProfileField>
              <ProfileField label="License Number">
                {agent.licenseNumber ?? '—'}
              </ProfileField>
              <ProfileField label="Specialization">
                {agent.specialization ?? '—'}
              </ProfileField>
              <ProfileField label="Status">
                <AgentStatusBadge status={agent.status} />
              </ProfileField>
            </dl>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardBody>
              <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Commission Summary
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Total Transactions</p>
                  <p className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {stats.totalTransactions}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Completed Transactions</p>
                  <p className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {stats.completedTransactions}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Commission Pending</p>
                  <p className="text-lg font-semibold text-amber-600">
                    {formatAgentMoney(stats.pendingCommission)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Commission Paid</p>
                  <p className="text-lg font-semibold text-emerald-600">
                    {formatAgentMoney(stats.paidCommission)}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-slate-500" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Staff/Employee Information
                </h2>
              </div>
              {employee ? (
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-slate-500">Employee Name</dt>
                    <dd className="font-medium">{employee.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Employee Email</dt>
                    <dd>
                      {employee.email ? (
                        <a
                          href={`mailto:${employee.email}`}
                          className="text-brand-600 hover:underline"
                        >
                          {employee.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Roles</dt>
                    <dd className="text-slate-500">
                      {employee.roles.length
                        ? employee.roles.join(', ')
                        : 'No roles assigned'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-slate-500">Independent agent</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardBody className="text-center">
            <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              {stats.totalTransactions}
            </p>
            <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
              Total Transactions
            </p>
            <p className="text-xs text-slate-500">All time</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              {stats.propertiesWithCommission}
            </p>
            <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
              Properties
            </p>
            <p className="text-xs text-slate-500">With commission</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              {formatAgentMoney(stats.totalValueCompleted)}
            </p>
            <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
              Total Value
            </p>
            <p className="text-xs text-slate-500">Completed</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center">
            <p className="text-3xl font-bold text-brand-700">
              {formatAgentMoney(stats.estimatedCommission)}
            </p>
            <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
              Estimated Commission
            </p>
            <p className="text-xs text-slate-500">At {rateLabel}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody>
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-slate-500" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Properties with Commission
            </h2>
          </div>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Property</Th>
                <Th>Location</Th>
                <Th>Transactions</Th>
                <Th>Base value</Th>
                <Th>Total commission</Th>
                <Th>Pending</Th>
                <Th>Paid</Th>
                <Th>Last earned</Th>
              </tr>
            </thead>
            <tbody>
              {!properties.length ? (
                <EmptyRow
                  colSpan={9}
                  message="No property commissions yet. Assign this agent to listings or accrue commission on payments and sales."
                />
              ) : (
                properties.map((row, index) => {
                  const label =
                    row.propertyName ??
                    row.listingTitle ??
                    'Unlinked commission';
                  const sublabel = row.propertyCode
                    ? row.propertyCode
                    : row.listingTitle && !row.propertyName
                      ? 'Listing'
                      : null;

                  return (
                    <tr key={row.propertyId ?? row.listingId ?? `row-${index}`}>
                      <SerialTd index={index} />
                      <Td>
                        {row.propertyId ? (
                          <Link
                            href={propertyHref({ id: row.propertyId })}
                            className="font-medium text-brand-600 hover:text-brand-700 hover:underline"
                          >
                            {label}
                          </Link>
                        ) : row.listingId ? (
                          <Link
                            href={`/dashboard/properties/listings/${row.listingId}`}
                            className="font-medium text-brand-600 hover:text-brand-700 hover:underline"
                          >
                            {label}
                          </Link>
                        ) : (
                          <span className="font-medium">{label}</span>
                        )}
                        {sublabel ? (
                          <div className="text-xs text-slate-500">
                            {sublabel}
                          </div>
                        ) : null}
                      </Td>
                      <Td>{row.city ?? '—'}</Td>
                      <Td>{row.transactionCount}</Td>
                      <Td>{formatAgentMoney(row.totalBaseAmount)}</Td>
                      <Td className="font-medium text-brand-700">
                        {formatAgentMoney(row.totalCommission)}
                      </Td>
                      <Td className="text-amber-600">
                        {formatAgentMoney(row.pendingCommission)}
                      </Td>
                      <Td className="text-emerald-600">
                        {formatAgentMoney(row.paidCommission)}
                      </Td>
                      <Td>
                        {row.lastAccruedAt
                          ? new Date(row.lastAccruedAt).toLocaleDateString(
                              'en-GB',
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              },
                            )
                          : '—'}
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
