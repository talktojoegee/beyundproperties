import { Suspense } from 'react';
import { BillingClient } from './billing-client';

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <BillingClient />
    </Suspense>
  );
}
