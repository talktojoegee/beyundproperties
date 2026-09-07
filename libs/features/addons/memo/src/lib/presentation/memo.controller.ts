import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createOfficeMemoSchema,
  listOfficeMemosSchema,
  updateOfficeMemoSchema,
} from '@saas/validation';
import { MemoService } from '../application/memo.service';
import { MEMO_PERMISSIONS } from '../memo.addon';

@Controller('memo')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.MEMO)
export class MemoController {
  constructor(private readonly memos: MemoService) {}

  @Get('directory')
  @RequirePermissions(MEMO_PERMISSIONS.READ)
  directory(@CurrentTenant() tenant: TenantContextData) {
    return this.memos.getDirectory(tenant.tenantId!);
  }

  @Get('counts')
  @RequirePermissions(MEMO_PERMISSIONS.READ)
  counts(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.memos.folderCounts(tenant.tenantId!, user.membershipId!);
  }

  @Get()
  @RequirePermissions(MEMO_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = listOfficeMemosSchema.parse({
      folder: query['folder'],
      q: query['q'],
    });
    return this.memos.list(tenant.tenantId!, user.membershipId!, parsed);
  }

  @Get(':memoId')
  @RequirePermissions(MEMO_PERMISSIONS.READ)
  getOne(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memoId', ParseUUIDPipe) memoId: string,
  ) {
    return this.memos.getOne(tenant.tenantId!, user.membershipId!, memoId);
  }

  @Post()
  @RequirePermissions(MEMO_PERMISSIONS.WRITE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createOfficeMemoSchema))
    body: ReturnType<typeof createOfficeMemoSchema.parse>,
  ) {
    return this.memos.create(tenant.tenantId!, user.membershipId!, body);
  }

  @Patch(':memoId')
  @RequirePermissions(MEMO_PERMISSIONS.WRITE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memoId', ParseUUIDPipe) memoId: string,
    @Body(ZodBody(updateOfficeMemoSchema))
    body: ReturnType<typeof updateOfficeMemoSchema.parse>,
  ) {
    return this.memos.update(
      tenant.tenantId!,
      user.membershipId!,
      memoId,
      body,
    );
  }

  @Post(':memoId/publish')
  @RequirePermissions(MEMO_PERMISSIONS.WRITE)
  publish(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memoId', ParseUUIDPipe) memoId: string,
  ) {
    return this.memos.publish(tenant.tenantId!, user.membershipId!, memoId);
  }

  @Post(':memoId/acknowledge')
  @RequirePermissions(MEMO_PERMISSIONS.READ)
  acknowledge(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memoId', ParseUUIDPipe) memoId: string,
  ) {
    return this.memos.acknowledge(tenant.tenantId!, user.membershipId!, memoId);
  }

  @Post(':memoId/archive')
  @RequirePermissions(MEMO_PERMISSIONS.WRITE)
  archive(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memoId', ParseUUIDPipe) memoId: string,
  ) {
    return this.memos.archive(tenant.tenantId!, user.membershipId!, memoId);
  }
}
