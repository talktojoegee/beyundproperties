export function formatProjectIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentYearRange(): { dateFrom: string; dateTo: string } {
  const today = new Date();
  return {
    dateFrom: formatProjectIsoDate(new Date(today.getFullYear(), 0, 1)),
    dateTo: formatProjectIsoDate(today),
  };
}

export const PROJECT_YEAR_PRESET_OPTIONS = [
  { value: 'current-year', label: 'Current year' },
  { value: 'all', label: 'All time' },
] as const;

export type ProjectYearPreset = (typeof PROJECT_YEAR_PRESET_OPTIONS)[number]['value'];

export function getProjectYearPresetRange(
  preset: ProjectYearPreset,
): { dateFrom?: string; dateTo?: string } {
  if (preset === 'all') {
    return {};
  }
  return getCurrentYearRange();
}
