const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseWorkTimeToMinutes(time: string) {
  if (!TIME_PATTERN.test(time)) {
    return null;
  }
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function computeStandardWorkMinutes(workDayStart: string, workDayEnd: string) {
  const start = parseWorkTimeToMinutes(workDayStart);
  const end = parseWorkTimeToMinutes(workDayEnd);
  if (start == null || end == null || end <= start) {
    return 8 * 60;
  }
  return end - start;
}

export function formatWorkDayLabel(workDayStart: string, workDayEnd: string) {
  const hours = computeStandardWorkMinutes(workDayStart, workDayEnd) / 60;
  const rounded =
    Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, '');
  return `${rounded}h (${workDayStart} – ${workDayEnd})`;
}

export function currentMinutesInTimezone(timezone: string, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(
    parts.find((part) => part.type === 'minute')?.value ?? 0,
  );
  return hour * 60 + minute;
}

export function isWithinWorkHours(
  workDayStart: string,
  workDayEnd: string,
  timezone: string,
  now = new Date(),
) {
  const start = parseWorkTimeToMinutes(workDayStart);
  const end = parseWorkTimeToMinutes(workDayEnd);
  if (start == null || end == null || end <= start) {
    return true;
  }
  const current = currentMinutesInTimezone(timezone, now);
  return current >= start && current <= end;
}

export function normalizeClientIp(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^::ffff:/, '');
}

function ipv4ToInt(ip: string) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => part < 0 || part > 255)) {
    return null;
  }
  return (
    (((parts[0] << 24) >>> 0) +
      (parts[1] << 16) +
      (parts[2] << 8) +
      parts[3]) >>>
    0
  );
}

function ipv4InCidr(ip: string, cidr: string) {
  const [network, prefixValue] = cidr.split('/');
  const prefix = Number(prefixValue);
  if (!network || Number.isNaN(prefix) || prefix < 0 || prefix > 32) {
    return false;
  }
  const ipInt = ipv4ToInt(ip);
  const networkInt = ipv4ToInt(network);
  if (ipInt == null || networkInt == null) {
    return false;
  }
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (networkInt & mask);
}

export function ipMatchesAllowed(clientIp: string, allowedRules: string[]) {
  const normalizedIp = normalizeClientIp(clientIp);
  if (!normalizedIp) {
    return false;
  }

  for (const rule of allowedRules) {
    const trimmed = rule.trim();
    if (!trimmed) continue;
    if (trimmed.includes('/')) {
      if (ipv4InCidr(normalizedIp, trimmed)) {
        return true;
      }
      continue;
    }
    if (normalizedIp === trimmed) {
      return true;
    }
  }

  return false;
}

export function resolveClientIp(headers: {
  'x-forwarded-for'?: string | string[];
  'x-real-ip'?: string | string[];
}, fallbackIp?: string) {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return normalizeClientIp(forwarded.split(',')[0]);
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return normalizeClientIp(forwarded[0]);
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return normalizeClientIp(realIp);
  }
  if (Array.isArray(realIp) && realIp[0]) {
    return normalizeClientIp(realIp[0]);
  }
  return normalizeClientIp(fallbackIp);
}
