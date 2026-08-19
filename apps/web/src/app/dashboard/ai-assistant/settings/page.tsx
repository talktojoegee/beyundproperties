'use client';

import { useAiSettings, useUpdateAiSettings } from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Label,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { PageHeader } from '@saas/navigation';
import { useEffect, useState } from 'react';

export default function AiAssistantSettingsPage() {
  const { data: settings } = useAiSettings();
  const updateSettings = useUpdateAiSettings();
  const [model, setModel] = useState('');
  const [monthlyRequestLimit, setMonthlyRequestLimit] = useState('1000');
  const [enabled, setEnabled] = useState(true);
  const [requireWrite, setRequireWrite] = useState(true);
  const [requireSensitive, setRequireSensitive] = useState(true);
  const [allowDestructive, setAllowDestructive] = useState(false);

  useEffect(() => {
    if (settings) {
      setModel(settings.model);
      setMonthlyRequestLimit(String(settings.monthlyRequestLimit));
      setEnabled(settings.enabled);
      setRequireWrite(settings.requireConfirmationForWrite);
      setRequireSensitive(settings.requireConfirmationForSensitive);
      setAllowDestructive(settings.allowDestructiveActions);
    }
  }, [settings]);

  async function handleSave() {
    try {
      await updateSettings.mutateAsync({
        model,
        monthlyRequestLimit: Number(monthlyRequestLimit),
        enabled,
        requireConfirmationForWrite: requireWrite,
        requireConfirmationForSensitive: requireSensitive,
        allowDestructiveActions: allowDestructive,
      });
      notifyTransactionSuccess('AI settings updated');
    } catch (error) {
      notifyTransactionError(
        'Could not update settings',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI settings"
        description="Configure model, limits, and confirmation policy for your organization."
      />

      <Card>
        <CardHeader title="Configuration" />
        <CardBody className="space-y-4">
          <div>
            <Label>Provider</Label>
            <Input value={settings?.provider ?? ''} disabled />
            <p className="mt-1 text-xs text-slate-500">
              Provider is controlled by <code className="text-xs">AI_DEFAULT_PROVIDER</code> in{' '}
              <code className="text-xs">.env</code> (<code className="text-xs">openai</code>,{' '}
              <code className="text-xs">anthropic</code>, or <code className="text-xs">google</code>
              ). Restart the API after changing it.
            </p>
          </div>
          <div>
            <Label>Model</Label>
            <Input value={model} onChange={(event) => setModel(event.target.value)} />
          </div>
          <div>
            <Label>Monthly request limit</Label>
            <Input
              type="number"
              value={monthlyRequestLimit}
              onChange={(event) => setMonthlyRequestLimit(event.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
            />
            Enable AI assistant
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={requireWrite}
              onChange={(event) => setRequireWrite(event.target.checked)}
            />
            Require confirmation for write actions
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={requireSensitive}
              onChange={(event) => setRequireSensitive(event.target.checked)}
            />
            Require confirmation for sensitive actions
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allowDestructive}
              onChange={(event) => setAllowDestructive(event.target.checked)}
            />
            Allow destructive AI actions
          </label>
          <Button onClick={handleSave} disabled={updateSettings.isPending}>
            Save settings
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
