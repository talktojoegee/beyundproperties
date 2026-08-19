export type ProjectsNavItem = {
  id: string;
  label: string;
  href: string;
};

export const PROJECTS_NAV_OPERATIONS: ProjectsNavItem[] = [
  { id: 'projects-overview', label: 'Overview', href: '/projects' },
  { id: 'projects-list', label: 'All Projects', href: '/projects/list' },
  { id: 'projects-tasks', label: 'Tasks', href: '/projects/tasks' },
  { id: 'projects-board', label: 'Board', href: '/projects/board' },
  { id: 'projects-milestones', label: 'Milestones', href: '/projects/milestones' },
];

export const PROJECT_STATUSES = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const PROJECT_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
] as const;

export const PROJECT_TASK_STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'In Review' },
  { value: 'done', label: 'Done' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const PROJECT_MILESTONE_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
] as const;

export const PROJECT_MEMBER_ROLES = [
  { value: 'owner', label: 'Owner' },
  { value: 'manager', label: 'Manager' },
  { value: 'member', label: 'Member' },
  { value: 'viewer', label: 'Viewer' },
] as const;

export const PROJECT_MEMBER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'disengaged', label: 'Disengaged' },
] as const;

export const PROJECT_COLOR_OPTIONS = [
  { value: '#3b82f6', label: 'Blue' },
  { value: '#10b981', label: 'Green' },
  { value: '#f59e0b', label: 'Amber' },
  { value: '#ef4444', label: 'Red' },
  { value: '#8b5cf6', label: 'Violet' },
  { value: '#ec4899', label: 'Pink' },
  { value: '#06b6d4', label: 'Cyan' },
  { value: '#64748b', label: 'Slate' },
] as const;

export const PROJECT_CURRENCY_OPTIONS = [
  { value: 'NGN', label: 'Nigerian Naira (NGN)', symbol: '₦' },
  { value: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { value: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { value: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
] as const;

export function getProjectCurrencySymbol(currency: string | null | undefined) {
  return (
    PROJECT_CURRENCY_OPTIONS.find((item) => item.value === currency)?.symbol ??
    currency ??
    '₦'
  );
}

export const PROJECT_EXPENSE_PAYMENT_METHODS = [
  { value: 'accrual', label: 'Accrual (Accounts Payable)' },
  { value: 'cash', label: 'Cash / Bank' },
] as const;

export const PROJECT_EXPENSE_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'approved', label: 'Approved' },
  { value: 'void', label: 'Void' },
] as const;

export const PROJECT_INCOME_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'received', label: 'Received' },
  { value: 'void', label: 'Void' },
] as const;

export function getProjectExpenseStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_EXPENSE_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectIncomeStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_INCOME_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectExpensePaymentMethodLabel(
  value: string | null | undefined,
) {
  if (!value) return null;
  return (
    PROJECT_EXPENSE_PAYMENT_METHODS.find((item) => item.value === value)
      ?.label ?? value.replace(/_/g, ' ')
  );
}

export function getProjectStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectPriorityLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_PRIORITIES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectTaskStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_TASK_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectMemberRoleLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_MEMBER_ROLES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getProjectMemberStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PROJECT_MEMBER_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}
