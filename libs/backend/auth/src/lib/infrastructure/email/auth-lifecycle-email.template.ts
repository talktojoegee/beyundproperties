import type { AuthEmailTriggerKey } from '@saas/constants';

function shell(params: {
  preheader: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrlTag: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrlTag?: string;
  footerNote: string;
}): string {
  const secondaryCta =
    params.secondaryCtaLabel && params.secondaryCtaUrlTag
      ? `
                      <a href="${params.secondaryCtaUrlTag}" style="display:inline-block;margin-left:10px;background:#ffffff;color:#c00000;text-decoration:none;padding:12px 18px;border-radius:14px;font-weight:700;font-size:14px;border:1px solid #fecaca;">
                        ${params.secondaryCtaLabel}
                      </a>`
      : '';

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
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;">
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
                    <p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:rgba(255,255,255,0.9);">${params.subtitle ?? 'Workspace · {{tenantName}}'}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 26px 10px;">
                    ${params.bodyHtml}
                    <div style="margin-top:26px;">
                      <a href="${params.ctaUrlTag}" style="display:inline-block;background:#c00000;color:#ffffff;text-decoration:none;padding:13px 20px;border-radius:14px;font-weight:700;font-size:14px;">
                        ${params.ctaLabel}
                      </a>${secondaryCta}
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

function featureRow(title: string, body: string): string {
  return `
    <tr>
      <td style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
        <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">${title}</p>
        <p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#475569;">${body}</p>
      </td>
    </tr>
    <tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>`;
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
  return 'Your {{tenantName}} workspace is live. Explore the marketplace, subscribe to addons, and grow at your pace.';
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
    subtitle: '{{tenantName}} · {{industryName}}',
    bodyHtml: `
      <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
        Hi {{firstName}},
      </p>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.7;color:#334155;">
        Welcome to <strong>{{tenantName}}</strong> on {{appName}}. Your workspace is live and ready for your team — start lean, then add the capabilities you need as you grow.
      </p>

      <div style="margin-top:20px;padding:16px 18px;border-radius:16px;background:linear-gradient(135deg,#fff7ed 0%,#ffffff 100%);border:1px solid #ffedd5;">
        <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#c2410c;">Trial access</p>
        <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#9a3412;">
          You have <strong>{{trialDays}} days</strong> to explore core tools, invite teammates, and try marketplace addons before you subscribe.
        </p>
      </div>

      <p style="margin:24px 0 10px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">
        Get started in three steps
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        ${featureRow(
          '1. Open your dashboard',
          'Set up your profile, invite your team, and review the modules already available in your workspace.',
        )}
        ${featureRow(
          '2. Browse the marketplace',
          'Discover addons for HR, CRM, accounting, logistics, content, and more — install only what fits your business.',
        )}
        ${featureRow(
          '3. Subscribe when you’re ready',
          'Choose a billing term for each addon from Billing. Activate, renew, or extend subscriptions anytime.',
        )}
      </table>

      <div style="margin-top:8px;padding:18px;border-radius:16px;border:1px solid #e2e8f0;background:#f8fafc;">
        <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">Need more features?</p>
        <p style="margin:8px 0 0;font-size:13px;line-height:1.65;color:#475569;">
          Visit the <a href="{{marketplaceUrl}}" style="color:#c00000;font-weight:600;text-decoration:none;">Marketplace</a> to explore and install addons.
          Manage plans, renewals, and checkout from
          <a href="{{billingUrl}}" style="color:#c00000;font-weight:600;text-decoration:none;">Billing</a>.
        </p>
      </div>
    `,
    ctaLabel: 'Open dashboard',
    ctaUrlTag: '{{dashboardUrl}}',
    secondaryCtaLabel: 'Browse marketplace',
    secondaryCtaUrlTag: '{{marketplaceUrl}}',
    footerNote:
      'Sign in anytime at {{loginUrl}}. Prefer billing first? {{billingUrl}}. Questions? Reply to this email or contact {{supportEmail}}.',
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
    'Get started:',
    '1. Open your dashboard and invite your team',
    '2. Browse the marketplace for addons that fit your business',
    '3. Subscribe from Billing when you are ready to activate paid features',
    '',
    'Open dashboard: {{dashboardUrl}}',
    'Marketplace: {{marketplaceUrl}}',
    'Billing / subscribe: {{billingUrl}}',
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
  'marketplaceUrl',
  'billingUrl',
  'trialDays',
  'appName',
  'supportEmail',
] as const;
