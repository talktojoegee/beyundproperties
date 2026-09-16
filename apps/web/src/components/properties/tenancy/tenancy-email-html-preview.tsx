'use client';

import { buildTenancyReminderEmailHtml } from '@saas/constants';
import { useAuth } from '@saas/web-auth';
import { Button, Dialog } from '@saas/ui';
import { Eye } from 'lucide-react';
import { useMemo, useState } from 'react';

export type TenancyEmailPreviewKind = 'renewal' | 'rent_due' | 'welcome';

const SAMPLE_VARS = {
  tenantName: 'Ada Okonkwo',
  propertyUnit: 'Block A · Unit 12',
  startDate: '1 September, 2026',
  endDate: '31 August, 2027',
  rentAmount: '1,200,000',
  depositAmount: '200,000',
  balanceDue: '350,000',
} as const;

const DEFAULT_BODIES: Record<TenancyEmailPreviewKind, string> = {
  renewal:
    'Dear {{tenantName}},\n\nYour lease for {{propertyUnit}} is due for renewal on {{endDate}}.\nPlease contact us to discuss renewal terms.\n\nWe look forward to continuing your tenancy.',
  rent_due:
    'Dear {{tenantName}},\n\nThis is a reminder that ₦{{balanceDue}} remains outstanding on your annual rent for {{propertyUnit}}.\n\nPlease arrange payment at your earliest convenience. If you have already paid, kindly disregard this notice.',
  welcome:
    'Dear {{tenantName}},\n\nWelcome to {{propertyUnit}}. Your tenancy starts on {{startDate}}.\n\nAnnual rent: ₦{{rentAmount}}\nSecurity deposit: ₦{{depositAmount}}\n\nIf you have any questions, reply to this email and we will be glad to help.',
};

const KIND_COPY: Record<
  TenancyEmailPreviewKind,
  { label: string; subjectLabel: string; headline: string }
> = {
  renewal: {
    label: 'Renewal',
    subjectLabel: 'Lease renewal',
    headline: `Lease renewal for ${SAMPLE_VARS.propertyUnit}`,
  },
  rent_due: {
    label: 'Rent due',
    subjectLabel: 'Rent reminder',
    headline: `Rent balance for ${SAMPLE_VARS.propertyUnit}`,
  },
  welcome: {
    label: 'Welcome',
    subjectLabel: 'Welcome',
    headline: `Welcome to ${SAMPLE_VARS.propertyUnit}`,
  },
};

function applyTemplate(template: string, vars: Record<string, string>) {
  return template.replace(
    /\{\{(\w+)\}\}/g,
    (_, key: string) => vars[key] ?? '',
  );
}

function resolveMeta(kind: TenancyEmailPreviewKind) {
  if (kind === 'renewal') {
    return [
      { label: 'Unit', value: SAMPLE_VARS.propertyUnit },
      { label: 'Renewal date', value: SAMPLE_VARS.endDate },
    ];
  }
  if (kind === 'welcome') {
    return [
      { label: 'Unit', value: SAMPLE_VARS.propertyUnit },
      { label: 'Start date', value: SAMPLE_VARS.startDate },
      { label: 'Annual rent', value: `₦${SAMPLE_VARS.rentAmount}` },
      { label: 'Deposit', value: `₦${SAMPLE_VARS.depositAmount}` },
    ];
  }
  return [
    { label: 'Unit', value: SAMPLE_VARS.propertyUnit },
    { label: 'Balance due', value: `₦${SAMPLE_VARS.balanceDue}` },
  ];
}

export function TenancyEmailHtmlPreviewButton({
  kind,
  body,
  subject,
}: {
  kind: TenancyEmailPreviewKind;
  body: string;
  subject: string;
}) {
  const [open, setOpen] = useState(false);
  const { tenant } = useAuth();
  const workspaceName = tenant?.name?.trim() || 'Property Management';
  const appName = 'Workspace Engine';
  const copy = KIND_COPY[kind];

  const previewHtml = useMemo(() => {
    const bodyText = applyTemplate(
      body.trim() || DEFAULT_BODIES[kind],
      SAMPLE_VARS,
    );
    return buildTenancyReminderEmailHtml({
      workspaceName,
      appName,
      recipientName: SAMPLE_VARS.tenantName,
      subjectLabel: copy.subjectLabel,
      headline: copy.headline,
      bodyText,
      meta: resolveMeta(kind),
    });
  }, [body, kind, workspaceName, copy.headline, copy.subjectLabel]);

  const previewSubject = applyTemplate(
    subject.trim() ||
      (kind === 'renewal'
        ? 'Lease renewal reminder — {{propertyUnit}}'
        : kind === 'welcome'
          ? 'Welcome — {{propertyUnit}} tenancy'
          : 'Rent balance reminder — {{propertyUnit}}'),
    SAMPLE_VARS,
  );

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Eye className="size-3.5" />
        Preview HTML
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`${copy.label} email preview`}
        description={`Subject: ${previewSubject}`}
        size="2xl"
        className="max-h-[90vh]"
      >
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          <iframe
            title={`${copy.label} email HTML preview`}
            srcDoc={previewHtml}
            className="h-[min(70vh,640px)] w-full bg-slate-950"
            sandbox=""
          />
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Sample data is used for variables like tenant name and unit. The live
          email uses the same HTML layout with real lease details.
        </p>
      </Dialog>
    </>
  );
}
