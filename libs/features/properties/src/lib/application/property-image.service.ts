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

      const stored = await this.objectStorage.putTenantObject(
        tenantId,
        'properties',
        {
          buffer: file.buffer,
          contentType: file.mimetype,
          originalName: file.originalname,
        },
        {
          extraSegments: [propertyId],
          fallbackExt: '.jpg',
        },
      );

      const image = await this.prisma.propertyImage.create({
        data: {
          tenantId,
          propertyId,
          filePath: stored.filePath,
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
      url: this.objectStorage.resolveFileUrl(image.filePath, 'properties'),
      fileName: image.fileName,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
    };
  }
}
