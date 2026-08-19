'use client';

import type { CrmContactDto } from '@saas/types';
import { Badge, SerialTd, SerialTh, Table, Td, Th } from '@saas/ui';
import { Building2, Mail, Phone, Target } from 'lucide-react';
import Link from 'next/link';
import { formatContactName, getContactTypeAccent, resolveContactImageUrl } from '../../lib/crm-utils';

export function CrmContactsTable({
  contacts,
  page,
  limit,
}: {
  contacts: CrmContactDto[];
  page: number;
  limit: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Contact</Th>
            <Th>Type</Th>
            <Th>Email</Th>
            <Th>Phone</Th>
            <Th>Company</Th>
            <Th>Leads</Th>
            <Th>KYC</Th>
          </tr>
        </thead>
        <tbody>
          {contacts.map((contact, index) => {
            const accent = getContactTypeAccent(contact.type);
            const name = formatContactName(contact.firstName, contact.lastName);
            const hasKyc =
              Boolean(contact.meansOfIdentification) ||
              Boolean(contact.profilePictureUrl);

            const profileImageUrl = resolveContactImageUrl(contact.profilePictureUrl);

            return (
              <tr key={contact.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                <SerialTd page={page} index={index} pageSize={limit} />
                <Td>
                  <Link
                    href={`/dashboard/crm/contacts/${contact.id}`}
                    className="group flex items-center gap-3"
                  >
                    {profileImageUrl ? (
                      <img
                        src={profileImageUrl}
                        alt={name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${accent.avatar}`}
                      >
                        {name
                          .split(' ')
                          .filter(Boolean)
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase() || '?'}
                      </div>
                    )}
                    <span className="font-medium text-brand-600 group-hover:underline">
                      {name}
                    </span>
                  </Link>
                </Td>
                <Td>
                  <Badge tone={accent.badge} className="capitalize">
                    {contact.type}
                  </Badge>
                </Td>
                <Td>
                  {contact.email ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {contact.email}
                    </span>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td>
                  {contact.phone ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {contact.phone}
                    </span>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td>
                  {contact.company ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {contact.company}
                    </span>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                    <Target className="h-3.5 w-3.5 text-slate-400" />
                    {contact.leadCount}
                  </span>
                </Td>
                <Td>
                  {hasKyc ? (
                    <Badge tone="green">On file</Badge>
                  ) : (
                    <span className="text-sm text-slate-400">Optional</span>
                  )}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
