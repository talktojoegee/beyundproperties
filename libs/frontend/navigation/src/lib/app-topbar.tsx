'use client';

import { useMemo, useState } from 'react';
import {
  CalendarPlus2,
  ChevronDown,
  FileText,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { getApiBaseUrl } from '@saas/api-client';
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

function resolveAvatarUrl(path?: string | null): string | null {
  if (!path?.trim()) return null;
  const value = path.trim();
  if (value === 'null' || value === 'undefined') return null;
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  const apiBase = getApiBaseUrl();
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return value.startsWith('/') ? `${origin}${value}` : `${origin}/${value}`;
}

export function AppTopbar({
  onMenu,
  sidebarCollapsed = false,
  menuOpen = false,
  onLogout,
  onRestartTour,
}: {
  onMenu?: () => void;
  sidebarCollapsed?: boolean;
  menuOpen?: boolean;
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
  const workspaceName = tenant?.name?.trim() || 'Workspace';

  return (
    <header className="liquid-surface relative z-10 flex h-16 items-center justify-between border-b border-white/40 px-4 sm:px-6 dark:border-white/5">
      <button
        type="button"
        onClick={onMenu}
        className="relative z-10 cursor-pointer rounded-xl p-2 text-slate-500 transition-all duration-300 hover:bg-white/50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!sidebarCollapsed || menuOpen}
      >
        <span className="hidden lg:inline-flex">
          {sidebarCollapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </span>
        <span className="inline-flex lg:hidden">
          <Menu size={20} />
        </span>
      </button>

      <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-16 items-center justify-center lg:flex">
        <div className="pointer-events-auto group relative max-w-[min(42vw,28rem)]">
          <div
            aria-hidden
            className="absolute -inset-x-3 -inset-y-1 rounded-full bg-gradient-to-r from-brand-500/10 via-amber-400/10 to-sky-400/10 opacity-0 blur-md transition duration-500 group-hover:opacity-100"
          />
          <div className="relative flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white/70 px-4 py-1.5 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_8px_24px_-12px_rgba(15,23,42,0.25)] backdrop-blur-xl transition duration-300 group-hover:border-brand-300/50 dark:border-white/10 dark:bg-slate-900/55 dark:shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_12px_28px_-14px_rgba(0,0,0,0.65)] dark:group-hover:border-brand-400/30">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500/40 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600 shadow-[0_0_0_3px_rgba(220,38,38,0.12)] dark:bg-brand-400" />
            </span>
            <div className="min-w-0 text-center">
              <p className="truncate bg-gradient-to-b from-slate-900 to-slate-600 bg-clip-text text-[13px] font-semibold tracking-[0.04em] text-transparent dark:from-white dark:to-slate-300">
                {workspaceName}
              </p>
            </div>
            <span
              aria-hidden
              className="h-3 w-px shrink-0 bg-gradient-to-b from-transparent via-slate-300 to-transparent dark:via-slate-600"
            />
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
              Hub
            </span>
          </div>
        </div>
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
              'flex cursor-pointer items-center gap-2 rounded-2xl border border-transparent px-2 py-1.5 transition-all duration-300 sm:gap-3',
              open
                ? 'border-white/50 bg-white/60 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-white/5'
                : 'hover:bg-white/50 dark:hover:bg-white/5',
            )}
          >
            <UserAvatar
              avatarUrl={avatarUrl}
              firstName={firstName}
              lastName={lastName}
              size="sm"
            />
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
