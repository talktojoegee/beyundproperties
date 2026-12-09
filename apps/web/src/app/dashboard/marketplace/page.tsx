import { Suspense } from 'react';
import { MarketplaceClient } from './marketplace-client';

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="text-center py-5">
          <div
            className="spinner-border text-primary"
            role="status"
            aria-hidden="true"
          />
          <p className="text-muted mt-2 mb-0">Loading marketplace...</p>
        </div>
      }
    >
      <MarketplaceClient />
    </Suspense>
  );
}
