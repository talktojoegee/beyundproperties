'use client';

import {
  useAccountingOverview,
  useAccountingPendingPostingsSummary,
  useAgentsOverview,
  useCrmInvoiceStats,
  useCrmStats,
  useHasAccountingAddon,
  useHasAgentsAddon,
  useHasCrmAddon,
  useHasHrAddon,
  useHasLeaveAddon,
  useHasPayrollAddon,
  useHasProjectsAddon,
  useHasPropertiesAddon,
  useHrOverview,
  useLeaveOverview,
  usePayrollOverview,
  usePropertyListingStats,
  usePropertyOwnershipOverview,
  usePropertyStatusStats,
  useProjectsOverview,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { useAuth } from '@saas/web-auth';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
  CurrencyDisplay,
  EmptyRow,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderKanban,
  Landmark,
  Plus,
  Target,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getLeadSourceLabel, getStageBadgeTone } from '../../lib/crm-utils';

function greetingForHour(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function dash(value: number | string | undefined, loading: boolean) {
  if (loading) return '—';
  return value ?? 0;
}

function FeatureCard({
  title,
  description,
  href,
  icon: Icon,
  stats,
}: {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  stats: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <Card className="h-full">
      <CardBody className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {stat.label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <Link
          href={href}
          className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          Open {title}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardBody>
    </Card>
  );
}

export function WorkspaceDashboard() {
  const { user, tenant } = useAuth();
  const { hasProperties } = useHasPropertiesAddon();
  const { hasHr } = useHasHrAddon();
  const { hasCrm } = useHasCrmAddon();
  const { hasAccounting } = useHasAccountingAddon();
  const { hasProjects } = useHasProjectsAddon();
  const { hasPayroll } = useHasPayrollAddon();
  const { hasLeave } = useHasLeaveAddon();
  const { hasAgents } = useHasAgentsAddon();

  const propertiesQuery = usePropertyStatusStats(hasProperties);
  const listingsQuery = usePropertyListingStats(hasProperties);
  const ownershipQuery = usePropertyOwnershipOverview();
  const crmQuery = useCrmStats(hasCrm);
  const invoicesQuery = useCrmInvoiceStats(undefined, hasCrm);
  const hrQuery = useHrOverview(hasHr);
  const leaveQuery = useLeaveOverview(hasLeave);
  const accountingQuery = useAccountingOverview(hasAccounting);
  const pendingPostingsQuery =
    useAccountingPendingPostingsSummary(hasAccounting);
  const projectsQuery = useProjectsOverview(undefined, hasProjects);
  const payrollQuery = usePayrollOverview(hasPayroll);
  const agentsQuery = useAgentsOverview(hasAgents);

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName ?? ''}`.trim()
    : 'there';
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const greeting = `${greetingForHour(new Date().getHours())}, ${displayName}`;

  const propertiesLoading =
    propertiesQuery.isLoading || listingsQuery.isLoading;
  const crmLoading = crmQuery.isLoading || invoicesQuery.isLoading;
  const peopleLoading = hrQuery.isLoading || leaveQuery.isLoading;
  const financeLoading =
    accountingQuery.isLoading || pendingPostingsQuery.isLoading;

  const publishedListings = listingsQuery.data?.published ?? 0;
  const openLeads = crmQuery.data?.openLeads ?? 0;
  const overdueInvoices = invoicesQuery.data?.overdueCount ?? 0;
  const onLeaveToday = leaveQuery.data?.onLeaveToday ?? 0;

  const attention = [
    hasLeave && (leaveQuery.data?.pendingCount ?? 0) > 0
      ? {
          href: '/dashboard/leave/approvals',
          label: 'Leave waiting for approval',
          value: leaveQuery.data?.pendingCount ?? 0,
        }
      : null,
    hasCrm && overdueInvoices > 0
      ? {
          href: '/dashboard/crm/invoices',
          label: 'Overdue invoices',
          value: overdueInvoices,
        }
      : null,
    hasProjects && (projectsQuery.data?.overdueTasks ?? 0) > 0
      ? {
          href: '/dashboard/projects/board',
          label: 'Overdue project tasks',
          value: projectsQuery.data?.overdueTasks ?? 0,
        }
      : null,
    hasAccounting && (accountingQuery.data?.unmatchedBankTransactions ?? 0) > 0
      ? {
          href: '/dashboard/accounting/reconciliation',
          label: 'Unmatched bank transactions',
          value: accountingQuery.data?.unmatchedBankTransactions ?? 0,
        }
      : null,
    hasAccounting && (pendingPostingsQuery.data?.totalCount ?? 0) > 0
      ? {
          href: '/dashboard/accounting/postings',
          label: 'Pending ledger postings',
          value: pendingPostingsQuery.data?.totalCount ?? 0,
        }
      : null,
    hasPayroll && (payrollQuery.data?.pendingRuns ?? 0) > 0
      ? {
          href: '/dashboard/payroll/runs',
          label: 'Payroll runs to process',
          value: payrollQuery.data?.pendingRuns ?? 0,
        }
      : null,
    hasProperties && (listingsQuery.data?.expiringSoon ?? 0) > 0
      ? {
          href: '/dashboard/properties/listing',
          label: 'Listings expiring soon',
          value: listingsQuery.data?.expiringSoon ?? 0,
        }
      : null,
    hasProperties && (ownershipQuery.data?.pendingRequests ?? 0) > 0
      ? {
          href: '/dashboard/properties/ownership',
          label: 'Ownership requests pending',
          value: ownershipQuery.data?.pendingRequests ?? 0,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const recentLeads = crmQuery.data?.recentLeads?.slice(0, 6) ?? [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`${tenant?.name ?? 'Workspace'} · ${todayLabel}`}
        action={
          <div className="flex flex-wrap gap-2">
            {hasProperties ? (
              <Link href="/dashboard/properties/new">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Add property
                </Button>
              </Link>
            ) : null}
            {hasCrm ? (
              <Link href="/dashboard/crm/leads/new">
                <Button variant="outline" size="sm">
                  <UserPlus className="h-4 w-4" />
                  Add lead
                </Button>
              </Link>
            ) : null}
            {hasCrm ? (
              <Link href="/dashboard/crm/invoices/new">
                <Button variant="outline" size="sm">
                  <FileText className="h-4 w-4" />
                  New invoice
                </Button>
              </Link>
            ) : null}
          </div>
        }
      />

      <div
        className="mb-6 flex flex-wrap items-end justify-between gap-3"
        data-tour="dashboard-hero"
      >
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {greeting}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live snapshot across your modules. Open a card to work that area.
          </p>
        </div>
        <Link
          href="/dashboard/reports"
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          View reports
        </Link>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {hasProperties ? (
          <Link href="/dashboard/properties" className="block h-full">
            <ColorStatCard
              label="Properties"
              value={dash(propertiesQuery.data?.total, propertiesLoading)}
              hint={`${publishedListings} published listings`}
              color="blue"
              icon={<Building2 className="h-5 w-5" />}
            />
          </Link>
        ) : null}
        {hasCrm ? (
          <Link href="/dashboard/crm" className="block h-full">
            <ColorStatCard
              label="Pipeline value"
              value={
                crmLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay amount={crmQuery.data?.pipelineValue ?? 0} />
                )
              }
              hint={`${openLeads} open leads`}
              color="brand"
              icon={<Target className="h-5 w-5" />}
            />
          </Link>
        ) : null}
        {hasCrm ? (
          <Link href="/dashboard/crm/invoices" className="block h-full">
            <ColorStatCard
              label="Outstanding invoices"
              value={
                crmLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={invoicesQuery.data?.outstandingAmount ?? 0}
                  />
                )
              }
              hint={`${overdueInvoices} overdue`}
              color="amber"
              icon={<Wallet className="h-5 w-5" />}
            />
          </Link>
        ) : null}
        {hasHr ? (
          <Link href="/dashboard/hr" className="block h-full">
            <ColorStatCard
              label="Active employees"
              value={dash(hrQuery.data?.activeEmployees, peopleLoading)}
              hint={
                hasLeave
                  ? `${onLeaveToday} on leave today`
                  : `${hrQuery.data?.totalDepartments ?? 0} departments`
              }
              color="emerald"
              icon={<Users className="h-5 w-5" />}
            />
          </Link>
        ) : null}
      </div>

      <div className="mb-6">
        <Card>
          <CardHeader
            title="Needs attention"
            description="Items that are waiting on someone in the workspace"
            action={
              attention.length ? (
                <Badge tone="amber">{attention.length}</Badge>
              ) : null
            }
          />
          <CardBody className="p-0">
            {attention.length === 0 ? (
              <div className="flex items-start gap-3 px-5 py-6">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Nothing waiting
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    No overdue invoices, pending approvals, or unmatched
                    postings right now.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {attention.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/5"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {item.value}
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Modules
      </h2>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {hasProperties ? (
          <FeatureCard
            title="Properties"
            description="Portfolio, listings, and ownership"
            href="/dashboard/properties"
            icon={Building2}
            stats={[
              {
                label: 'Portfolio',
                value: dash(propertiesQuery.data?.total, propertiesLoading),
              },
              {
                label: 'Listings',
                value: dash(listingsQuery.data?.total, listingsQuery.isLoading),
              },
              {
                label: 'Owners',
                value: dash(
                  ownershipQuery.data?.ownerCount,
                  ownershipQuery.isLoading,
                ),
              },
              {
                label: 'Co-owned',
                value: dash(
                  ownershipQuery.data?.coOwnedProperties,
                  ownershipQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasCrm ? (
          <FeatureCard
            title="CRM"
            description="Pipeline, contacts, and billing"
            href="/dashboard/crm"
            icon={Target}
            stats={[
              {
                label: 'Open leads',
                value: dash(crmQuery.data?.openLeads, crmQuery.isLoading),
              },
              {
                label: 'Contacts',
                value: dash(crmQuery.data?.totalContacts, crmQuery.isLoading),
              },
              {
                label: 'Win rate',
                value: crmQuery.isLoading
                  ? '—'
                  : `${crmQuery.data?.winRate ?? 0}%`,
              },
              {
                label: 'Invoices',
                value: dash(
                  invoicesQuery.data?.totalInvoices,
                  invoicesQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasHr ? (
          <FeatureCard
            title="HR"
            description="People, departments, and attendance"
            href="/dashboard/hr"
            icon={Users}
            stats={[
              {
                label: 'Employees',
                value: dash(hrQuery.data?.totalEmployees, hrQuery.isLoading),
              },
              {
                label: 'Active',
                value: dash(hrQuery.data?.activeEmployees, hrQuery.isLoading),
              },
              {
                label: 'Departments',
                value: dash(hrQuery.data?.totalDepartments, hrQuery.isLoading),
              },
              {
                label: 'On leave',
                value: dash(
                  leaveQuery.data?.onLeaveToday,
                  leaveQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasAccounting ? (
          <FeatureCard
            title="Accounting"
            description="Ledger, postings, and cash position"
            href="/dashboard/accounting"
            icon={Landmark}
            stats={[
              {
                label: 'Assets',
                value: financeLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={accountingQuery.data?.totalAssets ?? 0}
                  />
                ),
              },
              {
                label: 'Net income',
                value: financeLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={accountingQuery.data?.netIncome ?? 0}
                  />
                ),
              },
              {
                label: 'Posted',
                value: dash(
                  accountingQuery.data?.postedEntries,
                  accountingQuery.isLoading,
                ),
              },
              {
                label: 'Pending',
                value: dash(
                  pendingPostingsQuery.data?.totalCount,
                  pendingPostingsQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasProjects ? (
          <FeatureCard
            title="Projects"
            description="Delivery, tasks, and milestones"
            href="/dashboard/projects"
            icon={FolderKanban}
            stats={[
              {
                label: 'Projects',
                value: dash(
                  projectsQuery.data?.totalProjects,
                  projectsQuery.isLoading,
                ),
              },
              {
                label: 'Open tasks',
                value: dash(
                  projectsQuery.data?.openTasks,
                  projectsQuery.isLoading,
                ),
              },
              {
                label: 'Overdue',
                value: dash(
                  (projectsQuery.data?.overdueTasks ?? 0) +
                    (projectsQuery.data?.overdueProjects ?? 0),
                  projectsQuery.isLoading,
                ),
              },
              {
                label: 'My tasks',
                value: dash(
                  projectsQuery.data?.myOpenTasks,
                  projectsQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasPayroll ? (
          <FeatureCard
            title="Payroll"
            description="Runs, payslips, and PAYE"
            href="/dashboard/payroll"
            icon={Banknote}
            stats={[
              {
                label: 'Eligible',
                value: dash(
                  payrollQuery.data?.activeEmployees,
                  payrollQuery.isLoading,
                ),
              },
              {
                label: 'Pending runs',
                value: dash(
                  payrollQuery.data?.pendingRuns,
                  payrollQuery.isLoading,
                ),
              },
              {
                label: 'Paid this month',
                value: dash(
                  payrollQuery.data?.paidThisMonth.count,
                  payrollQuery.isLoading,
                ),
              },
              {
                label: 'Net paid',
                value: payrollQuery.isLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={payrollQuery.data?.paidThisMonth.net ?? 0}
                  />
                ),
              },
            ]}
          />
        ) : null}
        {hasLeave ? (
          <FeatureCard
            title="Leave"
            description="Requests, approvals, and who is out"
            href="/dashboard/leave"
            icon={CalendarDays}
            stats={[
              {
                label: 'Pending',
                value: dash(
                  leaveQuery.data?.pendingCount,
                  leaveQuery.isLoading,
                ),
              },
              {
                label: 'Approved',
                value: dash(
                  leaveQuery.data?.approvedCount,
                  leaveQuery.isLoading,
                ),
              },
              {
                label: 'On leave today',
                value: dash(
                  leaveQuery.data?.onLeaveToday,
                  leaveQuery.isLoading,
                ),
              },
              {
                label: 'Applications',
                value: dash(
                  leaveQuery.data?.totalApplications,
                  leaveQuery.isLoading,
                ),
              },
            ]}
          />
        ) : null}
        {hasAgents ? (
          <FeatureCard
            title="Agents"
            description="Assignments and commissions"
            href="/dashboard/agents"
            icon={Briefcase}
            stats={[
              {
                label: 'Active agents',
                value: dash(
                  agentsQuery.data?.activeAgents,
                  agentsQuery.isLoading,
                ),
              },
              {
                label: 'Assignments',
                value: dash(
                  agentsQuery.data?.activeAssignments,
                  agentsQuery.isLoading,
                ),
              },
              {
                label: 'Accrued',
                value: agentsQuery.isLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={agentsQuery.data?.accruedCommissions.total ?? 0}
                  />
                ),
              },
              {
                label: 'Paid this month',
                value: agentsQuery.isLoading ? (
                  '—'
                ) : (
                  <CurrencyDisplay
                    amount={agentsQuery.data?.paidThisMonth.total ?? 0}
                  />
                ),
              },
            ]}
          />
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent leads"
            description="Latest pipeline activity"
            action={
              hasCrm ? (
                <Link href="/dashboard/crm/leads">
                  <Button variant="outline" size="sm">
                    View all
                  </Button>
                </Link>
              ) : null
            }
          />
          <CardBody className="overflow-x-auto p-0">
            {!hasCrm ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                CRM is not active in this workspace.
              </p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Lead</Th>
                    <Th>Stage</Th>
                    <Th>Source</Th>
                    <Th className="text-right">Value</Th>
                  </tr>
                </thead>
                <tbody>
                  {crmQuery.isLoading ? (
                    <EmptyRow colSpan={4} message="Loading leads…" />
                  ) : recentLeads.length === 0 ? (
                    <EmptyRow colSpan={4} message="No leads yet" />
                  ) : (
                    recentLeads.map((lead) => (
                      <tr key={lead.id}>
                        <Td>
                          <Link
                            href={`/dashboard/crm/leads/${lead.id}`}
                            className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100"
                          >
                            {lead.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {lead.contactName ?? lead.company ?? '—'} ·{' '}
                            {formatDisplayDate(lead.createdAt)}
                          </p>
                        </Td>
                        <Td>
                          <Badge
                            tone={getStageBadgeTone(lead.pipelineStageColor)}
                          >
                            {lead.pipelineStageLabel}
                          </Badge>
                        </Td>
                        <Td>{getLeadSourceLabel(lead.source)}</Td>
                        <Td className="text-right">
                          {lead.value ? (
                            <CurrencyDisplay amount={lead.value} />
                          ) : (
                            '—'
                          )}
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Quick actions"
            description="Common work from here"
          />
          <CardBody className="space-y-2">
            {hasProperties ? (
              <Link href="/dashboard/properties/new" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Building2 className="h-4 w-4" />
                  Add property
                </Button>
              </Link>
            ) : null}
            {hasCrm ? (
              <Link href="/dashboard/crm/leads/new" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <UserPlus className="h-4 w-4" />
                  Add lead
                </Button>
              </Link>
            ) : null}
            {hasCrm ? (
              <Link href="/dashboard/crm/invoices/new" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="h-4 w-4" />
                  Create invoice
                </Button>
              </Link>
            ) : null}
            {hasAccounting ? (
              <Link href="/dashboard/accounting/journal/new" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <BookOpen className="h-4 w-4" />
                  New journal entry
                </Button>
              </Link>
            ) : null}
            {hasProjects ? (
              <Link href="/dashboard/projects/new" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <ClipboardList className="h-4 w-4" />
                  New project
                </Button>
              </Link>
            ) : null}
            {hasHr ? (
              <Link href="/dashboard/hr/employees" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Users className="h-4 w-4" />
                  Manage employees
                </Button>
              </Link>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
