'use client';

import { useAuth } from '@saas/web-auth';
import { LahomesThemeSettings } from './lahomes-theme-settings';

export function LahomesTopbar({
  onLogout,
  onRestartTour,
}: {
  onLogout: () => void;
  onRestartTour: () => void;
}) {
  const { user, tenant } = useAuth();
  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]]
      .filter(Boolean)
      .join('')
      .toUpperCase() || 'U';

  return (
    <>
      <header>
        <div className="topbar">
          <div className="container-fluid">
            <div className="navbar-header">
              <div className="d-flex align-items-center gap-2">
                <div className="topbar-item">
                  <button
                    type="button"
                    className="button-toggle-menu topbar-button"
                    aria-label="Toggle menu"
                  >
                    <i className="ri-menu-2-line fs-24" />
                  </button>
                </div>

                <form className="app-search d-none d-md-block me-auto">
                  <div className="position-relative">
                    <input
                      type="search"
                      className="form-control border-0"
                      placeholder="Search..."
                      autoComplete="off"
                    />
                    <i className="ri-search-line search-widget-icon" />
                  </div>
                </form>
              </div>

              <div className="d-flex align-items-center gap-1">
                <div className="topbar-item d-none d-md-flex">
                  <button
                    type="button"
                    className="topbar-button"
                    id="light-dark-mode"
                    data-tour="theme-toggle"
                    aria-label="Toggle theme"
                  >
                    <i className="ri-moon-line fs-24 light-mode" />
                    <i className="ri-sun-line fs-24 dark-mode" />
                  </button>
                </div>

                <div className="dropdown topbar-item d-none d-lg-flex">
                  <button
                    type="button"
                    className="topbar-button"
                    data-toggle="fullscreen"
                    aria-label="Fullscreen"
                  >
                    <i className="ri-fullscreen-line fs-24 fullscreen" />
                    <i className="ri-fullscreen-exit-line fs-24 quit-fullscreen" />
                  </button>
                </div>

                <div className="topbar-item d-none d-md-flex">
                  <button
                    type="button"
                    className="topbar-button"
                    data-tour="tour-restart"
                    onClick={onRestartTour}
                    aria-label="Restart tour"
                  >
                    <i className="ri-question-line fs-24" />
                  </button>
                </div>

                <div className="topbar-item d-none d-md-flex">
                  <button
                    type="button"
                    className="topbar-button"
                    id="theme-settings-btn"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#theme-settings-offcanvas"
                    aria-controls="theme-settings-offcanvas"
                    aria-label="Theme settings"
                  >
                    <i className="ri-settings-4-line fs-24" />
                  </button>
                </div>

                <div className="dropdown topbar-item">
                  <button
                    type="button"
                    className="topbar-button"
                    id="page-header-user-dropdown"
                    data-bs-toggle="dropdown"
                    aria-haspopup="true"
                    aria-expanded="false"
                  >
                    <span className="d-flex align-items-center">
                      <span className="avatar-sm">
                        <span className="avatar-title bg-primary text-white rounded-circle">
                          {initials}
                        </span>
                      </span>
                    </span>
                  </button>
                  <div className="dropdown-menu dropdown-menu-end">
                    <h6 className="dropdown-header">
                      {user?.firstName} {user?.lastName}
                    </h6>
                    <span className="dropdown-item-text text-muted small">
                      {tenant?.name ?? user?.email}
                    </span>
                    <div className="dropdown-divider my-1" />
                    <button
                      type="button"
                      className="dropdown-item text-danger"
                      onClick={onLogout}
                    >
                      <i className="ri-logout-box-r-line align-middle me-2 fs-18" />
                      <span className="align-middle">Logout</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <LahomesThemeSettings />
    </>
  );
}
