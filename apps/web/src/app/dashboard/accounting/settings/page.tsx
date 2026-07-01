'use client';

import {
  useAccountingAccounts,
  useAccountingSettings,
  useUpdateAccountingSettings,
} from '@saas/hooks';
import {
  ACCOUNTING_SETTINGS_FIELD_META,
  ACCOUNTING_SETTINGS_FORM_GROUPS,
  ACCOUNTING_SETTINGS_FIELD_GROUPS,
  AccountingDefaultAccountKey,
} from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  SearchableSelect,
  showAlert,
} from '@saas/ui';
import { useEffect, useMemo, useState } from 'react';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

type SettingsDraft = Record<AccountingDefaultAccountKey, string>;

function emptyDraft(): SettingsDraft {
  return {
    cashAccountId: '',
    accountsReceivableAccountId: '',
    accountsPayableAccountId: '',
    revenueAccountId: '',
    vatAccountId: '',
    taxAccountId: '',
    discountAccountId: '',
    expenseAccountId: '',
    salaryAccountId: '',
    costOfGoodsSoldAccountId: '',
  };
}

export default function AccountingSettingsPage() {
  const { data: settings, isLoading } = useAccountingSettings(true);
  const { data: accounts = [] } = useAccountingAccounts(false, true);
  const updateSettings = useUpdateAccountingSettings();
  const [draft, setDraft] = useState<SettingsDraft>(emptyDraft);

  useEffect(() => {
    if (!settings) return;
    setDraft({
      cashAccountId: settings.cashAccountId ?? '',
      accountsReceivableAccountId: settings.accountsReceivableAccountId ?? '',
      accountsPayableAccountId: settings.accountsPayableAccountId ?? '',
      revenueAccountId: settings.revenueAccountId ?? '',
      vatAccountId: settings.vatAccountId ?? '',
      taxAccountId: settings.taxAccountId ?? '',
      discountAccountId: settings.discountAccountId ?? '',
      expenseAccountId: settings.expenseAccountId ?? '',
      salaryAccountId: settings.salaryAccountId ?? '',
      costOfGoodsSoldAccountId: settings.costOfGoodsSoldAccountId ?? '',
    });
  }, [settings]);

  const accountOptionsByType = useMemo(() => {
    const map = new Map<string, Array<{ value: string; label: string }>>();
    for (const account of accounts) {
      const option = {
        value: account.id,
        label: `${account.code} — ${account.name}`,
      };
      const current = map.get(account.type) ?? [];
      current.push(option);
      map.set(account.type, current);
    }
    return map;
  }, [accounts]);

  function optionsForField(key: AccountingDefaultAccountKey) {
    const meta = ACCOUNTING_SETTINGS_FIELD_META[key];
    const options: Array<{ value: string; label: string }> = [];
    const seen = new Set<string>();

    for (const type of meta.allowedTypes) {
      for (const option of accountOptionsByType.get(type) ?? []) {
        if (seen.has(option.value)) continue;
        seen.add(option.value);
        options.push(option);
      }
    }

    return options;
  }

  async function handleSave() {
    try {
      await updateSettings.mutateAsync({
        cashAccountId: draft.cashAccountId || null,
        accountsReceivableAccountId: draft.accountsReceivableAccountId || null,
        accountsPayableAccountId: draft.accountsPayableAccountId || null,
        revenueAccountId: draft.revenueAccountId || null,
        vatAccountId: draft.vatAccountId || null,
        taxAccountId: draft.taxAccountId || null,
        discountAccountId: draft.discountAccountId || null,
        expenseAccountId: draft.expenseAccountId || null,
        salaryAccountId: draft.salaryAccountId || null,
        costOfGoodsSoldAccountId: draft.costOfGoodsSoldAccountId || null,
      });
      showAlert({ type: 'success', message: 'Accounting settings saved.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to save settings',
      });
    }
  }

  return (
    <AccountingAddonGate
      title="Accounting settings"
      description="Map default ledger accounts for invoices, payments, expenses, and payroll"
      action={
        <Button
          size="sm"
          disabled={updateSettings.isPending || isLoading}
          onClick={() => void handleSave()}
        >
          Save settings
        </Button>
      }
    >
      <div className="space-y-6">
        {ACCOUNTING_SETTINGS_FORM_GROUPS.map((group) => {
          const groupMeta = ACCOUNTING_SETTINGS_FIELD_GROUPS[group.id];

          return (
            <Card key={group.id}>
              <CardHeader title={groupMeta.label} />
              <CardBody className="space-y-5">
                <p className="text-sm text-slate-500">
                  {groupMeta.description}
                </p>
                <div className="grid gap-5 md:grid-cols-2">
                  {group.fieldKeys.map((fieldKey) => {
                    const meta = ACCOUNTING_SETTINGS_FIELD_META[fieldKey];

                    return (
                      <div key={`${group.id}-${fieldKey}`}>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                          {meta.label}
                        </label>
                        <SearchableSelect
                          value={draft[fieldKey]}
                          onChange={(value) =>
                            setDraft((current) => ({
                              ...current,
                              [fieldKey]: value,
                            }))
                          }
                          options={optionsForField(fieldKey)}
                          placeholder={`Default: ${meta.systemCode}`}
                        />
                        <p className="mt-1.5 text-xs text-slate-500">
                          {meta.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </AccountingAddonGate>
  );
}
