import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ContentCreatorStudioService } from './content-creator-studio.service';

@Injectable()
export class ContentCreatorStudioPollerService {
  private readonly logger = new Logger(ContentCreatorStudioPollerService.name);
  private running = false;

  constructor(private readonly studio: ContentCreatorStudioService) {}

  @Cron('*/15 * * * * *')
  async pollPendingJobs() {
    if (this.running) {
      return;
    }

    this.running = true;
    try {
      const count = await this.studio.pollPendingJobs();
      if (count > 0) {
        this.logger.debug(`Polled ${count} studio generation job(s)`);
      }
    } catch (error) {
      this.logger.error(
        'Failed to poll studio generation jobs',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }
}
