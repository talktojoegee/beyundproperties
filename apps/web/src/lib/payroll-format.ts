import { getPayrollRunStatusLabel } from '@saas/constants';
import { getDefaultCurrencySymbol } from '@saas/ui';

export function formatPayPeriod(start: string, end: string) {
  const startDate = new Date(`${start}T00:00:00`);
  const month = startDate.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
  const rangeStart = startDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  const endDate = new Date(`${end}T00:00:00`);
  const rangeEnd = endDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return { month, range: `${rangeStart} – ${rangeEnd}` };
}

export function payrollRunStatusTone(status: string) {
  switch (status) {
    case 'paid':
      return 'green' as const;
    case 'approved':
      return 'blue' as const;
    case 'processed':
      return 'amber' as const;
    case 'cancelled':
      return 'gray' as const;
    default:
      return 'gray' as const;
  }
}

export function payrollRunStatusLabel(status: string) {
  return getPayrollRunStatusLabel(status) ?? status;
}

export function formatPercent(value: number) {
  return `${(value * 100).toFixed(4)}%`;
}

export function reliefTypeLabel(type: string) {
  switch (type) {
    case 'fixed':
      return `Fixed Amount (${getDefaultCurrencySymbol()})`;
    case 'percentage_gross':
      return '% of gross';
    case 'percentage_basic':
      return '% of basic';
    default:
      return type;
  }
}

export function calcBaseLabel(base: string) {
  return base.replace(/_/g, ' ');
}
