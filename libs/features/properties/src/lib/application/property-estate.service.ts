import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ADDON_SLUGS,
  isCoreAddonSlug,
  READABLE_ADDON_STATUSES,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  AssignPropertyEstatePropertiesInput,
  CreatePropertyEstateInput,
  UpdatePropertyEstateInput,
} from '@saas/validation';

@Injectable()
export class PropertyEstateService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    tenantId: string,
    query: { page: number; limit: number; search?: string; isActive?: boolean },
  ): Promise<PaginatedResult<ReturnType<typeof this.toSummaryDto>>> {
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                description: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                city: { contains: query.search, mode: 'insensitive' as const },
              },
              {
                state: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyEstate.count({ where }),
      this.prisma.propertyEstate.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
        include: {
          _count: {
            select: {
              properties: { where: { deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummaryDto(row, row._count.properties)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listAll(tenantId: string) {
    const rows = await this.prisma.propertyEstate.findMany({
      where: { tenantId, deletedAt: null, isActive: true },
      orderBy: [{ name: 'asc' }],
      take: 500,
      include: {
        _count: {
          select: {
            properties: { where: { deletedAt: null } },
          },
        },
      },
    });

    return rows.map((row) => this.toSummaryDto(row, row._count.properties));
  }

  async getById(tenantId: string, id: string) {
    const estate = await this.requireEstate(tenantId, id);
    const properties = await this.prisma.property.findMany({
      where: { tenantId, estateId: id, deletedAt: null },
      orderBy: [{ name: 'asc' }],
      select: {
        id: true,
        propertyCode: true,
        name: true,
        city: true,
        state: true,
        status: true,
      },
    });

    const propertyCount = properties.length;

    return {
      ...this.toSummaryDto(estate, propertyCount),
      properties: properties.map((property) => ({
        id: property.id,
        propertyCode: property.propertyCode,
        name: property.name,
        city: property.city,
        state: property.state,
        status: property.status,
      })),
    };
  }

  async create(tenantId: string, input: CreatePropertyEstateInput) {
    const slug = await this.resolveUniqueSlug(tenantId, input.name);

    const created = await this.prisma.propertyEstate.create({
      data: {
        tenantId,
        name: input.name.trim(),
        slug,
        description: input.description?.trim() || null,
        city: input.city?.trim() || null,
        state: input.state?.trim() || null,
        country: input.country ?? 'NG',
        isActive: input.isActive ?? true,
      },
    });

    return this.toSummaryDto(created, 0);
  }

  async update(tenantId: string, id: string, input: UpdatePropertyEstateInput) {
    await this.requireEstate(tenantId, id);

    const updated = await this.prisma.propertyEstate.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        slug: input.name
          ? await this.resolveUniqueSlug(tenantId, input.name, id)
          : undefined,
        description:
          input.description === undefined
            ? undefined
            : input.description?.trim() || null,
        city: input.city === undefined ? undefined : input.city?.trim() || null,
        state:
          input.state === undefined ? undefined : input.state?.trim() || null,
        country: input.country,
        isActive: input.isActive,
      },
    });

    const propertyCount = await this.prisma.property.count({
      where: { tenantId, estateId: id, deletedAt: null },
    });

    return this.toSummaryDto(updated, propertyCount);
  }

  async remove(tenantId: string, id: string) {
    await this.requireEstate(tenantId, id);

    await this.prisma.property.updateMany({
      where: { tenantId, estateId: id, deletedAt: null },
      data: { estateId: null },
    });

    await this.prisma.propertyEstate.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    return { message: 'Estate deleted' };
  }

  async assignProperties(
    tenantId: string,
    id: string,
    input: AssignPropertyEstatePropertiesInput,
  ) {
    await this.requireEstate(tenantId, id);

    const properties = await this.prisma.property.findMany({
      where: {
        tenantId,
        id: { in: input.propertyIds },
        deletedAt: null,
      },
      select: { id: true },
    });

    if (properties.length !== input.propertyIds.length) {
      throw new BadRequestException('One or more properties were not found');
    }

    await this.prisma.property.updateMany({
      where: {
        tenantId,
        id: { in: input.propertyIds },
        deletedAt: null,
      },
      data: { estateId: id },
    });

    return this.getById(tenantId, id);
  }

  async unassignProperty(
    tenantId: string,
    estateId: string,
    propertyId: string,
  ) {
    await this.requireEstate(tenantId, estateId);

    const property = await this.prisma.property.findFirst({
      where: {
        id: propertyId,
        tenantId,
        estateId,
        deletedAt: null,
      },
    });

    if (!property) {
      throw new NotFoundException('Property is not assigned to this estate');
    }

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { estateId: null },
    });

    return this.getById(tenantId, estateId);
  }

  async getOverview(tenantId: string, id: string) {
    const estate = await this.requireEstate(tenantId, id);
    const propertyIds = await this.getEstatePropertyIds(tenantId, id);

    const [portfolio, hasCrm, hasAccounting] = await Promise.all([
      this.buildPortfolioOverview(tenantId, propertyIds),
      this.hasReadableAddon(tenantId, ADDON_SLUGS.CRM),
      this.hasReadableAddon(tenantId, ADDON_SLUGS.ACCOUNTING),
    ]);

    const crm = hasCrm
      ? await this.buildCrmOverview(tenantId, propertyIds)
      : null;
    const accounting = hasAccounting
      ? await this.buildAccountingOverview(tenantId, propertyIds, crm)
      : null;

    return {
      estateId: id,
      estateName: estate.name,
      portfolio,
      crm,
      accounting,
    };
  }

  private async getEstatePropertyIds(tenantId: string, estateId: string) {
    const rows = await this.prisma.property.findMany({
      where: { tenantId, estateId, deletedAt: null },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  private async hasReadableAddon(tenantId: string, slug: string) {
    if (isCoreAddonSlug(slug)) {
      return true;
    }
    const entitlement = await this.prisma.tenantAddon.findFirst({
      where: {
        tenantId,
        addon: { slug },
        status: {
          in: Array.from(READABLE_ADDON_STATUSES) as (
            | 'trial'
            | 'active'
            | 'grace'
            | 'readonly'
            | 'suspended'
            | 'cancelled'
          )[],
        },
      },
    });
    return Boolean(entitlement);
  }

  private async buildPortfolioOverview(
    tenantId: string,
    propertyIds: string[],
  ) {
    if (propertyIds.length === 0) {
      return {
        propertyCount: 0,
        activePropertyCount: 0,
        buildingCount: 0,
        unitCount: 0,
        occupiedUnits: 0,
        vacantUnits: 0,
        maintenanceUnits: 0,
        activeLeases: 0,
        occupancyRate: 0,
        monthlyLeaseRevenue: '0.00',
        totalListingValue: '0.00',
        totalRentalValue: '0.00',
        propertyStatusBreakdown: [],
        unitStatusBreakdown: [],
      };
    }

    const [properties, buildingCount, units, activeLeases, leaseRevenueAgg] =
      await Promise.all([
        this.prisma.property.findMany({
          where: { tenantId, id: { in: propertyIds }, deletedAt: null },
          select: {
            status: true,
            listingPrice: true,
            rentalPrice: true,
          },
        }),
        this.prisma.building.count({
          where: {
            tenantId,
            propertyId: { in: propertyIds },
            deletedAt: null,
          },
        }),
        this.prisma.unit.findMany({
          where: {
            tenantId,
            building: {
              propertyId: { in: propertyIds },
              deletedAt: null,
            },
            deletedAt: null,
          },
          select: { status: true },
        }),
        this.prisma.lease.count({
          where: {
            tenantId,
            status: 'active',
            deletedAt: null,
            unit: {
              deletedAt: null,
              building: {
                propertyId: { in: propertyIds },
                deletedAt: null,
              },
            },
          },
        }),
        this.prisma.lease.aggregate({
          where: {
            tenantId,
            status: 'active',
            deletedAt: null,
            unit: {
              deletedAt: null,
              building: {
                propertyId: { in: propertyIds },
                deletedAt: null,
              },
            },
          },
          _sum: { rentAmount: true },
        }),
      ]);

    const propertyStatusMap = new Map<string, number>();
    let totalListingValue = 0;
    let totalRentalValue = 0;
    let activePropertyCount = 0;

    for (const property of properties) {
      propertyStatusMap.set(
        property.status,
        (propertyStatusMap.get(property.status) ?? 0) + 1,
      );
      if (property.status === 'active') {
        activePropertyCount += 1;
      }
      totalListingValue += Number(property.listingPrice?.toString() ?? 0);
      totalRentalValue += Number(property.rentalPrice?.toString() ?? 0);
    }

    const unitStatusMap = new Map<string, number>();
    for (const unit of units) {
      unitStatusMap.set(unit.status, (unitStatusMap.get(unit.status) ?? 0) + 1);
    }

    const occupiedUnits = unitStatusMap.get('occupied') ?? 0;
    const vacantUnits = unitStatusMap.get('vacant') ?? 0;
    const maintenanceUnits = unitStatusMap.get('maintenance') ?? 0;
    const unitCount = units.length;
    const occupancyRate =
      unitCount > 0 ? Math.round((occupiedUnits / unitCount) * 100) : 0;

    return {
      propertyCount: propertyIds.length,
      activePropertyCount,
      buildingCount,
      unitCount,
      occupiedUnits,
      vacantUnits,
      maintenanceUnits,
      activeLeases,
      occupancyRate,
      monthlyLeaseRevenue: Number(
        leaseRevenueAgg._sum.rentAmount?.toString() ?? 0,
      ).toFixed(2),
      totalListingValue: totalListingValue.toFixed(2),
      totalRentalValue: totalRentalValue.toFixed(2),
      propertyStatusBreakdown: [...propertyStatusMap.entries()].map(
        ([key, count]) => ({
          key,
          label: key.replace(/_/g, ' '),
          count,
        }),
      ),
      unitStatusBreakdown: [...unitStatusMap.entries()].map(([key, count]) => ({
        key,
        label: key.replace(/_/g, ' '),
        count,
      })),
    };
  }

  private async buildCrmOverview(tenantId: string, propertyIds: string[]) {
    if (propertyIds.length === 0) {
      return this.emptyCrmOverview();
    }

    const leads = await this.prisma.crmLead.findMany({
      where: {
        tenantId,
        propertyId: { in: propertyIds },
        deletedAt: null,
      },
      select: {
        id: true,
        property: { select: { name: true } },
      },
    });

    const leadIds = leads.map((lead) => lead.id);
    const leadPropertyNames = new Map(
      leads.map((lead) => [lead.id, lead.property?.name ?? null]),
    );

    if (leadIds.length === 0) {
      return this.emptyCrmOverview();
    }

    const [invoices, payments] = await Promise.all([
      this.prisma.crmInvoice.findMany({
        where: {
          tenantId,
          deletedAt: null,
          leadId: { in: leadIds },
        },
        select: {
          id: true,
          status: true,
          totalAmount: true,
          paidAmount: true,
          invoiceNumber: true,
          invoiceDate: true,
          issuedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.crmPayment.findMany({
        where: {
          tenantId,
          status: 'completed',
          OR: [
            { leadId: { in: leadIds } },
            { invoice: { leadId: { in: leadIds } } },
          ],
        },
        select: {
          id: true,
          amount: true,
          paidAt: true,
          createdAt: true,
          method: true,
          leadId: true,
          invoice: {
            select: {
              invoiceNumber: true,
              leadId: true,
            },
          },
        },
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
        take: 50,
      }),
    ]);

    let totalInvoiced = 0;
    let totalPaid = 0;
    const invoiceStatusMap = new Map<string, number>();

    for (const invoice of invoices) {
      const total = Number(invoice.totalAmount.toString());
      const paid = Number(invoice.paidAmount.toString());
      totalInvoiced += total;
      totalPaid += paid;
      invoiceStatusMap.set(
        invoice.status,
        (invoiceStatusMap.get(invoice.status) ?? 0) + 1,
      );
    }

    const monthlyTrend = this.buildMonthlyFinancialTrend(invoices, payments);

    return {
      leadCount: leadIds.length,
      invoiceCount: invoices.length,
      paymentCount: payments.length,
      totalInvoiced: totalInvoiced.toFixed(2),
      totalPaid: totalPaid.toFixed(2),
      totalOutstanding: Math.max(0, totalInvoiced - totalPaid).toFixed(2),
      invoiceStatusBreakdown: [...invoiceStatusMap.entries()].map(
        ([key, count]) => ({
          key,
          label: key.replace(/_/g, ' '),
          count,
        }),
      ),
      monthlyTrend,
      recentPayments: payments.slice(0, 8).map((payment) => {
        const linkedLeadId = payment.leadId ?? payment.invoice?.leadId ?? null;
        return {
          id: payment.id,
          amount: Number(payment.amount.toString()).toFixed(2),
          paidAt: payment.paidAt?.toISOString() ?? null,
          invoiceNumber: payment.invoice?.invoiceNumber ?? null,
          propertyName: linkedLeadId
            ? (leadPropertyNames.get(linkedLeadId) ?? null)
            : null,
          method: payment.method,
        };
      }),
    };
  }

  private emptyCrmOverview() {
    return {
      leadCount: 0,
      invoiceCount: 0,
      paymentCount: 0,
      totalInvoiced: '0.00',
      totalPaid: '0.00',
      totalOutstanding: '0.00',
      invoiceStatusBreakdown: [],
      monthlyTrend: this.buildMonthlyFinancialTrend([], []),
      recentPayments: [],
    };
  }

  private buildMonthlyFinancialTrend(
    invoices: Array<{
      totalAmount: { toString(): string };
      invoiceDate: Date | null;
      issuedAt: Date | null;
      createdAt: Date;
    }>,
    payments: Array<{
      amount: { toString(): string };
      paidAt: Date | null;
      createdAt: Date;
    }>,
  ) {
    const months = this.getRecentMonths(6);
    const invoicedByMonth = new Map<string, number>();
    const paidByMonth = new Map<string, number>();

    for (const invoice of invoices) {
      const date = invoice.invoiceDate ?? invoice.issuedAt ?? invoice.createdAt;
      const key = this.monthKey(date);
      invoicedByMonth.set(
        key,
        (invoicedByMonth.get(key) ?? 0) +
          Number(invoice.totalAmount.toString()),
      );
    }

    for (const payment of payments) {
      const date = payment.paidAt ?? payment.createdAt;
      const key = this.monthKey(date);
      paidByMonth.set(
        key,
        (paidByMonth.get(key) ?? 0) + Number(payment.amount.toString()),
      );
    }

    return months.map((month) => ({
      month: month.key,
      label: month.label,
      invoiced: (invoicedByMonth.get(month.key) ?? 0).toFixed(2),
      paid: (paidByMonth.get(month.key) ?? 0).toFixed(2),
      revenue: (paidByMonth.get(month.key) ?? 0).toFixed(2),
    }));
  }

  private async buildAccountingOverview(
    tenantId: string,
    propertyIds: string[],
    crm: Awaited<ReturnType<typeof this.buildCrmOverview>> | null,
  ) {
    if (propertyIds.length === 0) {
      return {
        postedRevenue: '0.00',
        pendingRevenue: '0.00',
        journalEntryCount: 0,
        monthlyRevenueTrend: this.getRecentMonths(6).map((month) => ({
          month: month.key,
          label: month.label,
          revenue: '0.00',
        })),
      };
    }

    const leadIds = await this.prisma.crmLead.findMany({
      where: {
        tenantId,
        propertyId: { in: propertyIds },
        deletedAt: null,
      },
      select: { id: true },
    });

    const invoiceIds =
      leadIds.length > 0
        ? await this.prisma.crmInvoice.findMany({
            where: {
              tenantId,
              deletedAt: null,
              leadId: { in: leadIds.map((lead) => lead.id) },
            },
            select: { id: true, totalAmount: true, paidAmount: true },
          })
        : [];

    const invoiceIdList = invoiceIds.map((invoice) => invoice.id);

    const paymentIds =
      invoiceIdList.length > 0
        ? (
            await this.prisma.crmPayment.findMany({
              where: {
                tenantId,
                status: 'completed',
                invoiceId: { in: invoiceIdList },
              },
              select: { id: true },
            })
          ).map((payment) => payment.id)
        : [];

    const sourceFilters = [
      ...(invoiceIdList.length
        ? [
            {
              sourceType: 'crm_invoice' as const,
              sourceId: { in: invoiceIdList },
            },
          ]
        : []),
      ...(paymentIds.length
        ? [{ sourceType: 'crm_payment' as const, sourceId: { in: paymentIds } }]
        : []),
    ];

    if (sourceFilters.length === 0) {
      const pendingRevenue = crm?.totalOutstanding ?? '0.00';
      return {
        postedRevenue: '0.00',
        pendingRevenue,
        journalEntryCount: 0,
        monthlyRevenueTrend: this.getRecentMonths(6).map((month) => ({
          month: month.key,
          label: month.label,
          revenue: '0.00',
        })),
      };
    }

    const entries = await this.prisma.accountingJournalEntry.findMany({
      where: {
        tenantId,
        status: 'posted',
        OR: sourceFilters,
      },
      select: {
        id: true,
        entryDate: true,
        lines: {
          select: {
            credit: true,
            account: { select: { type: true } },
          },
        },
      },
    });

    let postedRevenue = 0;
    const revenueByMonth = new Map<string, number>();

    for (const entry of entries) {
      const revenueCredit = entry.lines
        .filter((line) => line.account.type === 'revenue')
        .reduce((sum, line) => sum + Number(line.credit.toString()), 0);

      if (revenueCredit <= 0) {
        continue;
      }

      postedRevenue += revenueCredit;
      const key = this.monthKey(entry.entryDate);
      revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + revenueCredit);
    }

    let totalInvoiced = 0;
    let totalPaid = 0;
    for (const invoice of invoiceIds) {
      totalInvoiced += Number(invoice.totalAmount.toString());
      totalPaid += Number(invoice.paidAmount.toString());
    }

    const pendingRevenue = Math.max(
      0,
      totalInvoiced - Math.max(totalPaid, postedRevenue),
    );

    return {
      postedRevenue: postedRevenue.toFixed(2),
      pendingRevenue: pendingRevenue.toFixed(2),
      journalEntryCount: entries.length,
      monthlyRevenueTrend: this.getRecentMonths(6).map((month) => ({
        month: month.key,
        label: month.label,
        revenue: (revenueByMonth.get(month.key) ?? 0).toFixed(2),
      })),
    };
  }

  private getRecentMonths(count: number) {
    const months: Array<{ key: string; label: string }> = [];
    const now = new Date();

    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push({
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        label: date.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
      });
    }

    return months;
  }

  private monthKey(value: Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
  }

  private async requireEstate(tenantId: string, id: string) {
    const estate = await this.prisma.propertyEstate.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!estate) {
      throw new NotFoundException('Estate not found');
    }
    return estate;
  }

  private slugify(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
  }

  private async resolveUniqueSlug(
    tenantId: string,
    name: string,
    excludeId?: string,
  ) {
    const base = this.slugify(name) || 'estate';
    let slug = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.propertyEstate.findFirst({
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

  private toSummaryDto(
    row: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      city: string | null;
      state: string | null;
      country: string;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    },
    propertyCount: number,
  ) {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      city: row.city,
      state: row.state,
      country: row.country,
      isActive: row.isActive,
      propertyCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
