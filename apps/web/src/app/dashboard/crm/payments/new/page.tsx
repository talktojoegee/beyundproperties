'use client';

import { CRM_PAYMENT_METHODS, CRM_PAYMENT_STATUSES } from '@saas/constants';
import { useCreateCrmPayment, useCrmInvoices, useCrmLeads } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Button,
  Card,
  CardBody,
  Input,
  Label,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import {
  CreateCrmPaymentInput,
  createCrmPaymentSchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';

function NewCrmPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedInvoiceId = searchParams.get('invoiceId') ?? '';
  const createPayment = useCreateCrmPayment();
  const { data: invoices } = useCrmInvoices({ limit: 100 });
  const { data: leads } = useCrmLeads({ limit: 100 });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateCrmPaymentInput>({
    resolver: zodResolver(createCrmPaymentSchema),
    defaultValues: {
      method: 'bank_transfer',
      status: 'completed',
      invoiceId: preselectedInvoiceId || undefined,
    },
  });

  useEffect(() => {
    if (preselectedInvoiceId) {
      setValue('invoiceId', preselectedInvoiceId);
    }
  }, [preselectedInvoiceId, setValue]);

  const invoiceOptions = useMemo(
    () => [
      { value: '', label: 'No invoice linked' },
      ...(invoices?.data ?? []).map((invoice) => ({
        value: invoice.id,
        label: `${invoice.invoiceNumber} — ${invoice.title}`,
      })),
    ],
    [invoices?.data],
  );

  const leadOptions = useMemo(
    () => [
      { value: '', label: 'No lead linked' },
      ...(leads?.data ?? []).map((lead) => ({
        value: lead.id,
        label: lead.title,
      })),
    ],
    [leads?.data],
  );

  const methodOptions = CRM_PAYMENT_METHODS.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  const statusOptions = CRM_PAYMENT_STATUSES.map((item) => ({
    value: item.value,
    label: item.label,
  }));

  async function onSubmit(values: CreateCrmPaymentInput) {
    try {
      await createPayment.mutateAsync({
        ...values,
        invoiceId: values.invoiceId || undefined,
        leadId: values.leadId || undefined,
      });
      router.push('/dashboard/crm/payments');
    } catch {
      // Alert notification is shown by useCreateCrmPayment.
    }
  }

  return (
    <>
      <PageHeader
        title="Record payment"
        description="Log a payment received — we'll update the invoice automatically"
      />

      <Card>
        <CardBody>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div>
              <Label htmlFor="amount">Amount (₦)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="250000"
                {...register('amount')}
              />
              {errors.amount ? (
                <p className="mt-1 text-sm text-red-600">
                  {errors.amount.message}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="reference">Reference</Label>
              <Input
                id="reference"
                placeholder="TXN-2026-00482"
                {...register('reference')}
              />
            </div>

            <div>
              <Label>Payment method</Label>
              <SearchableSelect
                value={watch('method') ?? 'bank_transfer'}
                onChange={(value) =>
                  setValue('method', value as CreateCrmPaymentInput['method'])
                }
                options={methodOptions}
              />
            </div>
            <div>
              <Label>Status</Label>
              <SearchableSelect
                value={watch('status') ?? 'completed'}
                onChange={(value) =>
                  setValue('status', value as CreateCrmPaymentInput['status'])
                }
                options={statusOptions}
              />
            </div>
            <div>
              <Label>Linked invoice</Label>
              <SearchableSelect
                value={watch('invoiceId') ?? ''}
                onChange={(value) => setValue('invoiceId', value || undefined)}
                options={invoiceOptions}
                placeholder="Select an invoice"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Linked lead</Label>
              <SearchableSelect
                value={watch('leadId') ?? ''}
                onChange={(value) => setValue('leadId', value || undefined)}
                options={leadOptions}
                placeholder="Optional — tie to a lead"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={3}
                placeholder="Bank name, payer name, or internal notes"
                {...register('notes')}
              />
            </div>

            <div className="md:col-span-2 flex gap-2">
              <Button
                type="submit"
                disabled={isSubmitting || createPayment.isPending}
              >
                <Check className="mr-2 h-4 w-4" />
                Record payment
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/crm/payments')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </>
  );
}

export default function NewCrmPaymentRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <NewCrmPaymentPage />
    </Suspense>
  );
}
