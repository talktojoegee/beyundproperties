export type DatePreset = '7d' | '30d' | '90d' | 'ytd' | 'all';

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getPresetRange(preset: DatePreset): {
  dateFrom?: string;
  dateTo?: string;
} {
  if (preset === 'all') {
    return {};
  }

  const today = new Date();
  const end = formatIsoDate(today);

  if (preset === 'ytd') {
    return {
      dateFrom: formatIsoDate(new Date(today.getFullYear(), 0, 1)),
      dateTo: end,
    };
  }

  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));

  return {
    dateFrom: formatIsoDate(start),
    dateTo: end,
  };
}

export const DATE_PRESET_OPTIONS: Array<{ value: DatePreset; label: string }> =
  [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'ytd', label: 'Year to date' },
    { value: 'all', label: 'All time' },
  ];
