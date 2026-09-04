'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useTenancySettings,
  useUpdateTenancySettings,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Input,
  Textarea,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { TenancyEmailHtmlPreviewButton } from './tenancy-email-html-preview';

const TEMPLATE_VARIABLES =
  '{{tenantName}}, {{propertyUnit}}, {{endDate}}, {{balanceDue}}, {{rentAmount}}, {{depositAmount}}, {{startDate}}';

type SettingsFormState = {
  renewalReminderDays: string;
  rentDueReminderDays: string;
  noticePeriodDays: string;
  defaultLeaseTermMonths: string;
  postPaymentsToLedger: boolean;
  emailRenewalSubject: string;
  emailRenewalBody: string;
  emailRentDueSubject: string;
  emailRentDueBody: string;
  emailWelcomeSubject: string;
  emailWelcomeBody: string;
  smsRenewalTemplate: string;
  smsRentDueTemplate: string;
  smsWelcomeTemplate: string;
};

const EMPTY_FORM: SettingsFormState = {
  renewalReminderDays: '90',
  rentDueReminderDays: '7',
  noticePeriodDays: '30',
  defaultLeaseTermMonths: '12',
  postPaymentsToLedger: false,
  emailRenewalSubject: '',
  emailRenewalBody: '',
  emailRentDueSubject: '',
  emailRentDueBody: '',
  emailWelcomeSubject: '',
  emailWelcomeBody: '',
  smsRenewalTemplate: '',
  smsRentDueTemplate: '',
  smsWelcomeTemplate: '',
};

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="border-b border-slate-200/80 px-5 py-4 dark:border-slate-700/80">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </CardHeader>
      <CardBody className="space-y-4 p-5">{children}</CardBody>
    </Card>
  );
}

export function TenancySettingsPanel() {
  const { data, isLoading } = useTenancySettings();
  const updateSettings = useUpdateTenancySettings();
  const { hasAccess: hasBulkSms, isLoading: bulkSmsLoading } = useAddonAccess(
    ADDON_SLUGS.BULK_SMS,
  );
  const [form, setForm] = useState<SettingsFormState>(EMPTY_FORM);

  useEffect(() => {
    if (!data) return;
    setForm({
      renewalReminderDays: String(data.renewalReminderDays),
      rentDueReminderDays: String(data.rentDueReminderDays),
      noticePeriodDays: String(data.noticePeriodDays),
      defaultLeaseTermMonths: String(data.defaultLeaseTermMonths),
      postPaymentsToLedger: data.postPaymentsToLedger,
      emailRenewalSubject: data.emailRenewalSubject ?? '',
      emailRenewalBody: data.emailRenewalBody ?? '',
      emailRentDueSubject: data.emailRentDueSubject ?? '',
      emailRentDueBody: data.emailRentDueBody ?? '',
      emailWelcomeSubject: data.emailWelcomeSubject ?? '',
      emailWelcomeBody: data.emailWelcomeBody ?? '',
      smsRenewalTemplate: data.smsRenewalTemplate ?? '',
      smsRentDueTemplate: data.smsRentDueTemplate ?? '',
      smsWelcomeTemplate: data.smsWelcomeTemplate ?? '',
    });
  }, [data]);

  function updateField<K extends keyof SettingsFormState>(
    key: K,
    value: SettingsFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await updateSettings.mutateAsync({
        renewalReminderDays: Number(form.renewalReminderDays),
        rentDueReminderDays: Number(form.rentDueReminderDays),
        noticePeriodDays: Number(form.noticePeriodDays),
        defaultLeaseTermMonths: Number(form.defaultLeaseTermMonths),
        postPaymentsToLedger: form.postPaymentsToLedger,
        emailRenewalSubject: form.emailRenewalSubject || null,
        emailRenewalBody: form.emailRenewalBody || null,
        emailRentDueSubject: form.emailRentDueSubject || null,
        emailRentDueBody: form.emailRentDueBody || null,
        emailWelcomeSubject: form.emailWelcomeSubject || null,
        emailWelcomeBody: form.emailWelcomeBody || null,
        smsRenewalTemplate: form.smsRenewalTemplate || null,
        smsRentDueTemplate: form.smsRentDueTemplate || null,
        smsWelcomeTemplate: form.smsWelcomeTemplate || null,
      });
      notifyTransactionSuccess('Tenancy settings saved');
    } catch (error) {
      notifyTransactionError(
        'Could not save settings',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <SettingsSection
        title="Reminders"
        description="Default lead times for renewals, rent due notices, and lease terms."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Renewal reminder (days)"
            type="number"
            min="1"
            max="365"
            value={form.renewalReminderDays}
            onChange={(event) =>
              updateField('renewalReminderDays', event.target.value)
            }
            required
          />
          <Input
            label="Rent due reminder (days)"
            type="number"
            min="1"
            max="365"
            value={form.rentDueReminderDays}
            onChange={(event) =>
              updateField('rentDueReminderDays', event.target.value)
            }
            required
          />
          <Input
            label="Notice period (days)"
            type="number"
            min="1"
            max="365"
            value={form.noticePeriodDays}
            onChange={(event) =>
              updateField('noticePeriodDays', event.target.value)
            }
            required
          />
          <Input
            label="Default lease term (months)"
            type="number"
            min="1"
            max="60"
            value={form.defaultLeaseTermMonths}
            onChange={(event) =>
              updateField('defaultLeaseTermMonths', event.target.value)
            }
            required
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Accounting"
        description="Control whether lease payments are posted to the general ledger by default."
      >
        <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
          <Checkbox
            className="mt-0.5"
            checked={form.postPaymentsToLedger}
            onChange={(event) =>
              updateField('postPaymentsToLedger', event.target.checked)
            }
          />
          <span>
            Post payments to accounting ledger
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
              When enabled, recording a lease payment will also create a journal
              entry (if the accounting module is available). You can still
              override this per payment.
            </span>
          </span>
        </label>
      </SettingsSection>

      <SettingsSection
        title="Email templates"
        description="Subjects and bodies used for automated tenancy emails. Messages are sent as branded HTML with the tenant’s name and a Powered by footer."
      >
        <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
          Available variables: {TEMPLATE_VARIABLES}. Use blank lines between
          paragraphs — they become a rich HTML email with your workspace
          branding.
        </p>
        <div className="space-y-5">
          <div className="grid gap-4">
            <Input
              label="Renewal — subject"
              value={form.emailRenewalSubject}
              onChange={(event) =>
                updateField('emailRenewalSubject', event.target.value)
              }
            />
            <Textarea
              label="Renewal — body"
              rows={4}
              value={form.emailRenewalBody}
              onChange={(event) =>
                updateField('emailRenewalBody', event.target.value)
              }
            />
            <div className="flex justify-end">
              <TenancyEmailHtmlPreviewButton
                kind="renewal"
                subject={form.emailRenewalSubject}
                body={form.emailRenewalBody}
              />
            </div>
          </div>
          <div className="grid gap-4">
            <Input
              label="Rent due — subject"
              value={form.emailRentDueSubject}
              onChange={(event) =>
                updateField('emailRentDueSubject', event.target.value)
              }
            />
            <Textarea
              label="Rent due — body"
              rows={4}
              value={form.emailRentDueBody}
              onChange={(event) =>
                updateField('emailRentDueBody', event.target.value)
              }
            />
            <div className="flex justify-end">
              <TenancyEmailHtmlPreviewButton
                kind="rent_due"
                subject={form.emailRentDueSubject}
                body={form.emailRentDueBody}
              />
            </div>
          </div>
          <div className="grid gap-4">
            <Input
              label="Welcome — subject"
              value={form.emailWelcomeSubject}
              onChange={(event) =>
                updateField('emailWelcomeSubject', event.target.value)
              }
            />
            <Textarea
              label="Welcome — body"
              rows={4}
              value={form.emailWelcomeBody}
              onChange={(event) =>
                updateField('emailWelcomeBody', event.target.value)
              }
            />
            <div className="flex justify-end">
              <TenancyEmailHtmlPreviewButton
                kind="welcome"
                subject={form.emailWelcomeSubject}
                body={form.emailWelcomeBody}
              />
            </div>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="SMS templates"
        description="Short message templates for renewals, rent due, and welcome notices. Sending requires the free Bulk SMS addon and a positive SMS wallet balance."
      >
        {!bulkSmsLoading && !hasBulkSms ? (
          <p className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
            Bulk SMS is not installed yet.{' '}
            <Link
              href="/dashboard/marketplace"
              className="font-semibold underline underline-offset-2"
            >
              Install the free Bulk SMS addon
            </Link>{' '}
            from the marketplace, then top up under Bulk SMS → Wallet.
          </p>
        ) : (
          <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
            Bulk SMS is installed. Top up your SMS wallet under{' '}
            <Link
              href="/dashboard/bulk-sms?tab=wallet"
              className="font-semibold text-brand-600 underline underline-offset-2"
            >
              Bulk SMS → Wallet
            </Link>{' '}
            before messages can be sent (balance &gt; 0).
          </p>
        )}
        <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
          Available variables: {TEMPLATE_VARIABLES}
        </p>
        <Textarea
          label="Renewal SMS"
          rows={3}
          value={form.smsRenewalTemplate}
          onChange={(event) =>
            updateField('smsRenewalTemplate', event.target.value)
          }
        />
        <Textarea
          label="Rent due SMS"
          rows={3}
          value={form.smsRentDueTemplate}
          onChange={(event) =>
            updateField('smsRentDueTemplate', event.target.value)
          }
        />
        <Textarea
          label="Welcome SMS"
          rows={3}
          value={form.smsWelcomeTemplate}
          onChange={(event) =>
            updateField('smsWelcomeTemplate', event.target.value)
          }
        />
      </SettingsSection>

      <div className="flex justify-end">
        <Button type="submit" disabled={updateSettings.isPending}>
          {updateSettings.isPending ? 'Saving…' : 'Save settings'}
        </Button>
      </div>
    </form>
  );
}
