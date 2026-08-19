export interface PasswordResetEmailParams {
  resetUrl: string;
  tenantName: string;
  appName: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPasswordResetEmailHtml(params: PasswordResetEmailParams) {
  const safeUrl = escapeHtml(params.resetUrl);
  const tenantName = escapeHtml(params.tenantName);
  const appName = escapeHtml(params.appName);
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Reset your password</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,'Apple Color Emoji','Segoe UI Emoji';">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    Use this link within 1 hour to set a new password for ${tenantName}.
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0f172a;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;">
          <tr>
            <td style="padding:12px 8px;">
              <div style="font-size:14px;font-weight:700;letter-spacing:0.02em;color:#e2e8f0;">${tenantName}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 8px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(2,6,23,0.35);">
                <tr>
                  <td style="padding:28px 26px 10px;">
                    <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#c00000;">Password reset</p>
                    <h1 style="margin:12px 0 0;font-size:24px;line-height:1.2;color:#0f172a;">Set a new password</h1>
                    <p style="margin:12px 0 0;font-size:14px;line-height:1.7;color:#334155;">
                      We received a request to reset the password for your <strong>${tenantName}</strong> account. Click the button below to choose a new password. This link expires in 1 hour.
                    </p>
                    <div style="margin-top:22px;">
                      <a href="${safeUrl}" style="display:inline-block;background:#c00000;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:14px;font-weight:700;font-size:14px;">
                        Reset password
                      </a>
                      <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
                        If the button doesn't work, copy and paste this link:<br/>
                        <span style="word-break:break-all;color:#c00000;">${safeUrl}</span>
                      </p>
                    </div>
                    <div style="margin-top:22px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
                      <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
                        If you didn't request this, you can ignore this email. Your password will stay the same.
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 26px 26px;border-top:1px solid #eef2f7;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                      For your security, never share this link. Anyone with it can change your password.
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

export function buildPasswordResetEmailText(params: PasswordResetEmailParams) {
  return [
    `Reset your ${params.tenantName} password`,
    '',
    `We received a request to reset the password for your ${params.tenantName} account.`,
    'Open this link within 1 hour to choose a new password:',
    params.resetUrl,
    '',
    "If you didn't request this, you can ignore this email. Your password will stay the same.",
    '',
    'Never share this link. Anyone with it can change your password.',
    '',
    `Powered by ${params.appName}`,
  ].join('\n');
}
