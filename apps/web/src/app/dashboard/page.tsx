'use client';

import { useAuth } from '@saas/web-auth';
import { useHasHrAddon, useHasPropertiesAddon } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
} from '@saas/ui';
import { Building2, Plus, Store, Users } from 'lucide-react';
import Link from 'next/link';
import { HrClockInCard } from '../../components/hr/hr-clock-in-card';

export default function DashboardPage() {
  const { user, tenant } = useAuth();
  const { hasHr, isLoading: hrLoading } = useHasHrAddon();
  const { hasProperties } = useHasPropertiesAddon();
  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName ?? ''}`.trim()
    : 'there';

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`${tenant?.name ?? 'Your workspace'} — portfolio overview`}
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
            <Link href="/dashboard/marketplace">
              <Button variant="outline" size="sm">
                <Store className="h-4 w-4" />
                Marketplace
              </Button>
            </Link>
          </div>
        }
      />

      <div
        className="mb-6 rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white shadow-lg"
        data-tour="dashboard-hero"
      >
        <p className="text-sm font-medium text-white/80">Welcome back</p>
        <h2 className="mt-1 text-2xl font-bold">{displayName}</h2>
        <p className="mt-1 text-sm text-white/80">
          Manage properties, addons, and your team from one place.
        </p>
      </div>

      {hasHr && !hrLoading ? (
        <div className="mb-6">
          <HrClockInCard />
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Properties"
          value="Portfolio"
          hint="Buildings & units"
          color="blue"
          icon={<Building2 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Marketplace"
          value="Addons"
          hint="Extend your workspace"
          color="violet"
          icon={<Store className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Team"
          value="Members"
          hint="Coming soon"
          color="amber"
          icon={<Users className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Workspace"
          value={tenant?.name ?? 'Active'}
          hint={user?.email}
          color="emerald"
          icon={<Building2 className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Quick actions"
            description="Common tasks to get started"
          />
          <CardBody className="flex flex-wrap gap-2">
            {hasProperties ? (
              <Link href="/dashboard/properties/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add property
                </Button>
              </Link>
            ) : null}
            <Link href="/dashboard/marketplace">
              <Button variant="outline">
                <Store className="h-4 w-4" />
                Browse marketplace
              </Button>
            </Link>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Signed in as" />
          <CardBody>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {user?.email}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {tenant?.name ?? 'Workspace'}
            </p>
            <Badge tone="gray" className="mt-3">
              Member
            </Badge>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
