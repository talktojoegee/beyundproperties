import { EmailTriggerKey } from '@saas/constants';

type AddonEmailTriggerKey = Extract<
  EmailTriggerKey,
  'addon_subscribe' | 'addon_renew' | 'addon_extend' | 'addon_admin_extend'
>;

export interface AddonEmailVisualTheme {
  accent: string;
  accentSoft: string;
  headline: string;
  badge: string;
}

export const ADDON_EMAIL_THEMES: Record<
  AddonEmailTriggerKey,
  AddonEmailVisualTheme
> = {
  addon_subscribe: {
    accent: '#059669',
    accentSoft: '#ecfdf5',
    headline: 'Your addon is live',
    badge: 'Subscription confirmed',
  },
  addon_renew: {
    accent: '#2563eb',
    accentSoft: '#eff6ff',
    headline: 'Subscription renewed',
    badge: 'Renewal confirmed',
  },
  addon_extend: {
    accent: '#7c3aed',
    accentSoft: '#f5f3ff',
    headline: 'Subscription extended',
    badge: 'Extension confirmed',
  },
  addon_admin_extend: {
    accent: '#d97706',
    accentSoft: '#fffbeb',
    headline: 'Access extended',
    badge: 'Admin extension',
  },
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildAddonSubscriptionEmailHtml(options: {
  triggerKey: AddonEmailTriggerKey;
  preheader?: string | null;
}): string {
  const theme = ADDON_EMAIL_THEMES[options.triggerKey];
  const preheader = escapeHtml(
    options.preheader ??
      '{{actionLabel}} for {{addonName}} on {{tenantName}}. Access through {{periodEnd}}.',
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{{actionLabel}} — {{addonName}}</title>
  <style>
    body { margin:0; padding:0; background:#f4f6fb; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; color:#0f172a; }
    .wrapper { padding:32px 16px; }
    .shell { max-width:620px; margin:0 auto; background:#ffffff; border-radius:24px; overflow:hidden; box-shadow:0 20px 60px rgba(15,23,42,0.08); }
    .hero { padding:32px 32px 24px; background:linear-gradient(135deg, ${theme.accentSoft} 0%, #ffffff 100%); }
    .badge { display:inline-block; padding:6px 12px; border-radius:999px; background:${theme.accent}; color:#fff; font-size:12px; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; }
    h1 { margin:16px 0 8px; font-size:28px; line-height:1.2; }
    .lead { margin:0; color:#475569; font-size:16px; line-height:1.6; }
    .body { padding:8px 32px 32px; }
    .card { border:1px solid #e2e8f0; border-radius:18px; padding:20px; margin-top:20px; background:#fafafa; }
    .row { display:flex; justify-content:space-between; gap:16px; padding:10px 0; border-bottom:1px solid #e2e8f0; font-size:15px; }
    .row:last-child { border-bottom:none; }
    .label { color:#64748b; font-weight:600; }
    .value { color:#0f172a; font-weight:700; text-align:right; }
    .cta { display:inline-block; margin-top:24px; padding:14px 22px; border-radius:14px; background:${theme.accent}; color:#ffffff !important; text-decoration:none; font-weight:700; }
    .secondary { display:inline-block; margin:24px 0 0 12px; color:${theme.accent}; text-decoration:none; font-weight:600; }
    .footer { padding:0 32px 32px; color:#64748b; font-size:13px; line-height:1.6; }
    .preheader { display:none !important; visibility:hidden; opacity:0; color:transparent; height:0; width:0; overflow:hidden; }
  </style>
</head>
<body>
  <div class="preheader">${preheader}</div>
  <div class="wrapper">
    <div class="shell">
      <div class="hero">
        <span class="badge">${theme.badge}</span>
        <h1>${theme.headline}</h1>
        <p class="lead">Hi {{customerName}}, your <strong>{{addonName}}</strong> addon for <strong>{{tenantName}}</strong> is ready. Here is your receipt and access summary.</p>
      </div>
      <div class="body">
        <div class="card">
          <div class="row"><span class="label">Workspace</span><span class="value">{{tenantName}}</span></div>
          <div class="row"><span class="label">Addon</span><span class="value">{{addonName}}</span></div>
          <div class="row"><span class="label">Billing term</span><span class="value">{{termLabel}}</span></div>
          <div class="row"><span class="label">Amount paid</span><span class="value">{{amountFormatted}}</span></div>
          <div class="row"><span class="label">Access starts</span><span class="value">{{periodStart}}</span></div>
          <div class="row"><span class="label">Access ends</span><span class="value">{{periodEnd}}</span></div>
        </div>
        <a class="cta" href="{{dashboardUrl}}">Open dashboard</a>
        <a class="secondary" href="{{marketplaceUrl}}">Browse addons</a>
      </div>
      <div class="footer">
        <p>Need help getting started? Reply to this email or contact {{supportEmail}}.</p>
        <p>— The {{appName}} team</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildAddonSubscriptionEmailText(
  triggerKey: AddonEmailTriggerKey,
): string {
  const theme = ADDON_EMAIL_THEMES[triggerKey];
  return `${theme.headline}

Hi {{customerName}},

Your {{addonName}} addon for {{tenantName}} is confirmed.

Workspace: {{tenantName}}
Addon: {{addonName}}
Term: {{termLabel}}
Amount: {{amountFormatted}}
Access: {{periodStart}} to {{periodEnd}}

Open dashboard: {{dashboardUrl}}
Browse addons: {{marketplaceUrl}}

Need help? Contact {{supportEmail}}.

— {{appName}}`;
}

export function defaultAddonEmailSubject(
  triggerKey: AddonEmailTriggerKey,
): string {
  switch (triggerKey) {
    case 'addon_subscribe':
      return '{{addonName}} is now active on {{tenantName}}';
    case 'addon_renew':
      return '{{addonName}} renewed for {{termLabel}}';
    case 'addon_extend':
      return '{{addonName}} extended through {{periodEnd}}';
    case 'addon_admin_extend':
      return '{{addonName}} access extended on {{tenantName}}';
  }
}

export function defaultAddonEmailPreheader(
  triggerKey: AddonEmailTriggerKey,
): string {
  switch (triggerKey) {
    case 'addon_subscribe':
      return 'Welcome aboard — your addon is ready to use.';
    case 'addon_renew':
      return 'Your renewal is confirmed. No interruption to your workflow.';
    case 'addon_extend':
      return 'Extra time added to your subscription — keep building without gaps.';
    case 'addon_admin_extend':
      return 'Your workspace admin extended addon access for you.';
  }
}
