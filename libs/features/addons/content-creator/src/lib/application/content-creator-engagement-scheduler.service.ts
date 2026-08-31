import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ContentCreatorEngagementSyncService } from './content-creator-engagement-sync.service';

@Injectable()
export class ContentCreatorEngagementSchedulerService {
  private readonly logger = new Logger(
    ContentCreatorEngagementSchedulerService.name,
  );
  private running = false;

  constructor(private readonly sync: ContentCreatorEngagementSyncService) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async syncEngagementItems() {
    if (this.running) return;
    this.running = true;
    try {
      const count = await this.sync.syncAllTenants();
      if (count > 0) {
        this.logger.log(`Synced ${count} creator engagement item(s)`);
      }
    } catch (error) {
      this.logger.error(
        'Failed to sync creator engagement',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }
}
