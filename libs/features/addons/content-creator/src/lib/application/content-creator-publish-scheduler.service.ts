import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ContentCreatorQueueService } from './content-creator-queue.service';

@Injectable()
export class ContentCreatorPublishSchedulerService {
  private readonly logger = new Logger(
    ContentCreatorPublishSchedulerService.name,
  );
  private running = false;

  constructor(private readonly queue: ContentCreatorQueueService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async processDuePublishJobs() {
    if (this.running) return;
    this.running = true;
    try {
      const count = await this.queue.processDueJobs();
      if (count > 0) {
        this.logger.log(`Processed ${count} creator publish job(s)`);
      }
    } catch (error) {
      this.logger.error(
        'Failed to process creator publish jobs',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }
}
