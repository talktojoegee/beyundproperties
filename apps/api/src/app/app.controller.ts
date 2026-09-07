import { Controller, Get } from '@nestjs/common';
import { Public } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy/decorators';
import * as Sentry from '@sentry/nestjs';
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

  /** Captures and flushes a Sentry event, then returns the event id. */
  @Public()
  @Get('debug/sentry')
  async debugSentry() {
    const client = Sentry.getClient();
    if (!client) {
      return {
        ok: false,
        reason:
          'Sentry client is not initialized. Check SENTRY_DSN and API restart.',
      };
    }

    const eventId = Sentry.captureException(
      new Error('Sentry debug probe from API'),
    );
    const flushed = await Sentry.flush(8000);

    return {
      ok: flushed && Boolean(eventId),
      eventId,
      flushed,
      environment: client.getOptions().environment ?? null,
    };
  }
}
