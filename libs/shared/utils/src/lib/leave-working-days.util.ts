export type PublicHolidayRange = {
  startDate: Date;
  endDate: Date;
};

export function toUtcDateOnly(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function isoDateString(date: Date) {
  return toUtcDateOnly(date).toISOString().slice(0, 10);
}

export function expandHolidayRangesToIsoDates(
  holidays: PublicHolidayRange[],
): Set<string> {
  const dates = new Set<string>();

  for (const holiday of holidays) {
    let current = toUtcDateOnly(holiday.startDate);
    const end = toUtcDateOnly(holiday.endDate);

    while (current <= end) {
      dates.add(isoDateString(current));
      current = new Date(current);
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  return dates;
}

export function countWorkingDays(
  startDate: Date,
  endDate: Date,
  publicHolidayDates: Set<string>,
) {
  let count = 0;
  let current = toUtcDateOnly(startDate);
  const end = toUtcDateOnly(endDate);

  while (current <= end) {
    const day = current.getUTCDay();
    const iso = isoDateString(current);

    if (day !== 0 && day !== 6 && !publicHolidayDates.has(iso)) {
      count += 1;
    }

    current = new Date(current);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return count;
}
