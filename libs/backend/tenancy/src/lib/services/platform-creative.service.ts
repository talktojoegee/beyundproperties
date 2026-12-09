import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@saas/database';

export interface PaginatedResult<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

function searchOr(fields: string[], search: string) {
  return fields.map((field) => ({
    [field]: { contains: search, mode: 'insensitive' as const },
  }));
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class PlatformCreativeService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Features ──────────────────────────────────────────────────────────────

  async listFeatures(query: {
    page: number;
    limit: number;
    search?: string;
    domain?: string;
    status?: string;
  }) {
    const where: Prisma.ModelFeatureWhereInput = {
      ...(query.domain ? { domain: query.domain as never } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search ? { OR: searchOr(['featureName'], query.search) } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelFeature.count({ where }),
      this.prisma.modelFeature.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ domain: 'asc' }, { featureName: 'asc' }],
      }),
    ]);

    return paginate(
      rows.map((r) => ({
        id: r.id,
        domain: r.domain,
        featureName: r.featureName,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllFeatures() {
    const rows = await this.prisma.modelFeature.findMany({
      orderBy: [{ domain: 'asc' }, { featureName: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      domain: r.domain,
      featureName: r.featureName,
      status: r.status,
    }));
  }

  async createFeature(input: {
    domain: string;
    featureName: string;
    status: string;
  }) {
    try {
      const row = await this.prisma.modelFeature.create({
        data: {
          domain: input.domain as never,
          featureName: input.featureName,
          status: input.status as never,
        },
      });
      return this.toFeatureDto(row);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          `Feature "${input.featureName}" already exists in ${input.domain}`,
        );
      }
      throw e;
    }
  }

  async updateFeature(
    id: string,
    input: Partial<{ domain: string; featureName: string; status: string }>,
  ) {
    await this.assertFeatureExists(id);
    try {
      const row = await this.prisma.modelFeature.update({
        where: { id },
        data: {
          ...(input.domain !== undefined
            ? { domain: input.domain as never }
            : {}),
          ...(input.featureName !== undefined
            ? { featureName: input.featureName }
            : {}),
          ...(input.status !== undefined
            ? { status: input.status as never }
            : {}),
        },
      });
      return this.toFeatureDto(row);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Feature already exists for this domain');
      }
      throw e;
    }
  }

  async removeFeature(id: string) {
    await this.assertFeatureExists(id);
    await this.prisma.modelFeature.delete({ where: { id } });
    return { deleted: true };
  }

  // ── Families ──────────────────────────────────────────────────────────────

  async listFamilies(query: {
    page: number;
    limit: number;
    search?: string;
    domain?: string;
    status?: string;
  }) {
    const where: Prisma.ModelFamilyWhereInput = {
      ...(query.domain ? { domain: query.domain as never } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search ? { OR: searchOr(['name'], query.search) } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelFamily.count({ where }),
      this.prisma.modelFamily.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ domain: 'asc' }, { name: 'asc' }],
      }),
    ]);

    return paginate(
      rows.map((r) => this.toFamilyDto(r)),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllFamilies() {
    const rows = await this.prisma.modelFamily.findMany({
      orderBy: [{ domain: 'asc' }, { name: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      domain: r.domain,
      status: r.status,
    }));
  }

  async createFamily(input: { name: string; domain: string; status: string }) {
    try {
      const row = await this.prisma.modelFamily.create({
        data: {
          name: input.name,
          domain: input.domain as never,
          status: input.status as never,
        },
      });
      return this.toFamilyDto(row);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          `Family "${input.name}" already exists in ${input.domain}`,
        );
      }
      throw e;
    }
  }

  async updateFamily(
    id: string,
    input: Partial<{ name: string; domain: string; status: string }>,
  ) {
    await this.assertFamilyExists(id);
    try {
      const row = await this.prisma.modelFamily.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.domain !== undefined
            ? { domain: input.domain as never }
            : {}),
          ...(input.status !== undefined
            ? { status: input.status as never }
            : {}),
        },
      });
      return this.toFamilyDto(row);
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Family already exists for this domain');
      }
      throw e;
    }
  }

  async removeFamily(id: string) {
    await this.assertFamilyExists(id);
    await this.prisma.modelFamily.delete({ where: { id } });
    return { deleted: true };
  }

  // ── Resolutions ──────────────────────────────────────────────────────────

  async listResolutions(query: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
  }) {
    const where: Prisma.ModelResolutionWhereInput = {
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? { OR: [...searchOr(['name', 'resolution'], query.search)] }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelResolution.count({ where }),
      this.prisma.modelResolution.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
      }),
    ]);

    return paginate(
      rows.map((r) => this.toResolutionDto(r)),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllResolutions() {
    const rows = await this.prisma.modelResolution.findMany({
      orderBy: [{ name: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      resolution: r.resolution,
      status: r.status,
    }));
  }

  async createResolution(input: {
    name: string;
    resolution: string;
    status: string;
  }) {
    const row = await this.prisma.modelResolution.create({
      data: {
        name: input.name,
        resolution: input.resolution,
        status: input.status as never,
      },
    });
    return this.toResolutionDto(row);
  }

  async updateResolution(
    id: string,
    input: Partial<{ name: string; resolution: string; status: string }>,
  ) {
    await this.assertResolutionExists(id);
    const row = await this.prisma.modelResolution.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.resolution !== undefined
          ? { resolution: input.resolution }
          : {}),
        ...(input.status !== undefined
          ? { status: input.status as never }
          : {}),
      },
    });
    return this.toResolutionDto(row);
  }

  async removeResolution(id: string) {
    await this.assertResolutionExists(id);
    await this.prisma.modelResolution.delete({ where: { id } });
    return { deleted: true };
  }

  // ── Aspect ratios ────────────────────────────────────────────────────────

  async listAspectRatios(query: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
  }) {
    const where: Prisma.ModelAspectRatioWhereInput = {
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? { OR: [...searchOr(['name', 'ratio', 'usage'], query.search)] }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelAspectRatio.count({ where }),
      this.prisma.modelAspectRatio.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ name: 'asc' }],
      }),
    ]);

    return paginate(
      rows.map((r) => this.toAspectRatioDto(r)),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllAspectRatios() {
    const rows = await this.prisma.modelAspectRatio.findMany({
      orderBy: [{ name: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      ratio: r.ratio,
      usage: r.usage ?? '',
      status: r.status,
    }));
  }

  async createAspectRatio(input: {
    name: string;
    ratio: string;
    usage?: string;
    status: string;
  }) {
    const row = await this.prisma.modelAspectRatio.create({
      data: {
        name: input.name,
        ratio: input.ratio,
        usage: input.usage ?? null,
        status: input.status as never,
      },
    });
    return this.toAspectRatioDto(row);
  }

  async updateAspectRatio(
    id: string,
    input: Partial<{
      name: string;
      ratio: string;
      usage?: string;
      status: string;
    }>,
  ) {
    await this.assertAspectRatioExists(id);
    const row = await this.prisma.modelAspectRatio.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.ratio !== undefined ? { ratio: input.ratio } : {}),
        ...(input.usage !== undefined ? { usage: input.usage || null } : {}),
        ...(input.status !== undefined
          ? { status: input.status as never }
          : {}),
      },
    });
    return this.toAspectRatioDto(row);
  }

  async removeAspectRatio(id: string) {
    await this.assertAspectRatioExists(id);
    await this.prisma.modelAspectRatio.delete({ where: { id } });
    return { deleted: true };
  }

  // ── Providers ────────────────────────────────────────────────────────────

  async listProviders(query: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
  }) {
    const where: Prisma.ModelProviderWhereInput = {
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? { OR: [...searchOr(['providerName', 'baseUrl'], query.search)] }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelProvider.count({ where }),
      this.prisma.modelProvider.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ providerName: 'asc' }],
      }),
    ]);

    return paginate(
      rows.map((r) => this.toProviderDto(r)),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllProviders() {
    const rows = await this.prisma.modelProvider.findMany({
      orderBy: [{ providerName: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      providerName: r.providerName,
      baseUrl: r.baseUrl,
      status: r.status,
    }));
  }

  async createProvider(input: {
    providerName: string;
    baseUrl: string;
    apiKey: string;
    status: string;
  }) {
    const row = await this.prisma.modelProvider.create({
      data: {
        providerName: input.providerName,
        baseUrl: input.baseUrl,
        apiKey: input.apiKey,
        status: input.status as never,
      },
    });
    return this.toProviderDto(row);
  }

  async updateProvider(
    id: string,
    input: Partial<{
      providerName: string;
      baseUrl: string;
      apiKey: string;
      status: string;
    }>,
  ) {
    await this.assertProviderExists(id);
    const row = await this.prisma.modelProvider.update({
      where: { id },
      data: {
        ...(input.providerName !== undefined
          ? { providerName: input.providerName }
          : {}),
        ...(input.baseUrl !== undefined ? { baseUrl: input.baseUrl } : {}),
        ...(input.apiKey !== undefined ? { apiKey: input.apiKey } : {}),
        ...(input.status !== undefined
          ? { status: input.status as never }
          : {}),
      },
    });
    return this.toProviderDto(row);
  }

  async removeProvider(id: string) {
    await this.assertProviderExists(id);
    const linked = await this.prisma.modelRegistryEntry.count({
      where: { providerId: id },
    });
    if (linked > 0) {
      throw new BadRequestException(
        'Cannot delete provider linked to registry entries',
      );
    }
    await this.prisma.modelProvider.delete({ where: { id } });
    return { deleted: true };
  }

  // ── Registry entries ─────────────────────────────────────────────────────

  async listRegistryEntries(query: {
    page: number;
    limit: number;
    search?: string;
    domain?: string;
    featureName?: string;
    familyId?: string;
    status?: string;
  }) {
    const where: Prisma.ModelRegistryEntryWhereInput = {
      ...(query.domain ? { domain: query.domain as never } : {}),
      ...(query.featureName ? { featureName: query.featureName } : {}),
      ...(query.familyId ? { familyId: query.familyId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.search
        ? {
            OR: [
              ...searchOr(
                ['displayName', 'modelKey', 'providerModelId', 'reference'],
                query.search,
              ),
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.modelRegistryEntry.count({ where }),
      this.prisma.modelRegistryEntry.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
        include: { provider: true, family: true },
      }),
    ]);

    return paginate(
      rows.map((r) => this.toRegistryEntryDto(r)),
      total,
      query.page,
      query.limit,
    );
  }

  async listAllRegistryEntries() {
    const rows = await this.prisma.modelRegistryEntry.findMany({
      orderBy: [{ displayName: 'asc' }],
      include: { provider: true, family: true },
    });
    return rows.map((r) => this.toRegistryEntryDto(r));
  }

  async createRegistryEntry(input: {
    displayName: string;
    providerModelId: string;
    domain: string;
    featureName: string;
    providerId?: string | null;
    familyId?: string | null;
    fallbackModelId?: string | null;
    resolutionIds?: string[];
    maxResolution?: string | null;
    maxDurationSec?: number;
    creditsPerGen?: number;
    providerCostUsd?: number;
    avgGenTimeSec?: number;
    reference?: string | null;
    status?: string;
  }) {
    const row = await this.prisma.modelRegistryEntry.create({
      data: {
        displayName: input.displayName,
        providerModelId: input.providerModelId,
        domain: input.domain as never,
        featureName: input.featureName,
        providerId: input.providerId ?? null,
        familyId: input.familyId ?? null,
        fallbackModelId: input.fallbackModelId ?? null,
        resolutionIds: input.resolutionIds ?? [],
        maxResolution: input.maxResolution ?? null,
        maxDurationSec: input.maxDurationSec ?? 0,
        creditsPerGen: input.creditsPerGen ?? 0,
        providerCostUsd: input.providerCostUsd ?? 0,
        avgGenTimeSec: input.avgGenTimeSec ?? 60,
        reference: input.reference ?? null,
        status: (input.status ?? 'Active') as never,
      },
      include: { provider: true, family: true },
    });
    return this.toRegistryEntryDto(row);
  }

  async updateRegistryEntry(
    id: string,
    input: Partial<{
      displayName: string;
      providerModelId: string;
      domain: string;
      featureName: string;
      providerId?: string | null;
      familyId?: string | null;
      fallbackModelId?: string | null;
      resolutionIds?: string[];
      maxResolution?: string | null;
      maxDurationSec?: number;
      creditsPerGen?: number;
      providerCostUsd?: number;
      avgGenTimeSec?: number;
      reference?: string | null;
      status?: string;
    }>,
  ) {
    await this.assertRegistryEntryExists(id);
    const row = await this.prisma.modelRegistryEntry.update({
      where: { id },
      data: {
        ...(input.displayName !== undefined
          ? { displayName: input.displayName }
          : {}),
        ...(input.providerModelId !== undefined
          ? { providerModelId: input.providerModelId }
          : {}),
        ...(input.domain !== undefined
          ? { domain: input.domain as never }
          : {}),
        ...(input.featureName !== undefined
          ? { featureName: input.featureName }
          : {}),
        ...(input.providerId !== undefined
          ? { providerId: input.providerId }
          : {}),
        ...(input.familyId !== undefined ? { familyId: input.familyId } : {}),
        ...(input.fallbackModelId !== undefined
          ? { fallbackModelId: input.fallbackModelId }
          : {}),
        ...(input.resolutionIds !== undefined
          ? { resolutionIds: input.resolutionIds }
          : {}),
        ...(input.maxResolution !== undefined
          ? { maxResolution: input.maxResolution }
          : {}),
        ...(input.maxDurationSec !== undefined
          ? { maxDurationSec: input.maxDurationSec }
          : {}),
        ...(input.creditsPerGen !== undefined
          ? { creditsPerGen: input.creditsPerGen }
          : {}),
        ...(input.providerCostUsd !== undefined
          ? { providerCostUsd: input.providerCostUsd }
          : {}),
        ...(input.avgGenTimeSec !== undefined
          ? { avgGenTimeSec: input.avgGenTimeSec }
          : {}),
        ...(input.reference !== undefined
          ? { reference: input.reference }
          : {}),
        ...(input.status !== undefined
          ? { status: input.status as never }
          : {}),
      },
      include: { provider: true, family: true },
    });
    return this.toRegistryEntryDto(row);
  }

  async removeRegistryEntry(id: string) {
    await this.assertRegistryEntryExists(id);
    await this.prisma.modelRegistryEntry.delete({ where: { id } });
    return { deleted: true };
  }

  // ── DTO helpers ──────────────────────────────────────────────────────────

  private toFeatureDto(row: {
    id: string;
    domain: string;
    featureName: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      domain: row.domain,
      featureName: row.featureName,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toFamilyDto(row: {
    id: string;
    name: string;
    domain: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      domain: row.domain,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toResolutionDto(row: {
    id: string;
    name: string;
    resolution: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      resolution: row.resolution,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toAspectRatioDto(row: {
    id: string;
    name: string;
    ratio: string;
    usage: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      ratio: row.ratio,
      usage: row.usage ?? '',
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toProviderDto(row: {
    id: string;
    providerName: string;
    baseUrl: string;
    apiKey: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      providerName: row.providerName,
      baseUrl: row.baseUrl,
      apiKey: row.apiKey,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toRegistryEntryDto(row: {
    id: string;
    modelKey: string;
    displayName: string;
    providerModelId: string;
    domain: string;
    featureName: string;
    providerId: string | null;
    familyId: string | null;
    fallbackModelId: string | null;
    resolutionIds: unknown;
    maxResolution: string | null;
    maxDurationSec: number;
    creditsPerGen: Prisma.Decimal;
    providerCostUsd: Prisma.Decimal;
    avgGenTimeSec: number;
    reference: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    provider?: { providerName: string } | null;
    family?: { name: string } | null;
  }) {
    return {
      id: row.id,
      modelKey: row.modelKey,
      displayName: row.displayName,
      providerModelId: row.providerModelId,
      domain: row.domain,
      featureName: row.featureName,
      providerId: row.providerId,
      providerName: row.provider?.providerName ?? '',
      familyId: row.familyId,
      familyName: row.family?.name ?? '',
      fallbackModelId: row.fallbackModelId,
      resolutionIds: Array.isArray(row.resolutionIds)
        ? (row.resolutionIds as string[])
        : [],
      maxResolution: row.maxResolution ?? '',
      maxDurationSec: row.maxDurationSec,
      creditsPerGen: Number(row.creditsPerGen),
      providerCostUsd: Number(row.providerCostUsd),
      avgGenTimeSec: row.avgGenTimeSec,
      reference: row.reference ?? '',
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async assertFeatureExists(id: string) {
    const row = await this.prisma.modelFeature.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Feature not found');
  }

  private async assertFamilyExists(id: string) {
    const row = await this.prisma.modelFamily.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Family not found');
  }

  private async assertResolutionExists(id: string) {
    const row = await this.prisma.modelResolution.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Resolution not found');
  }

  private async assertAspectRatioExists(id: string) {
    const row = await this.prisma.modelAspectRatio.findUnique({
      where: { id },
    });
    if (!row) throw new NotFoundException('Aspect ratio not found');
  }

  private async assertProviderExists(id: string) {
    const row = await this.prisma.modelProvider.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Provider not found');
  }

  private async assertRegistryEntryExists(id: string) {
    const row = await this.prisma.modelRegistryEntry.findUnique({
      where: { id },
    });
    if (!row) throw new NotFoundException('Registry entry not found');
  }
}
