export interface EmployeeWelcomeEmailTemplateParams {
  tenantName: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  loginUrl: string;
  loginEmail: string;
  temporaryPassword: string | null;
  forgotPasswordUrl?: string | null;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeLine(value: string | null | undefined) {
  if (!value) return '';
  return escapeHtml(value);
}

export function buildEmployeeWelcomeEmailHtml(
  params: EmployeeWelcomeEmailTemplateParams,
) {
  const tenantName = escapeHtml(params.tenantName);
  const employeeName = escapeHtml(params.employeeName);
  const employeeNumber = safeLine(params.employeeNumber);
  const departmentName = safeLine(params.departmentName);
  const jobTitle = safeLine(params.jobTitle);
  const loginUrl = escapeHtml(params.loginUrl);
  const loginEmail = escapeHtml(params.loginEmail);
  const forgotPasswordUrl = params.forgotPasswordUrl
    ? escapeHtml(params.forgotPasswordUrl)
    : null;
  const tempPassword = params.temporaryPassword
    ? escapeHtml(params.temporaryPassword)
    : null;

  const preheader = `Your login details for ${params.tenantName} are ready.`;

  const credentialsBlock = tempPassword
    ? `
      <div style="margin-top:20px;padding:18px;border-radius:16px;border:1px solid #fecaca;background:#fff5f5;">
        <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#990000;">Login credentials</p>
        <p style="margin:0;font-size:14px;line-height:1.7;color:#0a0a0a;">
          <strong>Email:</strong> ${loginEmail}<br/>
          <strong>Temporary password:</strong>
          <span style="display:inline-block;margin-top:4px;padding:6px 10px;border-radius:10px;background:#ffffff;border:1px solid #fecaca;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;letter-spacing:0.02em;">${tempPassword}</span>
        </p>
        <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
          Sign in and change this password immediately. Do not share it with anyone.
        </p>
      </div>
    `
    : `
      <div style="margin-top:20px;padding:18px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
        <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#475569;">Your account</p>
        <p style="margin:0;font-size:14px;line-height:1.7;color:#0a0a0a;">
          An account already exists for <strong>${loginEmail}</strong>. Use your current password to sign in.
        </p>
        ${
          forgotPasswordUrl
            ? `<p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#334155;">
          Forgot your password?
          <a href="${forgotPasswordUrl}" style="color:#c00000;font-weight:600;text-decoration:none;">Reset it here</a>
        </p>`
            : ''
        }
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Your login details</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0a0a0a;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
          <tr>
            <td style="padding:8px 8px 16px;">
              <div style="font-size:15px;font-weight:700;letter-spacing:0.02em;color:#ffffff;">${tenantName}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 8px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-radius:20px;overflow:hidden;">
                <tr>
                  <td style="padding:28px 26px 8px;border-bottom:3px solid #c00000;">
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#c00000;">Employee access</p>
                    <h1 style="margin:10px 0 0;font-size:24px;line-height:1.25;color:#0a0a0a;">Welcome, ${employeeName}</h1>
                    <p style="margin:12px 0 0;font-size:14px;line-height:1.7;color:#475569;">
                      Your employee profile is ready in <strong>${tenantName}</strong>. Use the details below to sign in to your workspace.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:22px 26px 8px;">
                    <a href="${loginUrl}" style="display:inline-block;background:#c00000;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:12px;font-weight:700;font-size:14px;">
                      Sign in to workspace
                    </a>
                    <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
                      Or open this link:<br/>
                      <span style="word-break:break-all;color:#c00000;">${loginUrl}</span>
                    </p>
                    ${credentialsBlock}
                    <div style="margin-top:18px;padding:16px;border-radius:14px;border:1px solid #e2e8f0;background:#ffffff;">
                      <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;">Profile summary</p>
                      <p style="margin:0;font-size:14px;line-height:1.7;color:#0f172a;">
                        <strong>Employee number:</strong> ${employeeNumber || '—'}<br/>
                        <strong>Department:</strong> ${departmentName || '—'}<br/>
                        <strong>Job title:</strong> ${jobTitle || '—'}
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 26px 26px;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                      You’re receiving this because an HR admin added you to ${tenantName}. If this wasn’t expected, contact your administrator.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 8px 0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">© ${new Date().getFullYear()} ${tenantName}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildEmployeeWelcomeEmailText(
  params: EmployeeWelcomeEmailTemplateParams,
) {
  const lines: string[] = [];
  lines.push(`Welcome to ${params.tenantName}`);
  lines.push('');
  lines.push(`Hi ${params.employeeName},`);
  lines.push('');
  lines.push(
    `Your employee profile has been created. Sign in here: ${params.loginUrl}`,
  );
  lines.push('');
  lines.push(`Email: ${params.loginEmail}`);
  if (params.temporaryPassword) {
    lines.push(`Temporary password: ${params.temporaryPassword}`);
    lines.push('Change this password immediately after signing in.');
  } else if (params.forgotPasswordUrl) {
    lines.push(
      `If you forgot your password, reset it here: ${params.forgotPasswordUrl}`,
    );
  }
  lines.push('');
  lines.push('Profile summary:');
  lines.push(`- Employee number: ${params.employeeNumber ?? '—'}`);
  lines.push(`- Department: ${params.departmentName ?? '—'}`);
  lines.push(`- Job title: ${params.jobTitle ?? '—'}`);
  lines.push('');
  return lines.join('\n');
}
