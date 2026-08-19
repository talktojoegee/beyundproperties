'use client';

import { Button, DatePicker, Label } from '@saas/ui';
import {
  getCurrentYearRange,
  getProjectYearPresetRange,
  PROJECT_YEAR_PRESET_OPTIONS,
  type ProjectYearPreset,
} from '../../lib/project-date-utils';

type ProjectDateRangeFilterProps = {
  dateFrom: string;
  dateTo: string;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onReset?: () => void;
  showPreset?: boolean;
  preset?: ProjectYearPreset;
  onPresetChange?: (preset: ProjectYearPreset) => void;
};

export function ProjectDateRangeFilter({
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onReset,
  showPreset = true,
  preset = 'current-year',
  onPresetChange,
}: ProjectDateRangeFilterProps) {
  const currentYear = getCurrentYearRange();

  function handlePresetChange(nextPreset: ProjectYearPreset) {
    onPresetChange?.(nextPreset);
    const range = getProjectYearPresetRange(nextPreset);
    onDateFromChange(range.dateFrom ?? '');
    onDateToChange(range.dateTo ?? '');
  }

  return (
    <div className="flex flex-col gap-3">
      {showPreset ? (
        <div className="flex flex-wrap gap-2">
          {PROJECT_YEAR_PRESET_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={preset === option.value ? 'primary' : 'outline'}
              onClick={() => handlePresetChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label className="mb-1.5">From</Label>
          <DatePicker value={dateFrom} onChange={onDateFromChange} />
        </div>
        <div>
          <Label className="mb-1.5">To</Label>
          <DatePicker value={dateTo} onChange={onDateToChange} />
        </div>
      </div>
      {onReset ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              onDateFromChange(currentYear.dateFrom);
              onDateToChange(currentYear.dateTo);
              onPresetChange?.('current-year');
              onReset();
            }}
          >
            Reset to current year
          </Button>
        </div>
      ) : null}
    </div>
  );
}
