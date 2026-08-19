'use client';

import { useState } from 'react';
import { CalendarPlus2, ChevronDown, FileText, LogOut, Menu, User } from 'lucide-react';
import Link from 'next/link';
import {
  useHasHrAddon,
  useHasLeaveAddon,
  useHasMediaAddon,
  useMyHrEmployeeProfile,
} from '@saas/hooks';
import { useAuth } from '@saas/web-auth';
import { cn, ThemeToggle } from '@saas/ui';
import { UserAvatar } from './user-avatar';

export function AppTopbar({
  onMenu,
  onLogout,
  onRestartTour,
}: {
  onMenu?: () => void;
  onLogout: () => void;
  onRestartTour?: () => void;
}) {
  const { user, tenant } = useAuth();
  const [open, setOpen] = useState(false);
  const { hasHr } = useHasHrAddon(true);
  const { hasLeave } = useHasLeaveAddon(true);
  const { hasMedia } = useHasMediaAddon(true);
  const { data: myProfile } = useMyHrEmployeeProfile(hasHr);

  const close = () => setOpen(false);
  const firstName = user?.firstName ?? '';
  const lastName = user?.lastName ?? '';
  const profileHref = myProfile ? `/dashboard/hr/employees/${myProfile.id}` : null;
  const documentsHref = myProfile
    ? `/dashboard/hr/employees/${myProfile.id}?tab=documents`
    : null;
  const canShowProfileActions = Boolean(myProfile && hasHr);
  const canShowDocumentsAction = Boolean(myProfile && hasHr && hasMedia);
  const canShowLeaveAction = Boolean(myProfile && hasLeave);

  return (
    <header className="liquid-surface z-10 flex h-16 items-center justify-between border-b border-white/40 px-4 sm:px-6 dark:border-white/5">
      <button
        type="button"
        onClick={onMenu}
        className="cursor-pointer rounded-xl p-2 text-slate-500 transition-all duration-300 hover:bg-white/50 dark:text-slate-400 dark:hover:bg-white/10"
        aria-label="Toggle menu"
      >
        <Menu size={20} />
      </button>

      <div className="hidden lg:block">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {tenant?.name ?? 'Workspace'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div data-tour="theme-toggle">
          <ThemeToggle />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="menu"
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-2xl border border-transparent px-2 py-1.5 transition-all duration-300 sm:gap-3',
              open
                ? 'border-white/50 bg-white/60 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5'
                : 'hover:bg-white/50 dark:hover:bg-white/5',
            )}
          >
            <UserAvatar firstName={firstName} lastName={lastName} size="sm" />
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {firstName} {lastName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Member
              </p>
            </div>
            <ChevronDown
              size={16}
              className={cn(
                'hidden text-slate-400 transition sm:block',
                open && 'rotate-180',
              )}
            />
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={close} />
              <div
                role="menu"
                className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-white/50 bg-white/80 py-1 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80"
              >
                <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-700">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {firstName} {lastName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user?.email}
                  </p>
                </div>

                {onRestartTour && (
                  <button
                    type="button"
                    role="menuitem"
                    data-tour="tour-restart"
                    onClick={() => {
                      close();
                      onRestartTour();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                  >
                    Restart tour
                  </button>
                )}

                {canShowProfileActions || canShowDocumentsAction || canShowLeaveAction ? (
                  <>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                    {canShowProfileActions && profileHref ? (
                      <Link
                        href={profileHref}
                        role="menuitem"
                        onClick={close}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                      >
                        <User size={16} />
                        Profile
                      </Link>
                    ) : null}

                    {canShowDocumentsAction && documentsHref ? (
                      <Link
                        href={documentsHref}
                        role="menuitem"
                        onClick={close}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                      >
                        <FileText size={16} />
                        Documents
                      </Link>
                    ) : null}

                    {canShowLeaveAction ? (
                      <Link
                        href="/dashboard/leave/my-requests"
                        role="menuitem"
                        onClick={close}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                      >
                        <CalendarPlus2 size={16} />
                        Leave application
                      </Link>
                    ) : null}
                  </>
                ) : null}

                <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    void onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
