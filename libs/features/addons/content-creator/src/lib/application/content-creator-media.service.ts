import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { API_PREFIX } from '@saas/constants';
import type { EnvConfig } from '@saas/config';
import { PrismaService, Prisma } from '@saas/database';
import { randomUUID } from 'crypto';
import * as path from 'path';
import type {
  CreateCreatorMediaTemplateInput,
  ListCreatorMediaAssetsInput,
  UpdateCreatorMediaTemplateInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { CreatorS3StorageService } from './creator-s3-storage.service';
import {
  CreatorMediaTemplateRecord,
  defaultCreatorMediaTemplates,
} from './content-creator-media-templates.util';
import type { SocialPublishMediaFile } from '../domain/social-provider.types';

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
  private readonly logger = new Logger(ContentCreatorMediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly audit: ContentCreatorAuditService,
    private readonly s3: CreatorS3StorageService,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  buildAssetUrl(filePath: string): string {
    if (this.s3.isS3FilePath(filePath)) {
      return filePath;
    }
    return `/${API_PREFIX}/uploads/media/${filePath.replace(/\\/g, '/')}`;
  }

  async resolveAssetUrl(filePath: string): Promise<string> {
    const s3Url = await this.s3.resolveFileUrl(filePath);
    if (s3Url) {
      return s3Url;
    }
    return this.buildAssetUrl(filePath);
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
      url: await this.resolveAssetUrl(file.filePath),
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

  async resolvePublishMedia(
    tenantId: string,
    media: Array<{ mediaAssetId: string | null; url: string | null }>,
  ): Promise<{ mediaUrls: string[]; mediaFiles: SocialPublishMediaFile[] }> {
    const sourceUrls = await this.resolveMediaUrls(tenantId, media);
    const mediaUrls: string[] = [];
    const mediaFiles: SocialPublishMediaFile[] = [];

    for (const sourceUrl of sourceUrls) {
      const absoluteUrl = await this.toAbsoluteMediaUrl(sourceUrl);
      if (!absoluteUrl) {
        continue;
      }

      if (this.isOurPublicS3Url(absoluteUrl)) {
        mediaUrls.push(absoluteUrl);
        continue;
      }

      try {
        const downloaded = await this.downloadMedia(absoluteUrl);
        const hostedUrl = await this.hostMediaForPublish(
          tenantId,
          downloaded.buffer,
          downloaded.contentType,
          downloaded.fileName,
        );
        mediaUrls.push(hostedUrl);
        mediaFiles.push({
          buffer: downloaded.buffer,
          contentType: downloaded.contentType,
          fileName: downloaded.fileName,
        });
      } catch (error) {
        this.logger.warn(
          `Unable to prepare media for publish: ${absoluteUrl}`,
          error instanceof Error ? error.message : String(error),
        );
        throw new BadRequestException(
          'Could not store the image in cloud storage before publishing. Check S3 permissions and try again.',
        );
      }
    }

    return { mediaUrls, mediaFiles };
  }

  private async toAbsoluteMediaUrl(url: string): Promise<string | null> {
    const trimmed = url.trim();
    if (!trimmed) {
      return null;
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    const apiUrl = this.config.get('API_URL', { infer: true });
    if (!apiUrl) {
      return trimmed;
    }

    return `${apiUrl.replace(/\/$/, '')}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
  }

  private isOurPublicS3Url(url: string): boolean {
    const publicBase = this.config
      .get('AWS_S3_PUBLIC_BASE_URL', { infer: true })
      ?.replace(/\/$/, '')
      .toLowerCase();
    if (!publicBase) {
      return false;
    }
    return url.toLowerCase().startsWith(publicBase);
  }

  private isSocialPlatformAccessibleUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.local')
      ) {
        return false;
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      return this.isOurPublicS3Url(url);
    } catch {
      return false;
    }
  }

  private async downloadMedia(url: string): Promise<{
    buffer: Buffer;
    contentType: string;
    fileName: string;
  }> {
    const response = await fetch(url, { redirect: 'follow' });
    if (!response.ok) {
      throw new Error(`Media download failed (HTTP ${response.status}).`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType =
      response.headers.get('content-type')?.split(';')[0]?.trim() ??
      'application/octet-stream';
    const fileName =
      path.basename(new URL(url).pathname) ||
      `publish-${randomUUID()}${this.extensionForMime(contentType)}`;

    return { buffer, contentType, fileName };
  }

  private async hostMediaForPublish(
    tenantId: string,
    buffer: Buffer,
    contentType: string,
    fileName: string,
  ): Promise<string> {
    this.s3.assertConfigured();

    const extension =
      path.extname(fileName) || this.extensionForMime(contentType);
    const key = this.s3.buildCreativeKey(
      tenantId,
      'Image',
      `publish-${randomUUID()}`,
      extension,
    );

    const stored = await this.s3.putObject(key, buffer, contentType);
    const url = await this.s3.resolveFileUrl(stored.filePath);
    if (!url) {
      throw new Error('S3 upload succeeded but no public URL was returned.');
    }
    return url;
  }

  private extensionForMime(mimeType: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/wav': '.wav',
      'audio/x-wav': '.wav',
      'audio/ogg': '.ogg',
    };
    return map[mimeType] ?? '.bin';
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
      data: await Promise.all(
        files.map(async (file) => ({
          id: file.id,
          fileName: file.fileName,
          url: await this.resolveAssetUrl(file.filePath),
          mimeType: file.mimeType,
          fileSize: file.fileSize,
          createdAt: file.createdAt.toISOString(),
        })),
      ),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  /**
   * Authenticated download payload for a tenant media asset.
   * Used so the browser never navigates to a raw S3 URL (CORS / new-tab issues).
   */
  async getAssetDownloadPayload(tenantId: string, mediaAssetId: string) {
    const file = await this.prisma.tenantMediaFile.findFirst({
      where: { id: mediaAssetId, tenantId },
    });
    if (!file) {
      throw new NotFoundException('Media asset not found.');
    }

    const buffer = await this.readMediaFileBuffer(file.filePath);
    const contentType = file.mimeType || 'application/octet-stream';
    const fileName =
      file.fileName || `creative-asset${this.extensionForMime(contentType)}`;

    return {
      file: buffer.toString('base64'),
      fileName,
      contentType,
    };
  }

  /**
   * Download the primary media attached to a creator post (image / video / audio).
   */
  async getPostMediaDownloadPayload(tenantId: string, postId: string) {
    const post = await this.prisma.creatorPost.findFirst({
      where: { id: postId, tenantId, deletedAt: null },
      include: {
        variants: {
          include: {
            media: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });
    if (!post) {
      throw new NotFoundException('Content not found.');
    }

    const media = post.variants
      .flatMap((variant) => variant.media)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .find((item) => item.mediaAssetId || item.url);

    if (!media) {
      throw new NotFoundException('No downloadable media on this content.');
    }

    if (media.mediaAssetId) {
      return this.getAssetDownloadPayload(tenantId, media.mediaAssetId);
    }

    if (!media.url) {
      throw new NotFoundException('No downloadable media on this content.');
    }

    const buffer = await this.readRemoteOrStoredBuffer(media.url);
    const contentType = media.mimeType || 'application/octet-stream';
    const fileName = `creative-asset${this.extensionForMime(contentType)}`;

    return {
      file: buffer.toString('base64'),
      fileName,
      contentType,
    };
  }

  private async readMediaFileBuffer(filePath: string): Promise<Buffer> {
    if (/^https?:\/\//i.test(filePath)) {
      return this.readRemoteOrStoredBuffer(filePath);
    }

    if (this.s3.isS3FilePath(filePath)) {
      return this.s3.getObjectBuffer(filePath);
    }

    if (this.s3.isConfigured()) {
      try {
        return await this.s3.getObjectBuffer(filePath);
      } catch (error) {
        this.logger.warn(
          `S3 read failed for ${filePath}; trying URL resolve. ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const url = await this.resolveAssetUrl(filePath);
    if (/^https?:\/\//i.test(url)) {
      return this.readRemoteOrStoredBuffer(url);
    }

    throw new NotFoundException('Media file is unavailable.');
  }

  private async readRemoteOrStoredBuffer(url: string): Promise<Buffer> {
    // Public S3 / CDN URL — fetch server-side (avoids browser CORS).
    if (/^https?:\/\//i.test(url)) {
      const response = await fetch(url);
      if (!response.ok) {
        throw new NotFoundException(
          `Media download failed (HTTP ${response.status}).`,
        );
      }
      return Buffer.from(await response.arrayBuffer());
    }

    if (this.s3.isS3FilePath(url) || url.startsWith('s3:')) {
      return this.s3.getObjectBuffer(url);
    }

    // Absolute path key without scheme
    if (this.s3.isConfigured() && url.includes('/')) {
      try {
        return await this.s3.getObjectBuffer(url);
      } catch {
        // fall through
      }
    }

    throw new NotFoundException('Media file is unavailable.');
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
        return { mimeType: { startsWith: 'image/' } };
      case 'audio':
        return { mimeType: { startsWith: 'audio/' } };
      default:
        return { mimeType: { startsWith: 'image/' } };
    }
  }
}
