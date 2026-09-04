import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MAX_CRM_PRODUCT_IMAGES } from '@saas/constants';
import { ObjectStorageService, PrismaService } from '@saas/database';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOWNLOAD_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
]);

export interface UploadedProductFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class CrmProductImageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async uploadImages(
    tenantId: string,
    productId: string,
    files: UploadedProductFile[],
  ) {
    if (!files.length) {
      throw new BadRequestException('No images provided');
    }

    const product = await this.requireProduct(tenantId, productId);
    if (product.type !== 'physical') {
      throw new BadRequestException(
        'Only physical products support image galleries',
      );
    }

    const existingCount = await this.prisma.crmProductImage.count({
      where: { productId },
    });
    if (existingCount + files.length > MAX_CRM_PRODUCT_IMAGES) {
      throw new BadRequestException(
        `A product can have at most ${MAX_CRM_PRODUCT_IMAGES} images`,
      );
    }

    const created = [];
    let sortOrder = existingCount;

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
        throw new BadRequestException(
          `Unsupported image type: ${file.mimetype}`,
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new BadRequestException('Each image must be 5MB or smaller');
      }

      const stored = await this.objectStorage.putTenantObject(
        tenantId,
        'crm-products',
        {
          buffer: file.buffer,
          contentType: file.mimetype,
          originalName: file.originalname,
        },
        {
          extraSegments: [productId],
          fallbackExt: '.jpg',
        },
      );

      const image = await this.prisma.crmProductImage.create({
        data: {
          productId,
          filePath: stored.filePath,
          sortOrder,
        },
      });
      sortOrder += 1;
      created.push(this.toImageDto(image));
    }

    return created;
  }

  async uploadDownloadFile(
    tenantId: string,
    productId: string,
    file: UploadedProductFile,
  ) {
    const product = await this.requireProduct(tenantId, productId);
    if (product.type !== 'virtual') {
      throw new BadRequestException(
        'Only virtual products support download files',
      );
    }
    if (!ALLOWED_DOWNLOAD_TYPES.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    }
    if (file.size > 25 * 1024 * 1024) {
      throw new BadRequestException('Download file must be 25MB or smaller');
    }

    const stored = await this.objectStorage.putTenantObject(
      tenantId,
      'crm-product-downloads',
      {
        buffer: file.buffer,
        contentType: file.mimetype,
        originalName: file.originalname,
      },
      {
        extraSegments: [productId],
      },
    );

    await this.prisma.crmProduct.update({
      where: { id: productId },
      data: { downloadFilePath: stored.filePath },
    });

    return {
      downloadFilePath: stored.filePath,
      downloadUrl: this.objectStorage.resolveFileUrl(
        stored.filePath,
        'crm-product-downloads',
      ),
    };
  }

  private async requireProduct(tenantId: string, productId: string) {
    const product = await this.prisma.crmProduct.findFirst({
      where: { id: productId, tenantId, deletedAt: null },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  private toImageDto(row: {
    id: string;
    filePath: string;
    sortOrder: number;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      url: this.objectStorage.resolveFileUrl(row.filePath, 'crm-products'),
      sortOrder: row.sortOrder,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
