import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  BuildingInventoryItem,
  BuildingSummary,
  OwnerSummary,
  PaginatedResult,
  PropertyDetail,
  PropertyOwnerSummary,
  PropertySummary,
  UnitDetail,
  UnitSummary,
} from '@saas/domain-property';
import {
  BulkImportPropertyRowInput,
  CreateBuildingInput,
  CreateOwnerInput,
  CreatePropertyInput,
  CreateUnitInput,
  LinkPropertyOwnerInput,
  ListBuildingsQuery,
  ListUnitsQuery,
  UpdatePropertyInput,
  UpdateOwnerInput,
  UpdateUnitInput,
  bulkImportPropertyRowSchema,
} from '@saas/validation';
import {
  PropertyImageService,
  UploadedImageFile,
} from './property-image.service';
import { PropertyStatusOptionService } from './property-status-option.service';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: PropertyImageService,
    private readonly statusOptions: PropertyStatusOptionService,
  ) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      type?: string;
      kind?: string;
      category?: string;
      city?: string;
      estateId?: string;
    },
  ): Promise<PaginatedResult<PropertySummary>> {
    const where: Prisma.PropertyWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.type ? { type: query.type as never } : {}),
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.estateId ? { estateId: query.estateId } : {}),
      ...(query.city
        ? { city: { equals: query.city, mode: 'insensitive' } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { propertyCode: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { state: { contains: query.search, mode: 'insensitive' } },
              { addressLine1: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.property.count({ where }),
      this.prisma.property.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          estate: { select: { name: true } },
          _count: {
            select: { buildings: { where: { deletedAt: null } } },
          },
        },
      }),
    ]);

    const propertyIds = rows.map((row) => row.id);
    const unitCountByProperty = new Map<string, number>();
    if (propertyIds.length > 0) {
      const buildingCounts = await this.prisma.building.findMany({
        where: { propertyId: { in: propertyIds }, deletedAt: null },
        select: {
          propertyId: true,
          _count: { select: { units: { where: { deletedAt: null } } } },
        },
      });
      for (const building of buildingCounts) {
        unitCountByProperty.set(
          building.propertyId,
          (unitCountByProperty.get(building.propertyId) ?? 0) +
            building._count.units,
        );
      }
    }

    return {
      data: rows.map((row) =>
        this.toPropertySummary({
          ...row,
          buildings: [],
          unitCountOverride: unitCountByProperty.get(row.id) ?? 0,
        }),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getStatusStats(tenantId: string) {
    await this.statusOptions.ensureDefaults(tenantId);

    const [total, counts, statuses] = await Promise.all([
      this.prisma.property.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.property.groupBy({
        by: ['status'],
        where: { tenantId, deletedAt: null },
        _count: { status: true },
      }),
      this.statusOptions.listAll(tenantId),
    ]);

    const countMap = new Map(
      counts.map((row) => [row.status, row._count.status]),
    );

    return {
      total,
      byStatus: statuses.map((status) => ({
        slug: status.slug,
        label: status.label,
        color: status.color,
        count: countMap.get(status.slug) ?? 0,
      })),
    };
  }

  async getNextPropertyCode(
    tenantId: string,
  ): Promise<{ propertyCode: string }> {
    const propertyCode = await this.generatePropertyCode(tenantId);
    return { propertyCode };
  }

  async getById(tenantId: string, idOrSlug: string): Promise<PropertyDetail> {
    const property = await this.prisma.property.findFirst({
      where: {
        tenantId,
        deletedAt: null,
        ...(isUuid(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: {
        estate: { select: { name: true } },
        buildings: {
          where: { deletedAt: null },
          include: { _count: { select: { units: true } } },
          orderBy: { name: 'asc' },
        },
        owners: {
          include: { owner: { include: { contact: true } } },
        },
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    return this.toPropertyDetail(property);
  }

  async create(tenantId: string, input: CreatePropertyInput) {
    const propertyCode =
      input.propertyCode ?? (await this.generatePropertyCode(tenantId));
    const status = await this.statusOptions.resolveStatusSlug(
      tenantId,
      input.status,
    );
    const slug = await this.generateUniqueSlug(tenantId, input.name);

    if (input.estateId) {
      await this.requireEstate(tenantId, input.estateId);
    }

    const property = await this.prisma.property.create({
      data: {
        tenantId,
        estateId: input.estateId ?? null,
        kind: input.kind ?? null,
        category: input.category ?? null,
        propertyCode,
        slug,
        name: input.name,
        description: input.description,
        type: input.type,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country ?? 'NG',
        latitude: input.latitude,
        longitude: input.longitude,
        listingPrice: input.listingPrice,
        rentalPrice: input.rentalPrice,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        areaSqft: input.areaSqft,
        yearBuilt: input.yearBuilt,
        amenities: (input.amenities ?? []) as Prisma.InputJsonValue,
        status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });

    return this.getById(tenantId, property.id);
  }

  async bulkImport(tenantId: string, rows: BulkImportPropertyRowInput[]) {
    const failed: Array<{ index: number; errors: string[] }> = [];
    let created = 0;

    for (let index = 0; index < rows.length; index += 1) {
      const parsed = bulkImportPropertyRowSchema.safeParse(rows[index]);
      if (!parsed.success) {
        failed.push({
          index,
          errors: parsed.error.issues.map((issue) => issue.message),
        });
        continue;
      }

      try {
        await this.create(tenantId, parsed.data);
        created += 1;
      } catch (error) {
        failed.push({
          index,
          errors: [
            error instanceof Error
              ? error.message
              : 'Failed to create property',
          ],
        });
      }
    }

    return { created, failed };
  }

  async update(tenantId: string, id: string, input: UpdatePropertyInput) {
    const existing = await this.requireProperty(tenantId, id);

    if (input.estateId) {
      await this.requireEstate(tenantId, input.estateId);
    }

    const status =
      input.status !== undefined
        ? await this.statusOptions.resolveStatusSlug(tenantId, input.status)
        : undefined;

    const propertyCode =
      input.propertyCode?.trim() ||
      existing.propertyCode ||
      (await this.generatePropertyCode(tenantId));

    const slug =
      input.name !== undefined && input.name.trim() !== existing.name
        ? await this.generateUniqueSlug(tenantId, input.name, id)
        : undefined;

    await this.prisma.property.update({
      where: { id },
      data: {
        propertyCode,
        slug,
        name: input.name,
        description: input.description,
        type: input.type,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country,
        latitude: input.latitude,
        longitude: input.longitude,
        listingPrice: input.listingPrice,
        rentalPrice: input.rentalPrice,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        areaSqft: input.areaSqft,
        yearBuilt: input.yearBuilt,
        amenities: input.amenities as Prisma.InputJsonValue | undefined,
        status,
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
        estateId:
          input.estateId === undefined ? undefined : (input.estateId ?? null),
        kind: input.kind === undefined ? undefined : (input.kind ?? null),
        category:
          input.category === undefined ? undefined : (input.category ?? null),
      },
    });

    return this.getById(tenantId, id);
  }

  async remove(tenantId: string, id: string) {
    await this.requireProperty(tenantId, id);
    await this.prisma.property.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
    return { message: 'Property deleted' };
  }

  uploadImages(
    tenantId: string,
    propertyId: string,
    files: UploadedImageFile[],
  ) {
    return this.images.uploadImages(tenantId, propertyId, files);
  }

  async listBuildings(
    tenantId: string,
    propertyId: string,
  ): Promise<BuildingSummary[]> {
    await this.requireProperty(tenantId, propertyId);

    const buildings = await this.prisma.building.findMany({
      where: { propertyId, tenantId, deletedAt: null },
      include: {
        _count: { select: { units: { where: { deletedAt: null } } } },
      },
      orderBy: { name: 'asc' },
    });

    return buildings.map((building) => ({
      id: building.id,
      name: building.name,
      floors: building.floors,
      yearBuilt: building.yearBuilt,
      unitCount: building._count.units,
    }));
  }

  async listTenantBuildings(
    tenantId: string,
    query: ListBuildingsQuery,
  ): Promise<PaginatedResult<BuildingInventoryItem>> {
    const where: Prisma.BuildingWhereInput = {
      tenantId,
      deletedAt: null,
      property: { deletedAt: null },
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              {
                property: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                property: {
                  propertyCode: {
                    contains: query.search,
                    mode: 'insensitive',
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.building.count({ where }),
      this.prisma.building.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ property: { name: 'asc' } }, { name: 'asc' }],
        include: {
          property: {
            select: { id: true, name: true, propertyCode: true, slug: true },
          },
          _count: { select: { units: { where: { deletedAt: null } } } },
        },
      }),
    ]);

    return {
      data: rows.map((building) => this.toBuildingInventory(building)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getBuilding(
    tenantId: string,
    buildingId: string,
  ): Promise<BuildingInventoryItem> {
    const building = await this.prisma.building.findFirst({
      where: { id: buildingId, tenantId, deletedAt: null },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            propertyCode: true,
            slug: true,
            deletedAt: true,
          },
        },
        _count: { select: { units: { where: { deletedAt: null } } } },
      },
    });

    if (!building || building.property.deletedAt) {
      throw new NotFoundException('Building not found');
    }

    return this.toBuildingInventory(building);
  }

  async createBuilding(
    tenantId: string,
    propertyId: string,
    input: CreateBuildingInput,
  ) {
    await this.requireProperty(tenantId, propertyId);

    const building = await this.prisma.building.create({
      data: {
        tenantId,
        propertyId,
        name: input.name,
        floors: input.floors,
        yearBuilt: input.yearBuilt,
      },
    });

    return {
      id: building.id,
      name: building.name,
      floors: building.floors,
      yearBuilt: building.yearBuilt,
      unitCount: 0,
    };
  }

  async listUnits(
    tenantId: string,
    buildingId: string,
    query: ListUnitsQuery = { page: 1, limit: 100 },
  ): Promise<PaginatedResult<UnitDetail>> {
    await this.requireBuilding(tenantId, buildingId);
    return this.listTenantUnits(tenantId, {
      ...query,
      buildingId,
      page: query.page ?? 1,
      limit: Math.min(query.limit ?? 100, 100),
    });
  }

  async listTenantUnits(
    tenantId: string,
    query: ListUnitsQuery,
  ): Promise<PaginatedResult<UnitDetail>> {
    const where: Prisma.UnitWhereInput = {
      tenantId,
      deletedAt: null,
      building: {
        deletedAt: null,
        property: { deletedAt: null },
        ...(query.buildingId ? { id: query.buildingId } : {}),
        ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      },
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { unitNumber: { contains: query.search, mode: 'insensitive' } },
              {
                building: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                building: {
                  property: {
                    name: { contains: query.search, mode: 'insensitive' },
                  },
                },
              },
              {
                building: {
                  property: {
                    propertyCode: {
                      contains: query.search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.unit.count({ where }),
      this.prisma.unit.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [
          { building: { property: { name: 'asc' } } },
          { building: { name: 'asc' } },
          { unitNumber: 'asc' },
        ],
        include: this.unitDetailInclude,
      }),
    ]);

    return {
      data: rows.map((unit) => this.toUnitDetail(unit)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getUnit(tenantId: string, unitId: string): Promise<UnitDetail> {
    const unit = await this.prisma.unit.findFirst({
      where: { id: unitId, tenantId, deletedAt: null },
      include: this.unitDetailInclude,
    });

    if (!unit || unit.building.deletedAt || unit.building.property.deletedAt) {
      throw new NotFoundException('Unit not found');
    }

    return this.toUnitDetail(unit);
  }

  async createUnit(
    tenantId: string,
    buildingId: string,
    input: CreateUnitInput,
  ) {
    await this.requireBuilding(tenantId, buildingId);

    const unit = await this.prisma.unit.create({
      data: {
        tenantId,
        buildingId,
        unitNumber: input.unitNumber,
        floor: input.floor,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        sqft: input.sqft,
        rentAmount: input.rentAmount,
        status: input.status,
      },
    });

    return this.toUnitSummary(unit);
  }

  async updateUnit(tenantId: string, unitId: string, input: UpdateUnitInput) {
    const unit = await this.prisma.unit.findFirst({
      where: { id: unitId, tenantId, deletedAt: null },
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    const updated = await this.prisma.unit.update({
      where: { id: unitId },
      data: {
        unitNumber: input.unitNumber,
        floor: input.floor,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        sqft: input.sqft,
        rentAmount: input.rentAmount,
        status: input.status,
      },
    });

    return this.toUnitSummary(updated);
  }

  async removeUnit(tenantId: string, unitId: string) {
    const unit = await this.prisma.unit.findFirst({
      where: { id: unitId, tenantId, deletedAt: null },
    });

    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    await this.prisma.unit.update({
      where: { id: unitId },
      data: { deletedAt: new Date() },
    });

    return { message: 'Unit deleted' };
  }

  async listOwners(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      withPropertiesOnly?: boolean;
    },
  ): Promise<PaginatedResult<OwnerSummary>> {
    const withPropertiesOnly = query.withPropertiesOnly !== false;

    const where: Prisma.OwnerWhereInput = {
      tenantId,
      deletedAt: null,
      ...(withPropertiesOnly ? { properties: { some: {} } } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              {
                contact: {
                  company: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.owner.count({ where }),
      this.prisma.owner.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { lastName: 'asc' },
        include: {
          contact: true,
          _count: { select: { properties: true } },
        },
      }),
    ]);

    return {
      data: rows.map((owner) => this.toOwnerSummary(owner)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createOwner(tenantId: string, input: CreateOwnerInput) {
    const contact = await this.prisma.crmContact.create({
      data: {
        tenantId,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email?.trim() || null,
        phone: input.phone?.trim() || null,
        company: input.company?.trim() || null,
        type: input.type ?? 'client',
        notes: input.notes?.trim() || null,
      },
    });

    const owner = await this.prisma.owner.create({
      data: {
        tenantId,
        contactId: contact.id,
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
        address: input.address as Prisma.InputJsonValue | undefined,
      },
      include: {
        contact: true,
        _count: { select: { properties: true } },
      },
    });

    return this.toOwnerSummary(owner);
  }

  async getOwner(tenantId: string, id: string) {
    const owner = await this.prisma.owner.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        contact: true,
        properties: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                propertyCode: true,
              },
            },
          },
        },
        _count: { select: { properties: true } },
      },
    });

    if (!owner) {
      throw new NotFoundException('Owner not found');
    }

    return {
      ...this.toOwnerSummary(owner),
      address: owner.address as Record<string, unknown> | null,
      properties: owner.properties.map((row) => ({
        propertyId: row.property.id,
        propertyName: row.property.name,
        propertyCode: row.property.propertyCode,
        ownershipPct: row.ownershipPct.toString(),
        allocatedAt: row.allocatedAt.toISOString(),
      })),
      createdAt: owner.createdAt.toISOString(),
      updatedAt: owner.updatedAt.toISOString(),
    };
  }

  async updateOwner(tenantId: string, id: string, input: UpdateOwnerInput) {
    const existing = await this.requireOwner(tenantId, id);

    const firstName =
      input.firstName !== undefined ? input.firstName.trim() : undefined;
    const lastName =
      input.lastName !== undefined ? input.lastName.trim() : undefined;
    const email =
      input.email === undefined ? undefined : input.email?.trim() || null;
    const phone =
      input.phone === undefined ? undefined : input.phone?.trim() || null;

    if (existing.contactId) {
      await this.prisma.crmContact.update({
        where: { id: existing.contactId },
        data: {
          firstName,
          lastName,
          email,
          phone,
          company:
            input.company === undefined
              ? undefined
              : input.company?.trim() || null,
          type: input.type,
          notes:
            input.notes === undefined ? undefined : input.notes?.trim() || null,
        },
      });
    }

    const owner = await this.prisma.owner.update({
      where: { id },
      data: {
        firstName,
        lastName,
        email,
        phone,
        address: input.address as Prisma.InputJsonValue | undefined,
      },
      include: {
        contact: true,
        _count: { select: { properties: true } },
      },
    });

    return this.toOwnerSummary(owner);
  }

  async deleteOwner(tenantId: string, id: string) {
    await this.requireOwner(tenantId, id);

    const linkedCount = await this.prisma.propertyOwner.count({
      where: { ownerId: id },
    });

    if (linkedCount > 0) {
      throw new BadRequestException(
        'Cannot delete an owner linked to properties. Remove allocations first.',
      );
    }

    await this.prisma.owner.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Owner deleted' };
  }

  private async requireOwner(tenantId: string, id: string) {
    const owner = await this.prisma.owner.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!owner) {
      throw new NotFoundException('Owner not found');
    }
    return owner;
  }

  async linkOwner(
    tenantId: string,
    propertyId: string,
    input: LinkPropertyOwnerInput,
  ): Promise<PropertyOwnerSummary> {
    await this.requireProperty(tenantId, propertyId);

    const owner = await this.prisma.owner.findFirst({
      where: { id: input.ownerId, tenantId, deletedAt: null },
      include: { contact: true },
    });

    if (!owner) {
      throw new NotFoundException('Owner not found');
    }

    await this.prisma.propertyOwner.upsert({
      where: {
        propertyId_ownerId: {
          propertyId,
          ownerId: input.ownerId,
        },
      },
      create: {
        propertyId,
        ownerId: input.ownerId,
        ownershipPct: input.ownershipPct,
      },
      update: { ownershipPct: input.ownershipPct },
    });

    return {
      ...this.toOwnerSummary(owner),
      ownershipPct: input.ownershipPct.toString(),
    };
  }

  private async generateUniqueSlug(
    tenantId: string,
    title: string,
    excludeId?: string,
  ): Promise<string> {
    const base =
      title
        .trim()
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 200) || 'property';

    let slug = base;
    let counter = 1;

    while (
      await this.prisma.property.findFirst({
        where: {
          tenantId,
          slug,
          deletedAt: null,
          ...(excludeId ? { NOT: { id: excludeId } } : {}),
        },
      })
    ) {
      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  private async generatePropertyCode(tenantId: string): Promise<string> {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const prefix = `PROP-${y}${m}${d}-`;

    const count = await this.prisma.property.count({
      where: {
        tenantId,
        propertyCode: { startsWith: prefix },
      },
    });

    return `${prefix}${String(count + 1).padStart(4, '0')}`;
  }

  private toOwnerSummary(owner: {
    id: string;
    contactId: string | null;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    contact?: {
      company: string | null;
      type: string;
      notes: string | null;
    } | null;
    _count?: { properties: number };
  }): OwnerSummary {
    return {
      id: owner.id,
      contactId: owner.contactId,
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      phone: owner.phone,
      company: owner.contact?.company ?? null,
      type: owner.contact?.type ?? null,
      notes: owner.contact?.notes ?? null,
      propertyCount: owner._count?.properties ?? 0,
    };
  }

  private toPropertySummary(row: {
    id: string;
    propertyCode: string | null;
    slug: string;
    name: string;
    description: string | null;
    type: string | null;
    kind: string | null;
    category: string | null;
    city: string | null;
    state: string | null;
    country: string;
    listingPrice: Prisma.Decimal | null;
    rentalPrice: Prisma.Decimal | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    status: string;
    estateId?: string | null;
    estate?: { name: string } | null;
    createdAt: Date;
    updatedAt: Date;
    _count: { buildings: number };
    buildings: Array<{ _count: { units: number } }>;
    unitCountOverride?: number;
  }): PropertySummary {
    return {
      id: row.id,
      propertyCode: row.propertyCode,
      slug: row.slug,
      name: row.name,
      description: row.description,
      type: row.type as PropertySummary['type'],
      kind: row.kind ?? null,
      category: row.category ?? null,
      city: row.city,
      state: row.state,
      country: row.country,
      listingPrice: row.listingPrice?.toString() ?? null,
      rentalPrice: row.rentalPrice?.toString() ?? null,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms?.toString() ?? null,
      status: row.status,
      estateId: row.estateId ?? null,
      estateName: row.estate?.name ?? null,
      buildingCount: row._count.buildings,
      unitCount:
        row.unitCountOverride ??
        row.buildings.reduce((sum, building) => sum + building._count.units, 0),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toPropertyDetail(property: {
    id: string;
    propertyCode: string | null;
    slug: string;
    name: string;
    description: string | null;
    type: string | null;
    kind: string | null;
    category: string | null;
    city: string | null;
    state: string | null;
    country: string;
    listingPrice: Prisma.Decimal | null;
    rentalPrice: Prisma.Decimal | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    status: string;
    estateId?: string | null;
    estate?: { name: string } | null;
    addressLine1: string | null;
    addressLine2: string | null;
    postalCode: string | null;
    areaSqft: Prisma.Decimal | null;
    yearBuilt: number | null;
    amenities: Prisma.JsonValue;
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
    metadata: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
    buildings: Array<{
      id: string;
      name: string;
      floors: number | null;
      yearBuilt: number | null;
      _count: { units: number };
    }>;
    owners: Array<{
      owner: {
        id: string;
        contactId: string | null;
        firstName: string;
        lastName: string;
        email: string | null;
        phone: string | null;
        contact?: {
          company: string | null;
          type: string;
          notes: string | null;
        } | null;
      };
      ownershipPct: Prisma.Decimal;
    }>;
    images: Array<{
      id: string;
      filePath: string;
      fileName: string;
      sortOrder: number;
      isPrimary: boolean;
    }>;
  }): PropertyDetail {
    return {
      id: property.id,
      propertyCode: property.propertyCode,
      slug: property.slug,
      name: property.name,
      description: property.description,
      type: property.type as PropertyDetail['type'],
      kind: property.kind ?? null,
      category: property.category ?? null,
      city: property.city,
      state: property.state,
      country: property.country,
      listingPrice: property.listingPrice?.toString() ?? null,
      rentalPrice: property.rentalPrice?.toString() ?? null,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms?.toString() ?? null,
      status: property.status,
      estateId: property.estateId ?? null,
      estateName: property.estate?.name ?? null,
      addressLine1: property.addressLine1,
      addressLine2: property.addressLine2,
      postalCode: property.postalCode,
      areaSqft: property.areaSqft?.toString() ?? null,
      yearBuilt: property.yearBuilt,
      amenities: Array.isArray(property.amenities)
        ? (property.amenities as string[])
        : [],
      latitude: property.latitude?.toString() ?? null,
      longitude: property.longitude?.toString() ?? null,
      metadata: (property.metadata as Record<string, unknown>) ?? {},
      createdAt: property.createdAt.toISOString(),
      updatedAt: property.updatedAt.toISOString(),
      images: property.images.map((image) => this.images.toImageSummary(image)),
      buildings: property.buildings.map((building) => ({
        id: building.id,
        name: building.name,
        floors: building.floors,
        yearBuilt: building.yearBuilt,
        unitCount: building._count.units,
      })),
      owners: property.owners.map((link) => ({
        ...this.toOwnerSummary(link.owner),
        ownershipPct: link.ownershipPct.toString(),
      })),
    };
  }

  private async requireProperty(tenantId: string, id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    return property;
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

  private async requireBuilding(tenantId: string, buildingId: string) {
    const building = await this.prisma.building.findFirst({
      where: { id: buildingId, tenantId, deletedAt: null },
    });
    if (!building) {
      throw new NotFoundException('Building not found');
    }
    return building;
  }

  private readonly unitDetailInclude = {
    building: {
      include: {
        property: {
          select: {
            id: true,
            name: true,
            propertyCode: true,
            slug: true,
            deletedAt: true,
          },
        },
      },
    },
    leases: {
      where: { deletedAt: null, status: 'active' as const },
      orderBy: { startDate: 'desc' as const },
      take: 1,
      include: {
        resident: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    },
  };

  private toBuildingInventory(building: {
    id: string;
    name: string;
    floors: number | null;
    yearBuilt: number | null;
    propertyId: string;
    property: {
      id: string;
      name: string;
      propertyCode: string | null;
      slug: string;
    };
    _count: { units: number };
  }): BuildingInventoryItem {
    return {
      id: building.id,
      name: building.name,
      floors: building.floors,
      yearBuilt: building.yearBuilt,
      unitCount: building._count.units,
      propertyId: building.property.id,
      propertyName: building.property.name,
      propertyCode: building.property.propertyCode,
      propertySlug: building.property.slug,
    };
  }

  private toUnitSummary(unit: {
    id: string;
    buildingId: string;
    unitNumber: string;
    floor: number | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    sqft: number | null;
    rentAmount: Prisma.Decimal | null;
    status: string;
  }): UnitSummary {
    return {
      id: unit.id,
      buildingId: unit.buildingId,
      unitNumber: unit.unitNumber,
      floor: unit.floor,
      bedrooms: unit.bedrooms,
      bathrooms: unit.bathrooms?.toString() ?? null,
      sqft: unit.sqft,
      rentAmount: unit.rentAmount?.toString() ?? null,
      status: unit.status as UnitSummary['status'],
    };
  }

  private toUnitDetail(unit: {
    id: string;
    buildingId: string;
    unitNumber: string;
    floor: number | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    sqft: number | null;
    rentAmount: Prisma.Decimal | null;
    status: string;
    building: {
      deletedAt: Date | null;
      name: string;
      property: {
        id: string;
        name: string;
        propertyCode: string | null;
        slug: string;
        deletedAt: Date | null;
      };
    };
    leases: Array<{
      id: string;
      status: string;
      startDate: Date;
      endDate: Date | null;
      rentAmount: Prisma.Decimal;
      resident: { id: string; firstName: string; lastName: string };
    }>;
  }): UnitDetail {
    const lease = unit.leases[0];
    return {
      ...this.toUnitSummary(unit),
      propertyId: unit.building.property.id,
      propertyName: unit.building.property.name,
      propertyCode: unit.building.property.propertyCode,
      propertySlug: unit.building.property.slug,
      buildingName: unit.building.name,
      currentLease: lease
        ? {
            id: lease.id,
            status: lease.status,
            startDate: lease.startDate.toISOString(),
            endDate: lease.endDate?.toISOString() ?? null,
            rentAmount: lease.rentAmount.toString(),
            residentId: lease.resident.id,
            residentName:
              `${lease.resident.firstName} ${lease.resident.lastName}`.trim(),
          }
        : null,
    };
  }
}
