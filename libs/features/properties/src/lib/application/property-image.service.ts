import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  MAX_PROPERTY_IMAGE_SIZE_BYTES,
  MAX_PROPERTY_IMAGES,
  API_PREFIX,
} from '@saas/constants';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import * as path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class PropertyImageService {
  private readonly uploadRoot = path.join(
    process.cwd(),
    'uploads',
    'properties',
  );

  constructor(private readonly prisma: PrismaService) {}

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

    const targetDir = path.join(this.uploadRoot, tenantId, propertyId);
    await mkdir(targetDir, { recursive: true });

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

      const extension = path.extname(file.originalname) || '.jpg';
      const storedName = `${randomUUID()}${extension}`;
      const relativePath = path.posix.join(tenantId, propertyId, storedName);
      const absolutePath = path.join(this.uploadRoot, relativePath);

      await writeFile(absolutePath, file.buffer);

      const image = await this.prisma.propertyImage.create({
        data: {
          tenantId,
          propertyId,
          filePath: relativePath,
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

  toImageSummary(image: {
    id: string;
    filePath: string;
    fileName: string;
    sortOrder: number;
    isPrimary: boolean;
  }) {
    return {
      id: image.id,
      url: `/${API_PREFIX}/uploads/properties/${image.filePath.replace(/\\/g, '/')}`,
      fileName: image.fileName,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
    };
  }
}
