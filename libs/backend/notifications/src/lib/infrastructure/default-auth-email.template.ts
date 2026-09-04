import type { AuthEmailTriggerKey } from '@saas/constants';

function shell(params: {
  preheader: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrlTag: string;
  footerNote: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${params.title}</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,'Apple Color Emoji','Segoe UI Emoji';">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${params.preheader}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#0f172a;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;">
          <tr>
            <td style="padding:12px 8px;">
              <div style="font-size:14px;font-weight:700;letter-spacing:0.02em;color:#e2e8f0;">{{appName}}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 8px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(2,6,23,0.35);">
                <tr>
                  <td style="background:linear-gradient(135deg,#c00000 0%,#9f1239 100%);padding:28px 26px;">
                    <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:rgba(255,255,255,0.85);">${params.eyebrow}</p>
                    <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;color:#ffffff;">${params.title}</h1>
                    <p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:rgba(255,255,255,0.9);">Workspace · {{tenantName}}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 26px 10px;">
                    ${params.bodyHtml}
                    <div style="margin-top:24px;">
                      <a href="${params.ctaUrlTag}" style="display:inline-block;background:#c00000;color:#ffffff;text-decoration:none;padding:13px 20px;border-radius:14px;font-weight:700;font-size:14px;">
                        ${params.ctaLabel}
                      </a>
                      <p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
                        If the button doesn't work, copy and paste this link:<br/>
                        <span style="word-break:break-all;color:#c00000;">${params.ctaUrlTag}</span>
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 26px 26px;border-top:1px solid #eef2f7;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                      ${params.footerNote}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 8px 0;text-align:center;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                Sent by {{appName}} · Need help? {{supportEmail}}<br/>
                &copy; ${new Date().getFullYear()} {{appName}}. All rights reserved.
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

export function defaultAuthEmailSubject(
  triggerKey: AuthEmailTriggerKey,
): string {
  if (triggerKey === 'auth_verify_email') {
    return 'Verify your email for {{tenantName}}';
  }
  return 'Welcome to {{tenantName}} — your workspace is ready';
}

export function defaultAuthEmailPreheader(
  triggerKey: AuthEmailTriggerKey,
): string {
  if (triggerKey === 'auth_verify_email') {
    return 'Confirm your email to unlock {{tenantName}} on {{appName}}.';
  }
  return 'Your {{tenantName}} workspace is live. Start building with flexible tools that grow with you.';
}

export function buildAuthLifecycleEmailHtml(
  triggerKey: AuthEmailTriggerKey,
): string {
  if (triggerKey === 'auth_verify_email') {
    return shell({
      preheader: defaultAuthEmailPreheader(triggerKey),
      eyebrow: 'Email verification',
      title: 'Confirm it’s you',
      bodyHtml: `
        <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
          Hi {{firstName}},
        </p>
        <p style="margin:14px 0 0;font-size:15px;line-height:1.7;color:#334155;">
          Thanks for creating <strong>{{tenantName}}</strong> on {{appName}}. Verify your email to secure the account and finish setup.
        </p>
        <div style="margin-top:18px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
          <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
            This link expires in <strong>24 hours</strong>. If you didn’t create this workspace, you can ignore this message.
          </p>
        </div>
      `,
      ctaLabel: 'Verify email',
      ctaUrlTag: '{{verifyUrl}}',
      footerNote:
        'For your security, never share this link. Anyone with it can verify access to your workspace.',
    });
  }

  return shell({
    preheader: defaultAuthEmailPreheader(triggerKey),
    eyebrow: 'Welcome aboard',
    title: 'Your workspace is ready',
    bodyHtml: `
      <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
        Hi {{firstName}},
      </p>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.7;color:#334155;">
        Welcome to <strong>{{tenantName}}</strong>. You’ve got a flexible workspace built for progress — start with what you need, then extend capabilities as you grow.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:18px;">
        <tr>
          <td style="padding:12px 14px;border-radius:14px;background:#fff7ed;border:1px solid #ffedd5;">
            <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#c2410c;">Industry</p>
            <p style="margin:6px 0 0;font-size:14px;font-weight:600;color:#9a3412;">{{industryName}}</p>
          </td>
        </tr>
      </table>
      <div style="margin-top:18px;padding:16px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
        <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">
          Your trial includes <strong>{{trialDays}} days</strong> to explore. Jump into the dashboard, invite your team, and install addons from the marketplace.
        </p>
      </div>
    `,
    ctaLabel: 'Open dashboard',
    ctaUrlTag: '{{dashboardUrl}}',
    footerNote:
      'You can also sign in anytime at {{loginUrl}}. Questions? Reply to this email or contact {{supportEmail}}.',
  });
}

export function buildAuthLifecycleEmailText(
  triggerKey: AuthEmailTriggerKey,
): string {
  if (triggerKey === 'auth_verify_email') {
    return [
      'Verify your email',
      '',
      'Hi {{firstName}},',
      '',
      'Thanks for creating {{tenantName}} on {{appName}}.',
      'Verify your email: {{verifyUrl}}',
      '',
      'This link expires in 24 hours.',
      '',
      '— {{appName}}',
    ].join('\n');
  }

  return [
    'Welcome to {{tenantName}}',
    '',
    'Hi {{firstName}},',
    '',
    'Your workspace is ready on {{appName}}.',
    'Industry: {{industryName}}',
    'Trial: {{trialDays}} days',
    '',
    'Open dashboard: {{dashboardUrl}}',
    'Sign in: {{loginUrl}}',
    '',
    'Need help? {{supportEmail}}',
    '',
    '— {{appName}}',
  ].join('\n');
}

export const AUTH_EMAIL_VARIABLES = [
  'firstName',
  'lastName',
  'customerName',
  'customerEmail',
  'tenantName',
  'industryName',
  'verifyUrl',
  'loginUrl',
  'dashboardUrl',
  'trialDays',
  'appName',
  'supportEmail',
] as const;
