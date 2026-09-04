import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import { ANALYTICS_GROUPS } from '@saas/constants';
import { PostHog } from 'posthog-node';

export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

@Injectable()
export class PostHogService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PostHogService.name);
  private client: PostHog | null = null;
  private enabled = false;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  onModuleInit() {
    const apiKey = this.config.get('POSTHOG_API_KEY', { infer: true });
    const host = this.config.get('POSTHOG_HOST', { infer: true });
    const explicit = this.config.get('POSTHOG_ENABLED', { infer: true });
    this.enabled = Boolean(apiKey) && explicit !== false;

    if (!this.enabled || !apiKey) {
      this.logger.log('PostHog analytics disabled (no POSTHOG_API_KEY)');
      return;
    }

    this.client = new PostHog(apiKey, {
      host,
      flushAt: 20,
      flushInterval: 10_000,
    });
    this.logger.log(`PostHog analytics enabled (${host})`);
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.shutdown();
      this.client = null;
    }
  }

  isEnabled() {
    return this.enabled && this.client != null;
  }

  capture(input: {
    distinctId: string;
    event: string;
    properties?: AnalyticsProperties;
    tenantId?: string | null;
    tenantSlug?: string | null;
    tenantName?: string | null;
  }) {
    if (!this.client || !input.distinctId) {
      return;
    }

    try {
      const properties: Record<string, unknown> = {
        ...(input.properties ?? {}),
        source: 'api',
      };

      if (input.tenantId) {
        properties['tenant_id'] = input.tenantId;
        properties['$groups'] = {
          [ANALYTICS_GROUPS.TENANT]: input.tenantId,
        };
      }
      if (input.tenantSlug) {
        properties['tenant_slug'] = input.tenantSlug;
      }
      if (input.tenantName) {
        properties['tenant_name'] = input.tenantName;
      }

      this.client.capture({
        distinctId: input.distinctId,
        event: input.event,
        properties,
      });

      if (input.tenantId) {
        this.client.groupIdentify({
          groupType: ANALYTICS_GROUPS.TENANT,
          groupKey: input.tenantId,
          properties: {
            ...(input.tenantSlug ? { slug: input.tenantSlug } : {}),
            ...(input.tenantName ? { name: input.tenantName } : {}),
          },
        });
      }
    } catch (error) {
      this.logger.warn(
        `PostHog capture failed for ${input.event}`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  identify(input: {
    distinctId: string;
    properties?: AnalyticsProperties;
    tenantId?: string | null;
  }) {
    if (!this.client || !input.distinctId) {
      return;
    }

    try {
      this.client.identify({
        distinctId: input.distinctId,
        properties: {
          ...(input.properties ?? {}),
          ...(input.tenantId ? { tenant_id: input.tenantId } : {}),
        },
      });
    } catch (error) {
      this.logger.warn(
        'PostHog identify failed',
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
