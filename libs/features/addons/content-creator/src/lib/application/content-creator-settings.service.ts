import { Injectable } from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async getSettings(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const settings = await this.prisma.creatorSettings.findUniqueOrThrow({
      where: { tenantId },
    });
    const featureFlags = this.parseFeatureFlags(settings.featureFlags);
    return {
      timezone: settings.timezone,
      onboardingStep: settings.onboardingStep,
      onboardingCompletedAt: settings.onboardingCompletedAt,
      featureFlags,
      aiPermissionLevel: settings.aiPermissionLevel,
      defaultBrandKitId: settings.defaultBrandKitId,
      requireApproval: Boolean(featureFlags['REQUIRE_APPROVAL']),
    };
  }

  async getFeatureFlags(tenantId: string): Promise<Record<string, boolean>> {
    const settings = await this.getSettings(tenantId);
    return settings.featureFlags as Record<string, boolean>;
  }

  async requiresApproval(tenantId: string): Promise<boolean> {
    const flags = await this.getFeatureFlags(tenantId);
    return Boolean(flags['REQUIRE_APPROVAL']);
  }

  async updateSettings(
    tenantId: string,
    membershipId: string | undefined,
    input: {
      timezone?: string;
      onboardingStep?: number;
      featureFlags?: Record<string, boolean>;
      aiPermissionLevel?: string;
    },
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const updated = await this.prisma.creatorSettings.update({
      where: { tenantId },
      data: {
        timezone: input.timezone,
        onboardingStep: input.onboardingStep,
        featureFlags: input.featureFlags as Prisma.InputJsonValue | undefined,
        aiPermissionLevel: input.aiPermissionLevel,
        onboardingCompletedAt:
          input.onboardingStep !== undefined && input.onboardingStep >= 8
            ? new Date()
            : undefined,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'settings_updated',
      resourceType: 'creator_settings',
      resourceId: updated.id,
      details: input,
    });

    return this.getSettings(tenantId);
  }

  private parseFeatureFlags(value: unknown): Record<string, boolean> {
    if (typeof value !== 'object' || !value || Array.isArray(value)) {
      return {};
    }
    return value as Record<string, boolean>;
  }
}
