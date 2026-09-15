'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@saas/ui';
import { ChevronDown } from 'lucide-react';
import { AppLogo } from './app-logo';
import { AppNavChild, AppNavItem, AppNavSection } from './nav-utils';

function resolveNavTourId(itemId: string): string {
  return `nav-${itemId}`;
}

function isChildNavActive(child: AppNavChild, pathname: string): boolean {
  if (child.children?.length) {
    return child.children.some((nested) => isChildNavActive(nested, pathname));
  }

  if (child.id === 'properties-listing-create') {
    return pathname === '/dashboard/properties/listings/new';
  }

  if (child.id === 'properties-listing-manage') {
    return (
      pathname === '/dashboard/properties' ||
      pathname === '/dashboard/properties/listing' ||
      (pathname.startsWith('/dashboard/properties/listings/') &&
        pathname !== '/dashboard/properties/listings/new')
    );
  }

  if (child.id === 'properties-listing') {
    return (
      pathname === '/dashboard/properties/listing' ||
      pathname.startsWith('/dashboard/properties/listings/')
    );
  }

  if (child.id === 'properties-manage') {
    return pathname === '/dashboard/properties/manage';
  }

  if (child.id === 'properties-new') {
    return (
      pathname === '/dashboard/properties/new' ||
      pathname.startsWith('/dashboard/properties/new/')
    );
  }

  if (child.id === 'properties-settings') {
    return (
      pathname === '/dashboard/properties/settings' ||
      pathname.startsWith('/dashboard/properties/settings/') ||
      pathname.startsWith('/dashboard/properties/types') ||
      pathname.startsWith('/dashboard/properties/categories')
    );
  }

  if (child.id === 'properties-estates') {
    return pathname.startsWith('/dashboard/properties/estates');
  }

  if (child.id === 'properties-ownership') {
    return pathname.startsWith('/dashboard/properties/ownership');
  }

  if (child.id === 'properties-tenancy') {
    return pathname.startsWith('/dashboard/properties/tenancy');
  }

  if (child.id === 'properties-reports') {
    return pathname.startsWith('/dashboard/properties/reports');
  }

  if (child.id === 'properties-agents') {
    return pathname.startsWith('/dashboard/agents');
  }

  if (child.id === 'agents-overview') {
    return pathname === '/dashboard/agents';
  }

  if (child.id === 'agents-field') {
    return pathname.startsWith('/dashboard/agents/field');
  }

  if (child.id === 'agents-assignments') {
    return pathname.startsWith('/dashboard/agents/assignments');
  }

  if (child.id === 'agents-commissions') {
    return pathname.startsWith('/dashboard/agents/commissions');
  }

  if (child.id === 'agents-payouts') {
    return pathname.startsWith('/dashboard/agents/payouts');
  }

  if (child.id === 'agents-visits') {
    return pathname.startsWith('/dashboard/agents/visits');
  }

  if (child.id === 'agents-territories') {
    return pathname.startsWith('/dashboard/agents/territories');
  }

  if (child.id === 'crm-overview') {
    return pathname === '/dashboard/crm';
  }

  if (child.id === 'crm-add-lead') {
    return (
      pathname === '/dashboard/crm/leads/new' ||
      pathname.startsWith('/dashboard/crm/leads/new/')
    );
  }

  if (child.id === 'crm-manage-leads') {
    return (
      pathname === '/dashboard/crm/leads' ||
      (pathname.startsWith('/dashboard/crm/leads/') &&
        !pathname.startsWith('/dashboard/crm/leads/new'))
    );
  }

  if (child.id === 'crm-contacts') {
    return pathname.startsWith('/dashboard/crm/contacts');
  }

  if (child.id === 'crm-pipeline') {
    return pathname.startsWith('/dashboard/crm/pipeline');
  }

  if (child.id === 'crm-activities') {
    return pathname.startsWith('/dashboard/crm/activities');
  }

  if (child.id === 'crm-invoices-overview') {
    return pathname === '/dashboard/crm/invoices';
  }

  if (child.id === 'crm-invoices-new') {
    return pathname.startsWith('/dashboard/crm/invoices/new');
  }

  if (child.id === 'crm-invoices-manage') {
    return (
      pathname === '/dashboard/crm/invoices/manage' ||
      (pathname.startsWith('/dashboard/crm/invoices/') &&
        !pathname.startsWith('/dashboard/crm/invoices/new') &&
        pathname !== '/dashboard/crm/invoices')
    );
  }

  if (child.id === 'crm-invoicing') {
    return pathname.startsWith('/dashboard/crm/invoices');
  }

  if (child.id === 'crm-payments') {
    return pathname.startsWith('/dashboard/crm/payments');
  }

  if (child.id === 'crm-inventory-overview') {
    return pathname === '/dashboard/crm/inventory';
  }

  if (child.id === 'crm-inventory-products') {
    return (
      pathname === '/dashboard/crm/inventory/products' ||
      (pathname.startsWith('/dashboard/crm/inventory/products/') &&
        !pathname.startsWith('/dashboard/crm/inventory/products/new'))
    );
  }

  if (child.id === 'crm-inventory-products-new') {
    return pathname.startsWith('/dashboard/crm/inventory/products/new');
  }

  if (child.id === 'crm-inventory-movements') {
    return pathname.startsWith('/dashboard/crm/inventory/movements');
  }

  if (child.id === 'crm-inventory-alerts') {
    return pathname.startsWith('/dashboard/crm/inventory/alerts');
  }

  if (child.id === 'crm-inventory-categories') {
    return pathname.startsWith('/dashboard/crm/inventory/categories');
  }

  if (child.id === 'crm-locations-manage') {
    return (
      pathname === '/dashboard/crm/locations/manage' ||
      pathname === '/dashboard/crm/locations' ||
      (pathname.startsWith('/dashboard/crm/locations/') &&
        !pathname.startsWith('/dashboard/crm/locations/new'))
    );
  }

  if (child.id === 'crm-locations-new') {
    return pathname.startsWith('/dashboard/crm/locations/new');
  }

  if (child.id === 'crm-locations') {
    return pathname.startsWith('/dashboard/crm/locations');
  }

  if (child.id === 'crm-inventory') {
    return pathname.startsWith('/dashboard/crm/inventory');
  }

  if (child.id === 'crm-settings') {
    return pathname.startsWith('/dashboard/crm/settings');
  }

  if (child.id === 'crm-leads') {
    return pathname.startsWith('/dashboard/crm/leads');
  }

  if (child.id === 'crm-invoices') {
    return pathname.startsWith('/dashboard/crm/invoices');
  }

  if (child.id === 'accounting-journal') {
    return pathname.startsWith('/dashboard/accounting/journal');
  }

  if (child.id === 'accounting-accounts') {
    return pathname.startsWith('/dashboard/accounting/accounts');
  }

  if (child.id === 'accounting-reconciliation') {
    return pathname.startsWith('/dashboard/accounting/reconciliation');
  }

  if (child.id === 'accounting-reports') {
    return pathname.startsWith('/dashboard/accounting/reports');
  }

  if (child.id === 'accounting-overview') {
    return pathname === '/dashboard/accounting';
  }

  if (child.id === 'accounting-postings') {
    return pathname.startsWith('/dashboard/accounting/postings');
  }

  if (child.id === 'accounting-settings') {
    return pathname.startsWith('/dashboard/accounting/settings');
  }

  if (child.id === 'accounting') {
    return pathname.startsWith('/dashboard/accounting');
  }

  if (child.id === 'hr-overview') {
    return pathname === '/dashboard/hr';
  }

  if (child.id === 'hr-employees') {
    return pathname.startsWith('/dashboard/hr/employees');
  }

  if (child.id === 'hr-departments') {
    return pathname.startsWith('/dashboard/hr/departments');
  }

  if (child.id === 'hr-public-holidays') {
    return pathname.startsWith('/dashboard/hr/public-holidays');
  }

  if (child.id === 'hr-leave') {
    return pathname.startsWith('/dashboard/leave');
  }

  if (child.id === 'leave-overview') {
    return pathname === '/dashboard/leave';
  }

  if (child.id === 'leave-applications') {
    return pathname.startsWith('/dashboard/leave/applications');
  }

  if (child.id === 'leave-my-requests') {
    return pathname.startsWith('/dashboard/leave/my-requests');
  }

  if (child.id === 'leave-approvals') {
    return pathname.startsWith('/dashboard/leave/approvals');
  }

  if (child.id === 'leave-balances') {
    return pathname.startsWith('/dashboard/leave/balances');
  }

  if (child.id === 'leave-types') {
    return pathname.startsWith('/dashboard/leave/types');
  }

  if (child.id === 'leave-calendar') {
    return pathname.startsWith('/dashboard/leave/calendar');
  }

  if (child.id === 'hr-timesheet') {
    return pathname.startsWith('/dashboard/timesheet');
  }

  if (child.id === 'timesheet-overview') {
    return pathname === '/dashboard/timesheet';
  }

  if (child.id === 'timesheet-my-time') {
    return pathname.startsWith('/dashboard/timesheet/my');
  }

  if (child.id === 'timesheet-entries') {
    return pathname.startsWith('/dashboard/timesheet/entries');
  }

  if (child.id === 'timesheet-approvals') {
    return pathname.startsWith('/dashboard/timesheet/approvals');
  }

  if (child.id === 'timesheet-team') {
    return pathname.startsWith('/dashboard/timesheet/team');
  }

  if (child.id === 'timesheet-reports') {
    return pathname.startsWith('/dashboard/timesheet/reports');
  }

  if (child.id === 'timesheet-settings') {
    return pathname.startsWith('/dashboard/timesheet/settings');
  }

  if (child.id === 'payroll-overview' || child.id === 'payroll') {
    return (
      pathname === '/dashboard/payroll' || pathname === '/dashboard/payroll/'
    );
  }

  if (child.id === 'payroll-runs') {
    return pathname.startsWith('/dashboard/payroll/runs');
  }

  if (child.id === 'payroll-payslips') {
    return pathname.startsWith('/dashboard/payroll/payslips');
  }

  if (child.id === 'payroll-settings') {
    return pathname.startsWith('/dashboard/payroll/settings');
  }

  if (child.id === 'payroll-tax-bands') {
    return pathname.startsWith('/dashboard/payroll/tax-bands');
  }

  if (child.id === 'payroll-tax-reliefs') {
    return pathname.startsWith('/dashboard/payroll/tax-reliefs');
  }

  if (child.id === 'payroll-deductions') {
    return pathname.startsWith('/dashboard/payroll/deductions');
  }

  if (child.id === 'payroll-salary-structures') {
    return pathname.startsWith('/dashboard/payroll/salary-structures');
  }

  if (child.id === 'payroll') {
    return (
      pathname === '/dashboard/payroll' || pathname === '/dashboard/payroll/'
    );
  }

  if (child.id === 'projects-overview' || child.id === 'projects') {
    return (
      pathname === '/dashboard/projects' || pathname === '/dashboard/projects/'
    );
  }

  if (child.id === 'projects-list') {
    return (
      pathname.startsWith('/dashboard/projects/list') ||
      pathname.startsWith('/dashboard/projects/new') ||
      /^\/dashboard\/projects\/[^/]+$/.test(pathname)
    );
  }

  if (child.id === 'projects-tasks') {
    return pathname.startsWith('/dashboard/projects/tasks');
  }

  if (child.id === 'projects-board') {
    return pathname.startsWith('/dashboard/projects/board');
  }

  if (child.id === 'projects-milestones') {
    return pathname.startsWith('/dashboard/projects/milestones');
  }

  if (child.id === 'calendar-overview' || child.id === 'calendar') {
    return (
      pathname === '/dashboard/calendar' || pathname === '/dashboard/calendar/'
    );
  }

  if (child.id === 'workflow-overview' || child.id === 'workflow') {
    return pathname === '/dashboard/workflow';
  }

  if (child.id === 'logistics-overview') {
    return pathname === '/dashboard/logistics';
  }

  if (child.id === 'logistics-create') {
    return pathname.startsWith('/dashboard/logistics/shipments/new');
  }

  if (
    child.id === 'logistics-shipments' ||
    child.id === 'logistics-shipments-manage'
  ) {
    return (
      (pathname === '/dashboard/logistics/shipments' ||
        pathname.startsWith('/dashboard/logistics/shipments/')) &&
      !pathname.startsWith('/dashboard/logistics/shipments/new')
    );
  }

  if (child.id === 'logistics-reports-overview') {
    return pathname === '/dashboard/logistics/reports';
  }

  if (child.id === 'logistics-reports') {
    return pathname.startsWith('/dashboard/logistics/reports');
  }

  if (child.id === 'logistics-settings-general') {
    return pathname === '/dashboard/logistics/settings';
  }

  if (child.id === 'logistics-settings') {
    return (
      pathname === '/dashboard/logistics/settings' ||
      pathname.startsWith('/dashboard/logistics/hubs') ||
      pathname.startsWith('/dashboard/logistics/zones')
    );
  }

  if (child.id === 'workflow-my-requests') {
    return pathname.startsWith('/dashboard/workflow/my-requests');
  }

  if (child.id === 'workflow-manage-requests') {
    return pathname.startsWith('/dashboard/workflow/manage');
  }

  if (child.id === 'workflow-new-request') {
    return pathname.startsWith('/dashboard/workflow/requests/new');
  }

  if (child.id === 'workflow-type-pr') {
    return pathname.startsWith(
      '/dashboard/workflow/types/purchase-requisition',
    );
  }

  if (child.id === 'workflow-type-exp') {
    return pathname.startsWith('/dashboard/workflow/types/expense-claim');
  }

  if (child.id === 'workflow-type-pay') {
    return pathname.startsWith('/dashboard/workflow/types/payment-request');
  }

  if (child.id === 'workflow-type-gen') {
    return pathname.startsWith('/dashboard/workflow/types/general-request');
  }

  if (child.id === 'workflow-request-types') {
    return pathname.startsWith('/dashboard/workflow/types');
  }

  if (child.id === 'workflow-admin-types') {
    return pathname.startsWith('/dashboard/workflow/admin/types');
  }

  if (child.id === 'workflow-administration') {
    return pathname.startsWith('/dashboard/workflow/admin');
  }

  if (child.id === 'workflow') {
    return pathname.startsWith('/dashboard/workflow');
  }

  if (child.id === 'hr') {
    return pathname.startsWith('/dashboard/hr');
  }

  if (child.id === 'settings-workspace') {
    return pathname === '/dashboard/settings';
  }

  if (child.id === 'settings-team-access') {
    return pathname.startsWith('/dashboard/settings/team-access');
  }

  if (child.id === 'settings-roles') {
    return pathname.startsWith('/dashboard/settings/roles');
  }

  return pathname === child.href || pathname.startsWith(`${child.href}/`);
}

function NavChildList({
  items,
  pathname,
  onNavigate,
  depth = 0,
}: {
  items: AppNavChild[];
  pathname: string;
  onNavigate?: () => void;
  depth?: number;
}) {
  /** Keep HR premium addon groups expanded by default (Leave, Timesheet). */
  const defaultOpenIds = useMemo(
    () => new Set(['hr-leave', 'hr-timesheet']),
    [],
  );

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const child of items) {
      if (child.children?.length && defaultOpenIds.has(child.id)) {
        initial[child.id] = true;
      }
    }
    return initial;
  });

  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const child of items) {
      if (child.children?.length && isChildNavActive(child, pathname)) {
        next[child.id] = true;
      }
    }
    if (Object.keys(next).length > 0) {
      setOpenGroups((current) => ({ ...current, ...next }));
    }
  }, [items, pathname]);

  return (
    <ul
      className={cn(
        'space-y-1',
        depth > 0 && 'mt-1 border-l border-white/10 pl-3 ml-2',
      )}
    >
      {items.map((child) => {
        const hasNested = Boolean(child.children?.length);
        const childActive = isChildNavActive(child, pathname);
        const isOpen =
          openGroups[child.id] ?? (childActive || defaultOpenIds.has(child.id));

        if (hasNested) {
          return (
            <li key={child.id}>
              <button
                type="button"
                data-tour={resolveNavTourId(child.id)}
                onClick={() =>
                  setOpenGroups((current) => ({
                    ...current,
                    [child.id]: !isOpen,
                  }))
                }
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm transition-all duration-300',
                  childActive
                    ? 'bg-white/10 text-white shadow-md shadow-black/20 backdrop-blur-sm'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white',
                )}
              >
                <span className="flex-1 text-left">{child.label}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 transition-transform',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>
              {isOpen ? (
                <NavChildList
                  items={child.children!}
                  pathname={pathname}
                  onNavigate={onNavigate}
                  depth={depth + 1}
                />
              ) : null}
            </li>
          );
        }

        return (
          <li key={child.id}>
            <Link
              href={child.href}
              onClick={onNavigate}
              data-tour={resolveNavTourId(child.id)}
              className={cn(
                'block cursor-pointer rounded-xl px-3 py-2 text-sm transition-all duration-300',
                childActive
                  ? 'bg-white/10 text-white shadow-md shadow-black/20 backdrop-blur-sm'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white',
              )}
            >
              {child.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CollapsedNavFlyout({
  item,
  pathname,
  anchorEl,
  onNavigate,
  onClose,
  onKeepOpen,
}: {
  item: AppNavItem;
  pathname: string;
  anchorEl: HTMLElement;
  onNavigate?: () => void;
  onClose: () => void;
  onKeepOpen: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    const rect = anchorEl.getBoundingClientRect();
    const panelWidth = 240;
    const gap = 8;
    const viewportPadding = 12;
    let top = rect.top;
    let left = rect.right + gap;

    if (typeof window !== 'undefined') {
      const panelHeight = panelRef.current?.offsetHeight ?? 280;
      top = Math.min(
        Math.max(viewportPadding, top),
        window.innerHeight - panelHeight - viewportPadding,
      );

      if (left + panelWidth > window.innerWidth - viewportPadding) {
        left = Math.max(viewportPadding, rect.left - panelWidth - gap);
      }
    }

    setCoords({ top, left });
  }, [anchorEl]);

  useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition]);

  useEffect(() => {
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [updatePosition]);

  useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition, item.id]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-[80]"
      style={{ top: coords.top, left: coords.left }}
      onMouseEnter={onKeepOpen}
      onMouseLeave={onClose}
    >
      {/* Hit bridge so the cursor can travel from icon → panel without closing */}
      <div
        aria-hidden
        className="absolute right-full top-0 h-full w-3"
        onMouseEnter={onKeepOpen}
      />
      <div className="w-60 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl ring-1 ring-white/5">
        <div className="border-b border-white/5 px-3 py-2.5">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {item.label}
          </p>
        </div>
        <div className="max-h-[min(70vh,28rem)] overflow-y-auto p-2">
          {item.children ? (
            <NavChildList
              items={item.children}
              pathname={pathname}
              onNavigate={() => {
                onClose();
                onNavigate?.();
              }}
            />
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function CollapsedNavItem({
  item,
  pathname,
  tourId,
  groupActive,
  onNavigate,
}: {
  item: AppNavItem;
  pathname: string;
  tourId?: string;
  groupActive: boolean;
  onNavigate?: () => void;
}) {
  const hasChildren = Boolean(item.children?.length);
  const Icon = item.icon;
  const itemRef = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const openFlyout = () => {
    if (!hasChildren) return;
    clearCloseTimer();
    setOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setOpen(false), 160);
  };

  useEffect(() => () => clearCloseTimer(), []);

  const iconButtonClass = cn(
    'flex w-full cursor-pointer items-center justify-center rounded-xl p-2.5 transition-all duration-300',
    groupActive || open
      ? 'bg-white/10 text-white shadow-lg shadow-black/20 ring-1 ring-white/10'
      : 'text-slate-300 hover:bg-white/5 hover:text-white',
  );

  return (
    <li
      ref={itemRef}
      className="relative"
      onMouseEnter={openFlyout}
      onMouseLeave={scheduleClose}
    >
      {hasChildren ? (
        <button
          type="button"
          data-tour={tourId}
          title={item.label}
          aria-label={item.label}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={openFlyout}
          className={iconButtonClass}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
        </button>
      ) : (
        <Link
          href={item.href}
          onClick={onNavigate}
          data-tour={tourId}
          title={item.label}
          aria-label={item.label}
          className="block cursor-pointer"
        >
          <span className={iconButtonClass}>
            <Icon className="h-[18px] w-[18px] shrink-0" />
          </span>
        </Link>
      )}

      {open && hasChildren && itemRef.current ? (
        <CollapsedNavFlyout
          item={item}
          pathname={pathname}
          anchorEl={itemRef.current}
          onNavigate={onNavigate}
          onKeepOpen={openFlyout}
          onClose={() => {
            clearCloseTimer();
            setOpen(false);
          }}
        />
      ) : null}
    </li>
  );
}

export function AppSidebar({
  sections,
  tenantName,
  logoUrl,
  collapsed = false,
  onNavigate,
}: {
  sections: AppNavSection[];
  tenantName?: string;
  logoUrl?: string | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    properties: pathname.startsWith('/dashboard/properties'),
    'properties-ownership': pathname.startsWith(
      '/dashboard/properties/ownership',
    ),
    'properties-maintenance': pathname.startsWith(
      '/dashboard/properties/maintenance',
    ),
    'properties-tenancy': pathname.startsWith('/dashboard/properties/tenancy'),
    'properties-reports': pathname.startsWith('/dashboard/properties/reports'),
    'properties-agents': pathname.startsWith('/dashboard/agents'),
    crm: pathname.startsWith('/dashboard/crm'),
    accounting: pathname.startsWith('/dashboard/accounting'),
    hr: pathname.startsWith('/dashboard/hr'),
  });

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col border-r border-white/5 bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 shadow-[4px_0_32px_-8px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-[width] duration-300 ease-out',
        collapsed ? 'w-[4.5rem]' : 'w-64',
      )}
      data-tour="sidebar"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-600/10 via-transparent to-indigo-600/10" />
      <div
        className={cn(
          'relative flex h-16 items-center border-b border-white/5',
          collapsed ? 'justify-center px-2' : 'px-4',
        )}
      >
        <AppLogo
          name={tenantName}
          logoUrl={logoUrl}
          showName={!collapsed}
          onNavigate={onNavigate}
          className={collapsed ? 'justify-center' : undefined}
        />
      </div>

      <nav
        className={cn(
          'relative flex-1 space-y-6 overflow-y-auto py-5',
          collapsed ? 'overflow-x-visible px-2' : 'overflow-x-hidden px-3',
        )}
      >
        {sections.map((section) => {
          if (section.items.length === 0) return null;

          return (
            <div key={section.title}>
              {!collapsed ? (
                <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {section.title}
                </p>
              ) : (
                <div
                  className="mx-auto mb-2 h-px w-6 bg-white/10"
                  aria-hidden
                />
              )}
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const hasChildren = Boolean(item.children?.length);
                  const groupActive =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);
                  const isOpen = openGroups[item.id] ?? groupActive;
                  const Icon = item.icon;

                  const tourId = resolveNavTourId(item.id);

                  if (collapsed) {
                    return (
                      <CollapsedNavItem
                        key={item.id}
                        item={item}
                        pathname={pathname}
                        tourId={tourId}
                        groupActive={groupActive}
                        onNavigate={onNavigate}
                      />
                    );
                  }

                  if (hasChildren) {
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          data-tour={tourId}
                          onClick={() =>
                            setOpenGroups((current) => ({
                              ...current,
                              [item.id]: !isOpen,
                            }))
                          }
                          className={cn(
                            'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300',
                            groupActive
                              ? 'bg-white/10 text-white shadow-lg shadow-black/20 ring-1 ring-white/10 backdrop-blur-sm'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white',
                          )}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          <span className="flex-1 text-left">{item.label}</span>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 shrink-0 transition-transform',
                              isOpen && 'rotate-180',
                            )}
                          />
                        </button>
                        {isOpen ? (
                          <div className="mt-1 ml-4 border-l border-white/10 pl-3">
                            <NavChildList
                              items={item.children!}
                              pathname={pathname}
                              onNavigate={onNavigate}
                            />
                          </div>
                        ) : null}
                      </li>
                    );
                  }

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        data-tour={tourId}
                        className="block cursor-pointer"
                      >
                        <span
                          className={cn(
                            'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300',
                            groupActive
                              ? 'bg-white/10 text-white shadow-lg shadow-black/20 ring-1 ring-white/10 backdrop-blur-sm'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white',
                          )}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          <span className="flex-1">{item.label}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
