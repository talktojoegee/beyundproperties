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
  SerialTd,
  SerialTh,
  formatDisplayDate,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  CircleDollarSign,
  Landmark,
  Link2,
  Receipt,
  Unlink,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { ENTITY_NAME_LINK_CLASS, propertyHref } from '../../lib/property-utils';
import { EstatePortfolioStrip } from './estate-portfolio-strip';
import {
  PropertyEstateAccountingTrendChart,
  PropertyEstateOccupancyChart,
  PropertyEstateRevenueTrendChart,
  PropertyEstateStatusDonutChart,
} from './property-estate-charts';

const sectionCard =
  'overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-white/10';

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

function formatPropertyStatus(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function PropertyEstateOverviewPanel({
  estate,
  onAssignProperties,
  onUnassignProperty,
  unassignPending = false,
}: {
  estate: PropertyEstateDetailDto;
  onAssignProperties?: () => void;
  onUnassignProperty?: (propertyId: string, propertyName: string) => void;
  unassignPending?: boolean;
}) {
  const { data: overview, isLoading } = usePropertyEstateOverview(estate.id);
  const { hasCrm } = useHasCrmAddon();
  const { hasAccounting } = useHasAccountingAddon();

  const portfolio = overview?.portfolio;
  const { crm, accounting } = overview ?? {};
  const showFinancials = Boolean(crm || accounting);

  return (
    <div className="space-y-5">
      <EstatePortfolioStrip portfolio={portfolio} isLoading={isLoading} />

      <Card className={sectionCard}>
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Location
            </p>
            <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
              {formatLocation(estate.city, estate.state, estate.country)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Status
            </p>
            <div className="mt-1">
              <Badge tone={estate.isActive ? 'green' : 'gray'}>
                {estate.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Assigned properties
            </p>
            <p className="mt-1 font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {estate.properties.length}
            </p>
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Description
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {estate.description?.trim() || '—'}
            </p>
          </div>
        </CardBody>
      </Card>

      {isLoading ? (
        <Card className={sectionCard}>
          <CardBody>
            <p className="text-sm text-slate-500">Loading charts…</p>
          </CardBody>
        </Card>
      ) : overview ? (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card className={sectionCard}>
              <CardHeader title="Unit occupancy" />
              <CardBody>
                <PropertyEstateOccupancyChart
                  occupied={portfolio!.occupiedUnits}
                  vacant={portfolio!.vacantUnits}
                  maintenance={portfolio!.maintenanceUnits}
                />
              </CardBody>
            </Card>

            <Card className={sectionCard}>
              <CardHeader title="Property status mix" />
              <CardBody>
                <PropertyEstateStatusDonutChart
                  title=""
                  items={portfolio!.propertyStatusBreakdown}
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

              <div className="grid gap-5 xl:grid-cols-2">
                {crm ? (
                  <Card className={sectionCard}>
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
                  <Card className={sectionCard}>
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
                  <Card
                    className={`${sectionCard} ${accounting ? 'xl:col-span-2' : ''}`}
                  >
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
                <Card className={sectionCard}>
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
                  <Table>
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-slate-800/40">
                        <Th>Date</Th>
                        <Th>Property</Th>
                        <Th>Invoice</Th>
                        <Th>Method</Th>
                        <Th>Amount</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {crm.recentPayments.map((payment) => (
                        <tr
                          key={payment.id}
                          className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                        >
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
                </Card>
              ) : null}

              {hasAccounting && Number(accounting?.postedRevenue ?? 0) === 0 ? (
                <Card className={sectionCard}>
                  <CardBody>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Accounting is enabled, but no posted ledger revenue is
                      linked to this estate yet. Post CRM invoices or payments
                      for properties in this community to see accounting charts
                      here.
                    </p>
                  </CardBody>
                </Card>
              ) : null}
            </>
          ) : (
            <Card className={sectionCard}>
              <CardBody className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Revenue insights
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Link CRM invoices or posted accounting revenue to properties
                  in this estate to see collections and ledger income here.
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
        </>
      ) : null}

      <Card className={sectionCard}>
        <CardHeader
          title="Assigned properties"
          action={
            onAssignProperties ? (
              <Button size="sm" onClick={onAssignProperties}>
                <Link2 className="h-4 w-4" />
                Assign properties
              </Button>
            ) : null
          }
        />
        <Table>
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/40">
              <SerialTh />
              <Th>Property</Th>
              <Th>Code</Th>
              <Th>Location</Th>
              <Th>Status</Th>
              {onUnassignProperty ? <Th className="w-16" /> : null}
            </tr>
          </thead>
          <tbody>
            {estate.properties.length === 0 ? (
              <EmptyRow
                colSpan={onUnassignProperty ? 6 : 5}
                message="No properties assigned yet. Assign properties to group them in this estate."
              />
            ) : (
              estate.properties.map((property, index) => (
                <tr
                  key={property.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                >
                  <SerialTd index={index} page={1} pageSize={100} />
                  <Td>
                    <Link
                      href={propertyHref(property)}
                      className={ENTITY_NAME_LINK_CLASS}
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
                    <Badge tone="gray" className="capitalize">
                      {formatPropertyStatus(property.status)}
                    </Badge>
                  </Td>
                  {onUnassignProperty ? (
                    <Td>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        disabled={unassignPending}
                        aria-label={`Unassign ${property.name}`}
                        onClick={() =>
                          onUnassignProperty(property.id, property.name)
                        }
                      >
                        <Unlink className="h-4 w-4 text-rose-500" />
                      </Button>
                    </Td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
