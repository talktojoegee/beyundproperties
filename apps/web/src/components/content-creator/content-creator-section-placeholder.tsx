'use client';

import { Button, Card, CardBody } from '@saas/ui';
import Link from 'next/link';

export function ContentCreatorSectionPlaceholder({
  title,
  description,
  primaryHref,
  primaryLabel,
}: {
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
}) {
  return (
    <Card>
      <CardBody className="flex flex-col items-start gap-4 py-10">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {description}
          </p>
        </div>
        {primaryHref && primaryLabel ? (
          <Button asChild>
            <Link href={primaryHref}>{primaryLabel}</Link>
          </Button>
        ) : null}
      </CardBody>
    </Card>
  );
}
