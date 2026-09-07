export interface AddonMarketingContent {
  longDescription: string;
  businessBenefits: string[];
}

export const ADDON_MARKETING: Record<string, AddonMarketingContent> = {
  properties: {
    longDescription:
      'Manage your full property portfolio — buildings, units, owners, amenities, and status workflows — from one workspace.',
    businessBenefits: [
      'Single source of truth for every asset in your portfolio',
      'Track units, owners, and property details in structured records',
      'Customize status labels to match your leasing workflow',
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
  inspection: {
    longDescription:
      'Standardize property inspections with checklists, photos, and shareable reports for owners and tenants.',
    businessBenefits: [
      'Document condition before and after tenancies',
      'Reduce disputes with timestamped evidence',
      'Speed up handover and maintenance decisions',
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
  'rent-collection': {
    longDescription:
      'Invoice tenants, track payments, and follow up on arrears — integrated with your CRM contacts.',
    businessBenefits: [
      'Improve collection rates with automated reminders',
      'See who owes what at a glance',
      'Link payments to the right lease and unit',
    ],
  },
  visitors: {
    longDescription:
      'Register visitors, issue passes, and maintain a searchable access log for every property.',
    businessBenefits: [
      'Strengthen security and audit trails',
      'Speed up front-desk check-in',
      'Meet compliance requirements for site access',
    ],
  },
  memo: {
    longDescription:
      'Issue formal internal memos, circulars, notices, and directives the way Nigerian and global offices already work — with reference numbers, distribution lists, and acknowledgement tracking.',
    businessBenefits: [
      'Replace scattered WhatsApp announcements with an auditable memo trail',
      'Target all staff, departments, or named recipients with one publish action',
      'Track who has read and acknowledged policy or operational directives',
    ],
  },
  'bulk-sms': {
    longDescription:
      'Send SMS rent reminders, renewal notices, and announcements to tenants. Free to install — fund an NGN wallet, manage phone groups and sender IDs, then compose, schedule, and track delivery.',
    businessBenefits: [
      'Top up your SMS wallet with Paystack and pay per message page',
      'Reuse phone groups and approved sender IDs across campaigns',
      'Schedule one-off or weekly sends with full history',
    ],
  },
  calendar: {
    longDescription:
      'Share calendars for viewings, maintenance windows, and team meetings across properties.',
    businessBenefits: [
      'Avoid double-booked viewings',
      'Coordinate contractors and staff in real time',
      'Give everyone one source of truth for schedules',
    ],
  },
  logistics: {
    longDescription:
      'Run a courier or parcel delivery business from your SaaS workspace — create shipments, assign riders, track parcels publicly, collect COD, and manage hubs and zones built for Nigerian logistics realities.',
    businessBenefits: [
      'End-to-end shipment lifecycle with immutable tracking history',
      'Public parcel tracking for customers without exposing sensitive data',
      'COD, dispatch, and rider-ready workflows designed for local operations',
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
      'Dashboards and exports for occupancy, revenue, arrears, and operational KPIs across your portfolio.',
    businessBenefits: [
      'Spot trends before they hurt cash flow',
      'Share board-ready numbers in minutes',
      'Compare performance across properties',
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
  workflow: {
    longDescription:
      'Configurable approval workflows for purchase requisitions, expense claims, payment requests, and general requests with full audit trails.',
    businessBenefits: [
      'Route requests through multi-step approval chains',
      'Enforce segregation of duties and authorization limits',
      'Maintain immutable audit history for compliance',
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
  'content-creator': {
    longDescription:
      'Create once, adapt intelligently, and publish everywhere. AI-assisted content creation, multi-platform publishing, scheduling, engagement, and analytics in one workspace.',
    businessBenefits: [
      'Publish to all major social platforms from one composer',
      'Repurpose long-form content into platform-native posts with AI',
      'Schedule, engage, and analyze performance without switching tools',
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
