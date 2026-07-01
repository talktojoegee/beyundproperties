import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { API_PREFIX } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { mkdir, readdir, unlink, writeFile } from 'fs/promises';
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
  private readonly uploadRoot = path.join(process.cwd(), 'uploads', 'tenants');

  constructor(private readonly prisma: PrismaService) {}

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
    const tenantDir = path.join(this.uploadRoot, tenantId);

    await mkdir(tenantDir, { recursive: true });
    await this.removeExistingAssets(tenantDir, ASSET_FILE_PREFIX[assetType]);

    const absolutePath = path.join(tenantDir, fileName);
    await writeFile(absolutePath, file.buffer);

    const url = `/${API_PREFIX}/uploads/tenants/${tenantId}/${fileName}`;
    await this.persistAssetUrl(tenant, assetType, url);

    return { assetType, url };
  }

  private async removeExistingAssets(tenantDir: string, prefix: string) {
    const entries = await readdir(tenantDir).catch(() => [] as string[]);

    await Promise.all(
      entries
        .filter((entry) => entry.startsWith(`${prefix}.`))
        .map((entry) =>
          unlink(path.join(tenantDir, entry)).catch(() => undefined),
        ),
    );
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
    const seo = (config.seo as Record<string, unknown>) ?? {};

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
