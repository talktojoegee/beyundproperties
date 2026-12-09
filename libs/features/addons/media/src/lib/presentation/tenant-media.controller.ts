import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions, RoleService } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  CompleteTenantMediaFilesInput,
  CreateEmployeeMediaFolderInput,
  CreateTenantMediaShareInput,
  ListTenantMediaSharesInput,
  LockEmployeeMediaInput,
  PresignTenantMediaFilesInput,
  UpdateEmployeeMediaFolderInput,
  completeTenantMediaFilesSchema,
  createEmployeeMediaFolderSchema,
  createTenantMediaShareSchema,
  listEmployeeMediaSchema,
  listTenantMediaSharesSchema,
  lockEmployeeMediaSchema,
  presignTenantMediaFilesSchema,
  updateEmployeeMediaFolderSchema,
} from '@saas/validation';
import { TenantMediaService } from '../application/tenant-media.service';
import {
  MEDIA_MAX_FILES_PER_UPLOAD,
  MEDIA_PERMISSIONS,
} from '../media.constants';

@Controller('media/storage')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.MEDIA)
export class TenantMediaController {
  constructor(
    private readonly storage: TenantMediaService,
    private readonly roles: RoleService,
  ) {}

  @Get()
  @RequirePermissions(MEDIA_PERMISSIONS.READ)
  async list(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listEmployeeMediaSchema.parse(query);
    return this.storage.list(
      tenant.tenantId!,
      parsed,
      await this.mediaPermissions(user),
    );
  }

  @Get('share-targets')
  @RequirePermissions(MEDIA_PERMISSIONS.READ)
  async shareTargets(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.storage.listShareTargets(tenant.tenantId!, user.userId);
  }

  @Post('folders')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async createFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createEmployeeMediaFolderSchema))
    body: CreateEmployeeMediaFolderInput,
  ) {
    return this.storage.createFolder(
      tenant.tenantId!,
      user.userId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Patch('folders/:folderId')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async renameFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(updateEmployeeMediaFolderSchema))
    body: UpdateEmployeeMediaFolderInput,
  ) {
    return this.storage.renameFolder(
      tenant.tenantId!,
      folderId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Delete('folders/:folderId')
  @RequirePermissions(MEDIA_PERMISSIONS.MANAGE)
  async deleteFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('folderId', ParseUUIDPipe) folderId: string,
  ) {
    return this.storage.deleteFolder(
      tenant.tenantId!,
      folderId,
      await this.mediaPermissions(user),
    );
  }

  @Post('folders/:folderId/lock')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async lockFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
  ) {
    return this.storage.lockFolder(
      tenant.tenantId!,
      folderId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Post('folders/:folderId/unlock')
  @RequirePermissions(MEDIA_PERMISSIONS.READ)
  unlockFolder(
    @CurrentTenant() tenant: TenantContextData,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
    @Query('unlockToken') unlockToken?: string,
  ) {
    return this.storage.unlockFolder(
      tenant.tenantId!,
      folderId,
      body,
      unlockToken,
    );
  }

  @Delete('folders/:folderId/lock')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async removeFolderLock(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('folderId', ParseUUIDPipe) folderId: string,
  ) {
    return this.storage.unlockFolderWithManage(
      tenant.tenantId!,
      folderId,
      await this.mediaPermissions(user),
    );
  }

  @Post('files/presign')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async presignFiles(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(presignTenantMediaFilesSchema))
    body: PresignTenantMediaFilesInput,
  ) {
    return this.storage.presignUploads(
      tenant.tenantId!,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Post('files/complete')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async completePresignedFiles(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(completeTenantMediaFilesSchema))
    body: CompleteTenantMediaFilesInput,
  ) {
    return this.storage.completePresignedUploads(
      tenant.tenantId!,
      user.userId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Post('files')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  @UseInterceptors(
    FilesInterceptor('files', MEDIA_MAX_FILES_PER_UPLOAD, {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  async uploadFiles(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFiles()
    files: Array<{
      buffer: Buffer;
      mimetype: string;
      size: number;
      originalname: string;
    }>,
    @Query('folderId') folderId?: string,
    @Body('fileNames') fileNamesJson?: string,
  ) {
    let displayNames: string[] | undefined;
    if (fileNamesJson) {
      try {
        const parsed = JSON.parse(fileNamesJson) as unknown;
        if (Array.isArray(parsed)) {
          displayNames = parsed.map((name) => String(name));
        }
      } catch {
        displayNames = undefined;
      }
    }

    return this.storage.uploadFiles(
      tenant.tenantId!,
      user.userId,
      folderId ?? null,
      (files ?? []).map((file) => ({
        buffer: file.buffer,
        mimetype: file.mimetype,
        size: file.size,
        originalname: file.originalname,
      })),
      await this.mediaPermissions(user),
      displayNames,
    );
  }

  @Delete('files/:fileId')
  @RequirePermissions(MEDIA_PERMISSIONS.MANAGE)
  async deleteFile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ) {
    return this.storage.deleteFile(
      tenant.tenantId!,
      fileId,
      await this.mediaPermissions(user),
    );
  }

  @Post('files/:fileId/lock')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async lockFile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
  ) {
    return this.storage.lockFile(
      tenant.tenantId!,
      fileId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Post('files/:fileId/unlock')
  @RequirePermissions(MEDIA_PERMISSIONS.READ)
  unlockFile(
    @CurrentTenant() tenant: TenantContextData,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
    @Query('unlockToken') unlockToken?: string,
  ) {
    return this.storage.unlockFile(tenant.tenantId!, fileId, body, unlockToken);
  }

  @Delete('files/:fileId/lock')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async removeFileLock(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ) {
    return this.storage.removeFileLock(
      tenant.tenantId!,
      fileId,
      await this.mediaPermissions(user),
    );
  }

  @Post('shares')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async createShare(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createTenantMediaShareSchema))
    body: CreateTenantMediaShareInput,
  ) {
    return this.storage.createShare(
      tenant.tenantId!,
      user.userId,
      body,
      await this.mediaPermissions(user),
    );
  }

  @Get('shares')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async listShares(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listTenantMediaSharesSchema.parse(
      query,
    ) as ListTenantMediaSharesInput;
    return this.storage.listShares(
      tenant.tenantId!,
      parsed,
      await this.mediaPermissions(user),
    );
  }

  @Delete('shares/:shareId')
  @RequirePermissions(MEDIA_PERMISSIONS.UPLOAD)
  async deleteShare(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('shareId', ParseUUIDPipe) shareId: string,
  ) {
    return this.storage.deleteShare(
      tenant.tenantId!,
      shareId,
      await this.mediaPermissions(user),
    );
  }

  private async mediaPermissions(user: AuthenticatedUser) {
    if (!user.membershipId) {
      return { canUpload: false, canManage: false };
    }

    const [canUpload, canManage] = await Promise.all([
      this.roles.hasPermissions(
        user.membershipId,
        [MEDIA_PERMISSIONS.UPLOAD, MEDIA_PERMISSIONS.MANAGE],
        'any',
      ),
      this.roles.hasPermissions(
        user.membershipId,
        [MEDIA_PERMISSIONS.MANAGE],
        'any',
      ),
    ]);

    return { canUpload, canManage };
  }
}
