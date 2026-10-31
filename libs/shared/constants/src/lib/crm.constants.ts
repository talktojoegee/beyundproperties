export const CRM_CONTACT_TYPES = [
  { value: 'lead', label: 'Lead' },
  { value: 'client', label: 'Client' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'other', label: 'Other' },
] as const;

export const CRM_LEAD_SOURCES = [
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'social', label: 'Social media' },
  { value: 'advertisement', label: 'Advertisement' },
  { value: 'other', label: 'Other' },
] as const;

export const CRM_ACTIVITY_TYPES = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'task', label: 'Task' },
  { value: 'sms', label: 'SMS' },
] as const;

export const CRM_LOG_ACTIVITY_TYPES = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'task', label: 'Task' },
] as const;

export const CRM_PIPELINE_COLORS = [
  { value: 'gray', label: 'Gray' },
  { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' },
  { value: 'amber', label: 'Amber' },
  { value: 'violet', label: 'Violet' },
  { value: 'red', label: 'Red' },
  { value: 'brand', label: 'Brand' },
] as const;

export const CRM_INVOICE_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'partly_paid', label: 'Partly paid' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const CRM_PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
] as const;

export const CRM_PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'card', label: 'Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' },
] as const;

export type CrmNavItem = {
  id: string;
  label: string;
  href: string;
  children?: CrmNavItem[];
};

/** CRM sidebar operations — supports nested sub-menus */
export const CRM_NAV_OPERATIONS: CrmNavItem[] = [
  { id: 'crm-overview', label: 'Dashboard', href: '/crm' },
  {
    id: 'crm-contacts-menu',
    label: 'Contacts',
    href: '/crm/contacts',
    children: [
      { id: 'crm-add-lead', label: 'Add Lead', href: '/crm/leads/new' },
      { id: 'crm-manage-leads', label: 'Manage Leads', href: '/crm/leads' },
      { id: 'crm-contacts', label: 'Contacts', href: '/crm/contacts' },
    ],
  },
  { id: 'crm-pipeline', label: 'Sales Pipeline', href: '/crm/pipeline' },
  { id: 'crm-activities', label: 'Activities', href: '/crm/activities' },
  {
    id: 'crm-invoicing',
    label: 'Invoicing',
    href: '/crm/invoices',
    children: [
      { id: 'crm-invoices-overview', label: 'Overview', href: '/crm/invoices' },
      {
        id: 'crm-invoices-new',
        label: 'New invoice',
        href: '/crm/invoices/new',
      },
      {
        id: 'crm-invoices-manage',
        label: 'Manage invoices',
        href: '/crm/invoices/manage',
      },
    ],
  },
  { id: 'crm-payments', label: 'Payments', href: '/crm/payments' },
  { id: 'crm-settings', label: 'Pipeline Settings', href: '/crm/settings' },
];

/** Flatten nested nav for quick links and fallbacks */
export function flattenCrmNav(
  items: CrmNavItem[] = CRM_NAV_OPERATIONS,
): CrmNavItem[] {
  return items.flatMap((item) =>
    item.children?.length
      ? [{ id: item.id, label: item.label, href: item.href }, ...item.children]
      : [item],
  );
}
