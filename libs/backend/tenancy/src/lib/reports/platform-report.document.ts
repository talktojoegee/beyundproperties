export type ReportColumn = {
  key: string;
  header: string;
  width?: number;
  align?: 'left' | 'right';
};

export type ReportTable = {
  title: string;
  columns: ReportColumn[];
  rows: Array<Record<string, string | number>>;
  truncated?: number;
};

export type ReportDocument = {
  title: string;
  subtitle: string;
  platformName: string;
  generatedAt: Date;
  generatedBy: string;
  timezone: string;
  windowLabel: string;
  confidential?: boolean;
  kpis: Array<{ label: string; value: string }>;
  notes?: string[];
  tables: ReportTable[];
};

const LAGOS = 'Africa/Lagos';

export function formatLagosDate(value: Date | string | null | undefined) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  return `${day}/${month}/${year}`;
}

export function formatLagosDateTime(value: Date | string | null | undefined) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatLagosDate(date)}, ${time}`;
}

export function formatMoney(amount: number, currency: string) {
  if (!Number.isFinite(amount)) {
    return `${currency} 0.00`;
  }
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

export function formatCount(value: number) {
  return new Intl.NumberFormat('en-NG').format(value);
}

export function stampForFilename(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}${pick('month')}${pick('day')}-${pick('hour')}${pick('minute')}`;
}

export function windowMs(window: '7d' | '30d' | '90d') {
  const days = window === '7d' ? 7 : window === '90d' ? 90 : 30;
  return days * 86_400_000;
}

export function windowLabel(window: '7d' | '30d' | '90d') {
  if (window === '7d') return 'Last 7 days';
  if (window === '90d') return 'Last 90 days';
  return 'Last 30 days';
}

export function slugifyFilename(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}
