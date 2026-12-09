/** Prefer `GET /geo/states` + `GET /geo/lgas` (GeoState / GeoLga tables). */

export const RESIDENT_TITLES = [
  { value: 'mr', label: 'Mr' },
  { value: 'mrs', label: 'Mrs' },
  { value: 'miss', label: 'Miss' },
  { value: 'ms', label: 'Ms' },
  { value: 'dr', label: 'Dr' },
  { value: 'chief', label: 'Chief' },
  { value: 'hon', label: 'Hon.' },
] as const;

export const RESIDENT_ID_TYPES = [
  { value: 'nin', label: 'National ID (NIN)' },
  { value: 'passport', label: 'International Passport' },
  { value: 'drivers_license', label: "Driver's License" },
  { value: 'voters_card', label: "Voter's Card" },
  { value: 'other', label: 'Other' },
] as const;

export const RESIDENT_GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
] as const;

export const RESIDENT_MARITAL_STATUSES = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
  { value: 'other', label: 'Other' },
] as const;

export const RESIDENT_RELATIONSHIPS = [
  'Spouse',
  'Parent',
  'Sibling',
  'Child',
  'Relative',
  'Friend',
  'Colleague',
  'Other',
] as const;

export const DEFAULT_NATIONALITY = 'Nigeria';

function englishCountryNames(): string[] {
  const display = new Intl.DisplayNames(['en'], { type: 'region' });
  const names = new Set<string>();

  for (let first = 65; first <= 90; first += 1) {
    for (let second = 65; second <= 90; second += 1) {
      const code = String.fromCharCode(first, second);
      const name = display.of(code);
      if (name && name !== code) {
        names.add(name);
      }
    }
  }

  return [...names].sort((left, right) => left.localeCompare(right, 'en'));
}

export const COUNTRY_SELECT_OPTIONS = (() => {
  const countries = englishCountryNames().filter(
    (name) => name !== DEFAULT_NATIONALITY,
  );

  return [
    { value: DEFAULT_NATIONALITY, label: DEFAULT_NATIONALITY },
    ...countries.map((name) => ({ value: name, label: name })),
  ];
})();

export function isNigerianNationality(value?: string | null): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === 'nigeria' || normalized === 'nigerian';
}

export function normalizeResidentNationality(value?: string | null): string {
  if (!value?.trim() || isNigerianNationality(value)) {
    return DEFAULT_NATIONALITY;
  }

  return value.trim();
}

const NIGERIA_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/**
 * Human-friendly Nigeria date: "31 August, 2027".
 * Prefer calendar (UTC) parts for Date values so DB date-only fields do not shift.
 */
export function formatNigeriaFriendlyDate(
  input: Date | string | null | undefined,
): string {
  if (input == null || input === '') {
    return '—';
  }

  let year: number;
  let monthIndex: number;
  let day: number;

  if (typeof input === 'string') {
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.trim());
    if (iso) {
      year = Number(iso[1]);
      monthIndex = Number(iso[2]) - 1;
      day = Number(iso[3]);
    } else {
      const parsed = new Date(input);
      if (Number.isNaN(parsed.getTime())) {
        return '—';
      }
      year = parsed.getUTCFullYear();
      monthIndex = parsed.getUTCMonth();
      day = parsed.getUTCDate();
    }
  } else {
    if (Number.isNaN(input.getTime())) {
      return '—';
    }
    year = input.getUTCFullYear();
    monthIndex = input.getUTCMonth();
    day = input.getUTCDate();
  }

  if (monthIndex < 0 || monthIndex > 11) {
    return '—';
  }

  return `${day} ${NIGERIA_MONTH_NAMES[monthIndex]}, ${year}`;
}
