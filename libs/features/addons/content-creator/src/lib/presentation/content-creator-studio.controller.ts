import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  attachStudioJobToPostSchema,
  enhanceStudioPromptSchema,
  listStudioJobsSchema,
  listStudioModelsSchema,
  submitStudioGenerationSchema,
} from '@saas/validation';
import { ContentCreatorStudioService } from '../application/content-creator-studio.service';
import { CONTENT_CREATOR_PERMISSIONS } from '../content-creator.addon';

@Controller('content-creator/studios')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CONTENT_CREATOR)
export class ContentCreatorStudioController {
  constructor(private readonly studio: ContentCreatorStudioService) {}

  @Get('aspect-ratios')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listAspectRatios() {
    return this.studio.listAspectRatios();
  }

  @Get('models')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listModels(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listStudioModelsSchema.parse(query);
    return this.studio.listModels(tenant.tenantId!, parsed);
  }

  @Post('enhance-prompt')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  enhancePrompt(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(enhanceStudioPromptSchema)) body: unknown,
  ) {
    return this.studio.enhancePrompt(
      tenant.tenantId!,
      user.membershipId,
      body as never,
    );
  }

  @Post('generate')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.CREATE)
  generate(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(submitStudioGenerationSchema)) body: unknown,
  ) {
    return this.studio.submitGeneration(
      tenant.tenantId!,
      user.membershipId,
      body as never,
    );
  }

  @Get('jobs')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  listJobs(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listStudioJobsSchema.parse(query);
    return this.studio.listJobs(tenant.tenantId!, parsed);
  }

  @Get('jobs/:id')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.READ)
  getJob(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id') jobId: string,
  ) {
    return this.studio.getJob(tenant.tenantId!, jobId);
  }

  @Post('jobs/:id/attach-to-post')
  @RequirePermissions(CONTENT_CREATOR_PERMISSIONS.UPDATE)
  attachToPost(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') jobId: string,
    @Body(ZodBody(attachStudioJobToPostSchema)) body: unknown,
  ) {
    return this.studio.attachJobToPost(
      tenant.tenantId!,
      user.membershipId,
      jobId,
      body as never,
    );
  }
}
