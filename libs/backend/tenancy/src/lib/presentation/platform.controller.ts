import { Controller, Get } from '@nestjs/common';
import { Public } from '@saas/backend-core';
import { SkipTenant } from '../decorators/tenant.decorators';

@Controller('platform')
@Public()
@SkipTenant()
export class PlatformController {
  @Get('health')
  health() {
    return {
      scope: 'platform',
      status: 'ok',
    };
  }
}
