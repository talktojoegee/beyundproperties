'use client';

import {
  useCrmInventoryAlerts,
  useCrmInventoryStats,
  useCrmProducts,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Table,
  Td,
  Th,
  cn,
} from '@saas/ui';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Layers,
  Package,
  Plus,
  Warehouse,
} from 'lucide-react';
import Link from 'next/link';

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: typeof Package;
  tone?: 'brand' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
}) {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-600 ring-brand-500/20',
    blue: 'bg-sky-500/10 text-sky-600 ring-sky-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20',
    violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/20',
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

const STOCK_TONES: Record<string, 'green' | 'amber' | 'red' | 'gray'> = {
  in_stock: 'green',
  low_stock: 'amber',
  out_of_stock: 'red',
  not_tracked: 'gray',
};

export default function CrmInventoryOverviewPage() {
  const { data: stats, isLoading } = useCrmInventoryStats();
  const { data: lowStock } = useCrmProducts({
    page: 1,
    limit: 5,
    lowStock: true,
  });
  const { data: alerts } = useCrmInventoryAlerts({
    page: 1,
    limit: 5,
    acknowledged: false,
  });

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Products, stock levels, and alerts across physical, service, and virtual items"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/crm/inventory/products/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add product
              </Button>
            </Link>
            <Link href="/dashboard/crm/inventory/products">
              <Button variant="outline">View products</Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active products"
          value={isLoading ? '—' : (stats?.activeProducts ?? 0)}
          hint={`${stats?.totalProducts ?? 0} total`}
          icon={Package}
        />
        <StatCard
          label="Stock value"
          value={
            isLoading ? (
              '—'
            ) : (
              <CurrencyDisplay value={stats?.totalStockValue ?? '0'} />
            )
          }
          icon={Warehouse}
          tone="emerald"
        />
        <StatCard
          label="Low / out of stock"
          value={
            isLoading
              ? '—'
              : `${stats?.lowStockCount ?? 0} / ${stats?.outOfStockCount ?? 0}`
          }
          hint={`${stats?.unacknowledgedAlerts ?? 0} open alerts`}
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="By type"
          value={isLoading ? '—' : (stats?.physicalCount ?? 0)}
          hint={`${stats?.serviceCount ?? 0} services · ${stats?.virtualCount ?? 0} virtual`}
          icon={Layers}
          tone="violet"
        />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {[
          {
            href: '/dashboard/crm/inventory/products',
            title: 'Products',
            description: 'Catalog of physical, service, and virtual products.',
            icon: Box,
          },
          {
            href: '/dashboard/crm/inventory/movements',
            title: 'Stock movements',
            description: 'Purchases, sales, adjustments, and transfers.',
            icon: Warehouse,
          },
          {
            href: '/dashboard/crm/inventory/alerts',
            title: 'Alerts',
            description: 'Low stock, out of stock, and reorder notifications.',
            icon: AlertTriangle,
          },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="group">
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <CardBody className="flex h-full flex-col">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 flex-1 text-sm text-slate-500">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center text-sm font-medium text-brand-600">
                  Open
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Low stock products
              </h2>
              <Link href="/dashboard/crm/inventory/products?lowStock=1">
                <Button variant="ghost" size="sm">
                  View all
                </Button>
              </Link>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>On hand</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {(lowStock?.data.length ?? 0) === 0 ? (
                  <EmptyRow colSpan={3} message="No low stock items" />
                ) : (
                  lowStock?.data.map((product) => (
                    <tr key={product.id}>
                      <Td>
                        <Link
                          href={`/dashboard/crm/inventory/products/${product.id}`}
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-slate-500">{product.sku}</p>
                      </Td>
                      <Td>
                        {product.quantityOnHand} {product.unit}
                      </Td>
                      <Td>
                        <Badge
                          tone={STOCK_TONES[product.stockStatus] ?? 'gray'}
                        >
                          {product.stockStatus.replace('_', ' ')}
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
          <CardBody>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Open alerts
              </h2>
              <Link href="/dashboard/crm/inventory/alerts">
                <Button variant="ghost" size="sm">
                  View all
                </Button>
              </Link>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Alert</Th>
                  <Th>Qty</Th>
                </tr>
              </thead>
              <tbody>
                {(alerts?.data.length ?? 0) === 0 ? (
                  <EmptyRow colSpan={3} message="No open alerts" />
                ) : (
                  alerts?.data.map((alert) => (
                    <tr key={alert.id}>
                      <Td>
                        <p className="font-medium">{alert.productName}</p>
                        <p className="text-xs text-slate-500">
                          {alert.productSku}
                        </p>
                      </Td>
                      <Td>
                        <Badge tone="amber">
                          {alert.type.replace('_', ' ')}
                        </Badge>
                      </Td>
                      <Td>{alert.quantityOnHand}</Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
