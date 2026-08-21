export interface TenancyReminderEmailParams {
  workspaceName: string;
  appName: string;
  recipientName: string;
  subjectLabel: string;
  headline: string;
  bodyText: string;
  meta?: Array<{ label: string; value: string }>;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function bodyToHtml(bodyText: string) {
  return bodyText
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = paragraph
        .split('\n')
        .map((line) => escapeHtml(line))
        .join('<br />');
      return `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">${lines || '&nbsp;'}</p>`;
    })
    .join('');
}

export function buildTenancyReminderEmailHtml(
  params: TenancyReminderEmailParams,
) {
  const workspaceName = escapeHtml(params.workspaceName);
  const appName = escapeHtml(params.appName);
  const recipientName = escapeHtml(params.recipientName);
  const subjectLabel = escapeHtml(params.subjectLabel);
  const headline = escapeHtml(params.headline);
  const year = new Date().getFullYear();
  const bodyHtml = bodyToHtml(params.bodyText);
  const metaRows = (params.meta ?? [])
    .map(
      (item) => `
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #eef2f7;">
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748b;">${escapeHtml(item.label)}</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#0f172a;">${escapeHtml(item.value)}</p>
                  </td>
                </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${headline}</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    Hi ${recipientName}, ${headline}.
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0f172a;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;">
          <tr>
            <td style="padding:12px 8px;">
              <div style="font-size:14px;font-weight:700;letter-spacing:0.02em;color:#e2e8f0;">${workspaceName}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 8px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(2,6,23,0.35);">
                <tr>
                  <td style="padding:28px 26px 18px;background:linear-gradient(135deg,#7f1d1d 0%,#c00000 55%,#dc2626 100%);color:#ffffff;">
                    <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;opacity:0.85;">${subjectLabel}</p>
                    <h1 style="margin:10px 0 0;font-size:26px;line-height:1.25;font-weight:800;">${headline}</h1>
                    <p style="margin:12px 0 0;font-size:15px;line-height:1.6;opacity:0.95;">For ${recipientName}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:26px 26px 8px;">
                    ${bodyHtml}
                  </td>
                </tr>
                ${
                  metaRows
                    ? `<tr>
                  <td style="padding:0 26px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#f8fafc;">
                      ${metaRows}
                    </table>
                  </td>
                </tr>`
                    : ''
                }
                <tr>
                  <td style="padding:8px 26px 26px;border-top:1px solid #eef2f7;">
                    <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#64748b;">
                      Warm regards,<br />
                      <strong style="color:#0f172a;">${workspaceName}</strong>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 8px 0;text-align:center;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                Powered by ${appName} · © ${year}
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

export function buildTenancyReminderEmailText(
  params: TenancyReminderEmailParams,
) {
  const meta = (params.meta ?? [])
    .map((item) => `${item.label}: ${item.value}`)
    .join('\n');

  return [
    params.headline,
    '',
    `Dear ${params.recipientName},`,
    '',
    params.bodyText,
    meta ? `\n${meta}` : '',
    '',
    'Warm regards,',
    params.workspaceName,
    '',
    `Powered by ${params.appName}`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}
