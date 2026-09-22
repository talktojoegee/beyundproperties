import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { ContentCreatorPostService } from '../application/content-creator-post.service';
import { CreatorS3StorageService } from '../application/creator-s3-storage.service';

export interface SaveThumbnailToLibraryInput {
  /** Portable `userId` is the workspace membershipId. */
  userId: string;
  url: string;
  title: string;
  jobId: string;
  variationId: string;
  generationPrompt?: string | null;
  /** Final composited PNG; registers a tenant media asset when provided. */
  image?: Buffer;
  extra?: Record<string, unknown>;
}

/**
 * Host adapter that publishes finished thumbnails into the Content Creator
 * library so they appear alongside the other Image Studio outputs, and into the
 * tenant media library so the post composer can attach them.
 */
@Injectable()
export class ThumbnailLibraryService {
  private readonly logger = new Logger(ThumbnailLibraryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: ContentCreatorPostService,
    private readonly s3: CreatorS3StorageService,
  ) {}

  /** Never throws — a library write must not fail an otherwise good render. */
  async saveThumbnail(
    input: SaveThumbnailToLibraryInput,
  ): Promise<string | null> {
    try {
      const membership = await this.prisma.tenantMembership.findUnique({
        where: { id: input.userId },
        select: { tenantId: true },
      });
      if (!membership?.tenantId) {
        this.logger.warn(
          `No tenant for membership ${input.userId}; skipping library save`,
        );
        return null;
      }

      const asset = await this.registerMediaAsset(membership.tenantId, input);

      const post = await this.posts.create(membership.tenantId, input.userId, {
        title: input.title.slice(0, 120),
        contentType: 'image',
        status: 'draft',
        variants: [
          {
            platform: 'youtube',
            media: [
              {
                mediaAssetId: asset?.mediaAssetId,
                url: asset?.url ?? input.url,
                mimeType: 'image/png',
                sortOrder: 0,
                metadata: {
                  thumbnailJobId: input.jobId,
                  variationId: input.variationId,
                },
              },
            ],
          },
        ],
        metadata: {
          source: 'studio',
          featureName: 'youtubeThumbnail',
          domain: 'Image',
          generationJobId: input.jobId,
          variationId: input.variationId,
          ...(asset ? { mediaAssetId: asset.mediaAssetId, storage: 's3' } : {}),
          ...(input.generationPrompt
            ? { generationPrompt: input.generationPrompt }
            : {}),
          ...(input.extra ?? {}),
        },
      });

      return post.id;
    } catch (error) {
      this.logger.error(
        `Failed to save thumbnail ${input.variationId} to library: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  }

  /**
   * Copies the render into the tenant's own creative prefix and records it as a
   * TenantMediaFile. The pipeline's working copy is keyed by membership, so it
   * is not addressable as tenant media on its own.
   */
  private async registerMediaAsset(
    tenantId: string,
    input: SaveThumbnailToLibraryInput,
  ): Promise<{ mediaAssetId: string; url: string } | null> {
    if (!input.image?.length || !this.s3.isConfigured()) {
      return null;
    }

    try {
      const key = this.s3.buildCreativeKey(
        tenantId,
        'thumbnail',
        `thumbnail-${input.variationId}`,
        '.png',
      );
      const stored = await this.s3.putObject(key, input.image, 'image/png');
      const url =
        this.s3.buildStableMediaUrl(key) ||
        (await this.s3.resolveFileUrl(stored.filePath));

      const asset = await this.prisma.tenantMediaFile.create({
        data: {
          tenantId,
          fileName: mediaFileName(input.title),
          filePath: stored.filePath,
          mimeType: 'image/png',
          fileSize: input.image.length,
        },
      });

      return { mediaAssetId: asset.id, url: url ?? input.url };
    } catch (error) {
      // Fall back to a URL-only library entry rather than losing the thumbnail.
      this.logger.error(
        `Could not register media asset for thumbnail ${input.variationId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  }
}

/** Searchable, recognizable name for the composer's media picker. */
function mediaFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `youtube-thumbnail-${slug || 'untitled'}.png`;
}
