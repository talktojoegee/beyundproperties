import { Injectable } from '@nestjs/common';
import { CREATOR_PLATFORM_CAPABILITIES } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';
import { SocialProviderRegistry } from '../infrastructure/social-provider.registry';

@Injectable()
export class ContentCreatorIntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly providers: SocialProviderRegistry,
  ) {}

  async getStatus(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);

    const [accounts, featureFlags, automationCount] = await Promise.all([
      this.prisma.creatorSocialAccount.findMany({
        where: { tenantId, deletedAt: null },
        select: {
          id: true,
          platform: true,
          status: true,
          displayName: true,
          username: true,
          lastSyncedAt: true,
          connectedAt: true,
        },
        orderBy: { platform: 'asc' },
      }),
      this.settings.getFeatureFlags(tenantId),
      this.prisma.creatorAutomation.count({
        where: { tenantId, isActive: true },
      }),
    ]);

    const socialProviders = this.providers.list().map((provider) => {
      const connected = accounts.filter(
        (account: { platform: string; status: string }) =>
          account.platform === provider.platform &&
          account.status === 'connected',
      );
      return {
        platform: provider.platform,
        label: provider.label,
        configured: provider.configured,
        missingEnvVars: provider.missingEnvVars,
        capabilities: CREATOR_PLATFORM_CAPABILITIES[provider.platform],
        connectedCount: connected.length,
        accounts: connected.map(
          (account: {
            id: string;
            displayName: string | null;
            username: string | null;
            lastSyncedAt: Date | null;
            connectedAt: Date | null;
          }) => ({
            id: account.id,
            displayName: account.displayName,
            username: account.username,
            lastSyncedAt: account.lastSyncedAt,
            connectedAt: account.connectedAt,
          }),
        ),
      };
    });

    return {
      socialProviders,
      aiAssistant: {
        status: 'connected',
        description:
          'AI content generation and Creator Agent via AI Assistant addon',
      },
      mediaStorage: {
        status: 'connected',
        description: 'Tenant media library for assets and Media Studio',
      },
      automations: {
        activeCount: automationCount,
        enabled: Boolean(featureFlags['CONTENT_AUTOMATIONS']),
        dmEnabled: Boolean(featureFlags['DM_AUTOMATIONS']),
      },
      featureFlags,
      summary: {
        connectedAccounts: accounts.filter((a) => a.status === 'connected')
          .length,
        configuredProviders: socialProviders.filter((p) => p.configured).length,
        totalProviders: socialProviders.length,
      },
    };
  }
}
