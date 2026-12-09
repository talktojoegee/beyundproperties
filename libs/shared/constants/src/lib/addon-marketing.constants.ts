export interface AddonMarketingContent {
  longDescription: string;
  businessBenefits: string[];
}

export const ADDON_MARKETING: Record<string, AddonMarketingContent> = {
  'property-settings': {
    longDescription:
      'Configure property statuses, lookup options, and portfolio defaults. Included free for every workspace so your team can set up the foundation before installing premium property modules.',
    businessBenefits: [
      'Always-on property configuration for every workspace',
      'Customize status labels and lookup lists',
      'Foundation for listings, tenancy, and ownership addons',
    ],
  },
  properties: {
    longDescription:
      'Manage your full property portfolio — buildings, units, amenities, and status workflows — from one workspace.',
    businessBenefits: [
      'Single source of truth for every asset in your portfolio',
      'Track units and property details in structured records',
      'Scale from one building to multi-site operations',
    ],
  },
  'property-listings': {
    longDescription:
      'Publish and manage property listings for sale or rent with media, SEO-friendly URLs, and lead capture.',
    businessBenefits: [
      'Keep every listing structured and searchable',
      'Publish faster with shared property records',
      'Connect inquiries straight into CRM',
    ],
  },
  estates: {
    longDescription:
      'Group properties into estates and communities for clearer portfolio navigation and reporting.',
    businessBenefits: [
      'Organize mixed-use and multi-block developments',
      'Give managers a community-level view',
      'Free addon that builds on Properties',
    ],
  },
  'property-reports': {
    longDescription:
      'Occupancy, collections, and portfolio analytics under the Properties section — free once Properties is active.',
    businessBenefits: [
      'See vacancy and collections at a glance',
      'Jump from a KPI into the right property screen',
      'Share a clear snapshot with owners and managers',
    ],
  },
  hr: {
    longDescription:
      'Maintain your employee directory and organizational structure with departments, roles, and contact details — included free for every workspace.',
    businessBenefits: [
      'Single source of truth for staff records',
      'Organize teams by department',
      'Foundation for payroll and leave add-ons',
    ],
  },
  crm: {
    longDescription:
      'Centralize leads, contacts, and follow-ups so your team never loses a deal. Track every interaction from first inquiry to signed lease.',
    businessBenefits: [
      'Capture and qualify leads in one pipeline',
      'Improve response times with shared contact history',
      'Forecast revenue from active opportunities',
    ],
  },
  payroll: {
    longDescription:
      'Run payroll for property staff and contractors with accurate payslips, tax-ready exports, and approval workflows.',
    businessBenefits: [
      'Reduce payroll errors and manual spreadsheets',
      'Keep compliance records organized by pay period',
      'Save finance hours each month',
    ],
  },
  leave: {
    longDescription:
      'Manage employee leave requests, balances, and approvals without email chains or paper forms.',
    businessBenefits: [
      'Clear visibility into team availability',
      'Faster manager approvals',
      'Fewer scheduling conflicts on site visits',
    ],
  },
  media: {
    longDescription:
      'Store employee documents such as profile photos, resumes, and HR files alongside employee records.',
    businessBenefits: [
      'Centralize hiring and HR documentation',
      'Attach resumes and photos during onboarding',
      'Keep compliance files with each employee profile',
    ],
  },
  agents: {
    longDescription:
      'Coordinate field agents, assign properties, and track visit outcomes across your portfolio.',
    businessBenefits: [
      'Optimize routes and territory coverage',
      'Hold agents accountable with activity logs',
      'Close more viewings with better follow-up',
    ],
  },
  tenancy: {
    longDescription:
      'Run tenancy end to end — register tenants, create leases with fee line items, track occupancy and balances, and send branded rent reminders.',
    businessBenefits: [
      'Keep every lease, payment, and vacant unit in one place',
      'Reduce arrears with templated email and SMS reminders',
      'Give managers a clear view of renewals, move-ins, and evictions',
    ],
  },
  ownership: {
    longDescription:
      'Manage property owners, co-ownership shares, allocation requests, and transfer history with a clear audit trail.',
    businessBenefits: [
      'Maintain a searchable owners directory linked to CRM',
      'Track allocation and transfer workflows with approvals',
      'Reduce disputes with ownership records and document history',
    ],
  },
  'bulk-sms': {
    longDescription:
      'Send SMS rent reminders, renewal notices, and announcements to tenants. Free to install — fund an NGN wallet, manage phone groups and sender IDs, then compose, schedule, and track delivery.',
    businessBenefits: [
      'Install free, then pay only for messages you send',
      'Top up your SMS wallet with Paystack and pay per message page',
      'Reuse phone groups and approved sender IDs across campaigns',
    ],
  },
  calendar: {
    longDescription:
      'Share calendars for viewings, maintenance windows, and team meetings across properties — part of the Communications suite.',
    businessBenefits: [
      'Avoid double-booked viewings',
      'Coordinate contractors and staff in real time',
      'Give everyone one source of truth for schedules',
    ],
  },
  tasks: {
    longDescription:
      'Assign and track tasks across maintenance, leasing, and admin workflows with clear ownership.',
    businessBenefits: [
      'Nothing falls through the cracks',
      'Prioritize urgent work by property',
      'Measure team throughput over time',
    ],
  },
  projects: {
    longDescription:
      'Plan and deliver property projects with milestones, task boards, team assignments, and progress tracking.',
    businessBenefits: [
      'Coordinate renovations, handovers, and maintenance at scale',
      'Track milestones and deadlines across your portfolio',
      'Assign work to teams with full visibility',
    ],
  },
  chat: {
    longDescription:
      'Real-time team chat with direct messages, group rooms, emoji, Media file sharing, and unread notifications — built for property and operations teams.',
    businessBenefits: [
      'Faster decisions with teammates in one place',
      'Share documents and photos via the Media library',
      'Groups and DMs keep conversations organized',
      'Unread badges keep you on top of active threads',
    ],
  },
  reports: {
    longDescription:
      'A free reporting hub that surfaces KPIs from your active workspace addons — HR, CRM, payroll, properties, and more — in one place.',
    businessBenefits: [
      'See performance across every addon you use',
      'Jump from a KPI into the right operational screen',
      'Share a clear snapshot of how the business is running',
    ],
  },
  accounting: {
    longDescription:
      'Full double-entry accounting with a chart of accounts, general ledger, and one-click posting from CRM invoices and payments.',
    businessBenefits: [
      'Keep books aligned with sales and collections',
      'Post invoices and payments to the ledger in seconds',
      'See which CRM transactions are already in the books',
    ],
  },
  'ai-assistant': {
    longDescription:
      'Your insightful tool to a productive day. Ask questions, reopen past chats, and get workspace-aware answers without leaving your flow.',
    businessBenefits: [
      'Get instant answers from portfolio data',
      'Surface anomalies and opportunities early',
      'Automate repetitive analysis tasks',
    ],
  },
};

export function getAddonMarketing(slug: string): AddonMarketingContent {
  return (
    ADDON_MARKETING[slug] ?? {
      longDescription: 'Extend your workspace with this addon.',
      businessBenefits: [
        'Streamline day-to-day operations',
        'Work better with your existing tools',
        'Scale without adding headcount',
      ],
    }
  );
}
