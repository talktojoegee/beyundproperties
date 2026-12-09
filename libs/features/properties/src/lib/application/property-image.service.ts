import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectStorageService, PrismaService } from '@saas/database';
import {
  MAX_PROPERTY_IMAGE_SIZE_BYTES,
  MAX_PROPERTY_IMAGES,
} from '@saas/constants';
import { randomUUID } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import * as path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export interface UploadedImageFile {
  buffer?: Buffer;
  path?: string;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class PropertyImageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async uploadImages(
    tenantId: string,
    propertyId: string,
    files: UploadedImageFile[],
  ) {
    if (!files.length) {
      throw new BadRequestException('No images provided');
    }

    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, tenantId, deletedAt: null },
      include: { images: true },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const existingCount = property.images.length;
    if (existingCount + files.length > MAX_PROPERTY_IMAGES) {
      throw new BadRequestException(
        `A property can have at most ${MAX_PROPERTY_IMAGES} images`,
      );
    }

    const created = [];
    let sortOrder = existingCount;

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        throw new BadRequestException(
          `Unsupported file type: ${file.mimetype}`,
        );
      }

      if (file.size > MAX_PROPERTY_IMAGE_SIZE_BYTES) {
        throw new BadRequestException(
          `Each image must be ${MAX_PROPERTY_IMAGE_SIZE_BYTES / (1024 * 1024)}MB or smaller`,
        );
      }

      const buffer = await this.readUploadBuffer(file);
      const filePath = await this.persistPropertyImage(
        tenantId,
        propertyId,
        file,
        buffer,
      );

      const image = await this.prisma.propertyImage.create({
        data: {
          tenantId,
          propertyId,
          filePath,
          fileName: file.originalname,
          sortOrder,
          isPrimary: existingCount === 0 && sortOrder === 0,
        },
      });

      created.push(this.toImageSummary(image));
      sortOrder += 1;
    }

    return created;
  }

  private async readUploadBuffer(file: UploadedImageFile): Promise<Buffer> {
    if (file.buffer?.length) {
      return file.buffer;
    }
    if (file.path) {
      return readFile(file.path);
    }
    throw new BadRequestException('Empty file upload');
  }

  private async persistPropertyImage(
    tenantId: string,
    propertyId: string,
    file: UploadedImageFile,
    buffer: Buffer,
  ): Promise<string> {
    try {
      if (this.objectStorage.isConfigured()) {
        const stored = await this.objectStorage.putTenantObject(
          tenantId,
          'properties',
          {
            buffer,
            contentType: file.mimetype,
            originalName: file.originalname,
          },
          {
            extraSegments: [propertyId],
            fallbackExt: '.jpg',
          },
        );
        return stored.filePath;
      }
    } catch {
      if (process.env.NODE_ENV === 'production') {
        throw new BadRequestException(
          'Could not store the image in cloud storage. Check S3 configuration and try again.',
        );
      }
    }

    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException(
        'Cloud storage is required in production. Set AWS_REGION and AWS_S3_BUCKET.',
      );
    }

    const extension =
      path.extname(file.originalname).slice(0, 8) ||
      this.extensionForMime(file.mimetype);
    const relative = path
      .join(tenantId, propertyId, `${randomUUID()}${extension}`)
      .replace(/\\/g, '/');
    const absolute = path.resolve(
      process.cwd(),
      'uploads',
      'properties',
      relative,
    );
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, buffer);
    return relative;
  }

  private extensionForMime(mimetype: string): string {
    switch (mimetype) {
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
      case 'image/gif':
        return '.gif';
      default:
        return '.jpg';
    }
  }

  toImageSummary(image: {
    id: string;
    filePath: string;
    fileName: string;
    sortOrder: number;
    isPrimary: boolean;
  }) {
    return {
      id: image.id,
      url: this.objectStorage.resolveFileUrl(image.filePath, 'properties'),
      fileName: image.fileName,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
    };
  }
}
