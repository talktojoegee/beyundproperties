'use client';

import {
  useAiCreditBalance,
  useAiCreditPacks,
  useInitiateAiCreditPurchase,
  useVerifyAiCreditPurchase,
} from '@saas/hooks';
import { cn, notifyTransactionError, notifyTransactionSuccess } from '@saas/ui';
import { Check, Coins, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import {
  loadPaystackScript,
  openPaystackPopup,
} from '../../lib/paystack-inline';

interface AiCreditTopUpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AiCreditTopUpDialog({
  open,
  onClose,
}: AiCreditTopUpDialogProps) {
  const { data: creditBalance } = useAiCreditBalance(open);
  const { data: creditPacks } = useAiCreditPacks(open);
  const initiatePurchase = useInitiateAiCreditPurchase();
  const verifyPurchase = useVerifyAiCreditPurchase();
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Top Up AI Credits
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Shared across AI Assistant, Studios, and all AI features.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Current balance:{' '}
              <strong>
                {Number(creditBalance?.balance ?? 0).toLocaleString()} credits
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(creditPacks ?? []).map((pack) => (
            <button
              key={pack.id}
              type="button"
              disabled={
                initiatePurchase.isPending || purchasingPackId === pack.id
              }
              onClick={async () => {
                setPurchasingPackId(pack.id);
                try {
                  const session = await initiatePurchase.mutateAsync({
                    packId: pack.id,
                  });
                  await loadPaystackScript();
                  openPaystackPopup({
                    accessCode: session.accessCode,
                    publicKey: session.publicKey,
                    email: session.email,
                    amount: session.amount,
                    reference: session.reference,
                    currency: session.currency,
                    onClose: () => setPurchasingPackId(null),
                    onSuccess: async (reference) => {
                      try {
                        const result = await verifyPurchase.mutateAsync({
                          reference,
                        });
                        notifyTransactionSuccess(
                          `${result.creditsAdded} credits added! Balance: ${Number(result.balance).toLocaleString()}`,
                        );
                        onClose();
                      } catch (err) {
                        notifyTransactionError(
                          'Verification failed',
                          err instanceof Error
                            ? err.message
                            : 'Please contact support.',
                        );
                      } finally {
                        setPurchasingPackId(null);
                      }
                    },
                  });
                } catch (error) {
                  setPurchasingPackId(null);
                  notifyTransactionError(
                    'Purchase failed',
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                  );
                }
              }}
              className="relative flex flex-col rounded-xl border border-slate-200 p-4 text-left transition hover:border-brand-500 hover:shadow-md dark:border-slate-700 dark:hover:border-brand-500"
            >
              {pack.badge ? (
                <span className="absolute -top-2.5 right-3 rounded-full bg-gradient-to-r from-brand-500 to-violet-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                  {pack.badge}
                </span>
              ) : null}
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {pack.name}
              </p>
              {pack.description ? (
                <p className="mt-0.5 text-xs text-slate-500">
                  {pack.description}
                </p>
              ) : null}
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {Number(pack.totalCredits).toLocaleString()}
                </span>
                <span className="text-sm text-slate-500">credits</span>
              </div>
              {Number(pack.bonusCredits) > 0 ? (
                <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <Check className="mr-0.5 inline h-3 w-3" />
                  Includes {Number(pack.bonusCredits).toLocaleString()} bonus
                  credits
                </p>
              ) : null}
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {pack.currency === 'NGN' ? '₦' : pack.currency}{' '}
                {Number(pack.price).toLocaleString()}
              </p>
              {purchasingPackId === pack.id ? (
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Opening checkout…
                </div>
              ) : null}
            </button>
          ))}
        </div>

        {!creditPacks || creditPacks.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No credit packs available. Contact your administrator.
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface AiCreditWalletBadgeProps {
  enabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function AiCreditWalletBadge({
  enabled = true,
  className,
  size = 'md',
}: AiCreditWalletBadgeProps) {
  const { data: creditBalance, isLoading } = useAiCreditBalance(enabled);
  const [topUpOpen, setTopUpOpen] = useState(false);

  const balance = Number(creditBalance?.balance ?? 0);
  const isLow =
    creditBalance && balance <= Number(creditBalance.lowBalanceThreshold ?? 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setTopUpOpen(true)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors',
          size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
          isLow
            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400'
            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400',
          className,
        )}
        title="AI credits wallet — click to top up"
      >
        <Coins className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        {isLoading ? 'Credits…' : `${balance.toLocaleString()} credits`}
      </button>
      <AiCreditTopUpDialog
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
      />
    </>
  );
}

interface AiCreditWalletInlineProps {
  enabled?: boolean;
  estimatedCost?: number | null;
  costLabel?: string;
}

export function AiCreditWalletInline({
  enabled = true,
  estimatedCost,
  costLabel = 'Est.',
}: AiCreditWalletInlineProps) {
  const { data: creditBalance } = useAiCreditBalance(enabled);
  const [topUpOpen, setTopUpOpen] = useState(false);

  const balance = Number(creditBalance?.balance ?? 0);
  const isLow =
    creditBalance && balance <= Number(creditBalance.lowBalanceThreshold ?? 0);
  const insufficient =
    estimatedCost != null && estimatedCost > 0 && balance < estimatedCost;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => setTopUpOpen(true)}
          className={cn(
            'inline-flex items-center gap-1 font-medium hover:underline',
            isLow || insufficient
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-brand-600 dark:text-brand-400',
          )}
        >
          <Coins className="h-3 w-3" />
          {balance.toLocaleString()} credits available
        </button>
        {estimatedCost != null && estimatedCost > 0 ? (
          <span>
            · {costLabel} {estimatedCost} credits
          </span>
        ) : null}
        {insufficient ? (
          <button
            type="button"
            onClick={() => setTopUpOpen(true)}
            className="font-medium text-amber-600 hover:underline dark:text-amber-400"
          >
            Top up to continue
          </button>
        ) : null}
      </div>
      <AiCreditTopUpDialog
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
      />
    </>
  );
}
