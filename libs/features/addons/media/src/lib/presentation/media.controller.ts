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
import {
  RequireAnyPermission,
  RequirePermissions,
  RoleService,
} from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  CreateEmployeeMediaFolderInput,
  CreateEmployeeMediaShareInput,
  LockEmployeeMediaInput,
  UpdateEmployeeMediaFolderInput,
  createEmployeeMediaFolderSchema,
  createEmployeeMediaShareSchema,
  listEmployeeMediaSchema,
  lockEmployeeMediaSchema,
  updateEmployeeMediaFolderSchema,
} from '@saas/validation';
import { HR_PERMISSIONS } from '@saas/addon-hr';
import { EmployeeMediaService } from '../application/employee-media.service';
import { TenantMediaService } from '../application/tenant-media.service';
import {
  MEDIA_MAX_FILES_PER_UPLOAD,
  MEDIA_PERMISSIONS,
} from '../media.constants';

@Controller('media')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.MEDIA)
export class MediaController {
  constructor(
    private readonly media: EmployeeMediaService,
    private readonly tenantMedia: TenantMediaService,
    private readonly roles: RoleService,
  ) {}

  @Get('shared-with-me')
  @RequirePermissions(MEDIA_PERMISSIONS.READ)
  async sharedWithMe(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const membershipId = await this.tenantMedia.resolveMembershipId(
      tenant.tenantId!,
      user.userId,
      user.membershipId,
    );

    return this.tenantMedia.listSharedWithViewer(
      tenant.tenantId!,
      user.userId,
      membershipId,
    );
  }

  @Get('employee-shared-with-me')
  @RequireAnyPermission(MEDIA_PERMISSIONS.READ, HR_PERMISSIONS.READ)
  async employeeSharedWithMe(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.media.listSharedWithViewer(tenant.tenantId!, user.userId);
  }

  @Get('libraries')
  @RequireAnyPermission(MEDIA_PERMISSIONS.READ, HR_PERMISSIONS.READ)
  async libraries(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.media.listAccessibleLibraries(
      tenant.tenantId!,
      user.userId,
      await this.readPermissions(user),
    );
  }

  @Get('employees/:employeeId')
  @RequireAnyPermission(MEDIA_PERMISSIONS.READ, HR_PERMISSIONS.READ)
  async list(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listEmployeeMediaSchema.parse(query);
    return this.media.list(
      tenant.tenantId!,
      employeeId,
      user.userId,
      parsed,
      await this.readPermissions(user),
    );
  }

  @Post('employees/:employeeId/folders')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async createFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Body(ZodBody(createEmployeeMediaFolderSchema))
    body: CreateEmployeeMediaFolderInput,
  ) {
    return this.media.createFolder(
      tenant.tenantId!,
      employeeId,
      user.userId,
      body,
      await this.writePermissions(user),
    );
  }

  @Patch('employees/:employeeId/folders/:folderId')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async renameFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(updateEmployeeMediaFolderSchema))
    body: UpdateEmployeeMediaFolderInput,
  ) {
    return this.media.renameFolder(
      tenant.tenantId!,
      employeeId,
      folderId,
      user.userId,
      body,
      await this.writePermissions(user),
    );
  }

  @Delete('employees/:employeeId/folders/:folderId')
  @RequireAnyPermission(MEDIA_PERMISSIONS.MANAGE, HR_PERMISSIONS.UPDATE)
  async deleteFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
  ) {
    return this.media.deleteFolder(
      tenant.tenantId!,
      employeeId,
      folderId,
      user.userId,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/folders/:folderId/lock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async lockFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
  ) {
    return this.media.lockFolder(
      tenant.tenantId!,
      employeeId,
      folderId,
      user.userId,
      body,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/folders/:folderId/unlock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.READ, HR_PERMISSIONS.READ)
  async unlockFolder(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
    @Query('unlockToken') unlockToken?: string,
  ) {
    return this.media.unlockFolder(
      tenant.tenantId!,
      employeeId,
      folderId,
      user.userId,
      body,
      await this.readPermissions(user),
      unlockToken,
    );
  }

  @Delete('employees/:employeeId/folders/:folderId/lock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async removeFolderLock(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('folderId', ParseUUIDPipe) folderId: string,
  ) {
    return this.media.unlockFolderWithManage(
      tenant.tenantId!,
      employeeId,
      folderId,
      user.userId,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/files')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FilesInterceptor('files', MEDIA_MAX_FILES_PER_UPLOAD, {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  async uploadFiles(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @UploadedFiles() files: Array<{
      buffer: Buffer;
      mimetype: string;
      size: number;
      originalname: string;
    }>,
    @Query('folderId') folderId?: string,
  ) {
    return this.media.uploadFiles(
      tenant.tenantId!,
      employeeId,
      user.userId,
      folderId ?? null,
      (files ?? []).map((file) => ({
        buffer: file.buffer,
        mimetype: file.mimetype,
        size: file.size,
        originalname: file.originalname,
      })),
      await this.writePermissions(user),
    );
  }

  @Delete('employees/:employeeId/files/:fileId')
  @RequireAnyPermission(MEDIA_PERMISSIONS.MANAGE, HR_PERMISSIONS.UPDATE)
  async deleteFile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ) {
    return this.media.deleteFile(
      tenant.tenantId!,
      employeeId,
      fileId,
      user.userId,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/files/:fileId/lock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async lockFile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
  ) {
    return this.media.lockFile(
      tenant.tenantId!,
      employeeId,
      fileId,
      user.userId,
      body,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/files/:fileId/unlock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.READ, HR_PERMISSIONS.READ)
  async unlockFile(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body(ZodBody(lockEmployeeMediaSchema)) body: LockEmployeeMediaInput,
    @Query('unlockToken') unlockToken?: string,
  ) {
    return this.media.unlockFile(
      tenant.tenantId!,
      employeeId,
      fileId,
      user.userId,
      body,
      await this.readPermissions(user),
      unlockToken,
    );
  }

  @Delete('employees/:employeeId/files/:fileId/lock')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async removeFileLock(
    @CurrentTenant() tenant: TenantContextData,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.media.removeFileLock(
      tenant.tenantId!,
      employeeId,
      fileId,
      await this.writePermissions(user),
    );
  }

  @Get('employees/:employeeId/shares')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async listShares(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
  ) {
    return this.media.listShares(
      tenant.tenantId!,
      employeeId,
      user.userId,
      await this.writePermissions(user),
    );
  }

  @Post('employees/:employeeId/shares')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async createShare(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Body(ZodBody(createEmployeeMediaShareSchema))
    body: CreateEmployeeMediaShareInput,
  ) {
    return this.media.createShare(
      tenant.tenantId!,
      employeeId,
      user.userId,
      body,
      await this.writePermissions(user),
    );
  }

  @Delete('employees/:employeeId/shares/:shareId')
  @RequireAnyPermission(MEDIA_PERMISSIONS.UPLOAD, HR_PERMISSIONS.UPDATE)
  async deleteShare(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Param('shareId', ParseUUIDPipe) shareId: string,
  ) {
    return this.media.deleteShare(
      tenant.tenantId!,
      employeeId,
      shareId,
      user.userId,
      await this.writePermissions(user),
    );
  }

  private async readPermissions(user: AuthenticatedUser) {
    if (!user.membershipId) {
      return { canManage: false };
    }

    const canManage = await this.roles.hasPermissions(
      user.membershipId,
      [
        MEDIA_PERMISSIONS.MANAGE,
        HR_PERMISSIONS.UPDATE,
        HR_PERMISSIONS.READ,
      ],
      'any',
    );

    return { canManage };
  }

  private async writePermissions(user: AuthenticatedUser) {
    if (!user.membershipId) {
      return { canManage: false, canUpload: false };
    }

    const [canManage, canUpload] = await Promise.all([
      this.roles.hasPermissions(
        user.membershipId,
        [MEDIA_PERMISSIONS.MANAGE, HR_PERMISSIONS.UPDATE],
        'any',
      ),
      this.roles.hasPermissions(
        user.membershipId,
        [
          MEDIA_PERMISSIONS.UPLOAD,
          MEDIA_PERMISSIONS.MANAGE,
          HR_PERMISSIONS.UPDATE,
        ],
        'any',
      ),
    ]);

    return { canManage, canUpload };
  }
}
