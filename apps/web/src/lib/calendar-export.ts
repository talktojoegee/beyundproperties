export type CalendarExportEvent = {
  title: string;
  description?: string;
  location?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
};

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function formatGoogleLocalDate(date: Date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function formatGoogleAllDayDate(date: Date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function formatIcsUtcStamp(date: Date) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeIcsText(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function foldIcsLine(line: string) {
  const chunks: string[] = [];
  let rest = line;
  while (rest.length > 75) {
    chunks.push(rest.slice(0, 75));
    rest = ` ${rest.slice(75)}`;
  }
  chunks.push(rest);
  return chunks.join('\r\n');
}

function slugifyFilename(title: string) {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'calendar-event';
}

export function buildGoogleCalendarUrl(event: CalendarExportEvent) {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const dates = event.allDay
    ? `${formatGoogleAllDayDate(start)}/${formatGoogleAllDayDate(addDays(end, 1))}`
    : `${formatGoogleLocalDate(start)}/${formatGoogleLocalDate(end)}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title.trim(),
    dates,
    ctz: timezone,
  });

  if (event.description?.trim()) {
    params.set('details', event.description.trim());
  }
  if (event.location?.trim()) {
    params.set('location', event.location.trim());
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildAppleCalendarIcs(event: CalendarExportEvent) {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}@workspace-engine`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Workspace Engine//Team Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcStamp(new Date())}`,
  ];

  if (event.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${formatGoogleAllDayDate(start)}`);
    lines.push(`DTEND;VALUE=DATE:${formatGoogleAllDayDate(addDays(end, 1))}`);
  } else {
    lines.push(`DTSTART:${formatIcsUtcStamp(start)}`);
    lines.push(`DTEND:${formatIcsUtcStamp(end)}`);
  }

  lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(event.title.trim())}`));

  if (event.description?.trim()) {
    lines.push(
      foldIcsLine(`DESCRIPTION:${escapeIcsText(event.description.trim())}`),
    );
  }
  if (event.location?.trim()) {
    lines.push(foldIcsLine(`LOCATION:${escapeIcsText(event.location.trim())}`));
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadAppleCalendarEvent(event: CalendarExportEvent) {
  const content = buildAppleCalendarIcs(event);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slugifyFilename(event.title)}.ics`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function openGoogleCalendarEvent(event: CalendarExportEvent) {
  window.open(buildGoogleCalendarUrl(event), '_blank', 'noopener,noreferrer');
}

export function canExportCalendarEvent(
  event: Partial<CalendarExportEvent>,
): event is CalendarExportEvent {
  if (!event.title?.trim() || !event.startAt || !event.endAt) {
    return false;
  }
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  return (
    !Number.isNaN(start.getTime()) &&
    !Number.isNaN(end.getTime()) &&
    end >= start
  );
}
