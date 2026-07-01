import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';
import {
  BuildingSummary,
  OwnerSummary,
  PaginatedResult,
  PropertyDetail,
  PropertyOwnerSummary,
  PropertySummary,
  UnitSummary,
} from '@saas/domain-property';
import {
  CreateBuildingInput,
  CreateOwnerInput,
  CreatePropertyInput,
  CreateUnitInput,
  LinkPropertyOwnerInput,
  UpdatePropertyInput,
} from '@saas/validation';
import {
  PropertyImageService,
  UploadedImageFile,
} from './property-image.service';
import { PropertyStatusOptionService } from './property-status-option.service';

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
      city?: string;
    },
  ): Promise<PaginatedResult<PropertySummary>> {
    const where: Prisma.PropertyWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.type ? { type: query.type as never } : {}),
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
          _count: { select: { buildings: true } },
          buildings: {
            where: { deletedAt: null },
            include: { _count: { select: { units: true } } },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => this.toPropertySummary(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getNextPropertyCode(
    tenantId: string,
  ): Promise<{ propertyCode: string }> {
    const propertyCode = await this.generatePropertyCode(tenantId);
    return { propertyCode };
  }

  async getById(tenantId: string, id: string): Promise<PropertyDetail> {
    const property = await this.prisma.property.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        buildings: {
          where: { deletedAt: null },
          include: { _count: { select: { units: true } } },
          orderBy: { name: 'asc' },
        },
        owners: {
          include: { owner: true },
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

    const property = await this.prisma.property.create({
      data: {
        tenantId,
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

  async update(tenantId: string, id: string, input: UpdatePropertyInput) {
    const existing = await this.requireProperty(tenantId, id);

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
      include: { _count: { select: { units: true } } },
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
  ): Promise<UnitSummary[]> {
    await this.requireBuilding(tenantId, buildingId);

    const units = await this.prisma.unit.findMany({
      where: { buildingId, tenantId, deletedAt: null },
      orderBy: { unitNumber: 'asc' },
    });

    return units.map((unit) => this.toUnitSummary(unit));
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

  async updateUnit(
    tenantId: string,
    unitId: string,
    input: Partial<CreateUnitInput>,
  ) {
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
    query: { page: number; limit: number; search?: string },
  ): Promise<PaginatedResult<OwnerSummary>> {
    const where: Prisma.OwnerWhereInput = {
      tenantId,
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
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
      }),
    ]);

    return {
      data: rows.map((owner) => ({
        id: owner.id,
        firstName: owner.firstName,
        lastName: owner.lastName,
        email: owner.email,
        phone: owner.phone,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async createOwner(tenantId: string, input: CreateOwnerInput) {
    const owner = await this.prisma.owner.create({
      data: {
        tenantId,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        address: input.address as Prisma.InputJsonValue | undefined,
      },
    });

    return {
      id: owner.id,
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      phone: owner.phone,
    };
  }

  async linkOwner(
    tenantId: string,
    propertyId: string,
    input: LinkPropertyOwnerInput,
  ): Promise<PropertyOwnerSummary> {
    await this.requireProperty(tenantId, propertyId);

    const owner = await this.prisma.owner.findFirst({
      where: { id: input.ownerId, tenantId, deletedAt: null },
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
      id: owner.id,
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      phone: owner.phone,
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

  private toPropertySummary(row: {
    id: string;
    propertyCode: string | null;
    slug: string;
    name: string;
    description: string | null;
    type: string | null;
    city: string | null;
    state: string | null;
    country: string;
    listingPrice: Prisma.Decimal | null;
    rentalPrice: Prisma.Decimal | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    _count: { buildings: number };
    buildings: Array<{ _count: { units: number } }>;
  }): PropertySummary {
    return {
      id: row.id,
      propertyCode: row.propertyCode,
      slug: row.slug,
      name: row.name,
      description: row.description,
      type: row.type as PropertySummary['type'],
      city: row.city,
      state: row.state,
      country: row.country,
      listingPrice: row.listingPrice?.toString() ?? null,
      rentalPrice: row.rentalPrice?.toString() ?? null,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms?.toString() ?? null,
      status: row.status,
      buildingCount: row._count.buildings,
      unitCount: row.buildings.reduce(
        (sum, building) => sum + building._count.units,
        0,
      ),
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
    city: string | null;
    state: string | null;
    country: string;
    listingPrice: Prisma.Decimal | null;
    rentalPrice: Prisma.Decimal | null;
    bedrooms: number | null;
    bathrooms: Prisma.Decimal | null;
    status: string;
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
        firstName: string;
        lastName: string;
        email: string | null;
        phone: string | null;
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
      city: property.city,
      state: property.state,
      country: property.country,
      listingPrice: property.listingPrice?.toString() ?? null,
      rentalPrice: property.rentalPrice?.toString() ?? null,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms?.toString() ?? null,
      status: property.status,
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
        id: link.owner.id,
        firstName: link.owner.firstName,
        lastName: link.owner.lastName,
        email: link.owner.email,
        phone: link.owner.phone,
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

  private async requireBuilding(tenantId: string, buildingId: string) {
    const building = await this.prisma.building.findFirst({
      where: { id: buildingId, tenantId, deletedAt: null },
    });
    if (!building) {
      throw new NotFoundException('Building not found');
    }
    return building;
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
}
