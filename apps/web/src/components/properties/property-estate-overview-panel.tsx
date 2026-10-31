'use client';

import {
  useHasAccountingAddon,
  useHasCrmAddon,
  usePropertyEstateOverview,
} from '@saas/hooks';
import type { PropertyEstateDetailDto } from '@saas/types';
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
import {
  Building2,
  CircleDollarSign,
  Home,
  Landmark,
  Receipt,
  TrendingUp,
  Unlink,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { propertyHref } from '../../lib/property-utils';
import {
  PropertyEstateAccountingTrendChart,
  PropertyEstateOccupancyChart,
  PropertyEstateRevenueTrendChart,
  PropertyEstateStatusDonutChart,
} from './property-estate-charts';

function formatMoney(amount: string | number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

function formatLocation(
  city: string | null,
  state: string | null,
  country: string,
): string {
  const parts = [city, state, country].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

export function PropertyEstateOverviewPanel({
  estate,
  onUnassignProperty,
  unassignPending = false,
}: {
  estate: PropertyEstateDetailDto;
  onUnassignProperty?: (propertyId: string, propertyName: string) => void;
  unassignPending?: boolean;
}) {
  const { data: overview, isLoading } = usePropertyEstateOverview(estate.id);
  const { hasCrm } = useHasCrmAddon();
  const { hasAccounting } = useHasAccountingAddon();

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading estate overview…</p>;
  }

  if (!overview) {
    return null;
  }

  const { portfolio, crm, accounting } = overview;
  const showFinancials = Boolean(crm || accounting);

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={estate.isActive ? 'green' : 'gray'}>
              {estate.isActive ? 'Active' : 'Inactive'}
            </Badge>
            <span className="text-sm text-slate-500">
              {formatLocation(estate.city, estate.state, estate.country)}
            </span>
          </div>
          {estate.description ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {estate.description}
            </p>
          ) : null}
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Properties"
          value={String(portfolio.propertyCount)}
          hint={`${portfolio.activePropertyCount} active`}
          icon={<Building2 className="h-5 w-5" />}
          color="brand"
        />
        <ColorStatCard
          label="Units"
          value={String(portfolio.unitCount)}
          hint={`${portfolio.occupancyRate}% occupied`}
          icon={<Home className="h-5 w-5" />}
          color="blue"
        />
        <ColorStatCard
          label="Monthly lease revenue"
          value={formatMoney(portfolio.monthlyLeaseRevenue)}
          hint={`${portfolio.activeLeases} active leases`}
          icon={<TrendingUp className="h-5 w-5" />}
          color="emerald"
        />
        <ColorStatCard
          label="Portfolio rental value"
          value={formatMoney(portfolio.totalRentalValue)}
          hint={`Listing ${formatMoney(portfolio.totalListingValue)}`}
          icon={<CircleDollarSign className="h-5 w-5" />}
          color="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Unit occupancy" />
          <CardBody>
            <PropertyEstateOccupancyChart
              occupied={portfolio.occupiedUnits}
              vacant={portfolio.vacantUnits}
              maintenance={portfolio.maintenanceUnits}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Property status mix" />
          <CardBody>
            <PropertyEstateStatusDonutChart
              title=""
              items={portfolio.propertyStatusBreakdown}
              emptyMessage="No property status data yet"
            />
          </CardBody>
        </Card>
      </div>

      {showFinancials ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {crm ? (
              <>
                <ColorStatCard
                  label="CRM leads"
                  value={String(crm.leadCount)}
                  hint={`${crm.invoiceCount} invoices`}
                  icon={<Users className="h-5 w-5" />}
                  color="violet"
                />
                <ColorStatCard
                  label="Total invoiced"
                  value={formatMoney(crm.totalInvoiced)}
                  hint={`Outstanding ${formatMoney(crm.totalOutstanding)}`}
                  icon={<Receipt className="h-5 w-5" />}
                  color="blue"
                />
                <ColorStatCard
                  label="Collected (CRM)"
                  value={formatMoney(crm.totalPaid)}
                  hint={`${crm.paymentCount} payments`}
                  icon={<CircleDollarSign className="h-5 w-5" />}
                  color="emerald"
                />
              </>
            ) : null}
            {accounting ? (
              <ColorStatCard
                label="Posted revenue"
                value={formatMoney(accounting.postedRevenue)}
                hint={`Pending ${formatMoney(accounting.pendingRevenue)}`}
                icon={<Landmark className="h-5 w-5" />}
                color="brand"
              />
            ) : null}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            {crm ? (
              <Card>
                <CardHeader
                  title="CRM revenue trend"
                  description="Invoiced vs collected over the last 6 months"
                />
                <CardBody>
                  <PropertyEstateRevenueTrendChart
                    items={crm.monthlyTrend}
                    showInvoiced
                  />
                </CardBody>
              </Card>
            ) : null}

            {accounting ? (
              <Card>
                <CardHeader
                  title="Accounting posted revenue"
                  description="Ledger revenue linked to estate properties"
                />
                <CardBody>
                  <PropertyEstateAccountingTrendChart
                    items={accounting.monthlyRevenueTrend}
                  />
                </CardBody>
              </Card>
            ) : null}

            {crm ? (
              <Card className={accounting ? 'xl:col-span-2' : ''}>
                <CardHeader
                  title="Invoice status"
                  description="Breakdown of CRM invoices tied to estate properties"
                />
                <CardBody>
                  <PropertyEstateStatusDonutChart
                    title=""
                    items={crm.invoiceStatusBreakdown}
                    emptyMessage="No CRM invoices linked to this estate yet"
                  />
                </CardBody>
              </Card>
            ) : null}
          </div>

          {crm && crm.recentPayments.length > 0 ? (
            <Card>
              <CardHeader
                title="Recent collections"
                description="Latest CRM payments linked to properties in this estate"
                action={
                  hasCrm ? (
                    <Link
                      href="/dashboard/crm/payments"
                      className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View all payments
                    </Link>
                  ) : null
                }
              />
              <CardBody className="p-0">
                <Table>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Property</Th>
                      <Th>Invoice</Th>
                      <Th>Method</Th>
                      <Th>Amount</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {crm.recentPayments.map((payment) => (
                      <tr key={payment.id}>
                        <Td>
                          {payment.paidAt
                            ? formatDisplayDate(payment.paidAt.slice(0, 10))
                            : '—'}
                        </Td>
                        <Td>{payment.propertyName ?? '—'}</Td>
                        <Td>{payment.invoiceNumber ?? '—'}</Td>
                        <Td className="capitalize">
                          {payment.method.replace(/_/g, ' ')}
                        </Td>
                        <Td>
                          <CurrencyDisplay
                            amount={payment.amount}
                            currency="NGN"
                          />
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </CardBody>
            </Card>
          ) : null}

          {hasAccounting && Number(accounting?.postedRevenue ?? 0) === 0 ? (
            <Card>
              <CardBody>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Accounting is enabled, but no posted ledger revenue is linked
                  to this estate yet. Post CRM invoices or payments for
                  properties in this community to see accounting charts here.
                </p>
              </CardBody>
            </Card>
          ) : null}
        </>
      ) : (
        <Card>
          <CardBody className="space-y-2">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Revenue insights
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Link CRM invoices or posted accounting revenue to properties in
              this estate to see collections and ledger income here.
            </p>
            <Link
              href="/dashboard/crm/invoices"
              className="inline-flex text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Open invoices
            </Link>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Assigned properties"
          description={`${estate.properties.length} properties in this estate`}
        />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Property</Th>
                <Th>Code</Th>
                <Th>Location</Th>
                <Th>Status</Th>
                {onUnassignProperty ? <Th /> : null}
              </tr>
            </thead>
            <tbody>
              {estate.properties.length === 0 ? (
                <EmptyRow
                  colSpan={onUnassignProperty ? 5 : 4}
                  message="No properties assigned to this estate yet"
                />
              ) : (
                estate.properties.map((property) => (
                  <tr key={property.id}>
                    <Td>
                      <Link
                        href={propertyHref(property)}
                        className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                      >
                        {property.name}
                      </Link>
                    </Td>
                    <Td>{property.propertyCode ?? '—'}</Td>
                    <Td>
                      {[property.city, property.state]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </Td>
                    <Td>
                      <Badge tone="gray">{property.status}</Badge>
                    </Td>
                    {onUnassignProperty ? (
                      <Td>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={unassignPending}
                          aria-label={`Unassign ${property.name}`}
                          onClick={() =>
                            onUnassignProperty(property.id, property.name)
                          }
                        >
                          <Unlink className="h-4 w-4 text-red-500" />
                        </Button>
                      </Td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
