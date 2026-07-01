/** Format ISO date (YYYY-MM-DD or datetime) as DD/MM/YYYY */
export function formatDisplayDate(
  iso: string | null | undefined,
  fallback = '—',
): string {
  if (!iso) {
    return fallback;
  }

  const datePart = iso.slice(0, 10);
  const [year, month, day] = datePart.split('-');
  if (!year || !month || !day) {
    return iso;
  }

  return `${day}/${month}/${year}`;
}

/** Format ISO datetime as DD/MM/YYYY, HH:MM */
export function formatDisplayDateTime(
  iso: string | null | undefined,
  fallback = '—',
): string {
  if (!iso) {
    return fallback;
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return formatDisplayDate(iso, fallback);
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${day}/${month}/${year}, ${hours}:${minutes}`;
}
