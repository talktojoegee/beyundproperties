'use client';

import { useMarketplaceRegistry, useInstalledAddons, usePermissions } from '@saas/hooks';
import { ensureSession, logout, useAuth } from '@saas/web-auth';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { AppSidebar } from './app-sidebar';
import { AppTopbar } from './app-topbar';
import { RequestProgressBar } from './request-progress-bar';
import { useOnboardingTour } from './onboarding-tour';
import {
  AppNavChild,
  AppNavItem,
  buildNavSections,
  enrichAddonNavigation,
  enrichInstalledDedicatedAddonNavigation,
  filterNavByPermissions,
  normalizeNavHref,
  resolveNavIcon,
} from './nav-utils';
import {
  isExpiredAddonEntitlement,
  isReadableAddonEntitlement,
} from '@saas/constants';
import { RegistryNavItemDto } from '@saas/types';

function mapNavChildren(
  children?: RegistryNavItemDto[],
): AppNavChild[] | undefined {
  return children?.map((child) => ({
    id: child.id,
    href: normalizeNavHref(child.href),
    label: child.label,
    children: mapNavChildren(child.children),
  }));
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, accessToken, hydrated, tenant } = useAuth();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const canFetch = authChecked && isAuthed;
  const { data: permissionsData, refetch: refetchPermissions } =
    usePermissions(canFetch);
  const { data: registry } = useMarketplaceRegistry(canFetch);
  const { data: installedAddons } = useInstalledAddons(canFetch);
  const { startTour, restartTour } = useOnboardingTour();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const ok = await ensureSession();
      if (!cancelled) {
        setIsAuthed(ok);
        setAuthChecked(true);
        if (!ok) {
          router.replace('/login');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (!authChecked || !hydrated) {
      return;
    }

    if (!accessToken || !user) {
      setIsAuthed(false);
      router.replace('/login');
    }
  }, [authChecked, hydrated, accessToken, user, router]);

  useEffect(() => {
    if (!registry?.navigation?.length) {
      return;
    }

    void refetchPermissions();
  }, [registry?.navigation, refetchPermissions]);

  useEffect(() => {
    if (!authChecked || !isAuthed) {
      return;
    }

    if (sessionStorage.getItem('saas-skip-tour-once') === '1') {
      sessionStorage.removeItem('saas-skip-tour-once');
      return;
    }

    const timer = window.setTimeout(() => startTour(), 2500);
    return () => window.clearTimeout(timer);
  }, [authChecked, isAuthed, startTour]);

  const permissionSet = useMemo(
    () => new Set(permissionsData?.permissions ?? []),
    [permissionsData?.permissions],
  );

  const installedAddonSlugs = useMemo(
    () =>
      new Set(
        (installedAddons ?? [])
          .filter(
            (addon) =>
              isReadableAddonEntitlement(addon) ||
              isExpiredAddonEntitlement(addon),
          )
          .map((addon) => addon.addonSlug),
      ),
    [installedAddons],
  );

  const addonItems = useMemo<AppNavItem[]>(() => {
    const filtered = filterNavByPermissions(
      enrichInstalledDedicatedAddonNavigation(
        enrichAddonNavigation(registry?.navigation ?? []),
        installedAddonSlugs,
      ),
      permissionSet,
    );

    return filtered.map((item) => ({
      id: item.id,
      href: normalizeNavHref(item.href),
      label: item.label,
      icon: resolveNavIcon(item.icon),
      children: mapNavChildren(item.children),
    }));
  }, [registry?.navigation, permissionSet, installedAddonSlugs]);

  const navSections = useMemo(() => buildNavSections(addonItems), [addonItems]);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  if (!mounted) {
    return null;
  }

  if (!authChecked || !isAuthed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="relative flex h-screen overflow-hidden">
      <RequestProgressBar />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
      </div>

      <div className="relative hidden lg:block">
        <AppSidebar sections={navSections} tenantName={tenant?.name} />
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full">
            <AppSidebar
              sections={navSections}
              tenantName={tenant?.name}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="relative flex flex-1 flex-col overflow-hidden">
        <AppTopbar
          onMenu={() => setDrawerOpen(true)}
          onLogout={handleLogout}
          onRestartTour={restartTour}
        />
        <main className="relative flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
