import { Body, Controller, Get, Post } from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { submitPlatformContactSchema } from '@saas/validation';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformContactService } from '../services/platform-contact.service';

@Controller('platform/contact')
@SkipTenant()
export class PlatformContactController {
  constructor(private readonly contactService: PlatformContactService) {}

  @Public()
  @Get('config')
  getConfig() {
    return this.contactService.getPublicConfig();
  }

  @Public()
  @Post()
  submit(
    @Body(ZodBody(submitPlatformContactSchema))
    body: ReturnType<typeof submitPlatformContactSchema.parse>,
  ) {
    return this.contactService.submit(body);
  }
}
