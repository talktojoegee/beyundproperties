'use client';

import type { CrmContactDto } from '@saas/types';
import { Badge, cn } from '@saas/ui';
import { Building2, Mail, Phone, Target } from 'lucide-react';
import Link from 'next/link';
import { formatContactName, getContactTypeAccent } from '../../lib/crm-utils';

export function CrmContactCard({ contact }: { contact: CrmContactDto }) {
  const accent = getContactTypeAccent(contact.type);
  const name = formatContactName(contact.firstName, contact.lastName);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Link
      href={`/dashboard/crm/contacts/${contact.id}`}
      className="group block h-full"
    >
      <article
        className={cn(
          'relative h-full overflow-hidden rounded-2xl bg-gradient-to-br p-[1px] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:shadow-xl',
          accent.frame,
        )}
      >
        <div className="flex h-full flex-col rounded-[15px] bg-white/95 p-5 backdrop-blur-sm dark:bg-slate-900/95">
          <div
            className={cn(
              'pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-40 blur-2xl',
              accent.glow,
            )}
          />
          <div className="relative flex items-start gap-3">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-md',
                accent.avatar,
              )}
            >
              {initials || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                {name}
              </h3>
              {contact.company ? (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                  <Building2 className="h-3 w-3 shrink-0" />
                  {contact.company}
                </p>
              ) : null}
              <Badge tone={accent.badge} className="mt-2 capitalize">
                {contact.type}
              </Badge>
            </div>
          </div>

          <div className="relative mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {contact.email ? (
              <p className="flex items-center gap-2 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{contact.email}</span>
              </p>
            ) : null}
            {contact.phone ? (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {contact.phone}
              </p>
            ) : null}
          </div>

          <div className="relative mt-auto flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Target className="h-3.5 w-3.5" />
              {contact.leadCount} lead{contact.leadCount === 1 ? '' : 's'}
            </span>
            <span className="text-xs font-medium text-brand-600 opacity-0 transition group-hover:opacity-100">
              View profile →
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
