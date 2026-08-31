import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { API_PREFIX } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import { randomUUID } from 'crypto';
import type {
  CreateCreatorMediaTemplateInput,
  ListCreatorMediaAssetsInput,
  UpdateCreatorMediaTemplateInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import {
  CreatorMediaTemplateRecord,
  defaultCreatorMediaTemplates,
} from './content-creator-media-templates.util';

export type { CreatorMediaTemplateRecord };

type MediaItemInput = {
  mediaAssetId?: string;
  url?: string;
  mimeType?: string;
  sortOrder?: number;
  metadata?: Record<string, unknown>;
};

@Injectable()
export class ContentCreatorMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  buildAssetUrl(filePath: string): string {
    return `/${API_PREFIX}/uploads/media/${filePath.replace(/\\/g, '/')}`;
  }

  async resolveMediaAsset(tenantId: string, mediaAssetId: string) {
    const file = await this.prisma.tenantMediaFile.findFirst({
      where: { id: mediaAssetId, tenantId },
    });
    if (!file) {
      throw new NotFoundException('Media asset not found.');
    }
    if (file.isLocked) {
      throw new BadRequestException(
        'Locked media assets cannot be attached to posts.',
      );
    }
    return {
      mediaAssetId: file.id,
      url: this.buildAssetUrl(file.filePath),
      mimeType: file.mimeType ?? undefined,
    };
  }

  async resolveMediaItems(tenantId: string, items: MediaItemInput[]) {
    const resolved: Array<{
      mediaAssetId?: string;
      url?: string;
      mimeType?: string;
      sortOrder: number;
      metadata?: Record<string, unknown>;
    }> = [];

    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (item.mediaAssetId) {
        const asset = await this.resolveMediaAsset(tenantId, item.mediaAssetId);
        resolved.push({
          mediaAssetId: asset.mediaAssetId,
          url: item.url ?? asset.url,
          mimeType: item.mimeType ?? asset.mimeType,
          sortOrder: item.sortOrder ?? index,
          metadata: item.metadata,
        });
      } else if (item.url) {
        resolved.push({
          url: item.url,
          mimeType: item.mimeType,
          sortOrder: item.sortOrder ?? index,
          metadata: item.metadata,
        });
      }
    }

    return resolved;
  }

  async resolveMediaUrls(
    tenantId: string,
    media: Array<{ mediaAssetId: string | null; url: string | null }>,
  ): Promise<string[]> {
    const urls: string[] = [];
    for (const item of media) {
      if (item.url) {
        urls.push(item.url);
        continue;
      }
      if (item.mediaAssetId) {
        try {
          const asset = await this.resolveMediaAsset(
            tenantId,
            item.mediaAssetId,
          );
          urls.push(asset.url);
        } catch {
          // Skip missing assets at publish time.
        }
      }
    }
    return urls;
  }

  async listAssets(tenantId: string, query: ListCreatorMediaAssetsInput) {
    await this.defaults.ensureTenantDefaults(tenantId);

    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const mimeFilter = this.mimeCategoryFilter(query.mimeCategory);

    const where: Prisma.TenantMediaFileWhereInput = {
      tenantId,
      isLocked: false,
      ...(query.search
        ? { fileName: { contains: query.search, mode: 'insensitive' } }
        : {}),
      ...mimeFilter,
    };

    const [total, files] = await Promise.all([
      this.prisma.tenantMediaFile.count({ where }),
      this.prisma.tenantMediaFile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: files.map((file) => ({
        id: file.id,
        fileName: file.fileName,
        url: this.buildAssetUrl(file.filePath),
        mimeType: file.mimeType,
        fileSize: file.fileSize,
        createdAt: file.createdAt.toISOString(),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async listTemplates(tenantId: string) {
    const kit = await this.requireBrandKit(tenantId);
    return { templates: this.parseTemplates(kit.templates) };
  }

  async createTemplate(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateCreatorMediaTemplateInput,
  ) {
    const kit = await this.requireBrandKit(tenantId);
    const templates = this.parseTemplates(kit.templates);
    const now = new Date().toISOString();
    const template: CreatorMediaTemplateRecord = {
      id: randomUUID(),
      name: input.name,
      type: input.type,
      platform: input.platform,
      config: input.config ?? {},
      previewMediaAssetId: input.previewMediaAssetId,
      createdAt: now,
      updatedAt: now,
    };

    await this.prisma.creatorBrandKit.update({
      where: { id: kit.id },
      data: {
        templates: [...templates, template] as unknown as Prisma.InputJsonValue,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'brand_kit_updated',
      resourceType: 'creator_media_template',
      resourceId: template.id,
      details: { action: 'template_created', name: template.name },
    });

    return template;
  }

  async updateTemplate(
    tenantId: string,
    templateId: string,
    membershipId: string | undefined,
    input: UpdateCreatorMediaTemplateInput,
  ) {
    const kit = await this.requireBrandKit(tenantId);
    const templates = this.parseTemplates(kit.templates);
    const index = templates.findIndex((item) => item.id === templateId);
    if (index < 0) {
      throw new NotFoundException('Template not found.');
    }

    const current = templates[index];
    const updated: CreatorMediaTemplateRecord = {
      ...current,
      ...input,
      config: input.config ?? current.config,
      updatedAt: new Date().toISOString(),
    };
    templates[index] = updated;

    await this.prisma.creatorBrandKit.update({
      where: { id: kit.id },
      data: { templates: templates as unknown as Prisma.InputJsonValue },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'brand_kit_updated',
      resourceType: 'creator_media_template',
      resourceId: templateId,
      details: { action: 'template_updated' },
    });

    return updated;
  }

  async deleteTemplate(
    tenantId: string,
    templateId: string,
    membershipId: string | undefined,
  ) {
    const kit = await this.requireBrandKit(tenantId);
    const templates = this.parseTemplates(kit.templates);
    const next = templates.filter((item) => item.id !== templateId);
    if (next.length === templates.length) {
      throw new NotFoundException('Template not found.');
    }

    await this.prisma.creatorBrandKit.update({
      where: { id: kit.id },
      data: { templates: next as unknown as Prisma.InputJsonValue },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'brand_kit_updated',
      resourceType: 'creator_media_template',
      resourceId: templateId,
      details: { action: 'template_deleted' },
    });

    return { success: true };
  }

  static defaultTemplates(): CreatorMediaTemplateRecord[] {
    return defaultCreatorMediaTemplates();
  }

  private async requireBrandKit(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const kit = await this.prisma.creatorBrandKit.findFirst({
      where: { tenantId, isDefault: true },
    });
    if (!kit) {
      throw new NotFoundException('Brand kit not found.');
    }
    return kit;
  }

  private parseTemplates(value: unknown): CreatorMediaTemplateRecord[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(
      (item): item is CreatorMediaTemplateRecord =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        'name' in item &&
        'type' in item,
    );
  }

  private mimeCategoryFilter(
    category: ListCreatorMediaAssetsInput['mimeCategory'],
  ): Prisma.TenantMediaFileWhereInput {
    switch (category) {
      case 'video':
        return { mimeType: { startsWith: 'video/' } };
      case 'visual':
        return {
          OR: [
            { mimeType: { startsWith: 'image/' } },
            { mimeType: { startsWith: 'video/' } },
          ],
        };
      case 'image':
      default:
        return { mimeType: { startsWith: 'image/' } };
    }
  }
}
