export interface CalendarReminderEmailParams {
  recipientName: string;
  tenantName: string;
  title: string;
  entryType: string;
  category: string;
  startsAtLabel: string;
  endsAtLabel: string;
  allDay: boolean;
  location: string | null;
  description: string | null;
  minutesBefore: number;
  calendarUrl: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function reminderLeadLabel(minutes: number) {
  if (minutes === 0) return 'at the scheduled start time';
  if (minutes === 1) return '1 minute before start';
  if (minutes < 60) return `${minutes} minutes before start`;
  if (minutes === 60) return '1 hour before start';
  if (minutes === 1440) return '1 day before start';
  if (minutes % 1440 === 0) return `${minutes / 1440} days before start`;
  if (minutes % 60 === 0) return `${minutes / 60} hours before start`;
  return `${minutes} minutes before start`;
}

export function buildCalendarReminderEmailHtml(params: CalendarReminderEmailParams) {
  const title = escapeHtml(params.title);
  const tenantName = escapeHtml(params.tenantName);
  const recipientName = escapeHtml(params.recipientName);
  const startsAt = escapeHtml(params.startsAtLabel);
  const endsAt = escapeHtml(params.endsAtLabel);
  const entryType = escapeHtml(params.entryType);
  const category = escapeHtml(params.category);
  const calendarUrl = escapeHtml(params.calendarUrl);
  const lead = reminderLeadLabel(params.minutesBefore);
  const location = params.location?.trim()
    ? escapeHtml(params.location.trim())
    : null;
  const description = params.description?.trim()
    ? escapeHtml(params.description.trim()).replace(/\n/g, '<br />')
    : null;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reminder: ${title}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 28px 18px;background:linear-gradient(135deg,#991b1b 0%,#dc2626 100%);color:#ffffff;">
              <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.85;">Calendar reminder</p>
              <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:800;">${title}</h1>
              <p style="margin:10px 0 0;font-size:14px;line-height:1.5;opacity:0.92;">Hi ${recipientName}, this is your reminder ${lead}.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;border-spacing:0 10px;">
                <tr>
                  <td style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">When</p>
                    <p style="margin:6px 0 0;font-size:16px;font-weight:700;color:#0f172a;">${startsAt}${params.allDay ? ' · All day' : ''}</p>
                    ${params.allDay ? '' : `<p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ends ${endsAt}</p>`}
                  </td>
                </tr>
                ${
                  location
                    ? `<tr><td style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Location</p>
                    <p style="margin:6px 0 0;font-size:15px;font-weight:600;color:#0f172a;">${location}</p>
                  </td></tr>`
                    : ''
                }
                <tr>
                  <td style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;">
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Details</p>
                    <p style="margin:6px 0 0;font-size:14px;color:#334155;">${entryType} · ${category} · ${tenantName}</p>
                    ${description ? `<p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:#475569;">${description}</p>` : ''}
                  </td>
                </tr>
              </table>
              <p style="margin:24px 0 0;text-align:center;">
                <a href="${calendarUrl}" style="display:inline-block;padding:12px 18px;background:#b91c1c;color:#ffffff;text-decoration:none;border-radius:999px;font-size:14px;font-weight:700;">Open team calendar</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildCalendarReminderEmailText(params: CalendarReminderEmailParams) {
  const lines = [
    `Reminder: ${params.title}`,
    '',
    `Hi ${params.recipientName},`,
    `This is your calendar reminder (${reminderLeadLabel(params.minutesBefore)}).`,
    '',
    `When: ${params.startsAtLabel}${params.allDay ? ' (all day)' : ''}`,
  ];

  if (!params.allDay) {
    lines.push(`Ends: ${params.endsAtLabel}`);
  }
  if (params.location?.trim()) {
    lines.push(`Location: ${params.location.trim()}`);
  }

  lines.push(
    `Type: ${params.entryType} · ${params.category}`,
    `Workspace: ${params.tenantName}`,
  );

  if (params.description?.trim()) {
    lines.push('', params.description.trim());
  }

  lines.push('', `Open calendar: ${params.calendarUrl}`);
  return lines.join('\n');
}
