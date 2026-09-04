import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordService } from '@saas/auth';
import { Prisma, PrismaService } from '@saas/database';
import {
  CreateEmployeeMediaFolderInput,
  CreateEmployeeMediaShareInput,
  ListEmployeeMediaInput,
  LockEmployeeMediaInput,
  UpdateEmployeeMediaFolderInput,
} from '@saas/validation';
import {
  MediaStorageService,
  UploadedMediaFile,
} from './media-storage.service';
import { MediaUnlockService } from './media-unlock.service';

@Injectable()
export class EmployeeMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MediaStorageService,
    private readonly unlock: MediaUnlockService,
    private readonly passwords: PasswordService,
  ) {}

  async list(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    query: ListEmployeeMediaInput,
    permissions: { canManage: boolean },
  ) {
    await this.assertAccess(tenantId, employeeId, viewerUserId, permissions);

    const folderId = query.folderId ?? null;
    const unlockToken = query.unlockToken;

    if (folderId) {
      const folder = await this.requireFolder(tenantId, employeeId, folderId);
      if (
        folder.isLocked &&
        !this.unlock.verifyToken(unlockToken, tenantId, employeeId, {
          type: 'folder',
          id: folder.id,
        })
      ) {
        return {
          breadcrumbs: await this.buildBreadcrumbs(
            tenantId,
            employeeId,
            folderId,
          ),
          folders: [],
          files: {
            data: [],
            meta: {
              page: query.page,
              limit: query.limit,
              total: 0,
              totalPages: 1,
            },
          },
          lockedFolderId: folder.id,
        };
      }
    }

    const folderWhere: Prisma.HrEmployeeMediaFolderWhereInput = {
      tenantId,
      employeeId,
      parentId: folderId,
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const folders = await this.prisma.hrEmployeeMediaFolder.findMany({
      where: folderWhere,
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { files: true, children: true } },
      },
    });

    const fileWhere: Prisma.HrEmployeeMediaFileWhereInput = {
      tenantId,
      employeeId,
      folderId,
      ...(query.search
        ? { fileName: { contains: query.search, mode: 'insensitive' } }
        : {}),
      ...(query.mimeCategory && query.mimeCategory !== 'all'
        ? this.mimeCategoryFilter(query.mimeCategory)
        : {}),
      ...this.uploadedDateFilter(query.uploadedFrom, query.uploadedTo),
    };

    const [fileTotal, files] = await Promise.all([
      this.prisma.hrEmployeeMediaFile.count({ where: fileWhere }),
      this.prisma.hrEmployeeMediaFile.findMany({
        where: fileWhere,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.fileOrderBy(query),
      }),
    ]);

    const hasAdvancedFilters = Boolean(
      query.uploadedFrom ||
        query.uploadedTo ||
        (query.mimeCategory && query.mimeCategory !== 'all') ||
        query.sortBy ||
        query.sortOrder,
    );

    const legacyFiles =
      !hasAdvancedFilters &&
      folderId === null &&
      query.page === 1 &&
      !query.search
        ? await this.legacyDocumentFiles(tenantId, employeeId, unlockToken)
        : [];

    return {
      breadcrumbs: folderId
        ? await this.buildBreadcrumbs(tenantId, employeeId, folderId)
        : [],
      folders: folders.map((folder) =>
        this.folderToDto(folder, unlockToken, tenantId, employeeId),
      ),
      files: {
        data: [
          ...legacyFiles,
          ...files.map((file) =>
            this.fileToDto(file, unlockToken, tenantId, employeeId),
          ),
        ],
        meta: {
          page: query.page,
          limit: query.limit,
          total: fileTotal + legacyFiles.length,
          totalPages:
            Math.ceil((fileTotal + legacyFiles.length) / query.limit) || 1,
        },
      },
      lockedFolderId: null,
    };
  }

  async listAccessibleLibraries(
    tenantId: string,
    viewerUserId: string,
    permissions: { canManage: boolean },
  ) {
    const select = {
      id: true,
      firstName: true,
      lastName: true,
      employeeNumber: true,
      userId: true,
    } as const;

    if (permissions.canManage) {
      const employees = await this.prisma.hrEmployee.findMany({
        where: { tenantId, deletedAt: null },
        select,
        orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      });

      return employees.map((employee) =>
        this.libraryEmployeeToDto(employee, viewerUserId),
      );
    }

    const accessible = new Map<
      string,
      {
        id: string;
        firstName: string;
        lastName: string;
        employeeNumber: string | null;
        userId: string | null;
      }
    >();

    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select,
    });

    if (viewerEmployee) {
      accessible.set(viewerEmployee.id, viewerEmployee);
    }

    const sharedLibraries = await this.prisma.hrEmployeeMediaShare.findMany({
      where: {
        tenantId,
        sharedWith: { userId: viewerUserId },
      },
      distinct: ['ownerEmployeeId'],
      select: {
        owner: { select },
      },
    });

    for (const share of sharedLibraries) {
      accessible.set(share.owner.id, share.owner);
    }

    return [...accessible.values()]
      .map((employee) => this.libraryEmployeeToDto(employee, viewerUserId))
      .sort((left, right) => {
        if (left.isSelf !== right.isSelf) {
          return left.isSelf ? -1 : 1;
        }
        const leftName = `${left.firstName} ${left.lastName}`.trim();
        const rightName = `${right.firstName} ${right.lastName}`.trim();
        return leftName.localeCompare(rightName);
      });
  }

  async listSharedWithViewer(tenantId: string, viewerUserId: string) {
    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select: { id: true },
    });

    if (!viewerEmployee) {
      return [];
    }

    const shares = await this.prisma.hrEmployeeMediaShare.findMany({
      where: {
        tenantId,
        sharedWithEmployeeId: viewerEmployee.id,
      },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
        folder: {
          select: {
            id: true,
            name: true,
            isLocked: true,
          },
        },
        file: {
          select: {
            id: true,
            fileName: true,
            isLocked: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return shares.map((share) => ({
      id: share.id,
      permission: share.permission,
      ownerEmployeeId: share.ownerEmployeeId,
      ownerEmployeeName:
        `${share.owner.firstName} ${share.owner.lastName}`.trim(),
      ownerEmployeeNumber: share.owner.employeeNumber,
      folder: share.folder
        ? {
            id: share.folder.id,
            name: share.folder.name,
            isLocked: share.folder.isLocked,
          }
        : null,
      file: share.file
        ? {
            id: share.file.id,
            fileName: share.file.fileName,
            isLocked: share.file.isLocked,
          }
        : null,
      createdAt: share.createdAt.toISOString(),
    }));
  }

  async createFolder(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    input: CreateEmployeeMediaFolderInput,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    const parentId = input.parentId ?? null;
    if (parentId) {
      await this.requireFolder(tenantId, employeeId, parentId);
    }

    const existing = await this.prisma.hrEmployeeMediaFolder.findFirst({
      where: {
        tenantId,
        employeeId,
        parentId,
        name: input.name.trim(),
      },
    });

    if (existing) {
      throw new ConflictException('A folder with this name already exists');
    }

    const created = await this.prisma.hrEmployeeMediaFolder.create({
      data: {
        tenantId,
        employeeId,
        parentId,
        name: input.name.trim(),
      },
      include: {
        _count: { select: { files: true, children: true } },
      },
    });

    return this.folderToDto(created);
  }

  async renameFolder(
    tenantId: string,
    employeeId: string,
    folderId: string,
    viewerUserId: string,
    input: UpdateEmployeeMediaFolderInput,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    const folder = await this.requireFolder(tenantId, employeeId, folderId);
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException('Folder name is required');
    }

    const duplicate = await this.prisma.hrEmployeeMediaFolder.findFirst({
      where: {
        tenantId,
        employeeId,
        parentId: folder.parentId,
        name,
        NOT: { id: folderId },
      },
    });

    if (duplicate) {
      throw new ConflictException('A folder with this name already exists');
    }

    const updated = await this.prisma.hrEmployeeMediaFolder.update({
      where: { id: folderId },
      data: { name },
      include: {
        _count: { select: { files: true, children: true } },
      },
    });

    return this.folderToDto(updated);
  }

  async deleteFolder(
    tenantId: string,
    employeeId: string,
    folderId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    await this.requireFolder(tenantId, employeeId, folderId);
    const descendantFolderIds = await this.collectDescendantFolderIds(
      tenantId,
      employeeId,
      folderId,
    );
    const allFolderIds = [folderId, ...descendantFolderIds];

    const files = await this.prisma.hrEmployeeMediaFile.findMany({
      where: {
        tenantId,
        employeeId,
        folderId: { in: allFolderIds },
      },
      select: { filePath: true },
    });

    await this.prisma.hrEmployeeMediaFolder.delete({
      where: { id: folderId },
    });

    for (const file of files) {
      await this.storage.removeFile(file.filePath);
    }

    return { message: 'Folder deleted' };
  }

  async uploadFiles(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    folderId: string | null,
    files: UploadedMediaFile[],
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    if (folderId) {
      await this.requireFolder(tenantId, employeeId, folderId);
    }

    if (!files.length) {
      throw new BadRequestException('No files provided');
    }

    const created = [];
    for (const file of files) {
      const stored = await this.storage.saveEmployeeFile(
        tenantId,
        employeeId,
        file,
      );
      const row = await this.prisma.hrEmployeeMediaFile.create({
        data: {
          tenantId,
          employeeId,
          folderId,
          uploadedByUserId: viewerUserId,
          fileName: stored.fileName,
          filePath: stored.filePath,
          mimeType: stored.mimeType,
          fileSize: stored.fileSize,
        },
      });
      created.push(this.fileToDto(row, undefined, tenantId, employeeId));
    }

    return created;
  }

  async deleteFile(
    tenantId: string,
    employeeId: string,
    fileId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    const file = await this.requireFile(tenantId, employeeId, fileId);
    await this.prisma.hrEmployeeMediaFile.delete({ where: { id: fileId } });
    await this.storage.removeFile(file.filePath);
    return { message: 'File deleted' };
  }

  async lockFolder(
    tenantId: string,
    employeeId: string,
    folderId: string,
    viewerUserId: string,
    input: LockEmployeeMediaInput,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );
    await this.requireFolder(tenantId, employeeId, folderId);

    const pinHash = await this.passwords.hash(input.pin);
    await this.prisma.hrEmployeeMediaFolder.update({
      where: { id: folderId },
      data: { isLocked: true, pinHash },
    });

    return { message: 'Folder locked' };
  }

  async unlockFolder(
    tenantId: string,
    employeeId: string,
    folderId: string,
    viewerUserId: string,
    input: LockEmployeeMediaInput,
    permissions: { canManage: boolean },
    existingToken?: string,
  ) {
    await this.assertAccess(tenantId, employeeId, viewerUserId, permissions);
    const folder = await this.requireFolder(tenantId, employeeId, folderId);

    if (!folder.isLocked || !folder.pinHash) {
      throw new BadRequestException('Folder is not locked');
    }

    const valid = await this.passwords.compare(input.pin, folder.pinHash);
    if (!valid) {
      throw new ForbiddenException('Incorrect PIN');
    }

    const unlockToken = this.unlock.mergeUnlockToken(
      existingToken,
      tenantId,
      employeeId,
      { folderIds: [folderId] },
    );

    return { unlockToken, expiresInSeconds: 30 * 60 };
  }

  async unlockFolderWithManage(
    tenantId: string,
    employeeId: string,
    folderId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
    existingToken?: string,
  ) {
    if (!permissions.canUpload) {
      throw new ForbiddenException(
        'You do not have permission to remove locks',
      );
    }

    await this.requireFolder(tenantId, employeeId, folderId);
    await this.prisma.hrEmployeeMediaFolder.update({
      where: { id: folderId },
      data: { isLocked: false, pinHash: null },
    });

    return { message: 'Folder unlocked' };
  }

  async lockFile(
    tenantId: string,
    employeeId: string,
    fileId: string,
    viewerUserId: string,
    input: LockEmployeeMediaInput,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );
    await this.requireFile(tenantId, employeeId, fileId);

    const pinHash = await this.passwords.hash(input.pin);
    await this.prisma.hrEmployeeMediaFile.update({
      where: { id: fileId },
      data: { isLocked: true, pinHash },
    });

    return { message: 'File locked' };
  }

  async unlockFile(
    tenantId: string,
    employeeId: string,
    fileId: string,
    viewerUserId: string,
    input: LockEmployeeMediaInput,
    permissions: { canManage: boolean },
    existingToken?: string,
  ) {
    await this.assertAccess(tenantId, employeeId, viewerUserId, permissions);
    const file = await this.requireFile(tenantId, employeeId, fileId);

    if (!file.isLocked || !file.pinHash) {
      throw new BadRequestException('File is not locked');
    }

    const valid = await this.passwords.compare(input.pin, file.pinHash);
    if (!valid) {
      throw new ForbiddenException('Incorrect PIN');
    }

    const unlockToken = this.unlock.mergeUnlockToken(
      existingToken,
      tenantId,
      employeeId,
      { fileIds: [fileId] },
    );

    return { unlockToken, expiresInSeconds: 30 * 60 };
  }

  async removeFileLock(
    tenantId: string,
    employeeId: string,
    fileId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    if (!permissions.canUpload) {
      throw new ForbiddenException(
        'You do not have permission to remove locks',
      );
    }

    await this.requireFile(tenantId, employeeId, fileId);
    await this.prisma.hrEmployeeMediaFile.update({
      where: { id: fileId },
      data: { isLocked: false, pinHash: null },
    });

    return { message: 'File unlocked' };
  }

  async listShares(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    const shares = await this.prisma.hrEmployeeMediaShare.findMany({
      where: { tenantId, ownerEmployeeId: employeeId },
      include: {
        sharedWith: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
        folder: { select: { id: true, name: true } },
        file: { select: { id: true, fileName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return shares.map((share) => ({
      id: share.id,
      permission: share.permission,
      sharedWithEmployeeId: share.sharedWithEmployeeId,
      sharedWithEmployeeName:
        `${share.sharedWith.firstName} ${share.sharedWith.lastName}`.trim(),
      sharedWithEmployeeNumber: share.sharedWith.employeeNumber,
      folder: share.folder,
      file: share.file,
      createdAt: share.createdAt.toISOString(),
    }));
  }

  async createShare(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    input: CreateEmployeeMediaShareInput,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    if (input.sharedWithEmployeeId === employeeId) {
      throw new BadRequestException('Cannot share with the same employee');
    }

    const recipient = await this.prisma.hrEmployee.findFirst({
      where: {
        id: input.sharedWithEmployeeId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient employee not found');
    }

    if (input.folderId) {
      await this.requireFolder(tenantId, employeeId, input.folderId);
    } else if (input.fileId) {
      await this.requireFile(tenantId, employeeId, input.fileId!);
    }

    const created = await this.prisma.hrEmployeeMediaShare.create({
      data: {
        tenantId,
        ownerEmployeeId: employeeId,
        sharedWithEmployeeId: input.sharedWithEmployeeId,
        folderId: input.folderId ?? null,
        fileId: input.fileId ?? null,
        permission: input.permission,
        createdByUserId: viewerUserId,
      },
      include: {
        sharedWith: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
        folder: { select: { id: true, name: true } },
        file: { select: { id: true, fileName: true } },
      },
    });

    return {
      id: created.id,
      permission: created.permission,
      sharedWithEmployeeId: created.sharedWithEmployeeId,
      sharedWithEmployeeName:
        `${created.sharedWith.firstName} ${created.sharedWith.lastName}`.trim(),
      sharedWithEmployeeNumber: created.sharedWith.employeeNumber,
      folder: created.folder,
      file: created.file,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async deleteShare(
    tenantId: string,
    employeeId: string,
    shareId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    await this.assertWriteAccess(
      tenantId,
      employeeId,
      viewerUserId,
      permissions,
    );

    const share = await this.prisma.hrEmployeeMediaShare.findFirst({
      where: { id: shareId, tenantId, ownerEmployeeId: employeeId },
    });

    if (!share) {
      throw new NotFoundException('Share not found');
    }

    await this.prisma.hrEmployeeMediaShare.delete({ where: { id: shareId } });
    return { message: 'Share removed' };
  }

  private async assertAccess(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    permissions: { canManage: boolean },
  ) {
    if (permissions.canManage) {
      return;
    }

    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      select: { userId: true },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (employee.userId === viewerUserId) {
      return;
    }

    const shared = await this.prisma.hrEmployeeMediaShare.findFirst({
      where: {
        tenantId,
        ownerEmployeeId: employeeId,
        sharedWith: { userId: viewerUserId },
      },
    });

    if (shared) {
      return;
    }

    throw new ForbiddenException(
      'You do not have access to this media library',
    );
  }

  private async assertWriteAccess(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    permissions: { canManage: boolean; canUpload: boolean },
  ) {
    if (permissions.canManage || permissions.canUpload) {
      return;
    }

    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      select: { userId: true },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (employee.userId === viewerUserId) {
      return;
    }

    throw new ForbiddenException('You do not have permission to modify media');
  }

  private async requireFolder(
    tenantId: string,
    employeeId: string,
    folderId: string,
  ) {
    const folder = await this.prisma.hrEmployeeMediaFolder.findFirst({
      where: { id: folderId, tenantId, employeeId },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    return folder;
  }

  private async requireFile(
    tenantId: string,
    employeeId: string,
    fileId: string,
  ) {
    const file = await this.prisma.hrEmployeeMediaFile.findFirst({
      where: { id: fileId, tenantId, employeeId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  private async collectDescendantFolderIds(
    tenantId: string,
    employeeId: string,
    folderId: string,
  ) {
    const descendants: string[] = [];
    let queue = [folderId];

    while (queue.length > 0) {
      const children = await this.prisma.hrEmployeeMediaFolder.findMany({
        where: {
          tenantId,
          employeeId,
          parentId: { in: queue },
        },
        select: { id: true },
      });

      const childIds = children.map((child) => child.id);
      descendants.push(...childIds);
      queue = childIds;
    }

    return descendants;
  }

  private async buildBreadcrumbs(
    tenantId: string,
    employeeId: string,
    folderId: string,
  ) {
    const crumbs: { id: string; name: string }[] = [];
    let currentId: string | null = folderId;

    for (let depth = 0; depth < 20 && currentId; depth += 1) {
      const row: {
        id: string;
        name: string;
        parentId: string | null;
      } | null = await this.prisma.hrEmployeeMediaFolder.findFirst({
        where: { id: currentId, tenantId, employeeId },
        select: { id: true, name: true, parentId: true },
      });
      if (!row) {
        break;
      }
      crumbs.unshift({ id: row.id, name: row.name });
      currentId = row.parentId;
    }

    return crumbs;
  }

  private async legacyDocumentFiles(
    tenantId: string,
    employeeId: string,
    unlockToken?: string,
  ) {
    const documents = await this.prisma.hrEmployeeDocument.findMany({
      where: { tenantId, employeeId },
      orderBy: { createdAt: 'desc' },
    });

    return documents.map((document) => ({
      id: document.id,
      fileName: document.fileName,
      url: document.filePath.startsWith('s3:')
        ? this.storage.resolvePublicUrl(document.filePath)
        : `/api/v1/uploads/hr-employees/${document.filePath.replace(/\\/g, '/')}`,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
      folderId: null,
      source: 'hr_document' as const,
      documentType: document.type,
      fileCategory: this.detectCategory(document.mimeType),
      isLocked: false,
      isUnlocked: true,
      createdAt: document.createdAt.toISOString(),
    }));
  }

  private libraryEmployeeToDto(
    employee: {
      id: string;
      firstName: string;
      lastName: string;
      employeeNumber: string | null;
      userId: string | null;
    },
    viewerUserId: string,
  ) {
    return {
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      employeeNumber: employee.employeeNumber,
      isSelf: employee.userId === viewerUserId,
    };
  }

  private folderToDto(
    folder: {
      id: string;
      name: string;
      parentId: string | null;
      isLocked: boolean;
      _count: { files: number; children: number };
    },
    unlockToken?: string,
    tenantId?: string,
    employeeId?: string,
  ) {
    const isUnlocked =
      !folder.isLocked ||
      Boolean(
        unlockToken &&
          tenantId &&
          employeeId &&
          this.unlock.verifyToken(unlockToken, tenantId, employeeId, {
            type: 'folder',
            id: folder.id,
          }),
      );

    return {
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      fileCount: folder._count.files,
      subfolderCount: folder._count.children,
      isLocked: folder.isLocked,
      isUnlocked,
    };
  }

  private fileToDto(
    file: {
      id: string;
      fileName: string;
      filePath: string;
      mimeType: string | null;
      fileSize: number | null;
      folderId: string | null;
      isLocked: boolean;
      createdAt: Date;
    },
    unlockToken: string | undefined,
    tenantId: string,
    employeeId: string,
  ) {
    const isUnlocked =
      !file.isLocked ||
      this.unlock.verifyToken(unlockToken, tenantId, employeeId, {
        type: 'file',
        id: file.id,
      });

    return {
      id: file.id,
      fileName: file.fileName,
      url: isUnlocked
        ? file.filePath.startsWith('s3:')
          ? this.storage.resolvePublicUrl(file.filePath)
          : `/api/v1/uploads/hr-employees/${file.filePath.replace(/\\/g, '/')}`
        : null,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      folderId: file.folderId,
      source: 'media' as const,
      documentType: null,
      fileCategory: this.detectCategory(file.mimeType),
      isLocked: file.isLocked,
      isUnlocked,
      createdAt: file.createdAt.toISOString(),
    };
  }

  private detectCategory(mimeType: string | null) {
    if (!mimeType) {
      return 'other';
    }
    if (mimeType.startsWith('image/')) {
      return 'image';
    }
    if (mimeType === 'application/pdf') {
      return 'pdf';
    }
    if (
      mimeType.includes('spreadsheet') ||
      mimeType.includes('excel') ||
      mimeType === 'text/csv'
    ) {
      return 'spreadsheet';
    }
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
      return 'presentation';
    }
    if (mimeType.includes('word') || mimeType === 'application/msword') {
      return 'document';
    }
    return 'other';
  }

  private uploadedDateFilter(
    uploadedFrom?: string,
    uploadedTo?: string,
  ): Prisma.HrEmployeeMediaFileWhereInput {
    if (!uploadedFrom && !uploadedTo) {
      return {};
    }

    const createdAt: Prisma.DateTimeFilter = {};
    if (uploadedFrom) {
      createdAt.gte = new Date(`${uploadedFrom}T00:00:00.000Z`);
    }
    if (uploadedTo) {
      createdAt.lte = new Date(`${uploadedTo}T23:59:59.999Z`);
    }

    return { createdAt };
  }

  private fileOrderBy(
    query: ListEmployeeMediaInput,
  ): Prisma.HrEmployeeMediaFileOrderByWithRelationInput {
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    switch (sortBy) {
      case 'fileSize':
        return { fileSize: sortOrder };
      case 'fileName':
        return { fileName: sortOrder };
      default:
        return { createdAt: sortOrder };
    }
  }

  private mimeCategoryFilter(
    category: NonNullable<ListEmployeeMediaInput['mimeCategory']>,
  ): Prisma.HrEmployeeMediaFileWhereInput {
    switch (category) {
      case 'image':
        return { mimeType: { startsWith: 'image/' } };
      case 'pdf':
        return { mimeType: 'application/pdf' };
      case 'spreadsheet':
        return {
          OR: [
            { mimeType: { contains: 'spreadsheet', mode: 'insensitive' } },
            { mimeType: { contains: 'excel', mode: 'insensitive' } },
            { mimeType: 'text/csv' },
          ],
        };
      case 'presentation':
        return {
          OR: [
            { mimeType: { contains: 'presentation', mode: 'insensitive' } },
            { mimeType: { contains: 'powerpoint', mode: 'insensitive' } },
          ],
        };
      case 'document':
        return {
          OR: [
            { mimeType: { contains: 'word', mode: 'insensitive' } },
            { mimeType: 'application/msword' },
          ],
        };
      default:
        return {};
    }
  }
}
