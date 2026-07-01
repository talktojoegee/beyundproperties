import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CRM_DEFAULT_CATEGORY_NAME,
  CRM_DEFAULT_CATEGORY_SLUG,
  CRM_DEFAULT_LOCATION_NAME,
  CRM_DEFAULT_LOCATION_SLUG,
} from '@saas/constants';

@Injectable()
export class CrmDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureTenantDefaults(tenantId: string) {
    await Promise.all([
      this.ensureDefaultCategory(tenantId),
      this.ensureDefaultLocation(tenantId),
    ]);
  }

  async ensureDefaultCategory(tenantId: string) {
    const existing = await this.prisma.crmProductCategory.findFirst({
      where: { tenantId, isDefault: true },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.crmProductCategory.create({
      data: {
        tenantId,
        name: CRM_DEFAULT_CATEGORY_NAME,
        slug: CRM_DEFAULT_CATEGORY_SLUG,
        description: 'Default category for uncategorized products',
        sortOrder: 0,
        isDefault: true,
      },
    });
  }

  async ensureDefaultLocation(tenantId: string) {
    const existing = await this.prisma.crmLocation.findFirst({
      where: { tenantId, isDefault: true, deletedAt: null },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.crmLocation.create({
      data: {
        tenantId,
        name: CRM_DEFAULT_LOCATION_NAME,
        slug: CRM_DEFAULT_LOCATION_SLUG,
        code: 'MAIN',
        isDefault: true,
        isActive: true,
      },
    });
  }

  async getDefaultCategoryId(tenantId: string) {
    const category = await this.ensureDefaultCategory(tenantId);
    return category.id;
  }

  async getDefaultLocationId(tenantId: string) {
    const location = await this.ensureDefaultLocation(tenantId);
    return location.id;
  }
}
