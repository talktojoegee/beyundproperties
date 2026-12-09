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
  CompleteTenantMediaFilesInput,
  CreateEmployeeMediaFolderInput,
  CreateTenantMediaShareInput,
  ListEmployeeMediaInput,
  ListTenantMediaSharesInput,
  LockEmployeeMediaInput,
  PresignTenantMediaFilesInput,
  UpdateEmployeeMediaFolderInput,
} from '@saas/validation';
import {
  MediaStorageService,
  UploadedMediaFile,
} from './media-storage.service';
import { MediaUnlockService } from './media-unlock.service';

type MediaPermissions = {
  canUpload: boolean;
  canManage: boolean;
};

@Injectable()
export class TenantMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MediaStorageService,
    private readonly unlock: MediaUnlockService,
    private readonly passwords: PasswordService,
  ) {}

  async list(
    tenantId: string,
    query: ListEmployeeMediaInput,
    permissions: MediaPermissions,
  ) {
    this.assertRead(permissions);

    const folderId = query.folderId ?? null;
    const unlockToken = query.unlockToken;

    if (folderId) {
      const folder = await this.requireFolder(tenantId, folderId);
      if (
        folder.isLocked &&
        !this.unlock.verifyTenantToken(unlockToken, tenantId, {
          type: 'folder',
          id: folder.id,
        })
      ) {
        return {
          breadcrumbs: await this.buildBreadcrumbs(tenantId, folderId),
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

    const folderWhere: Prisma.TenantMediaFolderWhereInput = {
      tenantId,
      parentId: folderId,
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const folders = await this.prisma.tenantMediaFolder.findMany({
      where: folderWhere,
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { files: true, children: true } },
      },
    });

    const fileWhere: Prisma.TenantMediaFileWhereInput = {
      tenantId,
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
      this.prisma.tenantMediaFile.count({ where: fileWhere }),
      this.prisma.tenantMediaFile.findMany({
        where: fileWhere,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.fileOrderBy(query),
      }),
    ]);

    return {
      breadcrumbs: folderId
        ? await this.buildBreadcrumbs(tenantId, folderId)
        : [],
      folders: folders.map((folder) =>
        this.folderToDto(folder, unlockToken, tenantId),
      ),
      files: {
        data: files.map((file) => this.fileToDto(file, unlockToken, tenantId)),
        meta: {
          page: query.page,
          limit: query.limit,
          total: fileTotal,
          totalPages: Math.ceil(fileTotal / query.limit) || 1,
        },
      },
      lockedFolderId: null,
    };
  }

  async listSharedWithViewer(
    tenantId: string,
    viewerUserId: string,
    membershipId?: string | null,
  ) {
    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select: { id: true },
    });

    const recipientFilters: Array<
      { sharedWithMembershipId: string } | { sharedWithEmployeeId: string }
    > = [];

    if (membershipId) {
      recipientFilters.push({ sharedWithMembershipId: membershipId });
    }
    if (viewerEmployee) {
      recipientFilters.push({ sharedWithEmployeeId: viewerEmployee.id });
    }

    if (recipientFilters.length === 0) {
      return [];
    }

    const shares = await this.prisma.tenantMediaShare.findMany({
      where: { tenantId, OR: recipientFilters },
      include: {
        folder: {
          select: { id: true, name: true, isLocked: true },
        },
        file: {
          select: { id: true, fileName: true, isLocked: true },
        },
        creator: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return shares.map((share) => ({
      id: share.id,
      permission: share.permission,
      sharedByName:
        `${share.creator?.firstName ?? ''} ${share.creator?.lastName ?? ''}`.trim() ||
        share.creator?.email ||
        'Team member',
      folder: share.folder,
      file: share.file,
      createdAt: share.createdAt.toISOString(),
    }));
  }

  async resolveMembershipId(
    tenantId: string,
    userId: string,
    membershipId?: string,
  ) {
    if (membershipId) {
      const existing = await this.prisma.tenantMembership.findFirst({
        where: {
          id: membershipId,
          tenantId,
          userId,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (existing) {
        return existing.id;
      }
    }

    const membership = await this.prisma.tenantMembership.findFirst({
      where: {
        tenantId,
        userId,
        deletedAt: null,
        status: { in: ['active', 'invited'] },
      },
      select: { id: true },
    });

    return membership?.id ?? null;
  }

  async listShareTargets(tenantId: string, viewerUserId: string) {
    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select: { id: true },
    });

    const employees = await this.prisma.hrEmployee.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(viewerEmployee ? { NOT: { id: viewerEmployee.id } } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });

    const userIds = employees
      .map((employee) => employee.userId)
      .filter((userId): userId is string => Boolean(userId));

    const memberships =
      userIds.length > 0
        ? await this.prisma.tenantMembership.findMany({
            where: {
              tenantId,
              userId: { in: userIds },
              status: { in: ['active', 'invited'] },
              deletedAt: null,
            },
            select: { id: true, userId: true },
          })
        : [];

    const membershipByUserId = new Map(
      memberships.map((membership) => [membership.userId, membership.id]),
    );

    return employees.map((employee) => {
      const personName =
        `${employee.firstName ?? ''} ${employee.lastName ?? ''}`.trim();
      const label = employee.employeeNumber
        ? `${personName} (${employee.employeeNumber})`
        : personName || employee.employeeNumber || 'Employee';
      const email = employee.user?.email ?? employee.email ?? '';
      const description = employee.employeeNumber
        ? `${employee.employeeNumber}${email ? ` · ${email}` : ''}`
        : email || undefined;

      return {
        employeeId: employee.id,
        membershipId: employee.userId
          ? (membershipByUserId.get(employee.userId) ?? null)
          : null,
        label,
        email,
        description,
        hasPlatformAccess: Boolean(employee.userId),
      };
    });
  }

  async createFolder(
    tenantId: string,
    viewerUserId: string,
    input: CreateEmployeeMediaFolderInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);

    const parentId = input.parentId ?? null;
    if (parentId) {
      await this.requireFolder(tenantId, parentId);
    }

    const existing = await this.prisma.tenantMediaFolder.findFirst({
      where: { tenantId, parentId, name: input.name.trim() },
    });

    if (existing) {
      throw new ConflictException('A folder with this name already exists');
    }

    const created = await this.prisma.tenantMediaFolder.create({
      data: {
        tenantId,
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
    folderId: string,
    input: UpdateEmployeeMediaFolderInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);

    const folder = await this.requireFolder(tenantId, folderId);
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException('Folder name is required');
    }

    const duplicate = await this.prisma.tenantMediaFolder.findFirst({
      where: {
        tenantId,
        parentId: folder.parentId,
        name,
        NOT: { id: folderId },
      },
    });

    if (duplicate) {
      throw new ConflictException('A folder with this name already exists');
    }

    const updated = await this.prisma.tenantMediaFolder.update({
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
    folderId: string,
    permissions: MediaPermissions,
  ) {
    this.assertManage(permissions);

    await this.requireFolder(tenantId, folderId);
    const descendantFolderIds = await this.collectDescendantFolderIds(
      tenantId,
      folderId,
    );
    const allFolderIds = [folderId, ...descendantFolderIds];

    const files = await this.prisma.tenantMediaFile.findMany({
      where: { tenantId, folderId: { in: allFolderIds } },
      select: { filePath: true },
    });

    await this.prisma.tenantMediaFolder.delete({ where: { id: folderId } });

    for (const file of files) {
      await this.storage.removeTenantFile(file.filePath);
    }

    return { message: 'Folder deleted' };
  }

  async uploadFiles(
    tenantId: string,
    viewerUserId: string,
    folderId: string | null,
    files: UploadedMediaFile[],
    permissions: MediaPermissions,
    displayNames?: string[],
  ) {
    this.assertUpload(permissions);

    if (folderId) {
      await this.requireFolder(tenantId, folderId);
    }

    if (!files.length) {
      throw new BadRequestException('No files provided');
    }

    const created = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const stored = await this.storage.saveTenantFile(tenantId, file);
      const displayName =
        displayNames?.[index]?.trim() || file.originalname.trim();
      const row = await this.prisma.tenantMediaFile.create({
        data: {
          tenantId,
          folderId,
          uploadedByUserId: viewerUserId,
          fileName: displayName,
          filePath: stored.filePath,
          mimeType: stored.mimeType,
          fileSize: stored.fileSize,
        },
      });
      created.push(this.fileToDto(row, undefined, tenantId));
    }

    return created;
  }

  async presignUploads(
    tenantId: string,
    input: PresignTenantMediaFilesInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    if (input.folderId) {
      await this.requireFolder(tenantId, input.folderId);
    }

    const uploads = [];
    for (const file of input.files) {
      uploads.push(
        await this.storage.createTenantPresignedUpload(
          tenantId,
          file.fileName,
          file.contentType,
          file.size,
        ),
      );
    }
    return { folderId: input.folderId ?? null, uploads };
  }

  async completePresignedUploads(
    tenantId: string,
    viewerUserId: string,
    input: CompleteTenantMediaFilesInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    const folderId = input.folderId ?? null;
    if (folderId) {
      await this.requireFolder(tenantId, folderId);
    }

    const created = [];
    for (const file of input.files) {
      this.storage.assertTenantMediaPath(tenantId, file.filePath);
      const mimeType = this.storage.validateMeta(
        file.fileName,
        file.contentType,
        file.size,
      );
      const row = await this.prisma.tenantMediaFile.create({
        data: {
          tenantId,
          folderId,
          uploadedByUserId: viewerUserId,
          fileName: file.fileName.trim(),
          filePath: file.filePath,
          mimeType,
          fileSize: file.size,
        },
      });
      created.push(this.fileToDto(row, undefined, tenantId));
    }
    return created;
  }

  async deleteFile(
    tenantId: string,
    fileId: string,
    permissions: MediaPermissions,
  ) {
    this.assertManage(permissions);

    const file = await this.requireFile(tenantId, fileId);
    await this.prisma.tenantMediaFile.delete({ where: { id: fileId } });
    await this.storage.removeTenantFile(file.filePath);
    return { message: 'File deleted' };
  }

  async lockFolder(
    tenantId: string,
    folderId: string,
    input: LockEmployeeMediaInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    await this.requireFolder(tenantId, folderId);

    const pinHash = await this.passwords.hash(input.pin);
    await this.prisma.tenantMediaFolder.update({
      where: { id: folderId },
      data: { isLocked: true, pinHash },
    });

    return { message: 'Folder locked' };
  }

  async unlockFolder(
    tenantId: string,
    folderId: string,
    input: LockEmployeeMediaInput,
    existingToken?: string,
  ) {
    const folder = await this.requireFolder(tenantId, folderId);

    if (!folder.isLocked || !folder.pinHash) {
      throw new BadRequestException('Folder is not locked');
    }

    const valid = await this.passwords.compare(input.pin, folder.pinHash);
    if (!valid) {
      throw new ForbiddenException('Incorrect PIN');
    }

    const unlockToken = this.unlock.mergeTenantUnlockToken(
      existingToken,
      tenantId,
      { folderIds: [folderId] },
    );

    return { unlockToken, expiresInSeconds: 30 * 60 };
  }

  async unlockFolderWithManage(
    tenantId: string,
    folderId: string,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    await this.requireFolder(tenantId, folderId);
    await this.prisma.tenantMediaFolder.update({
      where: { id: folderId },
      data: { isLocked: false, pinHash: null },
    });
    return { message: 'Folder unlocked' };
  }

  async lockFile(
    tenantId: string,
    fileId: string,
    input: LockEmployeeMediaInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    await this.requireFile(tenantId, fileId);

    const pinHash = await this.passwords.hash(input.pin);
    await this.prisma.tenantMediaFile.update({
      where: { id: fileId },
      data: { isLocked: true, pinHash },
    });

    return { message: 'File locked' };
  }

  async unlockFile(
    tenantId: string,
    fileId: string,
    input: LockEmployeeMediaInput,
    existingToken?: string,
  ) {
    const file = await this.requireFile(tenantId, fileId);

    if (!file.isLocked || !file.pinHash) {
      throw new BadRequestException('File is not locked');
    }

    const valid = await this.passwords.compare(input.pin, file.pinHash);
    if (!valid) {
      throw new ForbiddenException('Incorrect PIN');
    }

    const unlockToken = this.unlock.mergeTenantUnlockToken(
      existingToken,
      tenantId,
      { fileIds: [fileId] },
    );

    return { unlockToken, expiresInSeconds: 30 * 60 };
  }

  async removeFileLock(
    tenantId: string,
    fileId: string,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);
    await this.requireFile(tenantId, fileId);
    await this.prisma.tenantMediaFile.update({
      where: { id: fileId },
      data: { isLocked: false, pinHash: null },
    });
    return { message: 'File unlocked' };
  }

  async createShare(
    tenantId: string,
    viewerUserId: string,
    input: CreateTenantMediaShareInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);

    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select: { id: true },
    });

    let shareData: {
      sharedWithMembershipId: string | null;
      sharedWithEmployeeId: string | null;
    };

    if (input.sharedWithEmployeeId) {
      if (viewerEmployee?.id === input.sharedWithEmployeeId) {
        throw new BadRequestException('Cannot share with yourself');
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

      shareData = {
        sharedWithMembershipId: null,
        sharedWithEmployeeId: input.sharedWithEmployeeId,
      };
    } else if (input.sharedWithMembershipId) {
      const recipient = await this.prisma.tenantMembership.findFirst({
        where: {
          id: input.sharedWithMembershipId,
          tenantId,
          status: { in: ['active', 'invited'] },
          deletedAt: null,
        },
        include: {
          user: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      });

      if (!recipient) {
        throw new NotFoundException('Recipient not found');
      }

      shareData = {
        sharedWithMembershipId: input.sharedWithMembershipId,
        sharedWithEmployeeId: null,
      };
    } else {
      throw new BadRequestException('Recipient is required');
    }

    if (input.folderId) {
      await this.requireFolder(tenantId, input.folderId);
    } else if (input.fileId) {
      await this.requireFile(tenantId, input.fileId);
    }

    const created = await this.prisma.tenantMediaShare.create({
      data: {
        tenantId,
        ...shareData,
        folderId: input.folderId ?? null,
        fileId: input.fileId ?? null,
        permission: input.permission,
        createdByUserId: viewerUserId,
      },
      include: {
        sharedWith: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
        sharedWithEmployee: {
          select: {
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
        folder: { select: { id: true, name: true, isLocked: true } },
        file: { select: { id: true, fileName: true, isLocked: true } },
      },
    });

    const sharedWithName = created.sharedWithEmployee
      ? `${created.sharedWithEmployee.firstName ?? ''} ${created.sharedWithEmployee.lastName ?? ''}`.trim() ||
        created.sharedWithEmployee.employeeNumber ||
        'Employee'
      : created.sharedWith
        ? `${created.sharedWith.user.firstName ?? ''} ${created.sharedWith.user.lastName ?? ''}`.trim() ||
          created.sharedWith.user.email
        : 'Recipient';

    return {
      id: created.id,
      permission: created.permission,
      sharedWithMembershipId: created.sharedWithMembershipId ?? undefined,
      sharedWithEmployeeId: created.sharedWithEmployeeId ?? undefined,
      sharedWithName,
      folder: created.folder,
      file: created.file,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listShares(
    tenantId: string,
    input: ListTenantMediaSharesInput,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);

    if (input.folderId) {
      await this.requireFolder(tenantId, input.folderId);
    } else if (input.fileId) {
      await this.requireFile(tenantId, input.fileId);
    }

    const shares = await this.prisma.tenantMediaShare.findMany({
      where: {
        tenantId,
        folderId: input.folderId ?? undefined,
        fileId: input.fileId ?? undefined,
      },
      include: {
        sharedWith: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
        sharedWithEmployee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return shares.map((share) => {
      const sharedWithName = share.sharedWithEmployee
        ? `${share.sharedWithEmployee.firstName ?? ''} ${share.sharedWithEmployee.lastName ?? ''}`.trim() ||
          share.sharedWithEmployee.employeeNumber ||
          'Employee'
        : share.sharedWith
          ? `${share.sharedWith.user.firstName ?? ''} ${share.sharedWith.user.lastName ?? ''}`.trim() ||
            share.sharedWith.user.email
          : 'Recipient';

      return {
        id: share.id,
        permission: share.permission,
        sharedWithMembershipId: share.sharedWithMembershipId ?? undefined,
        sharedWithEmployeeId: share.sharedWithEmployeeId ?? undefined,
        sharedWithName,
        folder: null,
        file: null,
        createdAt: share.createdAt.toISOString(),
      };
    });
  }

  async deleteShare(
    tenantId: string,
    shareId: string,
    permissions: MediaPermissions,
  ) {
    this.assertUpload(permissions);

    const share = await this.prisma.tenantMediaShare.findFirst({
      where: { id: shareId, tenantId },
    });

    if (!share) {
      throw new NotFoundException('Share not found');
    }

    await this.prisma.tenantMediaShare.delete({ where: { id: shareId } });
    return { message: 'Share removed' };
  }

  private assertRead(_permissions: MediaPermissions) {
    return;
  }

  private assertUpload(permissions: MediaPermissions) {
    if (!permissions.canUpload) {
      throw new ForbiddenException(
        'You do not have permission to upload media',
      );
    }
  }

  private assertManage(permissions: MediaPermissions) {
    if (!permissions.canManage) {
      throw new ForbiddenException(
        'You do not have permission to manage media',
      );
    }
  }

  private async requireFolder(tenantId: string, folderId: string) {
    const folder = await this.prisma.tenantMediaFolder.findFirst({
      where: { id: folderId, tenantId },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    return folder;
  }

  private async requireFile(tenantId: string, fileId: string) {
    const file = await this.prisma.tenantMediaFile.findFirst({
      where: { id: fileId, tenantId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  private async buildBreadcrumbs(tenantId: string, folderId: string) {
    const crumbs: { id: string; name: string }[] = [];
    let currentId: string | null = folderId;

    while (currentId) {
      const folder: {
        id: string;
        name: string;
        parentId: string | null;
      } | null = await this.prisma.tenantMediaFolder.findFirst({
        where: { id: currentId, tenantId },
        select: { id: true, name: true, parentId: true },
      });

      if (!folder) {
        break;
      }

      crumbs.unshift({ id: folder.id, name: folder.name });
      currentId = folder.parentId;
    }

    return crumbs;
  }

  private async collectDescendantFolderIds(tenantId: string, folderId: string) {
    const children = await this.prisma.tenantMediaFolder.findMany({
      where: { tenantId, parentId: folderId },
      select: { id: true },
    });

    const ids: string[] = [];
    for (const child of children) {
      ids.push(child.id);
      ids.push(...(await this.collectDescendantFolderIds(tenantId, child.id)));
    }
    return ids;
  }

  private uploadedDateFilter(
    uploadedFrom?: string,
    uploadedTo?: string,
  ): Prisma.TenantMediaFileWhereInput {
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
  ): Prisma.TenantMediaFileOrderByWithRelationInput {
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
    category: string,
  ): Prisma.TenantMediaFileWhereInput {
    switch (category) {
      case 'image':
        return { mimeType: { startsWith: 'image/' } };
      case 'pdf':
        return { mimeType: 'application/pdf' };
      case 'document':
        return {
          OR: [
            { mimeType: { contains: 'word' } },
            { mimeType: 'application/msword' },
          ],
        };
      case 'spreadsheet':
        return {
          OR: [
            { mimeType: { contains: 'spreadsheet' } },
            { mimeType: { contains: 'excel' } },
            { mimeType: 'text/csv' },
          ],
        };
      case 'presentation':
        return { mimeType: { contains: 'presentation' } };
      default:
        return {};
    }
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
  ) {
    const isUnlocked =
      !folder.isLocked ||
      Boolean(
        unlockToken &&
          tenantId &&
          this.unlock.verifyTenantToken(unlockToken, tenantId, {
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
  ) {
    const isUnlocked =
      !file.isLocked ||
      this.unlock.verifyTenantToken(unlockToken, tenantId, {
        type: 'file',
        id: file.id,
      });

    return {
      id: file.id,
      fileName: file.fileName,
      url: isUnlocked ? this.storage.resolvePublicUrl(file.filePath) : null,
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
      return 'other' as const;
    }
    if (mimeType.startsWith('image/')) {
      return 'image' as const;
    }
    if (mimeType === 'application/pdf') {
      return 'pdf' as const;
    }
    if (
      mimeType.includes('spreadsheet') ||
      mimeType.includes('excel') ||
      mimeType === 'text/csv'
    ) {
      return 'spreadsheet' as const;
    }
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
      return 'presentation' as const;
    }
    if (mimeType.includes('word') || mimeType === 'application/msword') {
      return 'document' as const;
    }
    return 'other' as const;
  }
}
