'use client';

import { useMemo, useState } from 'react';
import {
  AlignLeft,
  CalendarPlus2,
  ChevronDown,
  FileText,
  LifeBuoy,
  LogOut,
  Menu,
  Palette,
  User,
} from 'lucide-react';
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
import { NotificationBell } from './notification-bell';
import { AppearanceDialog } from './appearance-dialog';
import { TopbarAttendanceChip } from './topbar-attendance-chip';

function resolveAvatarUrl(path?: string | null): string | null {
  if (!path?.trim()) return null;
  const value = path.trim();
  if (value === 'null' || value === 'undefined') return null;
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  const apiBase =
    process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return value.startsWith('/') ? `${origin}${value}` : `${origin}/${value}`;
}

export function AppTopbar({
  onMenu,
  sidebarCollapsed = false,
  menuOpen = false,
  onLogout,
  onRestartTour,
  translucent = false,
}: {
  onMenu?: () => void;
  sidebarCollapsed?: boolean;
  menuOpen?: boolean;
  onLogout: () => void;
  onRestartTour?: () => void;
  translucent?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { hasHr } = useHasHrAddon(true);
  const { hasLeave } = useHasLeaveAddon(true);
  const { hasMedia } = useHasMediaAddon(true);
  const { data: myProfile } = useMyHrEmployeeProfile(hasHr);

  const close = () => setOpen(false);
  const firstName = user?.firstName ?? '';
  const lastName = user?.lastName ?? '';
  const avatarUrl = useMemo(() => {
    const profilePicture = myProfile?.documents?.find(
      (document) => document.type === 'profile_picture',
    );
    return resolveAvatarUrl(profilePicture?.url);
  }, [myProfile?.documents]);
  const profileHref = myProfile
    ? `/dashboard/hr/employees/${myProfile.id}`
    : null;
  const documentsHref = myProfile
    ? `/dashboard/hr/employees/${myProfile.id}?tab=documents`
    : null;
  const canShowProfileActions = Boolean(myProfile && hasHr);
  const canShowDocumentsAction = Boolean(myProfile && hasHr && hasMedia);
  const canShowLeaveAction = Boolean(myProfile && hasLeave);
  const displayName =
    [firstName, lastName].filter(Boolean).join(' ') || 'Account';

  return (
    <header
      className={cn(
        'relative z-10 grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 sm:px-6',
        translucent
          ? 'border-b border-white/10 bg-transparent'
          : 'liquid-surface border-b border-white/40 dark:border-white/5',
      )}
    >
      <button
        type="button"
        onClick={onMenu}
        className={cn(
          'relative z-10 cursor-pointer rounded-xl p-2 transition-all duration-300',
          translucent
            ? 'border border-white/40 bg-white/80 text-slate-700 shadow-sm backdrop-blur-md hover:bg-white dark:border-white/15 dark:bg-slate-950/70 dark:text-white dark:hover:bg-slate-900'
            : 'text-slate-500 hover:bg-white/50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100',
        )}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!sidebarCollapsed || menuOpen}
      >
        <span className="hidden lg:inline-flex text-slate-500 dark:text-slate-400">
          <AlignLeft size={20} strokeWidth={1.75} absoluteStrokeWidth />
        </span>
        <span className="inline-flex text-slate-500 lg:hidden dark:text-slate-400">
          <Menu size={20} strokeWidth={1.75} absoluteStrokeWidth />
        </span>
      </button>

      <div className="flex min-w-0 justify-center">
        <TopbarAttendanceChip translucent={translucent} />
      </div>

      <div className="relative z-10 flex items-center gap-2">
        <NotificationBell />
        <Link
          href="/dashboard/support"
          data-tour="nav-support-header"
          title="Support"
          aria-label="Support"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/50 bg-white/60 text-slate-600 shadow-sm backdrop-blur-sm transition-all duration-300 hover:bg-white/80 hover:text-brand-600 hover:shadow-md dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-brand-400"
        >
          <LifeBuoy size={18} />
        </Link>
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
              'flex max-w-full cursor-pointer items-center gap-2 rounded-2xl border px-2 py-1.5 transition-all duration-300 sm:gap-2.5 sm:pr-3',
              translucent
                ? 'border-white/50 bg-white/90 text-slate-900 shadow-sm backdrop-blur-xl hover:bg-white dark:border-white/15 dark:bg-slate-950/80 dark:text-white dark:hover:bg-slate-900'
                : open
                  ? 'border-white/50 bg-white/60 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5'
                  : 'border-transparent hover:bg-white/50 dark:hover:bg-white/5',
            )}
          >
            <UserAvatar
              avatarUrl={avatarUrl}
              firstName={firstName}
              lastName={lastName}
              size="sm"
            />
            <div className="hidden min-w-0 max-w-[9.5rem] text-left sm:block md:max-w-[12rem] lg:max-w-[14rem]">
              <p
                className={cn(
                  'truncate text-sm font-semibold leading-5',
                  translucent
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-900 dark:text-slate-100',
                )}
              >
                {displayName}
              </p>
              <p
                className={cn(
                  'truncate text-xs leading-4',
                  translucent
                    ? 'text-slate-600 dark:text-slate-300'
                    : 'text-slate-500 dark:text-slate-400',
                )}
              >
                Member
              </p>
            </div>
            <ChevronDown
              size={16}
              className={cn(
                'hidden shrink-0 transition sm:block',
                translucent
                  ? 'text-slate-500 dark:text-slate-300'
                  : 'text-slate-400',
                open && 'rotate-180',
              )}
            />
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={close} />
              <div
                role="menu"
                className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-2xl shadow-slate-900/15 dark:border-white/10 dark:bg-slate-900"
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

                {canShowProfileActions ||
                canShowDocumentsAction ||
                canShowLeaveAction ? (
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
                    setAppearanceOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
                >
                  <Palette size={16} />
                  Appearance
                </button>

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
      <AppearanceDialog
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
    </header>
  );
}
