import { CheckoutSessionDto } from '@saas/types';
import { getApiClient } from '@saas/web-auth';
import { loadPaystackScript, openPaystackPopup } from './paystack-inline';

export interface BillingCheckoutHandlers {
  addonSlug: string;
  onSuccess?: (addonSlug: string) => void | Promise<void>;
  onCancel?: () => void;
  onError?: (message: string) => void;
}

async function syncAddonAfterPayment(addonSlug: string): Promise<void> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      const result = await getApiClient().post<{
        activated: boolean;
      }>(`/billing/subscriptions/${addonSlug}/sync`);

      if (result.activated) {
        return;
      }
    } catch {
      // Retry until payment is confirmed.
    }

    await new Promise((resolve) => window.setTimeout(resolve, 1500));
  }

  throw new Error(
    'Payment received but activation is still pending. Please refresh in a moment.',
  );
}

export async function completeBillingCheckout(
  session: CheckoutSessionDto,
  handlers: BillingCheckoutHandlers,
): Promise<void> {
  if (session.provider === 'stripe') {
    if (session.url) {
      window.location.href = session.url;
    }
    return;
  }

  if (session.provider !== 'paystack') {
    return;
  }

  const accessCode = session.accessCode;
  const canUseInline =
    Boolean(accessCode) ||
    Boolean(session.publicKey && session.email);

  if (!canUseInline) {
    throw new Error(
      'Paystack popup checkout is not available. Confirm PAYSTACK_PUBLIC_KEY is set and try again.',
    );
  }

  await loadPaystackScript();

  await new Promise<void>((resolve, reject) => {
    let settled = false;

    const finish = (action: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      action();
    };

    try {
      openPaystackPopup({
        accessCode,
        publicKey: session.publicKey,
        email: session.email,
        amount: session.amount,
        reference: session.reference ?? session.sessionId,
        currency: session.currency,
        onClose: () => {
          handlers.onCancel?.();
          finish(resolve);
        },
        onSuccess: async () => {
          try {
            await syncAddonAfterPayment(handlers.addonSlug);
            await handlers.onSuccess?.(handlers.addonSlug);
            finish(resolve);
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : 'Payment verification failed';
            handlers.onError?.(message);
            finish(() => reject(new Error(message)));
          }
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to open Paystack checkout';
      handlers.onError?.(message);
      reject(new Error(message));
    }
  });
}
