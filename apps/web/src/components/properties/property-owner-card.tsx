'use client';

import type { PropertyOwnerDto } from '@saas/types';
import { Badge, cn } from '@saas/ui';
import { Building2, Home, Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import { getContactTypeAccent } from '../../lib/crm-utils';

const CARD_FRAMES = [
  'from-emerald-400 to-teal-600',
  'from-brand-500 to-violet-600',
  'from-sky-400 to-blue-600',
  'from-amber-400 to-orange-500',
  'from-rose-400 to-pink-600',
  'from-violet-400 to-purple-600',
];

export function PropertyOwnerCard({
  owner,
  index = 0,
}: {
  owner: PropertyOwnerDto;
  index?: number;
}) {
  const accent = getContactTypeAccent(owner.type ?? 'client');
  const frame = CARD_FRAMES[index % CARD_FRAMES.length];
  const name = `${owner.firstName} ${owner.lastName}`.trim();
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Link
      href={`/dashboard/properties/owners/${owner.id}`}
      className="group block h-full"
    >
      <article
        className={cn(
          'relative h-full overflow-hidden rounded-2xl bg-gradient-to-br p-[1px] shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl',
          frame,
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
                'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-bold text-white shadow-md',
                accent.avatar,
              )}
            >
              {initials || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-lg font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                {name}
              </h3>
              {owner.company ? (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                  <Building2 className="h-3 w-3 shrink-0" />
                  {owner.company}
                </p>
              ) : null}
              <Badge tone={accent.badge} className="mt-2 capitalize">
                {owner.type ?? 'owner'}
              </Badge>
            </div>
          </div>

          <div className="relative mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {owner.email ? (
              <p className="flex items-center gap-2 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{owner.email}</span>
              </p>
            ) : null}
            {owner.phone ? (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {owner.phone}
              </p>
            ) : null}
          </div>

          <div className="relative mt-auto flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Home className="h-3.5 w-3.5" />
              {owner.propertyCount ?? 0} propert
              {(owner.propertyCount ?? 0) === 1 ? 'y' : 'ies'}
            </span>
            <span className="text-xs font-semibold text-brand-600 opacity-0 transition group-hover:opacity-100">
              View profile →
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
