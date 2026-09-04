import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { TenancyFeeTypeOptionSummary } from '@saas/domain-property';

export const DEFAULT_TENANCY_FEE_TYPES = [
  {
    slug: 'caution',
    label: 'Caution fee',
    description: 'Refundable caution held against damages or unpaid charges.',
    sortOrder: 0,
    isRefundable: true,
  },
  {
    slug: 'security',
    label: 'Security deposit',
    description: 'Security deposit held for the tenancy.',
    sortOrder: 1,
    isRefundable: true,
  },
  {
    slug: 'legal',
    label: 'Legal fee',
    description: 'Legal / documentation fee for the tenancy agreement.',
    sortOrder: 2,
    isRefundable: false,
  },
  {
    slug: 'agency',
    label: 'Agency fee',
    description: 'Agency or brokerage fee.',
    sortOrder: 3,
    isRefundable: false,
  },
  {
    slug: 'service',
    label: 'Service charge',
    description: 'Service charge or facility management fee.',
    sortOrder: 4,
    isRefundable: false,
  },
  {
    slug: 'agreement',
    label: 'Agreement fee',
    description: 'Tenancy agreement / packing fee.',
    sortOrder: 5,
    isRefundable: false,
  },
  {
    slug: 'other',
    label: 'Other',
    description: 'Other tenancy charge.',
    sortOrder: 99,
    isRefundable: false,
  },
] as const;

@Injectable()
export class TenancyFeeTypeService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(tenantId: string) {
    const existing = await this.prisma.tenancyFeeTypeOption.findMany({
      where: { tenantId },
      select: { slug: true },
    });
    const existingSlugs = new Set(existing.map((row) => row.slug));

    const missing = DEFAULT_TENANCY_FEE_TYPES.filter(
      (fee) => !existingSlugs.has(fee.slug),
    );

    if (!missing.length) {
      return;
    }

    await this.prisma.tenancyFeeTypeOption.createMany({
      data: missing.map((fee) => ({
        tenantId,
        slug: fee.slug,
        label: fee.label,
        description: fee.description,
        sortOrder: fee.sortOrder,
        isSystem: true,
        isActive: true,
        isRefundable: fee.isRefundable,
      })),
      skipDuplicates: true,
    });
  }

  async listFeeTypes(tenantId: string): Promise<TenancyFeeTypeOptionSummary[]> {
    await this.ensureDefaults(tenantId);

    const rows = await this.prisma.tenancyFeeTypeOption.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
    });

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      label: row.label,
      description: row.description,
      sortOrder: row.sortOrder,
      isSystem: row.isSystem,
      isActive: row.isActive,
      isRefundable: row.isRefundable,
    }));
  }

  async resolveFeeType(
    tenantId: string,
    input: {
      feeTypeOptionId?: string;
      feeTypeSlug?: string;
      label?: string;
    },
  ) {
    await this.ensureDefaults(tenantId);

    if (input.feeTypeOptionId) {
      const option = await this.prisma.tenancyFeeTypeOption.findFirst({
        where: { id: input.feeTypeOptionId, tenantId, isActive: true },
      });
      if (option) {
        return option;
      }
    }

    if (input.feeTypeSlug) {
      const option = await this.prisma.tenancyFeeTypeOption.findFirst({
        where: { tenantId, slug: input.feeTypeSlug, isActive: true },
      });
      if (option) {
        return option;
      }
    }

    if (input.label?.trim()) {
      const other = await this.prisma.tenancyFeeTypeOption.findFirst({
        where: { tenantId, slug: 'other', isActive: true },
      });
      return {
        id: other?.id ?? null,
        slug: other?.slug ?? 'other',
        label: input.label.trim(),
      };
    }

    return null;
  }
}
