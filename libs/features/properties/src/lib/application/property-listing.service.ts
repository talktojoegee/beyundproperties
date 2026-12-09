import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  turnstilePublicConfig,
  verifyTurnstileToken,
} from '@saas/backend-core';
import { Prisma, PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  CreatePropertyListingInput,
  ListPropertyListingsInput,
  ListPublicPropertyListingsInput,
  SubmitPropertyListingInquiryInput,
  SubmitPublicPropertyListingInquiryInput,
  UpdatePropertyListingInput,
} from '@saas/validation';
import { PropertyImageService } from './property-image.service';

type ListingWithProperty = Prisma.PropertyListingGetPayload<{
  include: {
    property: {
      include: {
        estate: { select: { name: true } };
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }];
          take: 1;
        };
      };
    };
  };
}>;

const PUBLIC_INQUIRY_MIN_MS = 2_500;
const PUBLIC_INQUIRY_MAX_MS = 86_400_000;
const PUBLIC_INQUIRY_OK_MESSAGE =
  'Thanks — your message was sent. We will get back to you soon.';

@Injectable()
export class PropertyListingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: PropertyImageService,
    private readonly config: ConfigService,
  ) {}

  getPublicInquiryConfig() {
    return turnstilePublicConfig(this.config);
  }

  async list(
    tenantId: string,
    query: ListPropertyListingsInput,
  ): Promise<PaginatedResult<ReturnType<typeof this.toSummary>>> {
    await this.expireDueListings(tenantId);

    const where: Prisma.PropertyListingWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.listingType ? { listingType: query.listingType } : {}),
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.featured === true ? { isFeatured: true } : {}),
      ...(query.estateId
        ? { property: { estateId: query.estateId, deletedAt: null } }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                listingCode: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                slug: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                property: {
                  name: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
              {
                property: {
                  propertyCode: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyListing.count({ where }),
      this.prisma.propertyListing.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [
          { isFeatured: 'desc' },
          { publishedAt: 'desc' },
          { createdAt: 'desc' },
        ],
        include: this.listingInclude(),
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummary(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getStats(tenantId: string) {
    await this.expireDueListings(tenantId);

    const soon = new Date();
    soon.setDate(soon.getDate() + 7);

    const [total, published, draft, featured, expiringSoon, aggregates] =
      await Promise.all([
        this.prisma.propertyListing.count({
          where: { tenantId, deletedAt: null },
        }),
        this.prisma.propertyListing.count({
          where: { tenantId, deletedAt: null, status: 'published' },
        }),
        this.prisma.propertyListing.count({
          where: { tenantId, deletedAt: null, status: 'draft' },
        }),
        this.prisma.propertyListing.count({
          where: {
            tenantId,
            deletedAt: null,
            isFeatured: true,
            status: 'published',
          },
        }),
        this.prisma.propertyListing.count({
          where: {
            tenantId,
            deletedAt: null,
            status: 'published',
            expiresAt: { lte: soon, gte: new Date() },
          },
        }),
        this.prisma.propertyListing.aggregate({
          where: { tenantId, deletedAt: null },
          _sum: { viewCount: true, inquiryCount: true },
        }),
      ]);

    return {
      total,
      published,
      draft,
      featured,
      expiringSoon,
      totalViews: aggregates._sum.viewCount ?? 0,
      totalInquiries: aggregates._sum.inquiryCount ?? 0,
    };
  }

  async getById(tenantId: string, id: string) {
    const listing = await this.requireListing(tenantId, id);
    await this.syncInquiryContacts(tenantId, id);
    const property = await this.prisma.property.findFirst({
      where: { id: listing.propertyId, tenantId, deletedAt: null },
      include: {
        estate: { select: { name: true } },
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    return this.toDetail(listing, property);
  }

  async listPublic(query: ListPublicPropertyListingsInput) {
    await this.expireAllDueListings();

    const now = new Date();
    const searchFilter: Prisma.PropertyListingWhereInput | undefined =
      query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                headline: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                property: {
                  name: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
              {
                property: {
                  city: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
              {
                property: {
                  state: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
            ],
          }
        : undefined;
    const where: Prisma.PropertyListingWhereInput = {
      deletedAt: null,
      status: 'published',
      ...(query.listingType ? { listingType: query.listingType } : {}),
      ...(query.featured === true ? { isFeatured: true } : {}),
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ...(searchFilter ? [searchFilter] : []),
      ],
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyListing.count({ where }),
      this.prisma.propertyListing.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [
          { isFeatured: 'desc' },
          { publishedAt: 'desc' },
          { createdAt: 'desc' },
        ],
        include: this.listingInclude(),
      }),
    ]);

    const tenantIds = [...new Set(rows.map((row) => row.tenantId))];
    const tenants =
      tenantIds.length === 0
        ? []
        : await this.prisma.tenant.findMany({
            where: { id: { in: tenantIds }, deletedAt: null },
            select: { id: true, name: true },
          });
    const tenantNames = new Map(tenants.map((row) => [row.id, row.name]));

    return {
      data: rows.map((row) =>
        this.toPublicCard(row, tenantNames.get(row.tenantId) ?? null),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getPublicByRef(ref: string) {
    const listing = await this.requirePublishedListingByRef(ref);
    const property = await this.prisma.property.findFirst({
      where: {
        id: listing.propertyId,
        tenantId: listing.tenantId,
        deletedAt: null,
      },
      include: {
        estate: { select: { name: true } },
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: listing.tenantId },
      select: { name: true },
    });

    return {
      ...this.toPublicDetail(listing, property),
      tenantName: tenant?.name ?? null,
    };
  }

  async recordPublicView(ref: string) {
    const listing = await this.requirePublishedListingByRef(ref);
    await this.prisma.propertyListing.update({
      where: { id: listing.id },
      data: { viewCount: { increment: 1 } },
    });
    return { message: 'View recorded' };
  }

  async submitPublicInquiry(
    ref: string,
    input: SubmitPublicPropertyListingInquiryInput,
  ) {
    if (input.website?.trim()) {
      return { message: PUBLIC_INQUIRY_OK_MESSAGE };
    }

    const elapsed = Date.now() - input.startedAt;
    if (elapsed < PUBLIC_INQUIRY_MIN_MS || elapsed > PUBLIC_INQUIRY_MAX_MS) {
      return { message: PUBLIC_INQUIRY_OK_MESSAGE };
    }

    await verifyTurnstileToken(input.turnstileToken, this.config);

    const listing = await this.requirePublishedListingByRef(ref);
    const inquiry: SubmitPropertyListingInquiryInput = {
      name: input.name,
      email: input.email,
      phone: input.phone,
      message: input.message,
    };
    const result = await this.submitInquiry(
      listing.tenantId,
      listing.id,
      inquiry,
    );
    return result;
  }

  async create(tenantId: string, input: CreatePropertyListingInput) {
    const property = await this.prisma.property.findFirst({
      where: { id: input.propertyId, tenantId, deletedAt: null },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const slug = await this.generateUniqueSlug(tenantId, input.title);
    const listingCode = await this.generateListingCode(tenantId);

    const created = await this.prisma.propertyListing.create({
      data: {
        tenantId,
        propertyId: input.propertyId,
        listingCode,
        slug,
        title: input.title.trim(),
        headline: input.headline?.trim() || null,
        description: input.description?.trim() || null,
        listingType: input.listingType,
        price:
          input.price != null
            ? new Prisma.Decimal(input.price)
            : property.listingPrice,
        rentalPrice:
          input.rentalPrice != null
            ? new Prisma.Decimal(input.rentalPrice)
            : property.rentalPrice,
        currency: input.currency ?? 'NGN',
        isFeatured: input.isFeatured ?? false,
        featuredUntil: input.featuredUntil
          ? new Date(input.featuredUntil)
          : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
      include: this.listingInclude(),
    });

    return this.toSummary(created);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdatePropertyListingInput,
  ) {
    const listing = await this.requireListing(tenantId, id);

    if (['sold', 'rented', 'archived'].includes(listing.status)) {
      throw new BadRequestException(
        'Archived or closed listings cannot be modified',
      );
    }

    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: {
        title: input.title?.trim(),
        headline: input.headline?.trim(),
        description: input.description?.trim(),
        listingType: input.listingType,
        price:
          input.price != null ? new Prisma.Decimal(input.price) : undefined,
        rentalPrice:
          input.rentalPrice != null
            ? new Prisma.Decimal(input.rentalPrice)
            : undefined,
        currency: input.currency,
        isFeatured: input.isFeatured,
        featuredUntil:
          input.featuredUntil === null
            ? null
            : input.featuredUntil
              ? new Date(input.featuredUntil)
              : undefined,
        expiresAt:
          input.expiresAt === null
            ? null
            : input.expiresAt
              ? new Date(input.expiresAt)
              : undefined,
        metadata:
          input.metadata !== undefined
            ? (input.metadata as Prisma.InputJsonValue)
            : undefined,
      },
      include: this.listingInclude(),
    });

    return this.toSummary(updated);
  }

  async remove(tenantId: string, id: string) {
    await this.requireListing(tenantId, id);
    await this.prisma.propertyListing.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
    return { message: 'Listing archived' };
  }

  async publish(tenantId: string, id: string) {
    const listing = await this.requireListing(tenantId, id);

    if (!['draft', 'unpublished', 'expired'].includes(listing.status)) {
      throw new BadRequestException(
        'Only draft or unpublished listings can be published',
      );
    }

    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: {
        status: 'published',
        publishedAt: new Date(),
      },
      include: this.listingInclude(),
    });

    return this.toSummary(updated);
  }

  async unpublish(tenantId: string, id: string) {
    const listing = await this.requireListing(tenantId, id);

    if (listing.status !== 'published') {
      throw new BadRequestException(
        'Only published listings can be unpublished',
      );
    }

    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: { status: 'unpublished' },
      include: this.listingInclude(),
    });

    return this.toSummary(updated);
  }

  async markSold(tenantId: string, id: string) {
    return this.closeListing(tenantId, id, 'sold');
  }

  async markRented(tenantId: string, id: string) {
    return this.closeListing(tenantId, id, 'rented');
  }

  async archive(tenantId: string, id: string) {
    return this.closeListing(tenantId, id, 'archived');
  }

  async renew(tenantId: string, id: string, expiresAt: string) {
    const listing = await this.requireListing(tenantId, id);

    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: {
        expiresAt: new Date(expiresAt),
        status: listing.status === 'expired' ? 'published' : listing.status,
        publishedAt:
          listing.status === 'expired' ? new Date() : listing.publishedAt,
      },
      include: this.listingInclude(),
    });

    return this.toSummary(updated);
  }

  async recordView(tenantId: string, id: string) {
    await this.requireListing(tenantId, id);
    await this.prisma.propertyListing.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
    return { message: 'View recorded' };
  }

  async submitInquiry(
    tenantId: string,
    id: string,
    input: SubmitPropertyListingInquiryInput,
  ) {
    const listing = await this.requireListing(tenantId, id);

    if (listing.status !== 'published') {
      throw new BadRequestException(
        'Inquiries are only accepted on published listings',
      );
    }

    const stage = await this.prisma.crmPipelineStage.findFirst({
      where: { tenantId },
      orderBy: { sortOrder: 'asc' },
    });

    if (!stage) {
      throw new BadRequestException('CRM pipeline is not configured');
    }

    const [firstName, ...rest] = input.name.trim().split(/\s+/);
    const lastName = rest.join(' ') || 'Inquiry';

    const contactId = await this.resolveOrCreateContact(listing.tenantId, {
      firstName,
      lastName,
      email: input.email,
      phone: input.phone,
    });

    const lead = await this.prisma.crmLead.create({
      data: {
        tenantId,
        pipelineStageId: stage.id,
        propertyId: listing.propertyId,
        listingId: listing.id,
        contactId,
        title: `Listing inquiry: ${listing.title}`,
        firstName,
        lastName,
        email: input.email,
        phone: input.phone,
        notes: input.message,
        source: 'website',
        value: listing.price ?? listing.rentalPrice,
      },
    });

    await this.prisma.propertyListing.update({
      where: { id },
      data: { inquiryCount: { increment: 1 } },
    });

    return { message: 'Inquiry submitted', leadId: lead.id, contactId };
  }

  private async syncInquiryContacts(tenantId: string, listingId: string) {
    const leads = await this.prisma.crmLead.findMany({
      where: {
        tenantId,
        listingId,
        contactId: null,
        deletedAt: null,
        firstName: { not: null },
        lastName: { not: null },
      },
    });

    for (const lead of leads) {
      const contactId = await this.resolveOrCreateContact(tenantId, {
        firstName: lead.firstName!,
        lastName: lead.lastName!,
        email: lead.email,
        phone: lead.phone,
      });

      if (contactId) {
        await this.prisma.crmLead.update({
          where: { id: lead.id },
          data: { contactId },
        });
      }
    }
  }

  private async resolveOrCreateContact(
    tenantId: string,
    input: {
      firstName: string;
      lastName: string;
      email?: string | null;
      phone?: string | null;
    },
  ): Promise<string | null> {
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    if (!firstName || !lastName) {
      return null;
    }

    const email = input.email?.trim() || null;
    const phone = input.phone?.trim() || null;

    if (email) {
      const existingByEmail = await this.prisma.crmContact.findFirst({
        where: {
          tenantId,
          deletedAt: null,
          email: { equals: email, mode: Prisma.QueryMode.insensitive },
        },
      });
      if (existingByEmail) {
        return existingByEmail.id;
      }
    }

    if (phone) {
      const existingByPhone = await this.prisma.crmContact.findFirst({
        where: {
          tenantId,
          deletedAt: null,
          phone,
        },
      });
      if (existingByPhone) {
        return existingByPhone.id;
      }
    }

    const created = await this.prisma.crmContact.create({
      data: {
        tenantId,
        firstName,
        lastName,
        email,
        phone,
        type: 'lead',
        notes: 'Created from property listing inquiry',
      },
    });

    return created.id;
  }

  private isListingUuid(ref: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      ref,
    );
  }

  private async requirePublishedListingByRef(ref: string) {
    await this.expireAllDueListings();

    const now = new Date();
    const listing = await this.prisma.propertyListing.findFirst({
      where: {
        deletedAt: null,
        status: 'published',
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        ...(this.isListingUuid(ref) ? { id: ref } : { slug: ref }),
      },
      orderBy: this.isListingUuid(ref)
        ? undefined
        : [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      include: this.listingInclude(),
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return listing;
  }

  private async closeListing(
    tenantId: string,
    id: string,
    status: 'sold' | 'rented' | 'archived',
  ) {
    await this.requireListing(tenantId, id);
    const updated = await this.prisma.propertyListing.update({
      where: { id },
      data: { status },
      include: this.listingInclude(),
    });
    return this.toSummary(updated);
  }

  private async expireAllDueListings() {
    await this.prisma.propertyListing.updateMany({
      where: {
        deletedAt: null,
        status: 'published',
        expiresAt: { lt: new Date() },
      },
      data: { status: 'expired' },
    });
  }

  private async expireDueListings(tenantId: string) {
    await this.prisma.propertyListing.updateMany({
      where: {
        tenantId,
        deletedAt: null,
        status: 'published',
        expiresAt: { lt: new Date() },
      },
      data: { status: 'expired' },
    });
  }

  private listingInclude() {
    return {
      property: {
        include: {
          estate: { select: { name: true } },
          images: {
            orderBy: [
              { isPrimary: 'desc' as const },
              { sortOrder: 'asc' as const },
            ],
            take: 1,
          },
        },
      },
    };
  }

  private async requireListing(tenantId: string, id: string) {
    const listing = await this.prisma.propertyListing.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: this.listingInclude(),
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return listing;
  }

  private async generateListingCode(tenantId: string) {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const prefix = `LIST-${y}${m}${d}`;

    const latest = await this.prisma.propertyListing.findFirst({
      where: {
        tenantId,
        listingCode: { startsWith: prefix },
      },
      orderBy: { listingCode: 'desc' },
    });

    let seq = 1;
    if (latest?.listingCode) {
      const tail = latest.listingCode.slice(-4);
      const parsed = Number.parseInt(tail, 10);
      if (!Number.isNaN(parsed)) {
        seq = parsed + 1;
      }
    }

    return `${prefix}-${String(seq).padStart(4, '0')}`;
  }

  private parseStringList(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length > 0,
    );
  }

  private async generateUniqueSlug(tenantId: string, title: string) {
    const base =
      title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'listing';

    let slug = base;
    let counter = 1;

    while (
      await this.prisma.propertyListing.findFirst({
        where: { tenantId, slug, deletedAt: null },
      })
    ) {
      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  private toPublicCard(row: ListingWithProperty, tenantName: string | null) {
    const summary = this.toSummary(row);
    return {
      id: summary.id,
      slug: summary.slug,
      title: summary.title,
      headline: summary.headline,
      listingType: summary.listingType,
      price: summary.price,
      rentalPrice: summary.rentalPrice,
      currency: summary.currency,
      isFeatured: summary.isFeatured,
      city: summary.city,
      state: summary.state,
      bedrooms: summary.bedrooms,
      primaryImageUrl: summary.primaryImageUrl,
      tenantName,
      publishedAt: summary.publishedAt,
    };
  }

  private toSummary(row: ListingWithProperty) {
    const image = row.property.images[0];
    const primaryImage = image ? this.images.toImageSummary(image) : null;
    return {
      id: row.id,
      listingCode: row.listingCode,
      slug: row.slug,
      title: row.title,
      headline: row.headline,
      listingType: row.listingType,
      status: row.status,
      price: row.price?.toString() ?? null,
      rentalPrice: row.rentalPrice?.toString() ?? null,
      currency: row.currency,
      isFeatured: row.isFeatured,
      featuredUntil: row.featuredUntil?.toISOString() ?? null,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      expiresAt: row.expiresAt?.toISOString() ?? null,
      viewCount: row.viewCount,
      inquiryCount: row.inquiryCount,
      propertyId: row.propertyId,
      propertyName: row.property.name,
      propertyCode: row.property.propertyCode,
      estateName: row.property.estate?.name ?? null,
      city: row.property.city,
      state: row.property.state,
      kind: row.property.kind,
      category: row.property.category,
      bedrooms: row.property.bedrooms,
      primaryImageUrl: primaryImage?.url ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toPublicDetail(
    row: ListingWithProperty,
    property: Prisma.PropertyGetPayload<{
      include: {
        estate: { select: { name: true } };
        images: true;
      };
    }>,
  ) {
    const detail = this.toDetail(row, property);
    const metadata = (row.metadata as Record<string, unknown>) ?? {};
    return {
      ...detail,
      metadata: {
        virtualTourUrl:
          typeof metadata.virtualTourUrl === 'string'
            ? metadata.virtualTourUrl
            : undefined,
        videos: metadata.videos,
        assignedAgent: metadata.assignedAgent,
        inspectionSlots: metadata.inspectionSlots,
      },
    };
  }

  private toDetail(
    row: ListingWithProperty,
    property: Prisma.PropertyGetPayload<{
      include: {
        estate: { select: { name: true } };
        images: true;
      };
    }>,
  ) {
    return {
      ...this.toSummary(row),
      description: row.description,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      property: {
        id: property.id,
        name: property.name,
        propertyCode: property.propertyCode,
        slug: property.slug,
        estateName: property.estate?.name ?? null,
        city: property.city,
        state: property.state,
        kind: property.kind,
        category: property.category,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms?.toString() ?? null,
        areaSqft: property.areaSqft?.toString() ?? null,
        amenities: this.parseStringList(property.amenities),
        images: property.images.map((image) =>
          this.images.toImageSummary(image),
        ),
      },
    };
  }
}
