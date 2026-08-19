export interface EmployeeWelcomeEmailTemplateParams {
  tenantName: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  loginUrl: string;
  loginEmail: string;
  temporaryPassword: string | null;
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
  const tempPassword = params.temporaryPassword
    ? escapeHtml(params.temporaryPassword)
    : null;

  const preheader = `Your ${tenantName} employee profile is ready.`;

  const credentialsBlock = tempPassword
    ? `
      <div style="margin-top:18px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
        <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#475569;">Login details</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#0f172a;">
          <strong>Email:</strong> ${loginEmail}<br/>
          <strong>Temporary password:</strong> ${tempPassword}
        </p>
        <p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
          For security, please change your password after signing in.
        </p>
      </div>
    `
    : `
      <div style="margin-top:18px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
        <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#475569;">Login details</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#0f172a;">
          <strong>Email:</strong> ${loginEmail}
        </p>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Welcome</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,'Apple Color Emoji','Segoe UI Emoji';">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0f172a;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;">
          <tr>
            <td style="padding:12px 8px;">
              <div style="display:inline-flex;align-items:center;gap:10px;">
                <div style="width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#7c3aed,#2563eb);box-shadow:0 10px 24px rgba(37,99,235,0.25);"></div>
                <div style="font-size:14px;font-weight:700;letter-spacing:0.02em;color:#e2e8f0;">${tenantName}</div>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:0 8px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(2,6,23,0.35);">
                <tr>
                  <td style="padding:28px 26px 10px;">
                    <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#6366f1;">Welcome</p>
                    <h1 style="margin:12px 0 0;font-size:24px;line-height:1.2;color:#0f172a;">Hi ${employeeName},</h1>
                    <p style="margin:12px 0 0;font-size:14px;line-height:1.7;color:#334155;">
                      Your employee profile has been created in <strong>${tenantName}</strong>. You can sign in to view your details and access shared files.
                    </p>

                    <div style="margin-top:18px;">
                      <a href="${loginUrl}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#ffffff;text-decoration:none;padding:12px 16px;border-radius:14px;font-weight:700;font-size:14px;">
                        Sign in
                      </a>
                      <p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
                        If the button doesn’t work, copy and paste this link:<br/>
                        <span style="word-break:break-all;color:#2563eb;">${loginUrl}</span>
                      </p>
                    </div>

                    ${credentialsBlock}

                    <div style="margin-top:18px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#ffffff;">
                      <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#475569;">Profile summary</p>
                      <p style="margin:0;font-size:14px;line-height:1.7;color:#0f172a;">
                        <strong>Employee number:</strong> ${employeeNumber || '—'}<br/>
                        <strong>Department:</strong> ${departmentName || '—'}<br/>
                        <strong>Job title:</strong> ${jobTitle || '—'}
                      </p>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="padding:18px 26px 26px;border-top:1px solid #eef2f7;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                      You’re receiving this email because an HR admin created your profile in ${tenantName}.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 8px 0;text-align:center;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                © ${new Date().getFullYear()} ${tenantName}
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

export function buildEmployeeWelcomeEmailText(
  params: EmployeeWelcomeEmailTemplateParams,
) {
  const lines: string[] = [];
  lines.push(`Welcome to ${params.tenantName}`);
  lines.push('');
  lines.push(`Hi ${params.employeeName},`);
  lines.push('');
  lines.push(
    `Your employee profile has been created in ${params.tenantName}. Sign in using:`,
  );
  lines.push(params.loginUrl);
  lines.push('');
  lines.push(`Email: ${params.loginEmail}`);
  if (params.temporaryPassword) {
    lines.push(`Temporary password: ${params.temporaryPassword}`);
    lines.push('Please change your password after signing in.');
  }
  lines.push('');
  lines.push('Profile summary:');
  lines.push(`- Employee number: ${params.employeeNumber ?? '—'}`);
  lines.push(`- Department: ${params.departmentName ?? '—'}`);
  lines.push(`- Job title: ${params.jobTitle ?? '—'}`);
  lines.push('');
  return lines.join('\n');
}

