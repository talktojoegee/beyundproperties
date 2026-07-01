'use client';

import { useHasHrAddon, useHasMediaAddon } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import { FileImage } from 'lucide-react';
import Link from 'next/link';

export default function MediaAddonPage() {
  const { hasHr, isLoading: hrLoading } = useHasHrAddon();
  const { hasMedia, isLoading: mediaLoading } = useHasMediaAddon();

  if (hrLoading || mediaLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-3 text-sm text-slate-500">Loading…</p>
      </div>
    );
  }

  if (!hasHr) {
    return (
      <>
        <PageHeader
          title="Media"
          description="Employee documents, resumes, and profile media"
        />
        <Card>
          <CardBody>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Install the free{' '}
              <Link
                href="/dashboard/marketplace"
                className="font-medium text-brand-600 hover:text-brand-700"
              >
                HR addon
              </Link>{' '}
              first — Media attaches files to employee profiles.
            </p>
          </CardBody>
        </Card>
      </>
    );
  }

  if (!hasMedia) {
    return (
      <>
        <PageHeader
          title="Media"
          description="Employee documents, resumes, and profile media"
        />
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-violet-100 p-2 text-violet-700">
                <FileImage className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    Media add-on
                  </h3>
                  <Badge tone="violet">Premium</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Subscribe to Media to upload profile photos, resumes, and HR
                  documents when adding or editing employees.
                </p>
              </div>
            </div>
            <Link href="/dashboard/marketplace">
              <Button>View in marketplace</Button>
            </Link>
          </CardBody>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Media"
        description="Employee documents are managed on each employee profile"
      />
      <Card>
        <CardBody className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your workspace has Media enabled. Upload files from an
            employee&apos;s edit page or when creating a new employee.
          </p>
          <Link href="/dashboard/hr/employees">
            <Button variant="outline">Go to employees</Button>
          </Link>
        </CardBody>
      </Card>
    </>
  );
}
