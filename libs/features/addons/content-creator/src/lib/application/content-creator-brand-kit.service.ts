import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';

@Injectable()
export class ContentCreatorBrandKitService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async getBrandKit(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const kit = await this.prisma.creatorBrandKit.findFirst({
      where: { tenantId, isDefault: true },
    });
    if (!kit) {
      throw new NotFoundException('Brand kit not found.');
    }
    return {
      id: kit.id,
      name: kit.name,
      isDefault: kit.isDefault,
      voice: kit.voice,
      colors: kit.colors,
      fonts: kit.fonts,
      logos: kit.logos,
      contentRules: kit.contentRules,
      templates: kit.templates,
    };
  }

  async updateBrandKit(
    tenantId: string,
    membershipId: string | undefined,
    input: {
      name?: string;
      voice?: Record<string, unknown>;
      colors?: unknown[];
      fonts?: Record<string, unknown>;
      logos?: Record<string, unknown>;
      contentRules?: Record<string, unknown>;
    },
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const kit = await this.prisma.creatorBrandKit.findFirstOrThrow({
      where: { tenantId, isDefault: true },
    });

    const updated = await this.prisma.creatorBrandKit.update({
      where: { id: kit.id },
      data: {
        name: input.name,
        voice: input.voice as Prisma.InputJsonValue | undefined,
        colors: input.colors as Prisma.InputJsonValue | undefined,
        fonts: input.fonts as Prisma.InputJsonValue | undefined,
        logos: input.logos as Prisma.InputJsonValue | undefined,
        contentRules: input.contentRules as Prisma.InputJsonValue | undefined,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'brand_kit_updated',
      resourceType: 'creator_brand_kit',
      resourceId: updated.id,
    });

    return this.getBrandKit(tenantId);
  }
}
