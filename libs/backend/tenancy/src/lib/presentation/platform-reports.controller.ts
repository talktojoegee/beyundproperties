import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  previewPlatformReportSchema,
  generatePlatformReportSchema,
} from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformReportsService } from '../services/platform-reports.service';

@Controller('platform/reports')
@SkipTenant()
export class PlatformReportsController {
  constructor(private readonly reports: PlatformReportsService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_REPORTS_READ)
  catalog() {
    return this.reports.catalog();
  }

  @Post('preview')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_REPORTS_READ)
  preview(
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(previewPlatformReportSchema))
    body: ReturnType<typeof previewPlatformReportSchema.parse>,
  ) {
    return this.reports.preview(body, user.userId);
  }

  @Post('generate')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_REPORTS_READ)
  generate(
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(generatePlatformReportSchema))
    body: ReturnType<typeof generatePlatformReportSchema.parse>,
  ) {
    return this.reports.generate(body, user.userId);
  }
}
