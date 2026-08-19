'use client';

import type { PropertyDetailDto } from '@saas/types';
import {
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Briefcase, Layers, UserCircle } from 'lucide-react';
import Link from 'next/link';

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: typeof Layers;
  title: string;
}) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-brand-600" />
      {title}
    </span>
  );
}

function OwnerNameLink({
  owner,
}: {
  owner: PropertyDetailDto['owners'][number];
}) {
  const name = `${owner.firstName} ${owner.lastName}`.trim();

  if (owner.contactId) {
    return (
      <Link
        href={`/dashboard/crm/contacts/${owner.contactId}`}
        className="font-medium text-brand-600 hover:underline"
      >
        {name}
      </Link>
    );
  }

  return <span className="font-medium text-slate-900 dark:text-slate-100">{name}</span>;
}

export function PropertyDetailOwnershipPanel({
  owners,
}: {
  owners: PropertyDetailDto['owners'];
}) {
  return (
    <Card>
      <CardHeader
        title={
          <SectionTitle
            icon={Layers}
            title={`Ownership & Allocation${owners.length > 0 ? ` (${owners.length})` : ''}`}
          />
        }
        action={
          <Link
            href="/dashboard/properties/ownership/allocation"
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Manage
          </Link>
        }
      />
      <CardBody className="p-0">
        <Table>
          <thead>
            <tr>
              <Th>Owner</Th>
              <Th>Contact</Th>
              <Th className="text-right">Share</Th>
            </tr>
          </thead>
          <tbody>
            {owners.length === 0 ? (
              <EmptyRow
                colSpan={3}
                message="No owners allocated to this property yet."
              />
            ) : (
              owners.map((owner) => (
                <tr key={owner.id}>
                  <Td>
                    <div>
                      <OwnerNameLink owner={owner} />
                      {owner.company ? (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {owner.company}
                        </p>
                      ) : null}
                    </div>
                  </Td>
                  <Td>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      {owner.email ? (
                        <p>{owner.email}</p>
                      ) : owner.phone ? (
                        <p>{owner.phone}</p>
                      ) : (
                        '—'
                      )}
                    </div>
                  </Td>
                  <Td className="text-right font-medium text-slate-900 dark:text-slate-100">
                    {owner.ownershipPct}%
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </CardBody>
    </Card>
  );
}

export function PropertyDetailSaleAgentsPanel() {
  return (
    <Card>
      <CardHeader
        title={
          <SectionTitle icon={Briefcase} title="Sale Agents" />
        }
      />
      <CardBody>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800">
            <UserCircle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Agency feature coming soon
            </p>
            <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
              Agents who participated in this sale will appear here once the
              agency module is enabled.
            </p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
