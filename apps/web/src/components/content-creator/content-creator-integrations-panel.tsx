'use client';

import { useCreatorIntegrations } from '@saas/hooks';
import { Badge, Card, CardBody, EmptyRow, Table, Td, Th } from '@saas/ui';
import { Loader2, Plug } from 'lucide-react';
import Link from 'next/link';

export function ContentCreatorIntegrationsPanel() {
  const { data, isLoading } = useCreatorIntegrations();

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link
          href="/dashboard/content-creator/social-accounts/connect"
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          Connect account
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Connected accounts</p>
            <p className="text-2xl font-bold">
              {data?.summary.connectedAccounts ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Configured providers</p>
            <p className="text-2xl font-bold">
              {data?.summary.configuredProviders ?? 0} /{' '}
              {data?.summary.totalProviders ?? 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Active automations</p>
            <p className="text-2xl font-bold">
              {data?.automations.activeCount ?? 0}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <Plug className="h-4 w-4" />
            Social providers
          </h3>
          <Table>
            <thead>
              <tr>
                <Th>Platform</Th>
                <Th>Configured</Th>
                <Th>Connected</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {(data?.socialProviders.length ?? 0) === 0 ? (
                <EmptyRow colSpan={4} message="No providers found." />
              ) : (
                data?.socialProviders.map((provider) => (
                  <tr key={provider.platform}>
                    <Td>{provider.label}</Td>
                    <Td>
                      <Badge tone={provider.configured ? 'green' : 'gray'}>
                        {provider.configured ? 'Yes' : 'Missing env'}
                      </Badge>
                    </Td>
                    <Td>{provider.connectedCount}</Td>
                    <Td className="text-xs text-slate-500">
                      {provider.missingEnvVars.length > 0
                        ? provider.missingEnvVars.join(', ')
                        : 'Ready'}
                    </Td>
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
