export interface LogisticsNotifyEmailParams {
  recipientName: string;
  tenantName: string;
  subject: string;
  message: string;
  trackingNumber?: string | null;
  statusLabel?: string | null;
  trackUrl?: string | null;
  roleLabel?: string | null;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMessageHtml(message: string) {
  return escapeHtml(message).replace(/\n/g, '<br />');
}

export function buildLogisticsNotifyEmailHtml(
  params: LogisticsNotifyEmailParams,
) {
  const recipientName = escapeHtml(params.recipientName);
  const tenantName = escapeHtml(params.tenantName);
  const subject = escapeHtml(params.subject);
  const messageHtml = formatMessageHtml(params.message);
  const tracking = params.trackingNumber
    ? escapeHtml(params.trackingNumber)
    : null;
  const statusLabel = params.statusLabel
    ? escapeHtml(params.statusLabel)
    : null;
  const trackUrl = params.trackUrl ? escapeHtml(params.trackUrl) : null;
  const roleLabel = params.roleLabel ? escapeHtml(params.roleLabel) : null;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#e11d48,#be123c);padding:24px 28px;">
              <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(255,255,255,0.85);font-weight:600;">
                ${tenantName}
              </p>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700;">
                ${subject}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                Hello ${recipientName},
              </p>
              ${
                roleLabel
                  ? `<p style="margin:0 0 16px;font-size:13px;color:#64748b;">This update is for you as the <strong style="color:#0f172a;">${roleLabel}</strong>.</p>`
                  : ''
              }
              <div style="margin:0 0 20px;padding:16px 18px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#0f172a;">
                  ${messageHtml}
                </p>
              </div>
              ${
                tracking || statusLabel
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;">
                <tr>
                  ${
                    tracking
                      ? `<td style="padding:12px 14px;background:#fff1f2;border-radius:10px;border:1px solid #fecdd3;">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#be123c;font-weight:600;">Tracking</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#9f1239;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">${tracking}</p>
                  </td>`
                      : ''
                  }
                  ${tracking && statusLabel ? `<td width="12"></td>` : ''}
                  ${
                    statusLabel
                      ? `<td style="padding:12px 14px;background:#ecfdf5;border-radius:10px;border:1px solid #a7f3d0;">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#047857;font-weight:600;">Status</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:700;color:#065f46;">${statusLabel}</p>
                  </td>`
                      : ''
                  }
                </tr>
              </table>`
                  : ''
              }
              ${
                trackUrl
                  ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 8px;">
                <tr>
                  <td style="border-radius:10px;background:#e11d48;">
                    <a href="${trackUrl}" style="display:inline-block;padding:12px 20px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                      Track shipment
                    </a>
                  </td>
                </tr>
              </table>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 24px;border-top:1px solid #e2e8f0;background:#f8fafc;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;">
                Sent by ${tenantName} logistics. Please do not reply to this email unless instructed.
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

export function buildLogisticsNotifyEmailText(
  params: LogisticsNotifyEmailParams,
) {
  const lines = [`Hello ${params.recipientName},`, '', params.message];
  if (params.trackingNumber) {
    lines.push('', `Tracking: ${params.trackingNumber}`);
  }
  if (params.statusLabel) {
    lines.push(`Status: ${params.statusLabel}`);
  }
  if (params.trackUrl) {
    lines.push('', `Track: ${params.trackUrl}`);
  }
  lines.push('', `— ${params.tenantName}`);
  return lines.join('\n');
}
