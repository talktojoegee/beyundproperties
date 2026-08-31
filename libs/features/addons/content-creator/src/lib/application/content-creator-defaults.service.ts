import { Injectable } from '@nestjs/common';
import {
  CREATOR_DEFAULT_AI_PERMISSION_LEVEL,
  CREATOR_FEATURE_FLAGS,
  CreatorFeatureFlag,
} from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { defaultCreatorMediaTemplates } from './content-creator-media-templates.util';

@Injectable()
export class ContentCreatorDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureTenantDefaults(tenantId: string): Promise<void> {
    const existing = await this.prisma.creatorSettings.findUnique({
      where: { tenantId },
    });
    if (!existing) {
      await this.prisma.creatorSettings.create({
        data: {
          tenantId,
          featureFlags: this.defaultFeatureFlags(),
          aiPermissionLevel: CREATOR_DEFAULT_AI_PERMISSION_LEVEL,
        },
      });
    }

    const brandKit = await this.prisma.creatorBrandKit.findFirst({
      where: { tenantId, isDefault: true },
    });
    if (!brandKit) {
      const created = await this.prisma.creatorBrandKit.create({
        data: {
          tenantId,
          name: 'Default',
          isDefault: true,
          voice: {
            tone: 'Professional, confident, conversational',
            language: 'en-NG',
          },
          templates:
            defaultCreatorMediaTemplates() as unknown as Prisma.InputJsonValue,
        },
      });
      await this.prisma.creatorSettings.updateMany({
        where: { tenantId, defaultBrandKitId: null },
        data: { defaultBrandKitId: created.id },
      });
    }
  }

  private defaultFeatureFlags(): Record<CreatorFeatureFlag, boolean> {
    return {
      [CREATOR_FEATURE_FLAGS.CONTENT_CREATOR_SUITE]: true,
      [CREATOR_FEATURE_FLAGS.AI_CREATOR_AGENT]: true,
      [CREATOR_FEATURE_FLAGS.SOCIAL_PUBLISHING]: true,
      [CREATOR_FEATURE_FLAGS.SOCIAL_ANALYTICS]: false,
      [CREATOR_FEATURE_FLAGS.CONTENT_AUTOMATIONS]: false,
      [CREATOR_FEATURE_FLAGS.DM_AUTOMATIONS]: false,
      [CREATOR_FEATURE_FLAGS.MEDIA_STUDIO]: true,
      [CREATOR_FEATURE_FLAGS.AI_VIDEO]: false,
      [CREATOR_FEATURE_FLAGS.AI_IMAGE]: false,
      [CREATOR_FEATURE_FLAGS.MCP_AGENT]: false,
      [CREATOR_FEATURE_FLAGS.ADVANCED_ANALYTICS]: false,
      [CREATOR_FEATURE_FLAGS.REQUIRE_APPROVAL]: false,
    };
  }
}
