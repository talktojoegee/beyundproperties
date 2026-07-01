export interface AddonMarketingContent {
  longDescription: string;
  businessBenefits: string[];
}

export const ADDON_MARKETING: Record<string, AddonMarketingContent> = {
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
  messaging: {
    longDescription:
      'Send announcements and targeted messages to tenants, owners, and internal teams from one hub.',
    businessBenefits: [
      'Reach the right audience without group-chat chaos',
      'Keep a record of important communications',
      'Reduce missed updates on policy or maintenance',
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
  tasks: {
    longDescription:
      'Assign and track tasks across maintenance, leasing, and admin workflows with clear ownership.',
    businessBenefits: [
      'Nothing falls through the cracks',
      'Prioritize urgent work by property',
      'Measure team throughput over time',
    ],
  },
  chat: {
    longDescription:
      'Real-time chat for your property team — discuss units, tenants, and deals without leaving the platform.',
    businessBenefits: [
      'Faster decisions on active issues',
      'Context stays with the property record',
      'Replace scattered WhatsApp threads',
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
  'ai-assistant': {
    longDescription:
      'AI-powered summaries, recommendations, and automation built on top of your reporting data.',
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
