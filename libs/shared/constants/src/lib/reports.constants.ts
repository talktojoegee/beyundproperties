import { ADDON_SLUGS, type AddonSlug } from './addon.constants';

export type ReportsAddonNavItem = {
  id: string;
  label: string;
  href: string;
};

export const REPORTS_ADDON_NAV_OPERATIONS: ReportsAddonNavItem[] = [
  { id: 'reports-overview', label: 'Overview', href: '/reports' },
];

export type ReportMetricDef = {
  key: string;
  label: string;
};

export type ReportModuleDef = {
  slug: AddonSlug;
  title: string;
  description: string;
  href: string;
  metrics: ReportMetricDef[];
};

/**
 * Report modules shown when the corresponding addon is active for the tenant.
 * Order is intentional for a board-friendly scan.
 */
export const REPORT_MODULES: ReportModuleDef[] = [
  {
    slug: ADDON_SLUGS.HR,
    title: 'HR',
    description: 'Workforce headcount and department coverage',
    href: '/dashboard/hr',
    metrics: [
      { key: 'employees', label: 'Employees' },
      { key: 'activeEmployees', label: 'Active' },
      { key: 'departments', label: 'Departments' },
    ],
  },
  {
    slug: ADDON_SLUGS.LEAVE,
    title: 'Leave',
    description: 'Leave request volume and approval backlog',
    href: '/dashboard/leave',
    metrics: [
      { key: 'applications', label: 'Applications' },
      { key: 'pending', label: 'Pending' },
      { key: 'approved', label: 'Approved' },
    ],
  },
  {
    slug: ADDON_SLUGS.TIMESHEET,
    title: 'Timesheet',
    description: 'Weekly periods and overtime exposure',
    href: '/dashboard/timesheet/reports',
    metrics: [
      { key: 'periods', label: 'Periods' },
      { key: 'submitted', label: 'Submitted' },
      { key: 'open', label: 'Open' },
    ],
  },
  {
    slug: ADDON_SLUGS.PAYROLL,
    title: 'Payroll',
    description: 'Payroll runs and payslip output',
    href: '/dashboard/payroll',
    metrics: [{ key: 'payslips', label: 'Payslips' }],
  },
  {
    slug: ADDON_SLUGS.CRM,
    title: 'CRM',
    description: 'Pipeline, contacts, and invoicing activity',
    href: '/dashboard/crm',
    metrics: [
      { key: 'leads', label: 'Leads' },
      { key: 'contacts', label: 'Contacts' },
      { key: 'invoices', label: 'Invoices' },
    ],
  },
  {
    slug: ADDON_SLUGS.ACCOUNTING,
    title: 'Accounting',
    description: 'Ledger depth and chart coverage',
    href: '/dashboard/accounting',
    metrics: [
      { key: 'accounts', label: 'Accounts' },
      { key: 'journalEntries', label: 'Journal entries' },
    ],
  },
  {
    slug: ADDON_SLUGS.PROPERTIES,
    title: 'Properties',
    description: 'Portfolio size and listing activity',
    href: '/dashboard/properties/reports',
    metrics: [
      { key: 'properties', label: 'Properties' },
      { key: 'listings', label: 'Listings' },
    ],
  },
  {
    slug: ADDON_SLUGS.TENANCY,
    title: 'Tenancy',
    description: 'Lease book and occupancy signals',
    href: '/dashboard/properties/tenancy',
    metrics: [{ key: 'leases', label: 'Leases' }],
  },
  {
    slug: ADDON_SLUGS.OWNERSHIP,
    title: 'Ownership',
    description: 'Owner directory coverage',
    href: '/dashboard/properties/ownership',
    metrics: [{ key: 'owners', label: 'Owners' }],
  },
  {
    slug: ADDON_SLUGS.AGENTS,
    title: 'Agents',
    description: 'Field agent capacity',
    href: '/dashboard/agents',
    metrics: [{ key: 'agents', label: 'Agents' }],
  },
  {
    slug: ADDON_SLUGS.PROJECTS,
    title: 'Projects',
    description: 'Delivery throughput across projects and tasks',
    href: '/dashboard/projects',
    metrics: [
      { key: 'projects', label: 'Projects' },
      { key: 'tasks', label: 'Tasks' },
    ],
  },
  {
    slug: ADDON_SLUGS.WORKFLOW,
    title: 'Workflow',
    description: 'Approval requests in flight',
    href: '/dashboard/workflow',
    metrics: [
      { key: 'requests', label: 'Requests' },
      { key: 'pending', label: 'Pending' },
    ],
  },
  {
    slug: ADDON_SLUGS.CALENDAR,
    title: 'Calendar',
    description: 'Scheduled team events',
    href: '/dashboard/calendar',
    metrics: [{ key: 'events', label: 'Events' }],
  },
  {
    slug: ADDON_SLUGS.CHAT,
    title: 'Chat',
    description: 'Team conversation rooms',
    href: '/dashboard/chat',
    metrics: [{ key: 'rooms', label: 'Rooms' }],
  },
  {
    slug: ADDON_SLUGS.MEMO,
    title: 'Memo',
    description: 'Internal correspondence volume',
    href: '/dashboard/memo',
    metrics: [{ key: 'memos', label: 'Memos' }],
  },
  {
    slug: ADDON_SLUGS.BULK_SMS,
    title: 'Bulk SMS',
    description: 'Outbound SMS activity',
    href: '/dashboard/bulk-sms',
    metrics: [{ key: 'messages', label: 'Messages' }],
  },
  {
    slug: ADDON_SLUGS.LOGISTICS,
    title: 'Logistics',
    description: 'Shipment operations',
    href: '/dashboard/logistics/reports',
    metrics: [{ key: 'shipments', label: 'Shipments' }],
  },
  {
    slug: ADDON_SLUGS.MEDIA,
    title: 'Media',
    description: 'Library file volume',
    href: '/dashboard/media',
    metrics: [{ key: 'files', label: 'Files' }],
  },
  {
    slug: ADDON_SLUGS.CONTENT_CREATOR,
    title: 'Content Creator',
    description: 'Published and draft content',
    href: '/dashboard/content-creator',
    metrics: [{ key: 'posts', label: 'Posts' }],
  },
  {
    slug: ADDON_SLUGS.AI_ASSISTANT,
    title: 'AI Assistant',
    description: 'Assistant conversation usage',
    href: '/dashboard/ai-assistant',
    metrics: [{ key: 'conversations', label: 'Conversations' }],
  },
];
