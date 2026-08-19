'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LahomesSidebarBrand } from './lahomes-logo';

export type LahomesNavItem = {
  id: string;
  href: string;
  label: string;
  iconClass: string;
};

export function LahomesSidebar({ items }: { items: LahomesNavItem[] }) {
  const pathname = usePathname();

  return (
    <div className="main-nav" data-tour="sidebar">
      <LahomesSidebarBrand />

      <button
        type="button"
        className="button-sm-hover"
        aria-label="Show full sidebar"
      >
        <i className="ri-menu-2-line fs-24 button-sm-hover-icon" />
      </button>

      <div className="scrollbar" data-simplebar>
        <ul className="navbar-nav" id="navbar-nav">
          <li className="menu-title">Menu</li>
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const tourId =
              item.href === '/dashboard'
                ? 'nav-dashboard'
                : item.href === '/dashboard/properties' ||
                    item.href === '/dashboard/properties/listing'
                  ? 'nav-properties'
                  : item.href === '/dashboard/marketplace'
                    ? 'nav-marketplace'
                    : undefined;

            return (
              <li key={item.id} className="nav-item">
                <Link
                  href={item.href}
                  data-tour={tourId}
                  className={`nav-link${active ? ' active' : ''}`}
                >
                  <span className="nav-icon">
                    <i className={item.iconClass} />
                  </span>
                  <span className="nav-text">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
