'use client';

import { getApiBaseUrl } from '@saas/api-client';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CurrencyDisplay,
  formatDisplayDate,
  Input,
  Label,
  notifyPaymentTransaction,
  notifyTransactionError,
  notifyTransactionInfo,
} from '@saas/ui';
import {
  CrmPaymentDto,
  PublicCrmInvoiceDto,
  PublicCrmInvoicePaymentInitDto,
} from '@saas/types';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: {
        key: string;
        email: string;
        amount: number;
        ref: string;
        currency?: string;
        onClose?: () => void;
        callback: (response: { reference: string }) => void;
      }) => { openIframe: () => void };
    };
  }
}

async function publicApiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const body = (await response.json()) as {
    success: boolean;
    data?: T;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !body.success) {
    throw new ApiError(
      body.error?.code ?? 'REQUEST_FAILED',
      body.error?.message ?? 'Request failed',
      response.status,
    );
  }

  return body.data as T;
}

const EMPTY_PAYMENT_CONFIG = {
  enabled: false,
  ready: false,
  paystackPublicKey: null,
  payerEmail: null,
} as const;

function withPaymentConfig(invoice: PublicCrmInvoiceDto): PublicCrmInvoiceDto {
  return {
    ...invoice,
    payment: invoice.payment ?? { ...EMPTY_PAYMENT_CONFIG },
  };
}

function loadPaystackScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.PaystackPop) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-paystack-inline="true"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Paystack')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.dataset.paystackInline = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Paystack'));
    document.body.appendChild(script);
  });
}

export default function PublicInvoicePayPage() {
  const params = useParams<{ token: string }>();
  const [invoice, setInvoice] = useState<PublicCrmInvoiceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [email, setEmail] = useState('');
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = withPaymentConfig(
        await publicApiRequest<PublicCrmInvoiceDto>(
          `/public/crm/invoices/${params.token}`,
        ),
      );
      setInvoice(data);
      setAmount(data.balanceDue);
      setEmail(data.payment?.payerEmail ?? '');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load this invoice';
      setError(message);
      notifyTransactionError('Invoice unavailable', message);
    } finally {
      setLoading(false);
    }
  }, [params.token]);

  useEffect(() => {
    void loadInvoice();
  }, [loadInvoice]);

  useEffect(() => {
    const preventContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    document.addEventListener('contextmenu', preventContextMenu);
    return () =>
      document.removeEventListener('contextmenu', preventContextMenu);
  }, []);

  async function handlePay(event: FormEvent) {
    event.preventDefault();
    if (!invoice) return;

    const parsedAmount = Number.parseFloat(amount);
    const balance = Number.parseFloat(invoice.balanceDue);
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      const message = 'Enter your email address to continue';
      setError(message);
      notifyTransactionInfo('Email required', message);
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      const message = 'Enter a valid payment amount';
      setError(message);
      notifyTransactionInfo('Invalid amount', message);
      return;
    }

    if (parsedAmount > balance) {
      const message = `Amount cannot exceed balance of ₦${balance.toFixed(2)}`;
      setError(message);
      notifyTransactionError('Amount too high', message);
      return;
    }

    if (!invoice.payment?.ready || !invoice.payment?.paystackPublicKey) {
      const message =
        'Online payments are not available for this invoice yet. Contact the sender.';
      setError(message);
      notifyTransactionError('Payments unavailable', message);
      return;
    }

    setPaying(true);
    setError(null);

    try {
      await loadPaystackScript();

      const init = await publicApiRequest<PublicCrmInvoicePaymentInitDto>(
        `/public/crm/invoices/${params.token}/pay/initialize`,
        {
          method: 'POST',
          body: JSON.stringify({ amount: parsedAmount, email: trimmedEmail }),
        },
      );

      if (!window.PaystackPop) {
        throw new Error('Paystack could not be loaded');
      }

      const handler = window.PaystackPop.setup({
        key: init.publicKey,
        email: init.email,
        amount: Math.round(init.amount * 100),
        ref: init.reference,
        currency: 'NGN',
        onClose: () => {
          setPaying(false);
          notifyTransactionInfo(
            'Payment cancelled',
            'You closed the payment window.',
          );
        },
        callback: (response) => {
          void (async () => {
            try {
              const payment = await publicApiRequest<CrmPaymentDto>(
                `/public/crm/invoices/${params.token}/pay/verify`,
                {
                  method: 'POST',
                  body: JSON.stringify({ reference: response.reference }),
                },
              );
              notifyPaymentTransaction({
                status: payment.status,
                amount: payment.amount,
                reference: payment.reference,
                action: 'online',
              });
              setPaid(true);
              await loadInvoice();
            } catch (err) {
              const message =
                err instanceof Error
                  ? err.message
                  : 'Payment verification failed';
              setError(message);
              notifyTransactionError('Payment verification failed', message);
            } finally {
              setPaying(false);
            }
          })();
        },
      });

      handler.openIframe();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      notifyTransactionError('Online payment failed', message);
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <p className="text-sm text-slate-500">Loading invoice…</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-lg">
          <CardBody>
            <p className="text-sm text-red-600">
              {error ?? 'Invoice not found'}
            </p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const balance = Number.parseFloat(invoice.balanceDue);
  const isFullyPaid = balance <= 0 || invoice.status === 'paid';
  const payment = invoice.payment ?? EMPTY_PAYMENT_CONFIG;
  const paymentsAvailable = payment.ready && Boolean(payment.paystackPublicKey);
  const paymentsEnabledButIncomplete = payment.enabled && !payment.ready;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 select-none">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <div className="text-center">
          <p className="text-sm text-slate-500">{invoice.tenantName}</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {invoice.invoiceNumber}
          </h1>
          <p className="text-slate-600">{invoice.title}</p>
        </div>

        <Card>
          <CardHeader title="Invoice details" />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Invoice date</p>
              <p className="font-medium">
                {formatDisplayDate(invoice.invoiceDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Due date</p>
              <p className="font-medium">
                {formatDisplayDate(invoice.dueDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total</p>
              <p className="font-medium">
                <CurrencyDisplay value={invoice.totalAmount} />
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Paid</p>
              <p className="font-medium text-emerald-600">
                <CurrencyDisplay value={invoice.paidAmount} />
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Balance due</p>
              <p className="text-xl font-semibold text-amber-600">
                <CurrencyDisplay value={invoice.balanceDue} />
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Line items" />
          <CardBody className="space-y-3">
            {invoice.lineItems.map((item, index) => (
              <div
                key={`${item.description}-${index}`}
                className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">
                    {item.productName ?? item.description}
                  </p>
                  <p className="text-xs text-slate-500">
                    Qty {item.quantity} ×{' '}
                    <CurrencyDisplay value={item.unitPrice} />
                  </p>
                </div>
                <CurrencyDisplay
                  value={item.lineTotal}
                  className="font-medium"
                />
              </div>
            ))}
          </CardBody>
        </Card>

        {isFullyPaid ? (
          <Card>
            <CardBody>
              <p className="text-center font-medium text-emerald-600">
                This invoice has been paid in full. Thank you!
              </p>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardHeader title="Pay online" />
            <CardBody>
              {paid ? (
                <p className="mb-4 text-sm text-emerald-600">
                  Payment recorded successfully. Thank you!
                </p>
              ) : null}
              {!paymentsAvailable ? (
                <p className="text-sm text-amber-700">
                  {paymentsEnabledButIncomplete
                    ? 'Online payment setup is incomplete. The organization must add valid Paystack public and secret keys in Settings → Online payments.'
                    : `Online payment is not configured for this organization. Please contact ${invoice.tenantName} for payment instructions.`}
                </p>
              ) : (
                <form onSubmit={handlePay} className="space-y-4">
                  <div>
                    <Label htmlFor="pay-email">Email address</Label>
                    <Input
                      id="pay-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="mt-1"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="pay-amount">Amount to pay (₦)</Label>
                    <Input
                      id="pay-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      max={invoice.balanceDue}
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      className="mt-1"
                      required
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Maximum: <CurrencyDisplay value={invoice.balanceDue} />
                    </p>
                  </div>
                  {error ? (
                    <p className="text-sm text-red-600">{error}</p>
                  ) : null}
                  <Button type="submit" disabled={paying} className="w-full">
                    {paying ? 'Opening Paystack…' : 'Pay with Paystack'}
                  </Button>
                </form>
              )}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
