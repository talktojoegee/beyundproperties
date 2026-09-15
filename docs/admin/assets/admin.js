/* Workspace Engine — Platform Control Centre shared shell */
(function () {
  const ICONS = {
    dashboard:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    health:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    metrics:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    tenants:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    users:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    email:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    marketplace:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    billing:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
    property:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    hr: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    crm: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
    creative:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    jobs: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    incidents:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    settings:
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    menu:
      '<svg class="nav-toggle-icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
      '<svg class="nav-toggle-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    sun: '<svg class="theme-icon theme-icon-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg class="theme-icon theme-icon-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    chevron:
      '<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    profile:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    logout:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    userChevron:
      '<svg class="user-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  };

  const NAV = [
    {
      label: 'Overview',
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          href: 'index.html',
          icon: 'dashboard',
        },
        {
          id: 'monitoring',
          label: 'Monitoring',
          icon: 'health',
          children: [
            {
              id: 'system-health',
              label: 'System Health',
              href: 'system-health.html',
              icon: 'health',
            },
            {
              id: 'metrics-logs',
              label: 'Metrics & Logs',
              href: 'metrics-logs.html',
              icon: 'metrics',
            },
          ],
        },
      ],
    },
    {
      label: 'Platform',
      items: [
        {
          id: 'tenants',
          label: 'Tenants',
          href: 'tenants.html',
          icon: 'tenants',
        },
        {
          id: 'commerce',
          label: 'Commerce',
          icon: 'billing',
          children: [
            {
              id: 'marketplace-addons',
              label: 'Marketplace & Addons',
              href: 'marketplace-addons.html',
              icon: 'marketplace',
            },
            {
              id: 'billing',
              label: 'Billing & Subscriptions',
              href: 'billing.html',
              icon: 'billing',
            },
          ],
        },
        {
          id: 'users-sessions',
          label: 'Users & Sessions',
          href: 'users-sessions.html',
          icon: 'users',
        },
        {
          id: 'emails',
          label: 'Email Templates',
          href: 'emails.html',
          icon: 'email',
        },
      ],
    },
    {
      label: 'Modules',
      items: [
        {
          id: 'business-modules',
          label: 'Business Modules',
          icon: 'property',
          children: [
            {
              id: 'property-core',
              label: 'Property Core',
              href: 'property-core.html',
              icon: 'property',
            },
            {
              id: 'hr-payroll',
              label: 'HR & Payroll',
              href: 'hr-payroll.html',
              icon: 'hr',
            },
            {
              id: 'crm-accounting',
              label: 'CRM & Accounting',
              href: 'crm-accounting.html',
              icon: 'crm',
            },
            {
              id: 'creative-studio',
              label: 'Creative Studio',
              href: 'creative-studio.html',
              icon: 'creative',
              badge: 'Soon',
            },
          ],
        },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          id: 'job-queue',
          label: 'Job Queue',
          href: 'job-queue.html',
          icon: 'jobs',
        },
        {
          id: 'incidents',
          label: 'Incidents',
          href: 'incidents.html',
          icon: 'incidents',
        },
        {
          id: 'settings',
          label: 'Settings',
          href: 'settings.html',
          icon: 'settings',
        },
      ],
    },
  ];

  const SERVICES = [
    {
      name: 'API (NestJS)',
      detail: 'localhost:3002/api/v1',
      icon: '⚡',
      cls: 'blue',
      status: 'healthy',
      metric: '99.98% uptime',
    },
    {
      name: 'PostgreSQL',
      detail: 'workspace_engine @ :5432',
      icon: '🗄',
      cls: 'green',
      status: 'healthy',
      metric: '12 conn · 4ms',
    },
    {
      name: 'Redis',
      detail: 'localhost:6379',
      icon: '◆',
      cls: 'cyan',
      status: 'healthy',
      metric: '0.4ms ping',
    },
    {
      name: 'Web (Next.js)',
      detail: 'localhost:4300',
      icon: '🌐',
      cls: 'blue',
      status: 'healthy',
      metric: 'SSR OK',
    },
    {
      name: 'Mail (Mailtrap)',
      detail: 'SMTP sandbox',
      icon: '✉',
      cls: 'violet',
      status: 'healthy',
      metric: '23 queued',
    },
    {
      name: 'Paystack',
      detail: 'Billing webhooks',
      icon: '💳',
      cls: 'green',
      status: 'healthy',
      metric: '0 failures',
    },
    {
      name: 'Stripe',
      detail: 'Not configured',
      icon: '💳',
      cls: 'warn',
      status: 'degraded',
      metric: 'Missing keys',
    },
  ];

  const THEME_KEY = 'sp-admin-theme';
  const NAV_KEY = 'sp-admin-nav';
  const NAV_GROUPS_KEY = 'sp-admin-nav-groups';

  function isChildActive(item, activePage) {
    return item.children?.some((child) => child.id === activePage);
  }

  function getStoredNavGroups() {
    try {
      return JSON.parse(sessionStorage.getItem(NAV_GROUPS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function storeNavGroups(ids) {
    sessionStorage.setItem(NAV_GROUPS_KEY, JSON.stringify(ids));
  }

  function renderNavLink(item, activePage, isSub) {
    const cls = [
      'nav-link',
      isSub ? 'nav-sub-link' : '',
      item.id === activePage ? 'active' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `
      <a class="${cls}" href="${item.href}" title="${item.label}" onclick="Admin.closeSidebar()">
        ${ICONS[item.icon]}
        <span class="nav-link-text">${item.label}</span>
        ${item.badge ? `<span class="badge">${item.badge}</span>` : ''}
      </a>`;
  }

  function renderNavItem(item, activePage) {
    if (item.children) {
      const childActive = isChildActive(item, activePage);
      const stored = getStoredNavGroups();
      const isOpen = childActive || stored.includes(item.id);
      return `
        <div class="nav-group${isOpen ? ' open' : ''}" data-nav-group="${item.id}">
          <button type="button" class="nav-link nav-parent${childActive ? ' has-active-child' : ''}" title="${item.label}" aria-expanded="${isOpen}" onclick="Admin.toggleNavGroup('${item.id}')">
            ${ICONS[item.icon]}
            <span class="nav-link-text">${item.label}</span>
            ${ICONS.chevron}
          </button>
          <div class="nav-submenu" aria-hidden="${!isOpen}">
            <div class="nav-submenu-inner">
              ${item.children.map((child) => renderNavLink(child, activePage, true)).join('')}
            </div>
          </div>
        </div>`;
    }
    return renderNavLink(item, activePage, false);
  }

  function openNavGroup(id) {
    const group = document.querySelector(`[data-nav-group="${id}"]`);
    if (!group || group.classList.contains('open')) return;
    group.classList.add('open');
    group.querySelector('.nav-parent')?.setAttribute('aria-expanded', 'true');
    group.querySelector('.nav-submenu')?.setAttribute('aria-hidden', 'false');
    const stored = getStoredNavGroups();
    if (!stored.includes(id)) storeNavGroups([...stored, id]);
  }

  function toggleNavGroup(id) {
    if (!isSidebarExpanded()) {
      setSidebarExpanded(true);
      setTimeout(() => openNavGroup(id), 220);
      return;
    }
    const group = document.querySelector(`[data-nav-group="${id}"]`);
    if (!group) return;
    const willOpen = !group.classList.contains('open');
    group.classList.toggle('open', willOpen);
    group
      .querySelector('.nav-parent')
      ?.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    group
      .querySelector('.nav-submenu')
      ?.setAttribute('aria-hidden', willOpen ? 'false' : 'true');

    const stored = getStoredNavGroups();
    const next = willOpen
      ? [...new Set([...stored, id])]
      : stored.filter((g) => g !== id);
    storeNavGroups(next);
  }

  function toggleUserMenu(event) {
    event?.stopPropagation();
    const menu = document.getElementById('user-menu');
    const trigger = document.getElementById('user-menu-trigger');
    if (!menu || !trigger) return;

    const isOpen = menu.classList.contains('open');
    closeUserMenu();
    if (!isOpen) {
      menu.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      positionUserMenu();
    }
  }

  function closeUserMenu() {
    const menu = document.getElementById('user-menu');
    const trigger = document.getElementById('user-menu-trigger');
    menu?.classList.remove('open');
    trigger?.setAttribute('aria-expanded', 'false');
  }

  function positionUserMenu() {
    const menu = document.getElementById('user-menu');
    const trigger = document.getElementById('user-menu-trigger');
    const sidebar = document.getElementById('admin-sidebar');
    if (!menu || !trigger || !sidebar) return;

    const triggerRect = trigger.getBoundingClientRect();
    const sidebarRect = sidebar.getBoundingClientRect();
    const collapsed = !isSidebarExpanded();

    menu.style.position = 'fixed';
    menu.style.left = collapsed
      ? `${sidebarRect.right + 8}px`
      : `${sidebarRect.left + 12}px`;
    menu.style.bottom = `${window.innerHeight - triggerRect.top + 8}px`;
    menu.style.width = collapsed
      ? '220px'
      : `${Math.min(248, sidebarRect.width - 24)}px`;
  }

  function logout() {
    closeUserMenu();
    if (window.confirm('Sign out of the Platform Control Centre?')) {
      window.location.href = 'index.html';
    }
  }

  function bindShellInteractions() {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.sidebar-user-wrap')) closeUserMenu();
    });
    window.addEventListener('resize', () => {
      if (document.getElementById('user-menu')?.classList.contains('open'))
        positionUserMenu();
    });
  }

  function navToggle(attrs) {
    const extra = attrs || '';
    return `<button class="nav-toggle mobile-nav-toggle" type="button" aria-label="Open navigation" aria-expanded="false" onclick="Admin.toggleSidebar()" ${extra}>${ICONS.menu}</button>`;
  }

  function themeToggle() {
    return `<button class="btn btn-ghost btn-icon theme-toggle" type="button" aria-label="Toggle color theme" title="Toggle theme" onclick="Admin.toggleTheme()">${ICONS.sun}${ICONS.moon}</button>`;
  }

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light'
      ? 'light'
      : 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  function toggleTheme() {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  function syncNavOverlay() {
    /* Sidebar stays visible as icon rail — no overlay */
  }

  function isSidebarExpanded() {
    return document
      .querySelector('.layout')
      ?.classList.contains('sidebar-expanded');
  }

  function updateNavToggleState() {
    const expanded = isSidebarExpanded();
    document
      .querySelectorAll('.nav-toggle, .mobile-nav-toggle')
      .forEach((btn) => {
        btn.setAttribute(
          'aria-label',
          expanded ? 'Collapse sidebar' : 'Expand sidebar',
        );
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      });
  }

  function setSidebarExpanded(expanded) {
    const layout = document.querySelector('.layout');
    if (!layout) return;
    layout.classList.toggle('sidebar-expanded', expanded);
    sessionStorage.setItem(NAV_KEY, expanded ? 'expanded' : 'collapsed');
    updateNavToggleState();
  }

  function initNavState() {
    const layout = document.querySelector('.layout');
    if (!layout) return;
    const stored = sessionStorage.getItem(NAV_KEY);
    const expanded =
      stored === 'expanded' ||
      stored === 'open' ||
      (stored !== 'collapsed' &&
        stored !== 'closed' &&
        window.innerWidth > 900);
    setSidebarExpanded(expanded);
  }

  function renderSidebar(activePage) {
    const sections = NAV.map(
      (section) => `
        <div class="nav-section">
          <div class="nav-label">${section.label}</div>
          ${section.items.map((item) => renderNavItem(item, activePage)).join('')}
        </div>`,
    ).join('');

    return `
      <div class="brand">
        <div class="brand-row">
          <div class="brand-logo">${ICONS.logo}</div>
          <div class="brand-text">
            <h1>Workspace Engine</h1>
            <p>Control Centre</p>
          </div>
        </div>
        <div class="brand-badge">
          <span style="width:5px;height:5px;border-radius:50%;background:var(--brand);display:inline-block"></span>
          Platform Admin
        </div>
      </div>
      <nav class="nav">${sections}</nav>
      <div class="sidebar-footer">
        <div class="sidebar-footer-meta">
          Environment: <strong>Production</strong><br />
          Region: eu-west (mock)<br />
          <span id="clock">—</span>
        </div>
        <div class="sidebar-user-wrap">
          <button class="sidebar-user" type="button" id="user-menu-trigger" aria-haspopup="true" aria-expanded="false" title="Account menu" onclick="Admin.toggleUserMenu(event)">
            <div class="avatar sm">JA</div>
            <div class="sidebar-user-info">
              <div class="sidebar-user-name">Joseph Admin</div>
              <div class="sidebar-user-role">Super Admin</div>
            </div>
            ${ICONS.userChevron}
          </button>
          <div class="user-menu" id="user-menu" role="menu">
            <div class="user-menu-header">
              <div class="avatar">JA</div>
              <div>
                <div class="user-menu-name">Joseph Admin</div>
                <div class="user-menu-email">joseph@saasproperties.com</div>
              </div>
            </div>
            <div class="user-menu-divider"></div>
            <a class="user-menu-item" href="#" role="menuitem" onclick="Admin.closeUserMenu()">
              <span class="user-menu-icon">${ICONS.profile}</span>
              View profile
            </a>
            <a class="user-menu-item" href="settings.html" role="menuitem" onclick="Admin.closeUserMenu()">
              <span class="user-menu-icon">${ICONS.settings}</span>
              Settings
            </a>
            <div class="user-menu-divider"></div>
            <button class="user-menu-item danger" type="button" role="menuitem" onclick="Admin.logout()">
              <span class="user-menu-icon">${ICONS.logout}</span>
              Log out
            </button>
          </div>
        </div>
      </div>`;
  }

  function topbar(title, subtitle, actions) {
    return `
      <header class="topbar">
        <div class="topbar-left">
          ${navToggle()}
          <div>
            <h2>${title}</h2>
            <p class="subtitle">${subtitle}</p>
          </div>
        </div>
        <div class="topbar-actions">${themeToggle()}${actions || ''}</div>
      </header>`;
  }

  function defaultActions(refreshFn) {
    const fn = refreshFn || 'Admin.touchRefresh()';
    return `
      <span class="pill live"><span class="dot"></span> Live</span>
      <span class="pill" id="last-refresh">Updated —</span>
      <button class="btn btn-ghost" type="button" onclick="${fn}">Refresh</button>
      <button class="btn btn-primary" type="button">Export report</button>`;
  }

  function renderServices(targetId) {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.innerHTML = SERVICES.map(
      (s) => `
      <div class="service-row">
        <div class="service-info">
          <div class="service-icon ${s.cls}">${s.icon}</div>
          <div>
            <div class="service-name">${s.name}</div>
            <div class="service-detail">${s.detail}</div>
          </div>
        </div>
        <div>
          <span class="status ${s.status}"><span class="dot"></span> ${s.status}</span>
          <div class="service-metrics">${s.metric}</div>
        </div>
      </div>`,
    ).join('');
  }

  function renderChart(targetId, values, labels) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const max = Math.max(...values);
    el.innerHTML = values
      .map(
        (v, i) => `
        <div class="bar-col">
          <div class="bar" style="height:${Math.round((v / max) * 100)}%"></div>
          <span class="bar-label">${labels[i]}</span>
        </div>`,
      )
      .join('');
  }

  function renderTable(targetId, columns, rows) {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.innerHTML = `
      <table>
        <thead><tr>${columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td${c.class ? ` class="${c.class}"` : ''}>${c.text}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`;
  }

  function renderFeed(targetId, events) {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.innerHTML = events
      .map(
        (e) => `
        <div class="feed-item">
          <span class="feed-time">${e.time}</span>
          <span class="feed-msg">${e.msg}</span>
          <span class="feed-tag ${e.tag}">${e.tag}</span>
        </div>`,
      )
      .join('');
  }

  function renderLogs(targetId, lines) {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.innerHTML = lines
      .map(
        (l) =>
          `<div class="log-line"><span class="mono">${l.time}</span> <span class="lvl-${l.level}">[${l.level.toUpperCase()}]</span> ${l.msg}</div>`,
      )
      .join('');
  }

  function tickClock() {
    const clock = document.getElementById('clock');
    if (clock) clock.textContent = new Date().toLocaleString();
  }

  function touchRefresh() {
    const pill = document.getElementById('last-refresh');
    if (pill) pill.textContent = 'Updated ' + new Date().toLocaleTimeString();
  }

  function toggleSidebar() {
    setSidebarExpanded(!isSidebarExpanded());
  }

  function closeSidebar() {
    if (window.innerWidth > 900) return;
    setSidebarExpanded(false);
  }

  function forceCloseSidebar() {
    setSidebarExpanded(false);
  }

  function ensureShell() {
    const main = document.querySelector('.main');
    if (main && !main.querySelector('.main-inner') && main.id !== 'page-root') {
      const inner = document.createElement('div');
      inner.className = 'main-inner';
      while (main.firstChild) inner.appendChild(main.firstChild);
      main.appendChild(inner);
    }

    const topbarEl = document.querySelector('.topbar');
    if (topbarEl && !topbarEl.querySelector('.nav-toggle')) {
      const left = topbarEl.querySelector('.topbar-left');
      if (!left) {
        const leftEl = document.createElement('div');
        leftEl.className = 'topbar-left';
        const toggle = document.createElement('button');
        toggle.className = 'nav-toggle mobile-nav-toggle';
        toggle.type = 'button';
        toggle.innerHTML = ICONS.menu;
        toggle.addEventListener('click', toggleSidebar);
        const titleWrap = document.createElement('div');
        const h2 = topbarEl.querySelector('h2');
        const subtitle = topbarEl.querySelector('.subtitle');
        if (h2) titleWrap.appendChild(h2);
        if (subtitle) titleWrap.appendChild(subtitle);
        leftEl.appendChild(toggle);
        leftEl.appendChild(titleWrap);
        topbarEl.insertBefore(leftEl, topbarEl.firstChild);
      } else if (!left.querySelector('.nav-toggle')) {
        const toggle = document.createElement('button');
        toggle.className = 'nav-toggle mobile-nav-toggle';
        toggle.type = 'button';
        toggle.innerHTML = ICONS.menu;
        toggle.addEventListener('click', toggleSidebar);
        left.insertBefore(toggle, left.firstChild);
      }

      const actions = topbarEl.querySelector('.topbar-actions');
      if (actions && !actions.querySelector('.theme-toggle')) {
        actions.insertAdjacentHTML('afterbegin', themeToggle());
      }
      if (!topbarEl.querySelector('.topbar-actions')) {
        const actionsEl = document.createElement('div');
        actionsEl.className = 'topbar-actions';
        actionsEl.innerHTML = themeToggle();
        topbarEl.appendChild(actionsEl);
      }
    }
  }

  function initShell() {
    const activePage = document.body.dataset.page || 'dashboard';
    const sidebar = document.getElementById('admin-sidebar');
    if (sidebar) sidebar.innerHTML = renderSidebar(activePage);
    ensureShell();
    initNavState();
    bindShellInteractions();
    tickClock();
    touchRefresh();
    setInterval(tickClock, 1000);

    window.addEventListener('resize', function () {
      updateNavToggleState();
    });
  }

  function mountPage(html) {
    const root = document.getElementById('page-root');
    if (!root) return;
    const topbarMatch = html.match(
      /^(\s*<header class="topbar">[\s\S]*?<\/header>)/,
    );
    if (topbarMatch) {
      root.innerHTML =
        topbarMatch[1] +
        `<div class="main-inner">${html.slice(topbarMatch[1].length)}</div>`;
    } else {
      root.innerHTML = `<div class="main-inner">${html}</div>`;
    }
    ensureShell();
    updateNavToggleState();
  }

  window.Admin = {
    NAV,
    SERVICES,
    initShell,
    topbar,
    defaultActions,
    navToggle,
    themeToggle,
    mountPage,
    renderServices,
    renderChart,
    renderTable,
    renderFeed,
    renderLogs,
    touchRefresh,
    toggleSidebar,
    closeSidebar,
    forceCloseSidebar,
    setSidebarExpanded,
    toggleTheme,
    getTheme,
    toggleNavGroup,
    toggleUserMenu,
    closeUserMenu,
    logout,
    api: {
      TOKEN_KEY: 'sp-admin-token',
      API_KEY: 'sp-admin-api',
      getBase() {
        return (
          localStorage.getItem(this.API_KEY) || 'http://localhost:3002/api/v1'
        );
      },
      getToken() {
        return localStorage.getItem(this.TOKEN_KEY) || '';
      },
      setBase(url) {
        localStorage.setItem(this.API_KEY, url.replace(/\/$/, ''));
      },
      setToken(token) {
        if (token) localStorage.setItem(this.TOKEN_KEY, token);
        else localStorage.removeItem(this.TOKEN_KEY);
      },
      async request(path, options = {}) {
        const isFormData =
          typeof FormData !== 'undefined' && options.body instanceof FormData;
        const headers = {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...(this.getToken()
            ? { Authorization: `Bearer ${this.getToken()}` }
            : {}),
          ...(options.headers || {}),
        };
        // Allow callers to drop Content-Type for multipart uploads
        if (isFormData && headers['Content-Type']) {
          delete headers['Content-Type'];
        }
        const response = await fetch(`${this.getBase()}${path}`, {
          ...options,
          headers,
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || body.success === false) {
          throw new Error(
            body.error?.message ||
              body.message ||
              `Request failed (${response.status})`,
          );
        }
        return body.data;
      },
      async upload(path, file, fieldName = 'file') {
        const form = new FormData();
        form.append(fieldName, file);
        return this.request(path, { method: 'POST', body: form });
      },
      async login(email, password) {
        const data = await this.request('/platform/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        this.setToken(data.accessToken);
        return data;
      },
    },
  };

  document.addEventListener('DOMContentLoaded', initShell);
})();
