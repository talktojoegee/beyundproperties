import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { SkipTenant } from '@saas/tenancy/decorators';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import {
  listEmailDeliveryLogsSchema,
  listEmailTemplatesSchema,
  previewEmailTemplateSchema,
  sendTestEmailSchema,
  updateEmailAutomationSchema,
  updateEmailTemplateSchema,
} from '@saas/validation';
import { ZodBody } from '@saas/backend-core';
import { EmailTemplateService } from '../application/email-template.service';

@Controller('platform/emails')
@SkipTenant()
export class PlatformEmailController {
  constructor(private readonly emails: EmailTemplateService) {}

  @Get('templates')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_READ)
  listTemplates(@Query() query: Record<string, string>) {
    return this.emails.listTemplates(listEmailTemplatesSchema.parse(query));
  }

  @Get('automations')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_READ)
  listAutomations() {
    return this.emails.listAutomations();
  }

  @Get('delivery-logs')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_READ)
  listDeliveryLogs(@Query() query: Record<string, string>) {
    return this.emails.listDeliveryLogs(
      listEmailDeliveryLogsSchema.parse(query),
    );
  }

  @Get('templates/:id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_READ)
  getTemplate(@Param('id') id: string) {
    return this.emails.getTemplate(id);
  }

  @Patch('templates/:id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_WRITE)
  updateTemplate(
    @Param('id') id: string,
    @Body(ZodBody(updateEmailTemplateSchema))
    body: ReturnType<typeof updateEmailTemplateSchema.parse>,
  ) {
    return this.emails.updateTemplate(id, body);
  }

  @Patch('automations/:id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_WRITE)
  updateAutomation(
    @Param('id') id: string,
    @Body(ZodBody(updateEmailAutomationSchema))
    body: ReturnType<typeof updateEmailAutomationSchema.parse>,
  ) {
    return this.emails.updateAutomation(id, body);
  }

  @Post('preview')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_READ)
  preview(
    @Body(ZodBody(previewEmailTemplateSchema))
    body: ReturnType<typeof previewEmailTemplateSchema.parse>,
  ) {
    return this.emails.preview(body);
  }

  @Post('test-send')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_EMAILS_WRITE)
  sendTest(
    @Body(ZodBody(sendTestEmailSchema))
    body: ReturnType<typeof sendTestEmailSchema.parse>,
  ) {
    return this.emails.sendTestEmail(body);
  }
}
