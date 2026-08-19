'use client';

import { useHasMediaAddon, useSharedEmployeeMedia } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Table,
  Td,
  Th,
  cn,
  formatDisplayDateTime,
} from '@saas/ui';
import { FileImage, FolderOpen, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { MediaManager } from '../../../components/media/media-manager';

function MediaTabButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof FolderOpen;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
        active
          ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-600/25'
          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

export default function MediaAddonPage() {
  const { hasMedia, isLoading: mediaLoading } = useHasMediaAddon();
  const [activeTab, setActiveTab] = useState<'library' | 'shared'>('library');
  const { data: sharedItems, isLoading: sharedLoading } =
    useSharedEmployeeMedia(hasMedia);

  if (mediaLoading) {
    return (
      <>
        <PageHeader
          title="Media"
          description="Central file storage for your organization"
        />
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading…</p>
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
          description="Central file storage for your organization"
        />
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-violet-100 p-2 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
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
                  Subscribe to Media for central storage, folders, uploads,
                  sharing, and PIN-protected files.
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
        description="Central file storage — upload, organize, and share across your organization"
      />

      <div className="mb-6 overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 dark:bg-slate-800/50">
        <div className="flex w-max min-w-full gap-1">
          <MediaTabButton
            active={activeTab === 'library'}
            label="File manager"
            icon={FolderOpen}
            onClick={() => setActiveTab('library')}
          />
          <MediaTabButton
            active={activeTab === 'shared'}
            label="Shared with me"
            icon={Share2}
            onClick={() => setActiveTab('shared')}
          />
        </div>
      </div>

      {activeTab === 'library' ? (
        <MediaManager />
      ) : (
        <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
          <CardBody className="p-0">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Shared with me
              </h3>
              <p className="text-sm text-slate-500">
                Files and folders other team members shared with you
              </p>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Shared by</Th>
                  <Th>Date</Th>
                </tr>
              </thead>
              <tbody>
                {sharedLoading ? (
                  <EmptyRow colSpan={3} message="Loading shared items…" />
                ) : !sharedItems?.length ? (
                  <EmptyRow colSpan={3} message="Nothing has been shared with you yet" />
                ) : (
                  sharedItems.map((item) => (
                    <tr key={item.id}>
                      <Td>
                        <span className="inline-flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                          <Share2 className="h-4 w-4 shrink-0 text-brand-600" />
                          {item.folder?.name ?? item.file?.fileName}
                        </span>
                      </Td>
                      <Td className="text-sm text-slate-500">
                        {item.sharedByName ?? 'Team member'}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-500">
                        {formatDisplayDateTime(item.createdAt)}
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      )}
    </>
  );
}
