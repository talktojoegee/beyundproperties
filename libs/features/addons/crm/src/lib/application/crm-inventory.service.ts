import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectStorageService, PrismaService, Prisma } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreateCrmProductCategoryInput,
  CreateCrmProductInput,
  CreateCrmStockMovementInput,
  UpdateCrmProductCategoryInput,
  UpdateCrmProductInput,
} from '@saas/validation';
import { CrmDefaultsService } from './crm-defaults.service';

const INBOUND_TYPES = new Set([
  'purchase',
  'return_in',
  'transfer_in',
  'adjustment',
]);

@Injectable()
export class CrmInventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: CrmDefaultsService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async getStats(tenantId: string) {
    const products = await this.prisma.crmProduct.findMany({
      where: { tenantId, deletedAt: null },
      select: {
        type: true,
        isActive: true,
        trackInventory: true,
        quantityOnHand: true,
        costPrice: true,
        lowStockThreshold: true,
      },
    });

    const unacknowledgedAlerts = await this.prisma.crmInventoryAlert.count({
      where: { tenantId, acknowledgedAt: null },
    });

    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockValue = 0;
    let physicalCount = 0;
    let serviceCount = 0;
    let virtualCount = 0;
    let activeProducts = 0;

    for (const product of products) {
      if (product.isActive) activeProducts += 1;
      if (product.type === 'physical') physicalCount += 1;
      if (product.type === 'service') serviceCount += 1;
      if (product.type === 'virtual') virtualCount += 1;

      if (!product.trackInventory) continue;

      const qty = Number(product.quantityOnHand);
      const threshold = product.lowStockThreshold
        ? Number(product.lowStockThreshold)
        : null;

      if (qty <= 0) outOfStockCount += 1;
      else if (threshold != null && qty <= threshold) lowStockCount += 1;

      totalStockValue += qty * Number(product.costPrice);
    }

    return {
      totalProducts: products.length,
      activeProducts,
      physicalCount,
      serviceCount,
      virtualCount,
      lowStockCount,
      outOfStockCount,
      unacknowledgedAlerts,
      totalStockValue: totalStockValue.toFixed(2),
    };
  }

  async listProducts(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      type?: string;
      categoryId?: string;
      lowStock?: boolean;
      isActive?: boolean;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toProductDto>>> {
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: { contains: query.search, mode: 'insensitive' as const },
              },
              { sku: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmProduct.count({ where }),
      this.prisma.crmProduct.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
        include: { category: true },
      }),
    ]);

    let data = rows.map((row) => this.toProductDto(row));

    if (query.lowStock) {
      data = data.filter(
        (item) =>
          item.stockStatus === 'low_stock' ||
          item.stockStatus === 'out_of_stock',
      );
    }

    return {
      data,
      meta: {
        page: query.page,
        limit: query.limit,
        total: query.lowStock ? data.length : total,
        totalPages:
          Math.ceil((query.lowStock ? data.length : total) / query.limit) || 1,
      },
    };
  }

  async getProduct(tenantId: string, id: string) {
    const product = await this.requireProduct(tenantId, id);
    return this.toProductDto(product);
  }

  async createProduct(tenantId: string, input: CreateCrmProductInput) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const type = input.type ?? 'physical';
    const trackInventory = input.trackInventory ?? type === 'physical';
    const categoryId =
      input.categoryId ?? (await this.defaults.getDefaultCategoryId(tenantId));
    const slug = await this.resolveUniqueProductSlug(tenantId, input.name);
    const defaultLocationId =
      await this.defaults.getDefaultLocationId(tenantId);
    const quantityOnHand = trackInventory ? (input.quantityOnHand ?? 0) : 0;

    const created = await this.prisma.crmProduct.create({
      data: {
        tenantId,
        categoryId,
        sku: input.sku.trim(),
        slug,
        name: input.name.trim(),
        description: input.description || null,
        type: type as never,
        unit: input.unit?.trim() || 'unit',
        price: input.price ?? 0,
        costPrice: input.costPrice ?? 0,
        trackInventory,
        quantityOnHand,
        lowStockThreshold: input.lowStockThreshold ?? null,
        reorderPoint: input.reorderPoint ?? null,
        reorderQuantity: input.reorderQuantity ?? null,
        downloadUrl: input.downloadUrl?.trim() || null,
        isActive: input.isActive ?? true,
        locationStock: trackInventory
          ? {
              create: {
                tenantId,
                locationId: defaultLocationId,
                quantityOnHand,
              },
            }
          : undefined,
      },
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
    });

    await this.syncProductAlerts(tenantId, created.id);

    return this.toProductDto(created);
  }

  async updateProduct(
    tenantId: string,
    id: string,
    input: UpdateCrmProductInput,
  ) {
    await this.requireProduct(tenantId, id);

    const updated = await this.prisma.crmProduct.update({
      where: { id },
      data: {
        categoryId: input.categoryId,
        sku: input.sku?.trim(),
        name: input.name?.trim(),
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        type: input.type as never | undefined,
        unit: input.unit?.trim(),
        price: input.price,
        costPrice: input.costPrice,
        trackInventory: input.trackInventory,
        lowStockThreshold: input.lowStockThreshold,
        reorderPoint: input.reorderPoint,
        reorderQuantity: input.reorderQuantity,
        downloadUrl:
          input.downloadUrl === undefined
            ? undefined
            : input.downloadUrl?.trim() || null,
        isActive: input.isActive,
        ...(input.name
          ? {
              slug: await this.resolveUniqueProductSlug(
                tenantId,
                input.name,
                id,
              ),
            }
          : {}),
      },
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
    });

    await this.syncProductAlerts(tenantId, updated.id);

    return this.toProductDto(updated);
  }

  async removeProduct(tenantId: string, id: string) {
    await this.requireProduct(tenantId, id);
    await this.prisma.crmProduct.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return { message: 'Product archived' };
  }

  async listCategories(
    tenantId: string,
    query: { page: number; limit: number; search?: string },
  ) {
    const where = {
      tenantId,
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmProductCategory.count({ where }),
      this.prisma.crmProductCategory.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { products: true } } },
      }),
    ]);

    return {
      data: rows.map((row) => this.toCategoryDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createCategory(tenantId: string, input: CreateCrmProductCategoryInput) {
    const slug = this.slugify(input.name);
    const created = await this.prisma.crmProductCategory.create({
      data: {
        tenantId,
        name: input.name.trim(),
        slug,
        description: input.description?.trim() || null,
        sortOrder: input.sortOrder ?? 0,
      },
      include: { _count: { select: { products: true } } },
    });
    return this.toCategoryDto(created);
  }

  async updateCategory(
    tenantId: string,
    id: string,
    input: UpdateCrmProductCategoryInput,
  ) {
    await this.requireCategory(tenantId, id);
    const updated = await this.prisma.crmProductCategory.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        slug: input.name ? this.slugify(input.name) : undefined,
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        sortOrder: input.sortOrder,
      },
      include: { _count: { select: { products: true } } },
    });
    return this.toCategoryDto(updated);
  }

  async removeCategory(tenantId: string, id: string) {
    const category = await this.requireCategory(tenantId, id);
    if (category.isDefault) {
      throw new BadRequestException('The default category cannot be deleted');
    }
    const productCount = await this.prisma.crmProduct.count({
      where: { tenantId, categoryId: id, deletedAt: null },
    });
    if (productCount > 0) {
      throw new BadRequestException(
        'Remove or reassign products before deleting this category',
      );
    }
    await this.prisma.crmProductCategory.delete({ where: { id } });
    return { message: 'Category deleted' };
  }

  async listMovements(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      productId?: string;
      type?: string;
    },
  ) {
    const where = {
      tenantId,
      ...(query.productId ? { productId: query.productId } : {}),
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.search
        ? {
            OR: [
              {
                reference: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                notes: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                product: {
                  name: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmStockMovement.count({ where }),
      this.prisma.crmStockMovement.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          product: true,
          location: true,
          fromLocation: true,
          toLocation: true,
          createdBy: { include: { user: true } },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toMovementDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createMovement(
    tenantId: string,
    input: CreateCrmStockMovementInput,
    createdByMembershipId?: string,
  ) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const product = await this.requireProduct(tenantId, input.productId);

    if (!product.trackInventory) {
      throw new BadRequestException('This product does not track inventory');
    }

    const qty = Number(input.quantity);
    const defaultLocationId =
      await this.defaults.getDefaultLocationId(tenantId);
    const isInterLocationTransfer =
      input.type === 'transfer_out' &&
      input.fromLocationId &&
      input.toLocationId;

    if (isInterLocationTransfer) {
      await this.validateLocation(tenantId, input.fromLocationId!);
      await this.validateLocation(tenantId, input.toLocationId!);

      const movementId = (await this.prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          await this.applyLocationStockDelta(
            tx,
            tenantId,
            input.productId,
            input.fromLocationId!,
            -qty,
          );
          await this.applyLocationStockDelta(
            tx,
            tenantId,
            input.productId,
            input.toLocationId!,
            qty,
          );

          const created = await tx.crmStockMovement.create({
            data: {
              tenantId,
              productId: input.productId,
              locationId: input.fromLocationId,
              fromLocationId: input.fromLocationId,
              toLocationId: input.toLocationId,
              createdByMembershipId: createdByMembershipId ?? null,
              type: input.type as never,
              quantity: qty,
              reference: input.reference?.trim() || null,
              notes: input.notes?.trim() || null,
            },
          });

          return created.id;
        },
      )) as string;

      await this.syncProductAlerts(tenantId, input.productId);

      const movement = await this.prisma.crmStockMovement.findUniqueOrThrow({
        where: { id: movementId },
        include: {
          product: true,
          location: true,
          fromLocation: true,
          toLocation: true,
          createdBy: { include: { user: true } },
        },
      });

      return this.toMovementDto(movement);
    }

    const locationId = input.locationId ?? defaultLocationId;
    await this.validateLocation(tenantId, locationId);

    const current = Number(product.quantityOnHand);
    const delta = INBOUND_TYPES.has(input.type) ? qty : -qty;
    const nextQty = current + delta;

    if (nextQty < 0) {
      throw new BadRequestException('Insufficient stock for this movement');
    }

    const movementId = (await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        await this.applyLocationStockDelta(
          tx,
          tenantId,
          input.productId,
          locationId,
          delta,
        );

        const created = await tx.crmStockMovement.create({
          data: {
            tenantId,
            productId: input.productId,
            locationId,
            fromLocationId: input.fromLocationId ?? null,
            toLocationId: input.toLocationId ?? null,
            createdByMembershipId: createdByMembershipId ?? null,
            type: input.type as never,
            quantity: qty,
            reference: input.reference?.trim() || null,
            notes: input.notes?.trim() || null,
          },
        });

        await tx.crmProduct.update({
          where: { id: input.productId },
          data: { quantityOnHand: nextQty },
        });

        return created.id;
      },
    )) as string;

    await this.syncProductAlerts(tenantId, input.productId);

    const movement = await this.prisma.crmStockMovement.findUniqueOrThrow({
      where: { id: movementId },
      include: {
        product: true,
        location: true,
        fromLocation: true,
        toLocation: true,
        createdBy: { include: { user: true } },
      },
    });

    return this.toMovementDto(movement);
  }

  async listAlerts(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      acknowledged?: boolean;
      type?: string;
    },
  ) {
    const where = {
      tenantId,
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.acknowledged === true
        ? { acknowledgedAt: { not: null } }
        : query.acknowledged === false
          ? { acknowledgedAt: null }
          : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.crmInventoryAlert.count({ where }),
      this.prisma.crmInventoryAlert.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ acknowledgedAt: 'asc' }, { createdAt: 'desc' }],
        include: { product: true },
      }),
    ]);

    return {
      data: rows.map((row) => this.toAlertDto(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async acknowledgeAlert(tenantId: string, id: string) {
    const alert = await this.prisma.crmInventoryAlert.findFirst({
      where: { id, tenantId },
    });
    if (!alert) throw new NotFoundException('Alert not found');

    const updated = await this.prisma.crmInventoryAlert.update({
      where: { id },
      data: { acknowledgedAt: new Date() },
      include: { product: true },
    });

    return this.toAlertDto(updated);
  }

  private async syncProductAlerts(tenantId: string, productId: string) {
    const product = await this.prisma.crmProduct.findFirst({
      where: { id: productId, tenantId, deletedAt: null },
    });
    if (!product || !product.trackInventory) return;

    const qty = Number(product.quantityOnHand);
    const low = product.lowStockThreshold
      ? Number(product.lowStockThreshold)
      : null;
    const reorder = product.reorderPoint ? Number(product.reorderPoint) : null;

    await this.prisma.crmInventoryAlert.deleteMany({
      where: { tenantId, productId, acknowledgedAt: null },
    });

    const alerts: Array<{
      type: 'low_stock' | 'out_of_stock' | 'reorder_point';
      message: string;
      threshold: number | null;
    }> = [];

    if (qty <= 0) {
      alerts.push({
        type: 'out_of_stock',
        message: `${product.name} is out of stock`,
        threshold: 0,
      });
    } else if (low != null && qty <= low) {
      alerts.push({
        type: 'low_stock',
        message: `${product.name} is below low stock threshold (${qty} remaining)`,
        threshold: low,
      });
    }

    if (reorder != null && qty <= reorder) {
      alerts.push({
        type: 'reorder_point',
        message: `${product.name} has reached reorder point (${qty} remaining)`,
        threshold: reorder,
      });
    }

    if (alerts.length === 0) return;

    await this.prisma.crmInventoryAlert.createMany({
      data: alerts.map((alert) => ({
        tenantId,
        productId,
        type: alert.type,
        message: alert.message,
        quantityOnHand: qty,
        threshold: alert.threshold,
      })),
    });
  }

  private slugify(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
  }

  private resolveStockStatus(product: {
    trackInventory: boolean;
    quantityOnHand: { toString(): string };
    lowStockThreshold: { toString(): string } | null;
  }): 'in_stock' | 'low_stock' | 'out_of_stock' | 'not_tracked' {
    if (!product.trackInventory) return 'not_tracked';
    const qty = Number(product.quantityOnHand);
    if (qty <= 0) return 'out_of_stock';
    const threshold = product.lowStockThreshold
      ? Number(product.lowStockThreshold)
      : null;
    if (threshold != null && qty <= threshold) return 'low_stock';
    return 'in_stock';
  }

  private async resolveUniqueProductSlug(
    tenantId: string,
    name: string,
    excludeId?: string,
  ) {
    const base = this.slugify(name) || 'product';
    let slug = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.crmProduct.findFirst({
        where: {
          tenantId,
          slug,
          deletedAt: null,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
      });
      if (!existing) {
        return slug;
      }
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  private async requireProduct(tenantId: string, id: string) {
    const product = await this.prisma.crmProduct.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async requireCategory(tenantId: string, id: string) {
    const category = await this.prisma.crmProductCategory.findFirst({
      where: { id, tenantId },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  private toProductDto(row: {
    id: string;
    categoryId: string | null;
    sku: string;
    slug: string;
    name: string;
    description: string | null;
    type: string;
    unit: string;
    price: { toString(): string };
    costPrice: { toString(): string };
    trackInventory: boolean;
    quantityOnHand: { toString(): string };
    lowStockThreshold: { toString(): string } | null;
    reorderPoint: { toString(): string } | null;
    reorderQuantity: { toString(): string } | null;
    downloadUrl: string | null;
    downloadFilePath: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    category?: { name: string } | null;
    images?: Array<{ id: string; filePath: string; sortOrder: number }>;
  }) {
    return {
      id: row.id,
      categoryId: row.categoryId,
      categoryName: row.category?.name ?? null,
      sku: row.sku,
      slug: row.slug,
      name: row.name,
      description: row.description,
      type: row.type,
      unit: row.unit,
      price: row.price.toString(),
      costPrice: row.costPrice.toString(),
      trackInventory: row.trackInventory,
      quantityOnHand: row.quantityOnHand.toString(),
      lowStockThreshold: row.lowStockThreshold?.toString() ?? null,
      reorderPoint: row.reorderPoint?.toString() ?? null,
      reorderQuantity: row.reorderQuantity?.toString() ?? null,
      downloadUrl: row.downloadUrl,
      downloadFileUrl: row.downloadFilePath
        ? this.objectStorage.resolveFileUrl(
            row.downloadFilePath,
            'crm-product-downloads',
          )
        : null,
      images: row.images?.map((image) => ({
        id: image.id,
        url: this.objectStorage.resolveFileUrl(image.filePath, 'crm-products'),
        sortOrder: image.sortOrder,
      })),
      isActive: row.isActive,
      stockStatus: this.resolveStockStatus(row),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toCategoryDto(row: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    sortOrder: number;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
    _count?: { products: number };
  }) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      sortOrder: row.sortOrder,
      isDefault: row.isDefault,
      productCount: row._count?.products ?? 0,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async validateLocation(tenantId: string, locationId: string) {
    const location = await this.prisma.crmLocation.findFirst({
      where: { id: locationId, tenantId, deletedAt: null },
    });
    if (!location) {
      throw new BadRequestException('Location not found');
    }
  }

  private async applyLocationStockDelta(
    tx: Prisma.TransactionClient,
    tenantId: string,
    productId: string,
    locationId: string,
    delta: number,
  ) {
    const existing = await tx.crmProductLocationStock.findUnique({
      where: {
        productId_locationId: { productId, locationId },
      },
    });
    const current = existing ? Number(existing.quantityOnHand) : 0;
    const next = current + delta;

    if (next < 0) {
      throw new BadRequestException('Insufficient stock at this location');
    }

    if (existing) {
      await tx.crmProductLocationStock.update({
        where: { id: existing.id },
        data: { quantityOnHand: next },
      });
      return;
    }

    if (delta <= 0) {
      throw new BadRequestException('Insufficient stock at this location');
    }

    await tx.crmProductLocationStock.create({
      data: {
        tenantId,
        productId,
        locationId,
        quantityOnHand: next,
      },
    });
  }

  private toMovementDto(row: {
    id: string;
    productId: string;
    type: string;
    quantity: { toString(): string };
    locationId: string | null;
    fromLocationId: string | null;
    toLocationId: string | null;
    reference: string | null;
    notes: string | null;
    createdAt: Date;
    product: { name: string; sku: string };
    location?: { name: string } | null;
    fromLocation?: { name: string } | null;
    toLocation?: { name: string } | null;
    createdBy?: {
      user: {
        firstName: string | null;
        lastName: string | null;
        email: string;
      };
    } | null;
  }) {
    const user = row.createdBy?.user;
    const createdByName = user
      ? [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
        user.email
      : null;

    return {
      id: row.id,
      productId: row.productId,
      productName: row.product.name,
      productSku: row.product.sku,
      type: row.type,
      quantity: row.quantity.toString(),
      locationId: row.locationId,
      locationName: row.location?.name ?? null,
      fromLocationId: row.fromLocationId,
      fromLocationName: row.fromLocation?.name ?? null,
      toLocationId: row.toLocationId,
      toLocationName: row.toLocation?.name ?? null,
      reference: row.reference,
      notes: row.notes,
      createdByName,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toAlertDto(row: {
    id: string;
    productId: string;
    type: string;
    message: string;
    quantityOnHand: { toString(): string };
    threshold: { toString(): string } | null;
    acknowledgedAt: Date | null;
    createdAt: Date;
    product: { name: string; sku: string };
  }) {
    return {
      id: row.id,
      productId: row.productId,
      productName: row.product.name,
      productSku: row.product.sku,
      type: row.type,
      message: row.message,
      quantityOnHand: row.quantityOnHand.toString(),
      threshold: row.threshold?.toString() ?? null,
      acknowledgedAt: row.acknowledgedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
