import {
  countWorkingDays,
  expandHolidayRangesToIsoDates,
} from './leave-working-days.util';

describe('leave working days', () => {
  it('excludes weekends', () => {
    const holidays = new Set<string>();
    const start = new Date(Date.UTC(2026, 5, 8));
    const end = new Date(Date.UTC(2026, 5, 14));

    expect(countWorkingDays(start, end, holidays)).toBe(5);
  });

  it('excludes public holidays', () => {
    const holidays = expandHolidayRangesToIsoDates([
      {
        startDate: new Date(Date.UTC(2026, 5, 10)),
        endDate: new Date(Date.UTC(2026, 5, 10)),
      },
    ]);
    const start = new Date(Date.UTC(2026, 5, 8));
    const end = new Date(Date.UTC(2026, 5, 12));

    expect(countWorkingDays(start, end, holidays)).toBe(4);
  });

  it('expands multi-day public holiday ranges', () => {
    const holidays = expandHolidayRangesToIsoDates([
      {
        startDate: new Date(Date.UTC(2026, 11, 24)),
        endDate: new Date(Date.UTC(2026, 11, 26)),
      },
    ]);

    expect(holidays.has('2026-12-24')).toBe(true);
    expect(holidays.has('2026-12-25')).toBe(true);
    expect(holidays.has('2026-12-26')).toBe(true);
    expect(holidays.size).toBe(3);
  });
});
