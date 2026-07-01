import { Controller, Get } from '@nestjs/common';
import { Public } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import { AppService } from './app.service';

@Controller()
@SkipTenant()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }
}
