'use client';

import { CRM_INVOICE_STATUSES } from '@saas/constants';
import { useCrmInvoiceOverview } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  cn,
} from '@saas/ui';
import { CheckCircle2, FileText, Plus, Send, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  CrmInvoiceRevenueTrendChart,
  CrmInvoiceStatusBarChart,
  CrmInvoiceStatusDonutChart,
} from '../../../../components/crm/crm-invoice-charts';

const STATUS_TONES: Record<
  string,
  'gray' | 'blue' | 'green' | 'amber' | 'red'
> = {
  draft: 'gray',
  sent: 'blue',
  partly_paid: 'amber',
  paid: 'green',
  overdue: 'amber',
  cancelled: 'red',
  pending: 'amber',
  completed: 'green',
  failed: 'red',
  refunded: 'gray',
};

type DatePreset = '7d' | '30d' | '90d' | 'ytd' | 'all';

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getPresetRange(preset: DatePreset): {
  dateFrom?: string;
  dateTo?: string;
} {
  if (preset === 'all') {
    return {};
  }

  const today = new Date();
  const end = formatIsoDate(today);

  if (preset === 'ytd') {
    return {
      dateFrom: formatIsoDate(new Date(today.getFullYear(), 0, 1)),
      dateTo: end,
    };
  }

  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));

  return {
    dateFrom: formatIsoDate(start),
    dateTo: end,
  };
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
}: {
  label: string;
  value: string | number | React.ReactNode;
  hint?: string;
  icon: typeof FileText;
  tone?: 'brand' | 'blue' | 'emerald' | 'amber' | 'rose';
}) {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-600 ring-brand-500/20',
    blue: 'bg-sky-500/10 text-sky-600 ring-sky-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20',
  };

  return (
    <Card>
      <CardBody className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {value}
          </p>
          {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1',
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardBody>
    </Card>
  );
}

export default function CrmInvoicesOverviewPage() {
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [status, setStatus] = useState('');
  const [productTab, setProductTab] = useState<
    'physical' | 'service' | 'virtual'
  >('physical');

  const range = useMemo(() => getPresetRange(preset), [preset]);
  const { data: overview, isLoading } = useCrmInvoiceOverview({
    ...range,
    status: status || undefined,
  });

  const stats = overview?.stats;
  const topProducts = overview?.topProducts[productTab] ?? [];

  const presetOptions = useMemo(
    () => [
      { value: '7d', label: 'Last 7 days' },
      { value: '30d', label: 'Last 30 days' },
      { value: '90d', label: 'Last 90 days' },
      { value: 'ytd', label: 'Year to date' },
      { value: 'all', label: 'All time' },
    ],
    [],
  );

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...CRM_INVOICE_STATUSES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const productTabs = [
    { id: 'physical' as const, label: 'Physical' },
    { id: 'service' as const, label: 'Services' },
    { id: 'virtual' as const, label: 'Virtual' },
  ];

  return (
    <>
      <PageHeader
        title="Invoicing"
        description="Overview of invoices, collections, and performance"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/crm/invoices/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New invoice
              </Button>
            </Link>
            <Link href="/dashboard/crm/invoices/manage">
              <Button variant="outline">Manage invoices</Button>
            </Link>
          </div>
        }
      />

      <Card className="mb-6">
        <CardBody className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <SearchableSelect
            value={preset}
            onChange={(value) => setPreset(value as DatePreset)}
            options={presetOptions}
            placeholder="Date range"
          />
          <SearchableSelect
            value={status}
            onChange={setStatus}
            options={statusOptions}
            placeholder="Invoice status"
          />
        </CardBody>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total invoices"
          value={isLoading ? '—' : (stats?.totalInvoices ?? 0)}
          icon={FileText}
        />
        <StatCard
          label="Outstanding"
          value={
            isLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.outstandingAmount ?? '0'} />
            )
          }
          hint={`${stats?.sentCount ?? 0} sent · ${stats?.overdueCount ?? 0} overdue`}
          icon={Wallet}
          tone="amber"
        />
        <StatCard
          label="Collected"
          value={
            isLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.paidAmount ?? '0'} />
            )
          }
          hint={`${stats?.paidCount ?? 0} paid · ${stats?.partlyPaidCount ?? 0} partly paid`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Drafts"
          value={isLoading ? '—' : (stats?.draftCount ?? 0)}
          icon={Send}
          tone="blue"
        />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardBody>
            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Invoices by status
            </h2>
            {isLoading ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-slate-500">
                Loading chart…
              </div>
            ) : (
              <CrmInvoiceStatusDonutChart
                items={overview?.invoicesByStatus ?? []}
              />
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-1">
          <CardBody>
            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Value by status
            </h2>
            {isLoading ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-slate-500">
                Loading chart…
              </div>
            ) : (
              <CrmInvoiceStatusBarChart
                items={overview?.invoicesByStatus ?? []}
              />
            )}
          </CardBody>
        </Card>

        <Card className="xl:col-span-1">
          <CardBody>
            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Revenue trend
            </h2>
            {isLoading ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-slate-500">
                Loading chart…
              </div>
            ) : (
              <CrmInvoiceRevenueTrendChart
                items={overview?.revenueTrend ?? []}
              />
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody className="p-0">
            <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Recent transactions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest invoices and payments
              </p>
            </div>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Type</Th>
                  <Th>Reference</Th>
                  <Th>Customer</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={6} message="Loading transactions…" />
                ) : (overview?.recentTransactions.length ?? 0) === 0 ? (
                  <EmptyRow
                    colSpan={6}
                    message="No transactions in this period"
                  />
                ) : (
                  overview?.recentTransactions.map((item, index) => (
                    <tr key={`${item.type}-${item.id}`}>
                      <SerialTd index={index} page={1} limit={10} />
                      <Td className="capitalize">{item.type}</Td>
                      <Td className="font-medium">{item.reference}</Td>
                      <Td>{item.customerName ?? '—'}</Td>
                      <Td>
                        <CurrencyDisplay value={item.amount} />
                      </Td>
                      <Td>
                        <Badge tone={STATUS_TONES[item.status] ?? 'gray'}>
                          {item.status}
                        </Badge>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-0">
            <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Top customers
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Leads and contacts by invoiced value
              </p>
            </div>
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Customer</Th>
                  <Th>Type</Th>
                  <Th>Invoices</Th>
                  <Th>Total</Th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <EmptyRow colSpan={5} message="Loading customers…" />
                ) : (overview?.topCustomers.length ?? 0) === 0 ? (
                  <EmptyRow colSpan={5} message="No customer data yet" />
                ) : (
                  overview?.topCustomers.map((customer, index) => (
                    <tr key={`${customer.kind}-${customer.id}`}>
                      <SerialTd index={index} page={1} limit={5} />
                      <Td>
                        <Link
                          href={
                            customer.kind === 'lead'
                              ? `/dashboard/crm/leads/${customer.id}`
                              : `/dashboard/crm/contacts/${customer.id}`
                          }
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {customer.name}
                        </Link>
                      </Td>
                      <Td className="capitalize">{customer.kind}</Td>
                      <Td>{customer.invoiceCount}</Td>
                      <Td>
                        <CurrencyDisplay value={customer.totalAmount} />
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardBody className="p-0">
          <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Top products
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Ranked by sale movements; catalog highlights when no sales yet
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {productTabs.map((tab) => (
                <Button
                  key={tab.id}
                  size="sm"
                  variant={productTab === tab.id ? 'default' : 'outline'}
                  onClick={() => setProductTab(tab.id)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Product</Th>
                <Th>SKU</Th>
                <Th>Units sold</Th>
                <Th>Revenue</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading products…" />
              ) : topProducts.length === 0 ? (
                <EmptyRow
                  colSpan={5}
                  message={`No ${productTab} products yet`}
                />
              ) : (
                topProducts.map((product, index) => (
                  <tr key={product.id}>
                    <SerialTd index={index} page={1} limit={5} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/inventory/products/${product.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {product.name}
                      </Link>
                    </Td>
                    <Td>{product.sku}</Td>
                    <Td>{product.unitsSold}</Td>
                    <Td>
                      <CurrencyDisplay value={product.revenue} />
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </>
  );
}
