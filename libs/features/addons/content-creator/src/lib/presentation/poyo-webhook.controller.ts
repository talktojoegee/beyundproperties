import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '@saas/backend-core';
import type { EnvConfig } from '@saas/config';
import { SkipTenant } from '@saas/tenancy';
import { createHmac, timingSafeEqual } from 'crypto';
import { ContentCreatorStudioService } from '../application/content-creator-studio.service';
import { PoyoClient } from '../application/poyo.client';

@Controller('webhooks/poyo')
@Public()
@SkipTenant()
export class PoyoWebhookController {
  constructor(
    private readonly studio: ContentCreatorStudioService,
    private readonly poyo: PoyoClient,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  @Post('generation')
  async handleGeneration(
    @Body() body: unknown,
    @Headers('x-poyo-signature') signature?: string,
  ) {
    const secret = this.config.get('POYO_WEBHOOK_SECRET', { infer: true });
    if (secret && !this.verifySignature(body, signature, secret)) {
      return { received: false };
    }

    const task = this.poyo.resolveWebhookTask(body);
    if (!task) {
      return { received: false };
    }

    await this.studio.processExternalTask(task, true);
    return { received: true, taskId: task.task_id, status: task.status };
  }

  private verifySignature(
    body: unknown,
    signature: string | undefined,
    secret: string,
  ): boolean {
    if (!signature) {
      return false;
    }

    const payload =
      typeof body === 'string' ? body : JSON.stringify(body ?? {});
    const digest = createHmac('sha256', secret).update(payload).digest('hex');
    const expected = Buffer.from(digest);
    const provided = Buffer.from(signature);

    if (expected.length !== provided.length) {
      return false;
    }

    return timingSafeEqual(expected, provided);
  }
}
