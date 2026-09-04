import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectStorageService, Prisma, PrismaService } from '@saas/database';
import * as path from 'path';

export type TenantAssetType = 'logo' | 'favicon' | 'og-image';

export interface UploadedTenantAssetFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

const ASSET_FILE_PREFIX: Record<TenantAssetType, string> = {
  logo: 'logo',
  favicon: 'favicon',
  'og-image': 'og-image',
};

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

const ASSET_RULES: Record<
  TenantAssetType,
  { mimeTypes: Set<string>; maxBytes: number }
> = {
  logo: {
    mimeTypes: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
    maxBytes: 5 * 1024 * 1024,
  },
  favicon: {
    mimeTypes: new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/x-icon',
      'image/vnd.microsoft.icon',
    ]),
    maxBytes: 1024 * 1024,
  },
  'og-image': {
    mimeTypes: new Set(['image/jpeg', 'image/png', 'image/webp']),
    maxBytes: 5 * 1024 * 1024,
  },
};

@Injectable()
export class TenantAssetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async upload(
    tenantId: string,
    assetType: TenantAssetType,
    file: UploadedTenantAssetFile,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const rules = ASSET_RULES[assetType];

    if (!rules.mimeTypes.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    }

    if (file.size > rules.maxBytes) {
      throw new BadRequestException(
        `File must be ${rules.maxBytes / (1024 * 1024)}MB or smaller`,
      );
    }

    const extension =
      MIME_EXTENSIONS[file.mimetype] ??
      (path.extname(file.originalname).toLowerCase() || '.png');
    const fileName = `${ASSET_FILE_PREFIX[assetType]}${extension}`;

    const previousUrl = this.readExistingAssetUrl(tenant, assetType);

    const stored = await this.objectStorage.putTenantObject(
      tenantId,
      'tenant-assets',
      {
        buffer: file.buffer,
        contentType: file.mimetype,
        originalName: file.originalname,
      },
      { fileName },
    );

    await this.persistAssetUrl(tenant, assetType, stored.url);
    await this.deletePreviousAssetBestEffort(previousUrl);

    return { assetType, url: stored.url };
  }

  private readExistingAssetUrl(
    tenant: { branding: unknown; config: unknown },
    assetType: TenantAssetType,
  ): string | null {
    if (assetType === 'logo' || assetType === 'favicon') {
      const branding = (tenant.branding as Record<string, unknown>) ?? {};
      const key = assetType === 'logo' ? 'logoUrl' : 'faviconUrl';
      const value = branding[key];
      return typeof value === 'string' ? value : null;
    }

    const config = (tenant.config as Record<string, unknown>) ?? {};
    const seo = (config['seo'] as Record<string, unknown>) ?? {};
    return typeof seo['ogImageUrl'] === 'string' ? seo['ogImageUrl'] : null;
  }

  private async deletePreviousAssetBestEffort(previousUrl: string | null) {
    if (!previousUrl) {
      return;
    }

    try {
      if (this.objectStorage.isS3FilePath(previousUrl)) {
        await this.objectStorage.deleteObject(previousUrl);
        return;
      }

      const marker = '/tenants/';
      const idx = previousUrl.indexOf(marker);
      if (idx >= 0) {
        const key = previousUrl.slice(idx + 1);
        await this.objectStorage.deleteObject(key);
      }
    } catch {
      // best effort — ignore cleanup failures
    }
  }

  private async persistAssetUrl(
    tenant: {
      id: string;
      branding: unknown;
      config: unknown;
    },
    assetType: TenantAssetType,
    url: string,
  ) {
    if (assetType === 'logo' || assetType === 'favicon') {
      const branding = (tenant.branding as Record<string, unknown>) ?? {};
      const key = assetType === 'logo' ? 'logoUrl' : 'faviconUrl';

      await this.prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          branding: {
            ...branding,
            [key]: url,
          } as Prisma.InputJsonValue,
        },
      });
      return;
    }

    const config = (tenant.config as Record<string, unknown>) ?? {};
    const seo = (config['seo'] as Record<string, unknown>) ?? {};

    await this.prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        config: {
          ...config,
          seo: {
            ...seo,
            ogImageUrl: url,
          },
        } as Prisma.InputJsonValue,
      },
    });
  }
}

export function parseTenantAssetType(value: string): TenantAssetType {
  if (value === 'logo' || value === 'favicon' || value === 'og-image') {
    return value;
  }

  throw new BadRequestException('Invalid asset type');
}
