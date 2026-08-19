'use client';

import {
  useCreateEmployeeMediaFolder,
  useCreateEmployeeMediaShare,
  useDeleteEmployeeMediaFile,
  useDeleteEmployeeMediaFolder,
  useDeleteEmployeeMediaShare,
  useEmployeeMediaShares,
  useHrEmployeeMedia,
  useLockEmployeeMediaFile,
  useLockEmployeeMediaFolder,
  useRemoveEmployeeMediaFileLock,
  useRemoveEmployeeMediaFolderLock,
  useUnlockEmployeeMediaFile,
  useUnlockEmployeeMediaFolder,
  useUploadEmployeeMediaFiles,
} from '@saas/hooks';
import type {
  HrEmployeeMediaFileDto,
  HrEmployeeMediaFolderDto,
} from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  Table,
  Td,
  Th,
  formatDisplayDateTime,
  showAlert,
} from '@saas/ui';
import {
  ChevronRight,
  Folder,
  FolderPlus,
  Info,
  Lock,
  LockOpen,
  MoreHorizontal,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  MediaFileThumbnail,
  formatFileSize,
  readMediaUnlockToken,
  writeMediaUnlockToken,
} from '../../lib/media-utils';
import { MediaContextMenu } from './media-context-menu';
import { MediaFilePreviewDialog } from './media-file-preview-dialog';
import { MediaFileName } from './media-file-name';
import {
  formatMediaDisplayName,
  shouldPreviewMediaFile,
  downloadMediaFile,
} from '../../lib/media-file-open';
import {
  DEFAULT_MEDIA_SORT,
  MEDIA_FILE_TYPE_OPTIONS,
  MEDIA_SORT_OPTIONS,
  parseMediaSortValue,
} from '../../lib/media-filter-options';

export function EmployeeMediaManager({
  employeeId,
  libraryOptions,
  onEmployeeChange,
  librariesLoading = false,
}: {
  employeeId: string;
  libraryOptions: { value: string; label: string }[];
  onEmployeeChange: (employeeId: string) => void;
  librariesLoading?: boolean;
}) {
  const [folderId, setFolderId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [mimeCategory, setMimeCategory] = useState('all');
  const [uploadedFrom, setUploadedFrom] = useState('');
  const [uploadedTo, setUploadedTo] = useState('');
  const [sortValue, setSortValue] = useState(DEFAULT_MEDIA_SORT);
  const sortParams = parseMediaSortValue(sortValue);
  const [unlockToken, setUnlockToken] = useState<string | undefined>();
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [itemMenu, setItemMenu] = useState<{
    x: number;
    y: number;
    target:
      | { type: 'folder'; item: HrEmployeeMediaFolderDto }
      | { type: 'file'; item: HrEmployeeMediaFileDto };
  } | null>(null);
  const [shareTarget, setShareTarget] = useState<
    | { type: 'folder'; item: HrEmployeeMediaFolderDto }
    | { type: 'file'; item: HrEmployeeMediaFileDto }
    | null
  >(null);
  const [lockTarget, setLockTarget] = useState<
    | { type: 'folder'; item: HrEmployeeMediaFolderDto; mode: 'lock' | 'unlock' }
    | { type: 'file'; item: HrEmployeeMediaFileDto; mode: 'lock' | 'unlock' }
    | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'folder'; item: HrEmployeeMediaFolderDto }
    | { type: 'file'; item: HrEmployeeMediaFileDto }
    | null
  >(null);
  const [removeLockTarget, setRemoveLockTarget] = useState<
    | { type: 'folder'; item: HrEmployeeMediaFolderDto }
    | { type: 'file'; item: HrEmployeeMediaFileDto }
    | null
  >(null);
  const [previewFile, setPreviewFile] = useState<HrEmployeeMediaFileDto | null>(
    null,
  );
  const [pin, setPin] = useState('');
  const [shareEmployeeIds, setShareEmployeeIds] = useState<string[]>([]);
  const [shareEmployeePickerValue, setShareEmployeePickerValue] = useState('');
  const [sharingTarget, setSharingTarget] = useState<
    | { type: 'folder'; item: HrEmployeeMediaFolderDto }
    | { type: 'file'; item: HrEmployeeMediaFileDto }
    | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const limit = 20;
  const debouncedSearch = search.trim();

  useEffect(() => {
    setUnlockToken(readMediaUnlockToken(employeeId));
    setFolderId(null);
    setPage(1);
    setSearch('');
    setMimeCategory('all');
    setUploadedFrom('');
    setUploadedTo('');
    setSortValue(DEFAULT_MEDIA_SORT);
  }, [employeeId]);

  useEffect(() => {
    setPage(1);
  }, [folderId, mimeCategory, uploadedFrom, uploadedTo, sortValue]);

  const { data, isLoading, refetch } = useHrEmployeeMedia(
    employeeId,
    {
      page,
      limit,
      folderId,
      search: debouncedSearch || undefined,
      mimeCategory: mimeCategory !== 'all' ? mimeCategory : undefined,
      uploadedFrom: uploadedFrom || undefined,
      uploadedTo: uploadedTo || undefined,
      sortBy: sortParams.sortBy,
      sortOrder: sortParams.sortOrder,
      unlockToken,
    },
    Boolean(employeeId),
  );

  const shareEmployeeOptions = useMemo(
    () => libraryOptions.filter((option) => option.value !== employeeId),
    [employeeId, libraryOptions],
  );

  const createFolder = useCreateEmployeeMediaFolder(employeeId);
  const uploadFiles = useUploadEmployeeMediaFiles(employeeId);
  const deleteFolder = useDeleteEmployeeMediaFolder(employeeId);
  const deleteFile = useDeleteEmployeeMediaFile(employeeId);
  const lockFolder = useLockEmployeeMediaFolder(employeeId);
  const unlockFolder = useUnlockEmployeeMediaFolder(employeeId);
  const lockFile = useLockEmployeeMediaFile(employeeId);
  const unlockFile = useUnlockEmployeeMediaFile(employeeId);
  const removeFolderLock = useRemoveEmployeeMediaFolderLock(employeeId);
  const removeFileLock = useRemoveEmployeeMediaFileLock(employeeId);
  const createShare = useCreateEmployeeMediaShare(employeeId);
  const deleteShare = useDeleteEmployeeMediaShare(employeeId);

  const { data: shares } = useEmployeeMediaShares(employeeId, Boolean(employeeId));
  const itemShares = useMemo(() => {
    if (!sharingTarget) {
      return [];
    }
    return (shares ?? []).filter((share) =>
      sharingTarget.type === 'folder'
        ? share.folder?.id === sharingTarget.item.id
        : share.file?.id === sharingTarget.item.id,
    );
  }, [shares, sharingTarget]);

  const folders = data?.folders ?? [];
  const files = data?.files?.data ?? [];
  const meta = data?.files?.meta;
  const breadcrumbs = data?.breadcrumbs ?? [];
  const lockedFolderId = data?.lockedFolderId;
  const hasActiveFilters =
    mimeCategory !== 'all' ||
    Boolean(uploadedFrom) ||
    Boolean(uploadedTo) ||
    sortValue !== DEFAULT_MEDIA_SORT;

  function clearFilters() {
    setMimeCategory('all');
    setUploadedFrom('');
    setUploadedTo('');
    setSortValue(DEFAULT_MEDIA_SORT);
    setPage(1);
  }

  async function handleCreateFolder(event?: React.FormEvent) {
    event?.preventDefault();
    if (!employeeId) {
      showAlert({
        type: 'info',
        title: 'Select an employee',
        message: 'Choose an employee library before creating a folder.',
      });
      return;
    }
    if (!folderName.trim()) {
      return;
    }

    const trimmedName = folderName.trim();
    setError(null);
    try {
      await createFolder.mutateAsync({
        name: trimmedName,
        ...(folderId ? { parentId: folderId } : {}),
      });
      setFolderDialogOpen(false);
      setFolderName('');
      showAlert({
        type: 'success',
        title: 'Folder created',
        message: `"${trimmedName}" is ready.`,
      });
      await refetch();
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to create folder';
      setError(message);
      showAlert({ type: 'error', title: 'Could not create folder', message });
    }
  }

  async function handleUpload(selected: FileList | null) {
    if (!employeeId) {
      showAlert({
        type: 'info',
        title: 'Select an employee',
        message: 'Choose an employee library before uploading files.',
      });
      return;
    }
    if (!selected?.length) {
      return;
    }

    setError(null);
    try {
      const uploaded = await uploadFiles.mutateAsync({
        files: [...selected],
        folderId,
      });
      showAlert({
        type: 'success',
        title: 'Upload complete',
        message: `${uploaded.length} file${uploaded.length === 1 ? '' : 's'} uploaded.`,
      });
      await refetch();
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to upload files';
      setError(message);
      showAlert({ type: 'error', title: 'Upload failed', message });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleLockUnlock() {
    if (!lockTarget || !pin.trim()) {
      return;
    }

    setError(null);
    try {
      if (lockTarget.mode === 'lock') {
        if (lockTarget.type === 'folder') {
          await lockFolder.mutateAsync({
            folderId: lockTarget.item.id,
            pin: pin.trim(),
          });
        } else {
          await lockFile.mutateAsync({
            fileId: lockTarget.item.id,
            pin: pin.trim(),
          });
        }
        setLockTarget(null);
        setPin('');
        await refetch();
        return;
      }

      if (lockTarget.type === 'folder') {
        const response = await unlockFolder.mutateAsync({
          folderId: lockTarget.item.id,
          pin: pin.trim(),
          unlockToken,
        });
        const targetFolderId = lockTarget.item.id;
        flushSync(() => {
          writeMediaUnlockToken(employeeId, response.unlockToken);
          setUnlockToken(response.unlockToken);
          setFolderId(targetFolderId);
          setPage(1);
        });
        await queryClient.invalidateQueries({
          queryKey: ['media', 'employees', employeeId],
        });
      } else {
        const response = await unlockFile.mutateAsync({
          fileId: lockTarget.item.id,
          pin: pin.trim(),
          unlockToken,
        });
        flushSync(() => {
          writeMediaUnlockToken(employeeId, response.unlockToken);
          setUnlockToken(response.unlockToken);
        });
        await queryClient.invalidateQueries({
          queryKey: ['media', 'employees', employeeId],
        });
      }

      setLockTarget(null);
      setPin('');
    } catch (mutationError) {
      setError(
        mutationError instanceof Error
          ? mutationError.message
          : 'PIN action failed',
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setError(null);
    try {
      if (deleteTarget.type === 'file') {
        await deleteFile.mutateAsync(deleteTarget.item.id);
      } else {
        await deleteFolder.mutateAsync(deleteTarget.item.id);
      }
      setDeleteTarget(null);
      showAlert({
        type: 'success',
        title: 'Deleted',
        message:
          deleteTarget.type === 'file'
            ? `"${formatMediaDisplayName(deleteTarget.item.fileName, deleteTarget.item.fileCategory, deleteTarget.item.mimeType)}" was removed.`
            : `"${deleteTarget.item.name}" and its contents were removed.`,
      });
      await refetch();
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to delete item';
      setError(message);
      showAlert({ type: 'error', title: 'Delete failed', message });
    }
  }

  async function handleConfirmRemoveLock() {
    if (!removeLockTarget) {
      return;
    }

    setError(null);
    try {
      if (removeLockTarget.type === 'file') {
        await removeFileLock.mutateAsync(removeLockTarget.item.id);
      } else {
        await removeFolderLock.mutateAsync(removeLockTarget.item.id);
      }
      setRemoveLockTarget(null);
      showAlert({
        type: 'success',
        title: 'Lock removed',
        message: 'PIN protection has been removed from this item.',
      });
      await refetch();
    } catch (mutationError) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to remove lock';
      setError(message);
      showAlert({ type: 'error', title: 'Could not remove lock', message });
    }
  }

  async function handleShare() {
    if (!shareTarget || shareEmployeeIds.length === 0) {
      return;
    }

    setError(null);
    try {
      await Promise.all(
        shareEmployeeIds.map((employeeId) =>
          createShare.mutateAsync({
            sharedWithEmployeeId: employeeId,
            folderId:
              shareTarget.type === 'folder' ? shareTarget.item.id : undefined,
            fileId: shareTarget.type === 'file' ? shareTarget.item.id : undefined,
          }),
        ),
      );
      setShareTarget(null);
      setShareEmployeeIds([]);
      setShareEmployeePickerValue('');
      showAlert({
        type: 'success',
        title: 'Shared',
        message:
          shareEmployeeIds.length === 1
            ? 'Employee can now view this item.'
            : `${shareEmployeeIds.length} employees can now view this item.`,
      });
    } catch (mutationError) {
      const message =
        mutationError instanceof Error ? mutationError.message : 'Share failed';
      setError(message);
      showAlert({ type: 'error', title: 'Could not share', message });
    }
  }

  function openItemMenu(
    event: React.MouseEvent,
    target:
      | { type: 'folder'; item: HrEmployeeMediaFolderDto }
      | { type: 'file'; item: HrEmployeeMediaFileDto },
  ) {
    event.preventDefault();
    event.stopPropagation();
    setItemMenu({ x: event.clientX, y: event.clientY, target });
  }

  function openMediaFile(file: HrEmployeeMediaFileDto) {
    if (file.isLocked && !file.isUnlocked) {
      setLockTarget({ type: 'file', item: file, mode: 'unlock' });
      return;
    }
    if (!file.url) {
      return;
    }
    if (shouldPreviewMediaFile(file)) {
      setPreviewFile(file);
      return;
    }
    void downloadMediaFile(file.url, file.fileName, file.fileCategory, file.mimeType);
  }

  function openFolder(folder: HrEmployeeMediaFolderDto) {
    if (!folder.isLocked || folder.isUnlocked) {
      setFolderId(folder.id);
      setPage(1);
      return;
    }
    setLockTarget({
      type: 'folder',
      item: folder,
      mode: 'unlock',
    });
  }

  return (
    <>
      <Card
        className="relative overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800"
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void handleUpload(event.dataTransfer.files);
        }}
      >
        {dragOver ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-brand-400 bg-brand-50/80 dark:bg-brand-950/40">
            <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
              Drop files to upload
            </p>
          </div>
        ) : null}

        <CardBody className="relative p-0">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div className="min-w-[220px] flex-1">
              <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                Employee library
              </p>
              <SearchableSelect
                value={employeeId}
                onChange={onEmployeeChange}
                options={libraryOptions}
                name="employeeLibrary"
                placeholder={
                  librariesLoading ? 'Loading libraries…' : 'Select employee'
                }
                disabled={librariesLoading || libraryOptions.length === 0}
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search files…"
                  className="pl-9"
                  disabled={!employeeId}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                loading={uploadFiles.isPending}
                disabled={!employeeId}
              >
                <Upload className="h-4 w-4" />
                Upload file
              </Button>
              <Button
                type="button"
                onClick={() => setFolderDialogOpen(true)}
                disabled={!employeeId}
              >
                <FolderPlus className="h-4 w-4" />
                New folder
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.xls,.xlsx,.csv,.ppt,.pptx,.doc,.docx,application/pdf,image/*"
                onChange={(event) => void handleUpload(event.target.files)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-3 dark:border-slate-800">
            <div className="min-w-[160px]">
              <SearchableSelect
                value={mimeCategory}
                onChange={(value) => {
                  setMimeCategory(value);
                  setPage(1);
                }}
                options={[...MEDIA_FILE_TYPE_OPTIONS]}
                name="employeeMediaFileType"
                label="File type"
                placeholder="All types"
              />
            </div>
            <div>
              <Label htmlFor="employeeMediaUploadedFrom">From</Label>
              <Input
                id="employeeMediaUploadedFrom"
                type="date"
                value={uploadedFrom}
                onChange={(event) => {
                  setUploadedFrom(event.target.value);
                  setPage(1);
                }}
                className="w-[160px]"
              />
            </div>
            <div>
              <Label htmlFor="employeeMediaUploadedTo">To</Label>
              <Input
                id="employeeMediaUploadedTo"
                type="date"
                value={uploadedTo}
                min={uploadedFrom || undefined}
                onChange={(event) => {
                  setUploadedTo(event.target.value);
                  setPage(1);
                }}
                className="w-[160px]"
              />
            </div>
            <div className="min-w-[180px]">
              <SearchableSelect
                value={sortValue}
                onChange={(value) => {
                  setSortValue(value);
                  setPage(1);
                }}
                options={[...MEDIA_SORT_OPTIONS]}
                name="employeeMediaSort"
                label="Sort by"
                placeholder="Sort by"
              />
            </div>
            {hasActiveFilters ? (
              <Button type="button" variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 px-5 py-3 text-sm dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setFolderId(null);
                setPage(1);
              }}
              className={`rounded px-2 py-1 ${folderId === null ? 'bg-slate-100 font-medium dark:bg-slate-800' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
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
                  className={`rounded px-2 py-1 ${folderId === crumb.id ? 'bg-slate-100 font-medium dark:bg-slate-800' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
          </div>

          {error ? (
            <p className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          {!employeeId ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Select an employee library to get started
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Then use Upload file or New folder to add content.
              </p>
            </div>
          ) : isLoading ? (
            <p className="px-5 py-8 text-sm text-slate-500">Loading media…</p>
          ) : lockedFolderId ? (
            <div className="flex flex-col items-center gap-4 px-5 py-16 text-center">
              <Lock className="h-10 w-10 text-slate-400" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                This folder is locked. Enter the PIN to view its contents.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setLockTarget({
                    type: 'folder',
                    item: {
                      id: lockedFolderId,
                      name: breadcrumbs.at(-1)?.name ?? 'Folder',
                      parentId: folderId,
                      fileCount: 0,
                      subfolderCount: 0,
                      isLocked: true,
                      isUnlocked: false,
                    },
                    mode: 'unlock',
                  })
                }
              >
                Unlock folder
              </Button>
            </div>
          ) : (
            <>
              {folders.length > 0 ? (
                <div className="grid gap-2 border-b border-slate-100 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
                  {folders.map((folder) => (
                    <div key={folder.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => openFolder(folder)}
                        className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left transition hover:border-brand-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                      >
                        <Folder
                          className={`h-5 w-5 shrink-0 ${folder.isLocked ? 'text-slate-400' : 'text-amber-500'}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {folder.name}
                            {folder.isLocked ? (
                              <Lock className="ml-1.5 inline h-3.5 w-3.5 text-slate-400" />
                            ) : null}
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
                      <button
                        type="button"
                        className="absolute right-2 top-2 rounded-lg p-1 opacity-0 transition-opacity hover:bg-slate-100 group-hover:opacity-100 dark:hover:bg-slate-700"
                        onClick={(event) =>
                          openItemMenu(event, { type: 'folder', item: folder })
                        }
                      >
                        <MoreHorizontal className="h-4 w-4 text-slate-500" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {files.length === 0 && folders.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    This folder is empty
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Upload files or create a folder to get started
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      loading={uploadFiles.isPending}
                    >
                      <Upload className="h-4 w-4" />
                      Upload file
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFolderDialogOpen(true)}
                    >
                      <FolderPlus className="h-4 w-4" />
                      New folder
                    </Button>
                  </div>
                </div>
              ) : files.length > 0 ? (
                <Table>
                  <thead>
                    <tr>
                      <Th>Name</Th>
                      <Th>Type</Th>
                      <Th>Size</Th>
                      <Th>Uploaded</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {files.map((file) => (
                      <tr key={file.id}>
                        <Td className="min-w-0 max-w-xs">
                          <div className="flex min-w-0 items-center gap-3">
                            <button
                              type="button"
                              className="shrink-0 rounded-lg transition hover:opacity-80"
                              onClick={() => openMediaFile(file)}
                              aria-label={`Open ${formatMediaDisplayName(file.fileName, file.fileCategory, file.mimeType)}`}
                            >
                              <MediaFileThumbnail
                                fileName={file.fileName}
                                fileCategory={file.fileCategory}
                                mimeType={file.mimeType}
                                url={file.url}
                                isLocked={file.isLocked}
                                isUnlocked={file.isUnlocked}
                                compact
                              />
                            </button>
                            <div className="min-w-0 flex-1">
                              <MediaFileName
                                file={file}
                                onPreview={setPreviewFile}
                                onUnlock={(item) =>
                                  setLockTarget({
                                    type: 'file',
                                    item,
                                    mode: 'unlock',
                                  })
                                }
                              />
                            </div>
                          </div>
                        </Td>
                        <Td className="text-sm capitalize text-slate-500">
                          {file.documentType?.replace(/_/g, ' ') ??
                            file.fileCategory ??
                            'File'}
                        </Td>
                        <Td className="whitespace-nowrap text-sm text-slate-500">
                          {formatFileSize(file.fileSize)}
                        </Td>
                        <Td className="whitespace-nowrap text-sm text-slate-500">
                          {formatDisplayDateTime(file.createdAt)}
                        </Td>
                        <Td className="text-right">
                          <button
                            type="button"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            onClick={(event) =>
                              openItemMenu(event, { type: 'file', item: file })
                            }
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : null}

              {meta ? (
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  pageSize={meta.limit}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}

          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 dark:border-slate-800">
            Supported: images, PDF, Word, Excel, PowerPoint, CSV (max 25 MB each)
          </p>
        </CardBody>
      </Card>

      <MediaContextMenu
        open={Boolean(itemMenu)}
        x={itemMenu?.x ?? 0}
        y={itemMenu?.y ?? 0}
        onClose={() => setItemMenu(null)}
      >
        {itemMenu ? (
          <>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => {
                setShareTarget(itemMenu.target);
                setShareEmployeeIds([]);
                setShareEmployeePickerValue('');
                setItemMenu(null);
              }}
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => {
                setSharingTarget(itemMenu.target);
                setItemMenu(null);
              }}
            >
              <Share2 className="h-4 w-4" />
              Sharing
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => {
                const item = itemMenu.target.item;
                setLockTarget({
                  type: itemMenu.target.type,
                  item,
                  mode: item.isLocked ? 'unlock' : 'lock',
                });
                setItemMenu(null);
              }}
            >
              <Lock className="h-4 w-4" />
              {itemMenu.target.item.isLocked ? 'Unlock with PIN' : 'Lock with PIN'}
            </button>
            {itemMenu.target.item.isLocked ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => {
                  setRemoveLockTarget(itemMenu.target);
                  setItemMenu(null);
                }}
              >
                <LockOpen className="h-4 w-4" />
                Remove lock
              </button>
            ) : null}
            {itemMenu.target.type === 'file' &&
            itemMenu.target.item.source === 'media' ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                onClick={() => {
                  setDeleteTarget(itemMenu.target);
                  setItemMenu(null);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            ) : itemMenu.target.type === 'folder' ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                onClick={() => {
                  setDeleteTarget(itemMenu.target);
                  setItemMenu(null);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            ) : null}
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => setItemMenu(null)}
            >
              <Info className="h-4 w-4" />
              {itemMenu.target.type === 'folder'
                ? `${itemMenu.target.item.fileCount} files · ${itemMenu.target.item.subfolderCount} folders`
                : formatDisplayDateTime(itemMenu.target.item.createdAt)}
            </button>
          </>
        ) : null}
      </MediaContextMenu>

      <Dialog
        open={folderDialogOpen}
        onClose={() => setFolderDialogOpen(false)}
        title="New folder"
        description="Create a folder in the current location."
      >
        <form className="space-y-4" onSubmit={handleCreateFolder}>
          <div>
            <Label htmlFor="folderName">Folder name</Label>
            <Input
              id="folderName"
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              placeholder="e.g. Contracts"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFolderDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createFolder.isPending}
              disabled={!folderName.trim()}
            >
              Create folder
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(shareTarget)}
        onClose={() => {
          setShareTarget(null);
          setShareEmployeeIds([]);
          setShareEmployeePickerValue('');
        }}
        title="Share with employee"
        description="Grant another employee view access to this item."
      >
        <div className="space-y-4">
          <>
            <SearchableSelect
              value={shareEmployeePickerValue}
              onChange={(value) => {
                setShareEmployeeIds((current) =>
                  current.includes(value) ? current : [...current, value],
                );
                setShareEmployeePickerValue('');
              }}
              options={shareEmployeeOptions.filter(
                (option) => !shareEmployeeIds.includes(option.value),
              )}
              name="shareEmployee"
              label="Employees"
              placeholder="Add employee"
            />
            {shareEmployeeIds.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {shareEmployeeIds.map((employeeId) => {
                  const option = shareEmployeeOptions.find(
                    (candidate) => candidate.value === employeeId,
                  );
                  return (
                    <button
                      key={employeeId}
                      type="button"
                      onClick={() =>
                        setShareEmployeeIds((current) =>
                          current.filter((id) => id !== employeeId),
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/70 px-3 py-1.5 text-sm text-slate-700 shadow-sm transition hover:bg-white/90 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-900/70"
                      title="Remove"
                    >
                      <span className="max-w-[220px] truncate">
                        {option?.label ?? 'Employee'}
                      </span>
                      <span className="text-slate-400">×</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShareTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleShare}
              loading={createShare.isPending}
              disabled={shareEmployeeIds.length === 0}
            >
              Share
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(sharingTarget)}
        onClose={() => setSharingTarget(null)}
        title="Sharing"
        description="See who this item is shared with and revoke access."
      >
        <div className="space-y-4">
          {!itemShares.length ? (
            <p className="text-sm text-slate-500">
              This item hasn’t been shared with anyone yet.
            </p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Shared with</Th>
                  <Th>Date</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {itemShares.map((share) => (
                  <tr key={share.id}>
                    <Td className="font-medium text-slate-900 dark:text-slate-100">
                      {share.sharedWithEmployeeName ?? 'Employee'}
                      {share.sharedWithEmployeeNumber
                        ? ` (${share.sharedWithEmployeeNumber})`
                        : ''}
                    </Td>
                    <Td className="whitespace-nowrap text-sm text-slate-500">
                      {formatDisplayDateTime(share.createdAt)}
                    </Td>
                    <Td className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={deleteShare.isPending}
                        onClick={async () => {
                          try {
                            await deleteShare.mutateAsync(share.id);
                            showAlert({
                              type: 'success',
                              title: 'Unshared',
                              message: 'Access has been revoked.',
                            });
                          } catch (mutationError) {
                            const message =
                              mutationError instanceof Error
                                ? mutationError.message
                                : 'Failed to unshare';
                            showAlert({
                              type: 'error',
                              title: 'Could not unshare',
                              message,
                            });
                          }
                        }}
                      >
                        Unshare
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => setSharingTarget(null)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(lockTarget)}
        onClose={() => {
          setLockTarget(null);
          setPin('');
        }}
        title={lockTarget?.mode === 'lock' ? 'Set PIN lock' : 'Unlock with PIN'}
        description={
          lockTarget?.mode === 'lock'
            ? 'Choose a 4–8 digit PIN. Anyone viewing this item will need the PIN.'
            : 'Enter the PIN to unlock this item for 30 minutes.'
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="mediaPin">PIN</Label>
            <Input
              id="mediaPin"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={pin}
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, '').slice(0, 8))
              }
              placeholder="4–8 digits"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLockTarget(null);
                setPin('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleLockUnlock}
              loading={
                lockFolder.isPending ||
                unlockFolder.isPending ||
                lockFile.isPending ||
                unlockFile.isPending
              }
              disabled={pin.length < 4}
            >
              {lockTarget?.mode === 'lock' ? 'Lock' : 'Unlock'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget?.type === 'file' ? 'Delete file' : 'Delete folder'
        }
        description={
          deleteTarget?.type === 'file'
            ? `Permanently delete "${formatMediaDisplayName(deleteTarget.item.fileName, deleteTarget.item.fileCategory, deleteTarget.item.mimeType)}"? This cannot be undone.`
            : `Permanently delete "${deleteTarget?.item.name}" and everything inside it? This cannot be undone.`
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => void handleConfirmDelete()}
            loading={deleteFile.isPending || deleteFolder.isPending}
          >
            Delete
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(removeLockTarget)}
        onClose={() => setRemoveLockTarget(null)}
        title="Remove lock"
        description={
          removeLockTarget?.type === 'file'
            ? `Remove PIN protection from "${formatMediaDisplayName(removeLockTarget.item.fileName, removeLockTarget.item.fileCategory, removeLockTarget.item.mimeType)}"? Anyone with access can open it without a PIN.`
            : `Remove PIN protection from "${removeLockTarget?.item.name}"? Anyone with access can open it without a PIN.`
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setRemoveLockTarget(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirmRemoveLock()}
            loading={removeFolderLock.isPending || removeFileLock.isPending}
          >
            Remove lock
          </Button>
        </div>
      </Dialog>

      <MediaFilePreviewDialog
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </>
  );
}
