'use client';

import {
  useMarketplaceRegistry,
  useInstalledAddons,
  usePermissions,
  useTenantSettings,
} from '@saas/hooks';
import { useAuthStore } from '@saas/stores';
import { ensureSession, logout, useAuth } from '@saas/web-auth';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { AppSidebar } from './app-sidebar';
import { AppTopbar } from './app-topbar';
import { WallpaperProvider, useWallpaper } from './wallpaper-context';
import { useAddonTour } from './addon-tour';
import { useOnboardingTour } from './onboarding-tour';
import {
  AppNavChild,
  AppNavItem,
  buildNavSections,
  ensurePropertiesSectionNavigation,
  enrichAddonNavigation,
  enrichInstalledDedicatedAddonNavigation,
  filterNavByAddonEntitlements,
  filterNavByPermissions,
  normalizeNavHref,
  resolveNavIcon,
} from './nav-utils';
import {
  buildActiveAddonSlugSet,
  clearPendingAddonTour,
  getPendingAddonTour,
  isReadableAddonEntitlement,
} from '@saas/constants';
import { RegistryNavItemDto } from '@saas/types';
import { cn } from '@saas/ui';

function mapNavChildren(
  children?: RegistryNavItemDto[],
): AppNavChild[] | undefined {
  if (!Array.isArray(children) || children.length === 0) {
    return undefined;
  }

  return children.map((child) => ({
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [platformLogoUrl, setPlatformLogoUrl] = useState<string | null>(null);
  const canFetch = authChecked && isAuthed;
  const { data: permissionsData, refetch: refetchPermissions } =
    usePermissions(canFetch);
  const { data: registry, refetch: refetchRegistry } =
    useMarketplaceRegistry(canFetch);
  const { data: installedAddons } = useInstalledAddons(canFetch);
  const { data: tenantSettings } = useTenantSettings(canFetch);
  const { startTour, restartTour } = useOnboardingTour();
  const { startAddonTour } = useAddonTour();

  useEffect(() => {
    const nextSlug = tenantSettings?.slug?.trim();
    if (!nextSlug || !tenant) {
      return;
    }
    const nextName = tenantSettings.name?.trim() || tenant.name;
    if (tenant.slug === nextSlug && tenant.name === nextName) {
      return;
    }
    useAuthStore.getState().updateTenant({
      slug: nextSlug,
      name: nextName,
    });
  }, [tenant, tenantSettings?.name, tenantSettings?.slug]);

  useEffect(() => {
    setMounted(true);
    try {
      setSidebarCollapsed(
        window.localStorage.getItem('saas-sidebar-collapsed') === '1',
      );
    } catch {
      // ignore storage access errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPlatformLogo() {
      try {
        const { getApiBaseUrl } = await import('@saas/api-client');
        const response = await fetch(
          `${getApiBaseUrl().replace(/\/$/, '')}/platform/settings`,
          { cache: 'no-store' },
        );
        if (!response.ok) return;
        const body = (await response.json()) as {
          data?: { logoUrl?: string | null };
          logoUrl?: string | null;
        };
        const url = body.data?.logoUrl ?? body.logoUrl ?? null;
        if (!cancelled && typeof url === 'string' && url.trim()) {
          setPlatformLogoUrl(url.trim());
        }
      } catch {
        // keep default logo
      }
    }
    void loadPlatformLogo();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleSidebar() {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches
    ) {
      setSidebarCollapsed((current) => {
        const next = !current;
        try {
          window.localStorage.setItem(
            'saas-sidebar-collapsed',
            next ? '1' : '0',
          );
        } catch {
          // ignore storage access errors
        }
        return next;
      });
      return;
    }
    setDrawerOpen((open) => !open);
  }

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

  const installedAddonSlugs = useMemo(
    () => buildActiveAddonSlugSet(installedAddons ?? []),
    [installedAddons],
  );

  const installedAddonSignature = useMemo(
    () =>
      (installedAddons ?? [])
        .map((addon) => `${addon.addonSlug}:${addon.status}`)
        .sort()
        .join('|'),
    [installedAddons],
  );

  useEffect(() => {
    if (!authChecked || !isAuthed) {
      return;
    }

    if (getPendingAddonTour()) {
      return;
    }

    if (sessionStorage.getItem('saas-skip-tour-once') === '1') {
      sessionStorage.removeItem('saas-skip-tour-once');
      return;
    }

    const timer = window.setTimeout(() => startTour(), 2500);
    return () => window.clearTimeout(timer);
  }, [authChecked, isAuthed, startTour]);

  useEffect(() => {
    const pendingSlug = getPendingAddonTour();
    if (!pendingSlug || !authChecked || !isAuthed) {
      return;
    }

    const activeAddon = (installedAddons ?? []).find(
      (addon) =>
        addon.addonSlug === pendingSlug && isReadableAddonEntitlement(addon),
    );

    if (!activeAddon) {
      return;
    }

    const timer = window.setTimeout(() => {
      clearPendingAddonTour();
      startAddonTour(pendingSlug, activeAddon.addonName);
    }, 1600);

    return () => window.clearTimeout(timer);
  }, [
    authChecked,
    isAuthed,
    installedAddonSignature,
    installedAddons,
    startAddonTour,
  ]);

  const permissionSet = useMemo(
    () => new Set(permissionsData?.permissions ?? []),
    [permissionsData?.permissions],
  );

  useEffect(() => {
    if (!installedAddonSignature) {
      return;
    }

    void refetchRegistry();
    void refetchPermissions();
  }, [installedAddonSignature, refetchRegistry, refetchPermissions]);

  const addonItems = useMemo<AppNavItem[]>(() => {
    try {
      const navigationBase = ensurePropertiesSectionNavigation(
        registry?.navigation ?? [],
        installedAddonSlugs,
      );
      const filtered = filterNavByPermissions(
        filterNavByAddonEntitlements(
          enrichInstalledDedicatedAddonNavigation(
            enrichAddonNavigation(navigationBase),
            installedAddonSlugs,
          ),
          installedAddonSlugs,
        ),
        permissionSet,
        permissionsData != null,
      );

      return filtered.map((item) => ({
        id: item.id,
        href: normalizeNavHref(item.href),
        label: item.label,
        icon: resolveNavIcon(item.icon),
        children: mapNavChildren(item.children),
      }));
    } catch {
      return [];
    }
  }, [
    registry?.navigation,
    permissionSet,
    installedAddonSlugs,
    permissionsData,
  ]);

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
    <WallpaperProvider>
      <DashboardChrome
        navSections={navSections}
        tenantName={tenant?.name}
        logoUrl={tenantSettings?.branding?.logoUrl?.trim() || platformLogoUrl}
        sidebarCollapsed={sidebarCollapsed}
        drawerOpen={drawerOpen}
        onToggleSidebar={toggleSidebar}
        onCloseDrawer={() => setDrawerOpen(false)}
        onLogout={handleLogout}
        onRestartTour={restartTour}
      >
        {children}
      </DashboardChrome>
    </WallpaperProvider>
  );
}

function DashboardChrome({
  children,
  navSections,
  tenantName,
  logoUrl,
  sidebarCollapsed,
  drawerOpen,
  onToggleSidebar,
  onCloseDrawer,
  onLogout,
  onRestartTour,
}: {
  children: ReactNode;
  navSections: ReturnType<typeof buildNavSections>;
  tenantName?: string;
  logoUrl?: string | null;
  sidebarCollapsed: boolean;
  drawerOpen: boolean;
  onToggleSidebar: () => void;
  onCloseDrawer: () => void;
  onLogout: () => Promise<void>;
  onRestartTour: () => void;
}) {
  const { hasWallpaper, overlay, shellStyle } = useWallpaper();

  return (
    <div
      className={cn(
        'relative flex h-screen overflow-hidden',
        hasWallpaper && 'wallpaper-shell',
        hasWallpaper && overlay === 'dark' && 'wallpaper-shell-dark',
        hasWallpaper && overlay === 'light' && 'wallpaper-shell-light',
      )}
      style={shellStyle}
    >
      {!hasWallpaper ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
        </div>
      ) : null}

      <div
        className={cn(
          'relative hidden h-full min-h-0 shrink-0 transition-[width] duration-300 ease-out lg:flex lg:flex-col',
          sidebarCollapsed ? 'w-[4.5rem] overflow-visible' : 'w-64',
        )}
      >
        <AppSidebar
          sections={navSections}
          tenantName={tenantName}
          logoUrl={logoUrl}
          collapsed={sidebarCollapsed}
          translucent={hasWallpaper}
        />
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
            onClick={onCloseDrawer}
          />
          <div className="absolute left-0 top-0 h-full">
            <AppSidebar
              sections={navSections}
              tenantName={tenantName}
              logoUrl={logoUrl}
              onNavigate={onCloseDrawer}
              translucent={hasWallpaper}
            />
          </div>
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppTopbar
          onMenu={onToggleSidebar}
          sidebarCollapsed={sidebarCollapsed}
          menuOpen={drawerOpen}
          onLogout={onLogout}
          onRestartTour={onRestartTour}
          translucent={hasWallpaper}
        />
        <div
          className={cn(
            'relative flex min-h-0 flex-1 flex-col overflow-hidden',
            hasWallpaper &&
              'mx-2 mb-2 rounded-[1.5rem] border border-white/20 bg-white/80 shadow-[0_24px_80px_-24px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/72',
          )}
        >
          <main className="relative flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
