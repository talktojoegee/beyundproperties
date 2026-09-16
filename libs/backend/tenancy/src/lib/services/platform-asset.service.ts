import { BadRequestException, Injectable } from '@nestjs/common';
import { ObjectStorageService, PrismaService } from '@saas/database';
import * as path from 'path';

export type PlatformAssetType = 'logo' | 'favicon' | 'og-image';

export interface UploadedPlatformAssetFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

const ASSET_FILE_PREFIX: Record<PlatformAssetType, string> = {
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
  PlatformAssetType,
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

const PLATFORM_CONFIG_ID = 'platform';

const ASSET_COLUMN: Record<
  PlatformAssetType,
  'logoUrl' | 'faviconUrl' | 'ogImageUrl'
> = {
  logo: 'logoUrl',
  favicon: 'faviconUrl',
  'og-image': 'ogImageUrl',
};

@Injectable()
export class PlatformAssetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async upload(assetType: PlatformAssetType, file: UploadedPlatformAssetFile) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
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

    const config = await this.ensureConfig();
    const column = ASSET_COLUMN[assetType];
    const previousUrl = config[column];

    const stored = await this.objectStorage.putObject(
      `platform/assets/${fileName}`,
      {
        buffer: file.buffer,
        contentType: file.mimetype,
        originalName: file.originalname,
      },
    );

    await this.prisma.platformConfig.update({
      where: { id: PLATFORM_CONFIG_ID },
      data: { [column]: stored.url },
    });

    await this.deletePreviousAssetBestEffort(previousUrl);

    return { assetType, url: stored.url };
  }

  private async ensureConfig() {
    const existing = await this.prisma.platformConfig.findUnique({
      where: { id: PLATFORM_CONFIG_ID },
    });
    if (existing) {
      return existing;
    }
    return this.prisma.platformConfig.create({
      data: {
        id: PLATFORM_CONFIG_ID,
        name: 'Workspace Engine',
      },
    });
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

      const marker = '/platform/assets/';
      const idx = previousUrl.indexOf(marker);
      if (idx >= 0) {
        const key = previousUrl.slice(idx + 1);
        await this.objectStorage.deleteObject(key);
      }
    } catch {
      // best effort — ignore cleanup failures
    }
  }
}

export function parsePlatformAssetType(value: string): PlatformAssetType {
  if (value === 'logo' || value === 'favicon' || value === 'og-image') {
    return value;
  }

  throw new BadRequestException('Invalid asset type');
}
