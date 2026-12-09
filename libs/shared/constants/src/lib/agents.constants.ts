export type AgentsNavItem = {
  id: string;
  label: string;
  href: string;
};

/** Agents sub-menu under Properties. */
export const AGENTS_NAV_OPERATIONS: AgentsNavItem[] = [
  { id: 'agents-overview', label: 'Dashboard', href: '/agents' },
  { id: 'agents-field', label: 'Agents', href: '/agents/field' },
  {
    id: 'agents-assignments',
    label: 'Assignments',
    href: '/agents/assignments',
  },
  {
    id: 'agents-commissions',
    label: 'Commissions',
    href: '/agents/commissions',
  },
  { id: 'agents-payouts', label: 'Payouts', href: '/agents/payouts' },
];

export const AGENT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'suspended', label: 'Suspended' },
] as const;

export const AGENT_COMMISSION_CALC_METHODS = [
  {
    value: 'flat',
    label: 'Flat amount',
    description: 'Fixed commission per sale or payment',
  },
  {
    value: 'rate',
    label: 'Percentage rate',
    description: '% of sale price or payment received',
  },
] as const;

export const AGENT_COMMISSION_TRIGGERS = [
  {
    value: 'payment_received',
    label: 'On payment received',
    description: 'Commission accrues when a CRM payment is recorded',
  },
  {
    value: 'sale_closed',
    label: 'On sale closed',
    description: 'Commission accrues when a listing is marked sold',
  },
] as const;

export const AGENT_ASSIGNMENT_ROLES = [
  { value: 'listing_agent', label: 'Listing agent' },
  { value: 'selling_agent', label: 'Selling agent' },
  { value: 'referral', label: 'Referral' },
] as const;

export const AGENT_ASSIGNMENT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const AGENT_COMMISSION_STATUSES = [
  { value: 'accrued', label: 'Accrued' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
  { value: 'void', label: 'Void' },
] as const;

export const AGENT_PAYOUT_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'paid', label: 'Paid' },
] as const;

export const AGENT_VISIT_OUTCOMES = [
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'follow_up', label: 'Follow-up scheduled' },
  { value: 'offer_made', label: 'Offer made' },
  { value: 'closed', label: 'Closed / won' },
  { value: 'no_show', label: 'No show' },
] as const;
