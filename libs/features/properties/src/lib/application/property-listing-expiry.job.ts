import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@saas/database';

/**
 * Expires published listings past expiresAt on a schedule.
 * Must not run on the public/tenant list read path (write amplification).
 */
@Injectable()
export class PropertyListingExpiryJob {
  private readonly logger = new Logger(PropertyListingExpiryJob.name);
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireDueListings() {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      const result = await this.prisma.propertyListing.updateMany({
        where: {
          deletedAt: null,
          status: 'published',
          expiresAt: { lt: new Date() },
        },
        data: { status: 'expired' },
      });
      if (result.count > 0) {
        this.logger.log(`Expired ${result.count} property listing(s)`);
      }
    } catch (error) {
      this.logger.warn(
        `Listing expiry job failed: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    } finally {
      this.running = false;
    }
  }
}
