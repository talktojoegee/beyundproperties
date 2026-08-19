interface PaystackTransaction {
  reference: string;
}

interface PaystackPopInstance {
  newTransaction: (options: {
    key: string;
    email: string;
    amount: number;
    ref?: string;
    currency?: string;
    onSuccess?: (transaction: PaystackTransaction) => void;
    onCancel?: () => void;
  }) => void;
  resumeTransaction: (
    accessCode: string,
    callbacks?: {
      onSuccess?: (transaction: PaystackTransaction) => void;
      onCancel?: () => void;
    },
  ) => void;
}

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopInstance;
  }
}

const PAYSTACK_INLINE_V2 = 'https://js.paystack.co/v2/inline.js';

function isPaystackV2Loaded(): boolean {
  return typeof window.PaystackPop === 'function';
}

export function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (isPaystackV2Loaded()) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-paystack-inline="v2"]',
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
    script.src = PAYSTACK_INLINE_V2;
    script.async = true;
    script.dataset.paystackInline = 'v2';
    script.onload = () => {
      if (!isPaystackV2Loaded()) {
        reject(new Error('Paystack popup failed to initialize'));
        return;
      }
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load Paystack'));
    document.body.appendChild(script);
  });
}

export function openPaystackPopup(options: {
  publicKey?: string;
  accessCode?: string;
  email?: string;
  amount?: number;
  reference?: string;
  currency?: string;
  onClose?: () => void;
  onSuccess: (reference: string) => void | Promise<void>;
}): void {
  if (!isPaystackV2Loaded() || !window.PaystackPop) {
    throw new Error('Paystack could not be loaded');
  }

  const popup = new window.PaystackPop();
  const onSuccess = (transaction: PaystackTransaction) => {
    void options.onSuccess(transaction.reference);
  };
  const onCancel = () => options.onClose?.();

  if (options.accessCode) {
    popup.resumeTransaction(options.accessCode, {
      onSuccess,
      onCancel,
    });
    return;
  }

  if (!options.publicKey || !options.email) {
    throw new Error('Paystack inline checkout is not configured');
  }

  popup.newTransaction({
    key: options.publicKey,
    email: options.email,
    amount: Math.round((options.amount ?? 0) * 100),
    ref: options.reference,
    currency: options.currency?.toUpperCase() ?? 'NGN',
    onSuccess,
    onCancel,
  });
}
