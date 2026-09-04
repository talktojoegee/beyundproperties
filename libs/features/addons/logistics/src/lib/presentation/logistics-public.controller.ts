import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import { Throttle } from '@nestjs/throttler';
import { publicTrackLogisticsSchema } from '@saas/validation';
import { LogisticsService } from '../application/logistics.service';

@Controller('public/logistics')
@Public()
@SkipTenant()
export class LogisticsPublicController {
  constructor(private readonly logistics: LogisticsService) {}

  @Get('track/:trackingNumber')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  track(@Param('trackingNumber') trackingNumber: string) {
    const parsed = publicTrackLogisticsSchema.parse({ trackingNumber });
    return this.logistics.getPublicTracking(parsed.trackingNumber);
  }

  @Get('track')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  trackQuery(@Query('trackingNumber') trackingNumber: string) {
    const parsed = publicTrackLogisticsSchema.parse({
      trackingNumber: trackingNumber ?? '',
    });
    return this.logistics.getPublicTracking(parsed.trackingNumber);
  }
}
