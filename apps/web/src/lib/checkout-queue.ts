const CHECKOUT_QUEUE_KEY = 'saas-checkout-queue';

export function getCheckoutQueue(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = sessionStorage.getItem(CHECKOUT_QUEUE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((slug): slug is string => typeof slug === 'string')
      : [];
  } catch {
    return [];
  }
}

export function setCheckoutQueue(slugs: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (slugs.length === 0) {
    sessionStorage.removeItem(CHECKOUT_QUEUE_KEY);
    return;
  }

  sessionStorage.setItem(CHECKOUT_QUEUE_KEY, JSON.stringify(slugs));
}

export function clearCheckoutQueue(): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.removeItem(CHECKOUT_QUEUE_KEY);
}

export function startCheckoutQueue(slugs: string[]): {
  current: string | null;
  remaining: string[];
} {
  if (slugs.length === 0) {
    clearCheckoutQueue();
    return { current: null, remaining: [] };
  }

  const [current, ...remaining] = slugs;
  setCheckoutQueue(remaining);
  return { current, remaining };
}

export function shiftCheckoutQueue(): string | null {
  const queue = getCheckoutQueue();
  if (queue.length === 0) {
    clearCheckoutQueue();
    return null;
  }

  const [next, ...remaining] = queue;
  setCheckoutQueue(remaining);
  return next;
}
