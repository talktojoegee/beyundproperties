'use client';

import { Suspense } from 'react';
import { PropertySettingsView } from '../../../../components/properties/property-settings-view';

export default function PropertySettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <PropertySettingsView />
    </Suspense>
  );
}
