'use client';

import type { CrmContactDto } from '@saas/types';
import { Badge, cn } from '@saas/ui';
import { Building2, Mail, Phone, Target } from 'lucide-react';
import Link from 'next/link';
import {
  formatContactName,
  getContactTypeAccent,
  resolveContactImageUrl,
} from '../../lib/crm-utils';

export function CrmContactCard({ contact }: { contact: CrmContactDto }) {
  const accent = getContactTypeAccent(contact.type);
  const name = formatContactName(contact.firstName, contact.lastName);
  const profileImageUrl = resolveContactImageUrl(contact.profilePictureUrl);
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
      <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-900/60 dark:hover:border-white/20">
        <div className="relative flex items-start gap-3">
          <div
            className={cn(
              'flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-sm font-bold text-white',
              !profileImageUrl && accent.avatar,
            )}
          >
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              initials || '?'
            )}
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
      </article>
    </Link>
  );
}
