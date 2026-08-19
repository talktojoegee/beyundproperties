'use client';

import { Button, Card, CardBody } from '@saas/ui';
import { Building2 } from 'lucide-react';

export function PropertyEstatesEmptyState({
  onCreate,
}: {
  onCreate: () => void;
}) {
  return (
    <Card className="border-dashed">
      <CardBody className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600">
          <Building2 className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No estates yet
        </h3>
        <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          Group your properties into estates, communities, or developments to
          manage them together and track portfolio performance.
        </p>
        <Button className="mt-6" onClick={onCreate}>
          Create your first estate
        </Button>
      </CardBody>
    </Card>
  );
}
