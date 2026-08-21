'use client';

import {
  downloadLeaseReceipt,
  useCreateLeasePayment,
  useTenancySettings,
} from '@saas/hooks';
import { LeaseDto } from '@saas/types';
import {
  Button,
  Checkbox,
  Dialog,
  Input,
  SearchableSelect,
  Textarea,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { FormEvent, useEffect, useState } from 'react';
import {
  LEASE_PAYMENT_METHOD_OPTIONS,
  formatLeaseAmount,
  needsLeasePayment,
} from './tenancy-shared';

const PAYMENT_TYPE_OPTIONS = [
  { value: 'rent', label: 'Rent' },
  { value: 'fee', label: 'Fee / charge' },
  { value: 'balance', label: 'Balance' },
  { value: 'deposit', label: 'Amount paid now' },
] as const;

type PaymentType = (typeof PAYMENT_TYPE_OPTIONS)[number]['value'];
type PaymentMethod = (typeof LEASE_PAYMENT_METHOD_OPTIONS)[number]['value'];

export function RecordLeasePaymentDialog({
  lease,
  open,
  onOpenChange,
}: {
  lease: LeaseDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [type, setType] = useState<PaymentType>('rent');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [postToLedger, setPostToLedger] = useState(false);

  const { data: settings } = useTenancySettings();
  const createPayment = useCreateLeasePayment();

  useEffect(() => {
    if (!open || !lease) return;

    setType(
      needsLeasePayment(lease) && Number(lease.balanceDue) > 0.009
        ? 'balance'
        : 'rent',
    );
    setAmount('');
    setMethod('bank_transfer');
    setReference('');
    setNotes('');
    setPostToLedger(Boolean(settings?.postPaymentsToLedger));
  }, [open, lease, settings?.postPaymentsToLedger]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!lease) return;

    try {
      await createPayment.mutateAsync({
        leaseId: lease.id,
        input: {
          type,
          amount: Number(amount),
          method,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
          postToLedger,
        },
        postToLedger,
      });
      notifyTransactionSuccess('Payment recorded');
      onOpenChange(false);
      try {
        await downloadLeaseReceipt(lease.id);
      } catch {
        // Receipt download failure is already surfaced by the helper.
      }
    } catch (error) {
      notifyTransactionError(
        'Could not record payment',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => onOpenChange(false)}
      title="Record lease payment"
      description={
        lease
          ? `${lease.residentName} · Unit ${lease.unitNumber} · Balance ${formatLeaseAmount(lease.balanceDue)}`
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SearchableSelect
          label="Payment type"
          value={type}
          onChange={(value) => setType(value as PaymentType)}
          options={PAYMENT_TYPE_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount (₦)"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
          <SearchableSelect
            label="Method"
            value={method}
            onChange={(value) => setMethod(value as PaymentMethod)}
            options={LEASE_PAYMENT_METHOD_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
        </div>
        <Input
          label="Reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          placeholder="Optional payment reference"
        />
        <Textarea
          label="Notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Optional notes"
          rows={3}
        />
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Checkbox
            className="mt-0.5"
            checked={postToLedger}
            onChange={(event) => setPostToLedger(event.target.checked)}
          />
          <span>
            Post to accounting ledger
            <span className="mt-0.5 block text-xs text-slate-500">
              Creates a journal entry when accounting is enabled for this
              tenant.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createPayment.isPending || !amount || Number(amount) <= 0}
          >
            {createPayment.isPending ? 'Saving…' : 'Record payment'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
