'use client';

import {
  usePayrollSettings,
  useUpdatePayrollSettings,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PAYROLL_GL_ACCOUNT_OPTIONS } from '@saas/constants';
import { Button, Card, CardBody, Checkbox, Label } from '@saas/ui';
import { useEffect, useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';
import { PayrollGlAccountSelect } from '../../../../components/payroll/payroll-gl-account-select';
import { PayrollSettingsNavCards } from '../../../../components/payroll/payroll-shared';

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

const GL_FIELDS = [
  ['glSalaryExpense', 'Salary Expense'],
  ['glSalaryPayable', 'Salary Payable'],
  ['glPayePayable', 'PAYE Tax Payable'],
  ['glPensionPayable', 'Pension Payable'],
  ['glNhfPayable', 'NHF Payable'],
  ['glNhisPayable', 'NHIS Payable'],
] as const;

export default function PayrollSettingsPage() {
  const { data: settings, isLoading } = usePayrollSettings(true);
  const updateSettings = useUpdatePayrollSettings();
  const [form, setForm] = useState({
    taxMethod: 'progressive',
    payFrequency: 'monthly',
    pensionCalcBase: 'basic_transport_housing',
    enablePension: true,
    enableNhf: true,
    enableNhis: false,
    glSalaryExpense: PAYROLL_GL_ACCOUNT_OPTIONS[0],
    glSalaryPayable: PAYROLL_GL_ACCOUNT_OPTIONS[1],
    glPayePayable: PAYROLL_GL_ACCOUNT_OPTIONS[2],
    glPensionPayable: PAYROLL_GL_ACCOUNT_OPTIONS[3],
    glNhfPayable: PAYROLL_GL_ACCOUNT_OPTIONS[4],
    glNhisPayable: PAYROLL_GL_ACCOUNT_OPTIONS[5],
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setForm({
      taxMethod: settings.taxMethod,
      payFrequency: settings.payFrequency,
      pensionCalcBase: settings.pensionCalcBase,
      enablePension: settings.enablePension,
      enableNhf: settings.enableNhf,
      enableNhis: settings.enableNhis,
      glSalaryExpense: settings.glSalaryExpense ?? PAYROLL_GL_ACCOUNT_OPTIONS[0],
      glSalaryPayable: settings.glSalaryPayable ?? PAYROLL_GL_ACCOUNT_OPTIONS[1],
      glPayePayable: settings.glPayePayable ?? PAYROLL_GL_ACCOUNT_OPTIONS[2],
      glPensionPayable: settings.glPensionPayable ?? PAYROLL_GL_ACCOUNT_OPTIONS[3],
      glNhfPayable: settings.glNhfPayable ?? PAYROLL_GL_ACCOUNT_OPTIONS[4],
      glNhisPayable: settings.glNhisPayable ?? PAYROLL_GL_ACCOUNT_OPTIONS[5],
    });
  }, [settings]);

  async function handleSave() {
    setError(null);
    setMessage(null);
    try {
      await updateSettings.mutateAsync(form);
      setMessage('Payroll settings saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save settings');
    }
  }

  return (
    <PayrollAddonGate
      title="Payroll Settings"
      description="Configure tax method, statutory deductions, and general ledger mapping"
    >
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              General Configuration
            </h3>
            {isLoading ? (
              <p className="text-sm text-slate-500">Loading…</p>
            ) : (
              <>
                <div>
                  <Label htmlFor="taxMethod">Tax Method</Label>
                  <select
                    id="taxMethod"
                    className={selectClass}
                    value={form.taxMethod}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        taxMethod: event.target.value,
                      }))
                    }
                  >
                    <option value="progressive">Progressive (Recommended)</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="payFrequency">Pay Frequency</Label>
                  <select
                    id="payFrequency"
                    className={selectClass}
                    value={form.payFrequency}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        payFrequency: event.target.value,
                      }))
                    }
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-weekly</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="pensionCalcBase">Pension Calculation Base</Label>
                  <select
                    id="pensionCalcBase"
                    className={selectClass}
                    value={form.pensionCalcBase}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        pensionCalcBase: event.target.value,
                      }))
                    }
                  >
                    <option value="basic_transport_housing">
                      Basic + Transport + Housing
                    </option>
                    <option value="basic">Basic Salary</option>
                  </select>
                </div>
                <div className="space-y-3 pt-2">
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.enablePension}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          enablePension: event.target.checked,
                        }))
                      }
                    />
                    Enable Pension
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.enableNhf}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          enableNhf: event.target.checked,
                        }))
                      }
                    />
                    Enable NHF (National Housing Fund)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.enableNhis}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          enableNhis: event.target.checked,
                        }))
                      }
                    />
                    Enable NHIS (National Health Insurance Scheme)
                  </label>
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              General Ledger Accounts
            </h3>
            {isLoading ? null : (
              <>
                {GL_FIELDS.map(([key, label]) => (
                  <PayrollGlAccountSelect
                    key={key}
                    label={label}
                    value={form[key]}
                    onChange={(next) =>
                      setForm((current) => ({
                        ...current,
                        [key]: next,
                      }))
                    }
                    disabled={updateSettings.isPending}
                  />
                ))}
                <Button
                  type="button"
                  disabled={updateSettings.isPending}
                  onClick={() => void handleSave()}
                >
                  {updateSettings.isPending ? 'Saving…' : 'Save Settings'}
                </Button>
                {message ? (
                  <p className="text-sm text-emerald-600">{message}</p>
                ) : null}
                {error ? <p className="text-sm text-rose-600">{error}</p> : null}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <PayrollSettingsNavCards />
    </PayrollAddonGate>
  );
}
