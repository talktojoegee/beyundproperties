'use client';

import {
  useBulkSmsTransactions,
  useBulkSmsVerifyTopUp,
  useBulkSmsWallet,
  usePermissions,
} from '@saas/hooks';
import { useAuth } from '@saas/web-auth';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
  EmptyRow,
  Input,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
  formatDisplayDateTime,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CreditCard,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  SMS_QUICK_AMOUNTS,
  calculatePaystackCharge,
  emailForPaystack,
  isPaystackValidEmail,
} from '../../lib/sms-utils';
import {
  loadPaystackScript,
  openPaystackPopup,
} from '../../lib/paystack-inline';

export function WalletTab() {
  const { user } = useAuth();
  const { data: authorization } = usePermissions();
  const canTopUp =
    authorization?.permissions.includes('bulk-sms:wallet') ?? true;

  const [amount, setAmount] = useState<number | ''>('');
  const [payEmail, setPayEmail] = useState('');
  const [pendingPayment, setPendingPayment] = useState<{
    reference: string;
    amount: number;
  } | null>(null);
  const [paying, setPaying] = useState(false);

  const walletQuery = useBulkSmsWallet();
  const txsQuery = useBulkSmsTransactions();
  const verifyMutation = useBulkSmsVerifyTopUp();

  useEffect(() => {
    if (!user) return;
    setPayEmail(isPaystackValidEmail(user.email) ? user.email : '');
  }, [user]);

  useEffect(() => {
    if (walletQuery.data?.paystackConfigured) {
      loadPaystackScript().catch(() => undefined);
    }
  }, [walletQuery.data?.paystackConfigured]);

  const wallet = walletQuery.data;
  const txs = txsQuery.data?.items ?? [];
  const numericAmount = typeof amount === 'number' ? amount : 0;
  const paystackFee =
    numericAmount >= 100 ? calculatePaystackCharge(numericAmount) : 0;
  const totalCharge =
    numericAmount >= 100
      ? Math.round((numericAmount + paystackFee) * 100) / 100
      : 0;

  async function verifyPayment(payload: { reference: string; amount: number }) {
    try {
      await verifyMutation.mutateAsync(payload);
      notifyTransactionSuccess('Wallet credited successfully');
      setAmount('');
      setPendingPayment(null);
    } catch (error) {
      setPendingPayment(payload);
      notifyTransactionError(
        'Payment verification failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function payWithPaystack() {
    if (!wallet?.paystackPublicKey || numericAmount < 100) return;
    const checkoutEmail =
      payEmail.trim() || emailForPaystack(user?.email, user?.id);
    if (!isPaystackValidEmail(checkoutEmail)) {
      notifyTransactionError(
        'Invalid email',
        'Enter a valid email for Paystack checkout.',
      );
      return;
    }

    setPaying(true);
    try {
      await loadPaystackScript();
      const ref = `SMS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      openPaystackPopup({
        publicKey: wallet.paystackPublicKey,
        email: checkoutEmail,
        amount: totalCharge,
        reference: ref,
        currency: 'NGN',
        onClose: () => setPaying(false),
        onSuccess: async (reference) => {
          const payload = { reference, amount: numericAmount };
          setPendingPayment(payload);
          await verifyPayment(payload);
          setPaying(false);
        },
      });
    } catch (error) {
      setPaying(false);
      notifyTransactionError(
        'Paystack error',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ColorStatCard
          label="Current Balance"
          value={formatCurrency(wallet?.balance ?? 0)}
          icon={<Wallet className="h-5 w-5" />}
          color="blue"
        />
        <ColorStatCard
          label="Total topped up"
          value={formatCurrency(wallet?.totalCredited ?? 0)}
          icon={<ArrowDownToLine className="h-5 w-5" />}
          color="emerald"
        />
        <ColorStatCard
          label="Total spent"
          value={formatCurrency(wallet?.totalDebited ?? 0)}
          icon={<ArrowUpFromLine className="h-5 w-5" />}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {canTopUp && (
          <Card>
            <CardHeader title="Top Up Wallet" />
            <CardBody className="space-y-4">
              {wallet?.paystackConfigured ? (
                <>
                  <Input
                    label="Payment email"
                    type="email"
                    value={payEmail}
                    onChange={(e) => setPayEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                  {user?.email && !isPaystackValidEmail(user.email) && (
                    <p className="-mt-2 text-xs text-amber-700">
                      Your account email ({user.email}) cannot be used with
                      Paystack. Enter a valid email for this payment.
                    </p>
                  )}
                  <Input
                    label="Amount (₦)"
                    type="number"
                    min={100}
                    step={50}
                    value={amount}
                    onChange={(e) =>
                      setAmount(e.target.value ? Number(e.target.value) : '')
                    }
                    placeholder="e.g. 5000"
                  />
                  <div className="flex flex-wrap gap-2">
                    {SMS_QUICK_AMOUNTS.map((a) => (
                      <Button
                        key={a}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setAmount(a)}
                      >
                        {formatCurrency(a)}
                      </Button>
                    ))}
                  </div>
                  {numericAmount >= 100 && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Top-up amount</span>
                        <span>{formatCurrency(numericAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Paystack charge</span>
                        <span className="text-rose-600">
                          +{formatCurrency(paystackFee)}
                        </span>
                      </div>
                      <hr className="my-2 border-slate-200 dark:border-slate-700" />
                      <div className="flex justify-between font-semibold">
                        <span>Total to pay</span>
                        <span className="text-brand-700 dark:text-brand-300">
                          {formatCurrency(totalCharge)}
                        </span>
                      </div>
                    </div>
                  )}
                  <Button
                    className="w-full"
                    disabled={
                      numericAmount < 100 ||
                      !isPaystackValidEmail(payEmail.trim())
                    }
                    loading={paying || verifyMutation.isPending}
                    onClick={() => void payWithPaystack()}
                  >
                    <CreditCard className="h-4 w-4" /> Pay with Paystack
                  </Button>
                  {pendingPayment && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                      <p className="font-medium">
                        Payment completed but wallet not credited yet?
                      </p>
                      <p className="mt-1 text-xs">
                        Reference:{' '}
                        <span className="font-mono">
                          {pendingPayment.reference}
                        </span>
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        loading={verifyMutation.isPending}
                        onClick={() => void verifyPayment(pendingPayment)}
                      >
                        Retry verification
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  Paystack is not configured yet.
                  <br />
                  Add PAYSTACK_PUBLIC_KEY and PAYSTACK_SECRET_KEY to your
                  environment.
                </div>
              )}
            </CardBody>
          </Card>
        )}

        <Card className={canTopUp ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <CardHeader title="Transaction History" />
          <CardBody className="overflow-x-auto p-0">
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Type</Th>
                  <Th>Amount</Th>
                  <Th>Description</Th>
                  <Th>Reference</Th>
                  <Th>Date</Th>
                </tr>
              </thead>
              <tbody>
                {txsQuery.isLoading && (
                  <EmptyRow colSpan={6} message="Loading…" />
                )}
                {!txsQuery.isLoading && txs.length === 0 && (
                  <EmptyRow colSpan={6} message="No transactions yet." />
                )}
                {txs.map((t, i) => (
                  <tr key={t.id}>
                    <SerialTd index={i} />
                    <Td>
                      <Badge tone={t.type === 'CREDIT' ? 'green' : 'red'}>
                        {t.type}
                      </Badge>
                    </Td>
                    <Td
                      className={
                        t.type === 'CREDIT'
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }
                    >
                      {t.type === 'CREDIT' ? '+' : '-'}
                      {formatCurrency(t.amount)}
                    </Td>
                    <Td className="max-w-xs truncate text-slate-500">
                      {t.description}
                    </Td>
                    <Td className="font-mono text-xs text-slate-400">
                      {t.reference ?? t.externalRef ?? '—'}
                    </Td>
                    <Td>{formatDisplayDateTime(t.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
