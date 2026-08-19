'use client';

import { useHrEmployeeMedia, useSharedEmployeeLibraryItems } from '@saas/hooks';
import type { HrEmployeeProfileDto } from '@saas/types';
import {
  Badge,
  Card,
  CardBody,
  formatDisplayDateTime,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { ChevronRight, FileText, Folder } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

function PremiumPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-dashed border-slate-200 dark:border-slate-700">
      <CardBody className="flex flex-col items-center justify-center py-14 text-center">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          {title}
        </p>
        <p className="mt-2 max-w-md text-sm text-slate-500">{description}</p>
        <Link
          href="/dashboard/marketplace"
          className="mt-4 text-sm font-medium text-brand-600"
        >
          View in marketplace
        </Link>
      </CardBody>
    </Card>
  );
}

export function EmployeeProfileDocumentsTab({
  profile,
  editHref,
}: {
  profile: HrEmployeeProfileDto;
  editHref: string;
}) {
  const [folderId, setFolderId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading } = useHrEmployeeMedia(
    profile.id,
    { page, limit, folderId },
    profile.entitlements.media,
  );
  const { data: sharedItems, isLoading: sharedLoading } =
    useSharedEmployeeLibraryItems(profile.entitlements.media && profile.isSelfView);

  if (!profile.entitlements.media) {
    return (
      <PremiumPlaceholder
        title="Media add-on required"
        description="Subscribe to Media to browse folders and files for this employee."
      />
    );
  }

  const folders = data?.folders ?? [];
  const files = data?.files?.data ?? [];
  const meta = data?.files?.meta;
  const breadcrumbs = data?.breadcrumbs ?? [];

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardBody className="p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Documents & media
            </h3>
            <p className="text-sm text-slate-500">
              Files and folders for this employee
            </p>
          </div>
          <Link
            href={editHref}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Upload files
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 px-5 py-3 text-sm dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setFolderId(null);
              setPage(1);
            }}
            className={`rounded px-2 py-1 ${folderId === null ? 'bg-slate-100 font-medium dark:bg-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Root
          </button>
          {breadcrumbs.map((crumb) => (
            <span key={crumb.id} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-slate-400" />
              <button
                type="button"
                onClick={() => {
                  setFolderId(crumb.id);
                  setPage(1);
                }}
                className={`rounded px-2 py-1 ${folderId === crumb.id ? 'bg-slate-100 font-medium dark:bg-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </div>

        {isLoading ? (
          <p className="px-5 py-8 text-sm text-slate-500">Loading files…</p>
        ) : (
          <>
            {folders.length > 0 ? (
              <div className="grid gap-2 border-b border-slate-100 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      setFolderId(folder.id);
                      setPage(1);
                    }}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left transition hover:border-brand-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                  >
                    <Folder className="h-5 w-5 shrink-0 text-amber-500" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {folder.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {folder.fileCount} file
                        {folder.fileCount === 1 ? '' : 's'}
                        {folder.subfolderCount > 0
                          ? ` · ${folder.subfolderCount} folder${folder.subfolderCount === 1 ? '' : 's'}`
                          : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}

            {files.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No files in this folder yet.
              </p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Type</Th>
                    <Th>Uploaded</Th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((file) => (
                    <tr key={file.id}>
                      <Td>
                        {file.url ? (
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-brand-600 hover:text-brand-700"
                          >
                            <FileText className="h-4 w-4 shrink-0" />
                            {file.fileName}
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-slate-500">
                            <FileText className="h-4 w-4 shrink-0" />
                            {file.fileName}
                          </span>
                        )}
                      </Td>
                      <Td className="text-sm capitalize text-slate-500">
                        {file.documentType?.replace(/_/g, ' ') ?? 'File'}
                      </Td>
                      <Td className="whitespace-nowrap text-sm text-slate-500">
                        {formatDisplayDateTime(file.createdAt)}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}

            {meta ? (
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                total={meta.total}
                pageSize={meta.limit}
                onPageChange={setPage}
              />
            ) : null}

            {profile.isSelfView ? (
              <div className="border-t border-slate-100 dark:border-slate-800">
                <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    Shared with you
                  </h4>
                  <p className="text-sm text-slate-500">
                    Files and folders other employees shared with your profile
                  </p>
                </div>

                {sharedLoading ? (
                  <p className="px-5 py-8 text-sm text-slate-500">
                    Loading shared items…
                  </p>
                ) : !sharedItems?.length ? (
                  <p className="px-5 py-8 text-sm text-slate-500">
                    No shared files or folders yet.
                  </p>
                ) : (
                  <Table>
                    <thead>
                      <tr>
                        <Th>Name</Th>
                        <Th>Shared by</Th>
                        <Th>Type</Th>
                        <Th>Date</Th>
                        <Th />
                      </tr>
                    </thead>
                    <tbody>
                      {sharedItems.map((item) => {
                        const label = item.file?.fileName ?? item.folder?.name ?? 'Shared item';
                        const itemType = item.file ? 'File' : 'Folder';
                        const ownerHref = item.ownerEmployeeId
                          ? `/dashboard/hr/employees/${item.ownerEmployeeId}?tab=documents`
                          : null;

                        return (
                          <tr key={item.id}>
                            <Td className="font-medium text-slate-900 dark:text-slate-100">
                              {label}
                            </Td>
                            <Td>{item.ownerEmployeeName ?? 'Team member'}</Td>
                            <Td>
                              <div className="flex items-center gap-2">
                                <span>{itemType}</span>
                                {(item.file?.isLocked || item.folder?.isLocked) ? (
                                  <Badge tone="amber">Locked</Badge>
                                ) : null}
                              </div>
                            </Td>
                            <Td className="whitespace-nowrap text-sm text-slate-500">
                              {formatDisplayDateTime(item.createdAt)}
                            </Td>
                            <Td className="text-right">
                              {ownerHref ? (
                                <Link
                                  href={ownerHref}
                                  className="inline-flex rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:text-brand-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                  Open
                                </Link>
                              ) : null}
                            </Td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                )}
              </div>
            ) : null}
          </>
        )}
      </CardBody>
    </Card>
  );
}
