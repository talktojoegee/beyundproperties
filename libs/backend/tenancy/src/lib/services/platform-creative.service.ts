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

  // ── Generation job monitor (cross-tenant) ─────────────────────────────────

  async listGenerationJobs(query: {
    page: number;
    limit: number;
    domain?: string;
    featureName?: string;
    status?: string;
    tenantId?: string;
    providerName?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const where = this.buildGenerationJobWhere(query);

    const [total, rows] = await Promise.all([
      this.prisma.creatorGenerationJob.count({ where }),
      this.prisma.creatorGenerationJob.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          registryEntry: {
            select: {
              displayName: true,
              providerModelId: true,
              creditsPerGen: true,
              avgGenTimeSec: true,
              providerCostUsd: true,
            },
          },
          outputMedia: {
            select: {
              id: true,
              fileName: true,
              mimeType: true,
              filePath: true,
            },
          },
          outputPost: {
            select: {
              id: true,
              title: true,
              variants: {
                take: 1,
                orderBy: { createdAt: 'asc' },
                select: {
                  media: {
                    take: 1,
                    orderBy: { sortOrder: 'asc' },
                    select: {
                      mediaAssetId: true,
                      url: true,
                      mimeType: true,
                      metadata: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const membershipIds = [
      ...new Set(
        rows
          .map((row) => row.membershipId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const memberships =
      membershipIds.length === 0
        ? []
        : await this.prisma.tenantMembership.findMany({
            where: { id: { in: membershipIds } },
            select: {
              id: true,
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          });
    const membershipMap = new Map(
      memberships.map((membership) => [membership.id, membership]),
    );

    const refundMap = await this.loadRefundMap(rows.map((row) => row.id));

    return paginate(
      rows.map((row) =>
        this.toGenerationJobDto(
          row,
          membershipMap.get(row.membershipId ?? ''),
          refundMap.get(row.id) ?? null,
        ),
      ),
      total,
      query.page,
      query.limit,
    );
  }

  async getGenerationJob(id: string) {
    const row = await this.prisma.creatorGenerationJob.findUnique({
      where: { id },
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        registryEntry: {
          select: {
            displayName: true,
            providerModelId: true,
            creditsPerGen: true,
            avgGenTimeSec: true,
            providerCostUsd: true,
          },
        },
        outputMedia: {
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            filePath: true,
          },
        },
        outputPost: {
          select: {
            id: true,
            title: true,
            variants: {
              take: 1,
              orderBy: { createdAt: 'asc' },
              select: {
                media: {
                  take: 1,
                  orderBy: { sortOrder: 'asc' },
                  select: {
                    mediaAssetId: true,
                    url: true,
                    mimeType: true,
                    metadata: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException('Generation job not found');
    }

    const membership = row.membershipId
      ? await this.prisma.tenantMembership.findUnique({
          where: { id: row.membershipId },
          select: {
            id: true,
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        })
      : null;

    const refundMap = await this.loadRefundMap([row.id]);
    return this.toGenerationJobDto(
      row,
      membership,
      refundMap.get(row.id) ?? null,
    );
  }

  async refundGenerationJob(id: string) {
    const row = await this.prisma.creatorGenerationJob.findUnique({
      where: { id },
    });
    if (!row) {
      throw new NotFoundException('Generation job not found');
    }

    if (row.status !== 'failed' && row.status !== 'cancelled') {
      throw new BadRequestException(
        'Only failed or cancelled generations can be refunded.',
      );
    }

    if (!row.membershipId) {
      throw new BadRequestException(
        'This generation has no membership to refund.',
      );
    }

    let amount = row.creditsCharged ? Number(row.creditsCharged) : 0;
    if (amount <= 0) {
      const deduction = await this.prisma.aiCreditTransaction.findFirst({
        where: {
          type: 'deduction',
          membershipId: row.membershipId,
          metadata: { path: ['jobId'], equals: row.id },
        },
        orderBy: { createdAt: 'desc' },
      });
      amount = deduction ? Math.abs(Number(deduction.amount)) : 0;
    }
    if (amount <= 0) {
      throw new BadRequestException(
        'No credits were charged for this generation.',
      );
    }

    const existing = await this.findRefundTransaction(row.id);
    if (existing) {
      throw new ConflictException('This generation was already refunded.');
    }

    await this.prisma.$transaction(async (tx) => {
      const bal = await tx.aiCreditBalance.upsert({
        where: { membershipId: row.membershipId! },
        create: {
          membershipId: row.membershipId!,
          tenantId: row.tenantId,
          balance: 0,
        },
        update: {},
      });

      const newBalance = Number(bal.balance) + amount;
      const newTotalUsed = Math.max(0, Number(bal.totalUsed) - amount);

      await tx.aiCreditBalance.update({
        where: { membershipId: row.membershipId! },
        data: {
          balance: new Prisma.Decimal(newBalance),
          totalUsed: new Prisma.Decimal(newTotalUsed),
        },
      });

      await tx.aiCreditTransaction.create({
        data: {
          tenantId: row.tenantId,
          membershipId: row.membershipId,
          type: 'refund',
          amount: new Prisma.Decimal(amount),
          balanceAfter: new Prisma.Decimal(newBalance),
          description: `Platform refund — studio generation (${row.featureName})`,
          metadata: {
            jobId: row.id,
            featureName: row.featureName,
            auto: false,
            source: 'platform_admin',
          } as Prisma.InputJsonValue,
        },
      });
    });

    return this.getGenerationJob(id);
  }

  async getGenerationJobStats(query: {
    domain?: string;
    tenantId?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const baseWhere = this.buildGenerationJobWhere(query);
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const activeStatuses = ['pending', 'submitted', 'processing'] as const;

    const [
      queueDepth,
      completedToday,
      failedToday,
      jobs24h,
      failed24h,
      activeTenants24h,
      spendRows,
      durationRows,
      byDomain,
    ] = await Promise.all([
      this.prisma.creatorGenerationJob.count({
        where: { ...baseWhere, status: { in: [...activeStatuses] } },
      }),
      this.prisma.creatorGenerationJob.count({
        where: {
          ...baseWhere,
          status: 'completed',
          completedAt: { gte: startOfToday },
        },
      }),
      this.prisma.creatorGenerationJob.count({
        where: {
          ...baseWhere,
          status: 'failed',
          createdAt: { gte: startOfToday },
        },
      }),
      this.prisma.creatorGenerationJob.count({
        where: { ...baseWhere, createdAt: { gte: dayAgo } },
      }),
      this.prisma.creatorGenerationJob.count({
        where: {
          ...baseWhere,
          status: 'failed',
          createdAt: { gte: dayAgo },
        },
      }),
      this.prisma.creatorGenerationJob.findMany({
        where: { ...baseWhere, createdAt: { gte: dayAgo } },
        distinct: ['tenantId'],
        select: { tenantId: true },
      }),
      this.prisma.creatorGenerationJob.findMany({
        where: {
          ...baseWhere,
          status: 'completed',
          createdAt: {
            gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
          },
        },
        select: {
          creditsCharged: true,
          registryEntry: { select: { providerCostUsd: true } },
        },
        take: 5000,
      }),
      this.prisma.creatorGenerationJob.findMany({
        where: {
          ...baseWhere,
          status: 'completed',
          completedAt: { not: null },
          createdAt: { gte: dayAgo },
        },
        select: { createdAt: true, completedAt: true },
        take: 1000,
      }),
      this.prisma.creatorGenerationJob.groupBy({
        by: ['domain'],
        where: { ...baseWhere, createdAt: { gte: dayAgo } },
        _count: { _all: true },
      }),
    ]);

    const spendUsd = spendRows.reduce((sum, row) => {
      if (row.creditsCharged != null) {
        return sum + Number(row.creditsCharged);
      }
      return sum + Number(row.registryEntry?.providerCostUsd ?? 0);
    }, 0);

    const durations = durationRows
      .map((row) =>
        row.completedAt
          ? (row.completedAt.getTime() - row.createdAt.getTime()) / 1000
          : null,
      )
      .filter((value): value is number => value != null && value >= 0);
    const avgDurationSec =
      durations.length > 0
        ? Math.round(
            durations.reduce((sum, value) => sum + value, 0) / durations.length,
          )
        : null;

    return {
      queueDepth,
      completedToday,
      failedToday,
      jobs24h,
      failed24h,
      activeTenants24h: activeTenants24h.length,
      avgDurationSec,
      spend30dUsd: Number(spendUsd.toFixed(4)),
      byDomain: byDomain.map((row) => ({
        domain: row.domain,
        count: row._count._all,
      })),
    };
  }

  private buildGenerationJobWhere(query: {
    domain?: string;
    featureName?: string;
    status?: string;
    tenantId?: string;
    providerName?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Prisma.CreatorGenerationJobWhereInput {
    const createdAt: Prisma.DateTimeFilter = {};
    if (query.dateFrom) {
      createdAt.gte = new Date(`${query.dateFrom}T00:00:00.000Z`);
    }
    if (query.dateTo) {
      createdAt.lte = new Date(`${query.dateTo}T23:59:59.999Z`);
    }

    const search = query.search?.trim();
    return {
      ...(query.domain ? { domain: query.domain as never } : {}),
      ...(query.featureName ? { featureName: query.featureName } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      ...(query.providerName
        ? {
            providerName: {
              contains: query.providerName,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(Object.keys(createdAt).length > 0 ? { createdAt } : {}),
      ...(search
        ? {
            OR: [
              ...(UUID_RE.test(search) ? [{ id: search }] : []),
              {
                externalTaskId: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              { modelKey: { contains: search, mode: 'insensitive' as const } },
              {
                featureName: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                tenant: {
                  OR: [
                    {
                      name: {
                        contains: search,
                        mode: 'insensitive' as const,
                      },
                    },
                    {
                      slug: {
                        contains: search,
                        mode: 'insensitive' as const,
                      },
                    },
                  ],
                },
              },
              {
                registryEntry: {
                  displayName: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              },
            ],
          }
        : {}),
    };
  }

  private async loadRefundMap(jobIds: string[]) {
    const map = new Map<
      string,
      { id: string; amount: number; createdAt: Date; auto: boolean }
    >();
    if (jobIds.length === 0) {
      return map;
    }

    const refunds = await this.prisma.aiCreditTransaction.findMany({
      where: {
        type: 'refund',
        OR: jobIds.map((jobId) => ({
          metadata: { path: ['jobId'], equals: jobId },
        })),
      },
      orderBy: { createdAt: 'desc' },
    });

    for (const refund of refunds) {
      const meta =
        refund.metadata &&
        typeof refund.metadata === 'object' &&
        !Array.isArray(refund.metadata)
          ? (refund.metadata as Record<string, unknown>)
          : {};
      const jobId = typeof meta['jobId'] === 'string' ? meta['jobId'] : null;
      if (!jobId || map.has(jobId)) {
        continue;
      }
      map.set(jobId, {
        id: refund.id,
        amount: Number(refund.amount),
        createdAt: refund.createdAt,
        auto: meta['auto'] === true,
      });
    }

    return map;
  }

  private async findRefundTransaction(jobId: string) {
    const map = await this.loadRefundMap([jobId]);
    return map.get(jobId) ?? null;
  }

  private toGenerationJobDto(
    row: {
      id: string;
      tenantId: string;
      membershipId: string | null;
      registryEntryId: string;
      modelKey: string;
      domain: string;
      featureName: string;
      status: string;
      providerName: string;
      externalTaskId: string | null;
      input: unknown;
      outputMediaAssetId: string | null;
      outputPostId: string | null;
      creditsCharged: Prisma.Decimal | null;
      errorMessage: string | null;
      webhookReceivedAt: Date | null;
      completedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
      tenant?: { id: string; name: string; slug: string } | null;
      registryEntry?: {
        displayName: string;
        providerModelId: string;
        creditsPerGen: Prisma.Decimal;
        avgGenTimeSec: number;
        providerCostUsd: Prisma.Decimal;
      } | null;
      outputMedia?: {
        id: string;
        fileName: string;
        mimeType: string | null;
        filePath: string;
      } | null;
      outputPost?: {
        id: string;
        title: string | null;
        variants: Array<{
          media: Array<{
            mediaAssetId: string | null;
            url: string | null;
            mimeType: string | null;
            metadata: unknown;
          }>;
        }>;
      } | null;
    },
    membership?: {
      id: string;
      user: {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
      };
    } | null,
    refund?: {
      id: string;
      amount: number;
      createdAt: Date;
      auto: boolean;
    } | null,
  ) {
    const durationSec =
      row.completedAt != null
        ? Math.max(
            0,
            Math.round(
              (row.completedAt.getTime() - row.createdAt.getTime()) / 1000,
            ),
          )
        : null;

    const input =
      row.input && typeof row.input === 'object' && !Array.isArray(row.input)
        ? (row.input as Record<string, unknown>)
        : {};
    const prompt =
      typeof input['prompt'] === 'string' ? (input['prompt'] as string) : null;

    const creditsCharged = row.creditsCharged
      ? Number(row.creditsCharged)
      : null;
    const isTerminalFailure =
      row.status === 'failed' || row.status === 'cancelled';
    const refunded = Boolean(refund);
    const canRefund =
      isTerminalFailure &&
      !refunded &&
      Boolean(row.membershipId) &&
      creditsCharged != null &&
      creditsCharged > 0;

    return {
      id: row.id,
      tenantId: row.tenantId,
      tenantName: row.tenant?.name ?? null,
      tenantSlug: row.tenant?.slug ?? null,
      membershipId: row.membershipId,
      user: membership?.user
        ? {
            id: membership.user.id,
            email: membership.user.email,
            name:
              [membership.user.firstName, membership.user.lastName]
                .filter(Boolean)
                .join(' ')
                .trim() || membership.user.email,
          }
        : null,
      registryEntryId: row.registryEntryId,
      modelKey: row.modelKey,
      displayName: row.registryEntry?.displayName ?? row.modelKey,
      providerModelId: row.registryEntry?.providerModelId ?? null,
      domain: row.domain,
      featureName: row.featureName,
      status: row.status,
      providerName: row.providerName,
      externalTaskId: row.externalTaskId,
      prompt,
      input,
      creditsEstimate: row.registryEntry
        ? Number(row.registryEntry.creditsPerGen)
        : null,
      creditsCharged,
      providerCostUsd: row.registryEntry
        ? Number(row.registryEntry.providerCostUsd)
        : null,
      estimatedSeconds: row.registryEntry?.avgGenTimeSec ?? null,
      durationSec,
      errorMessage: row.errorMessage,
      outputPostId: row.outputPostId,
      output: this.resolveGenerationOutput(row),
      refunded,
      refundedAt: refund?.createdAt.toISOString() ?? null,
      refundAmount: refund?.amount ?? null,
      refundAuto: refund?.auto ?? null,
      canRefund,
      webhookReceivedAt: row.webhookReceivedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      completedAt: row.completedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private resolveGenerationOutput(row: {
    outputMedia?: {
      id: string;
      fileName: string;
      mimeType: string | null;
      filePath: string;
    } | null;
    outputPost?: {
      id: string;
      title: string | null;
      variants: Array<{
        media: Array<{
          mediaAssetId: string | null;
          url: string | null;
          mimeType: string | null;
          metadata: unknown;
        }>;
      }>;
    } | null;
  }) {
    if (row.outputMedia) {
      return {
        mediaAssetId: row.outputMedia.id,
        fileName: row.outputMedia.fileName,
        mimeType: row.outputMedia.mimeType,
        url: this.resolvePublicMediaUrl(row.outputMedia.filePath),
      };
    }

    const postMedia = row.outputPost?.variants?.[0]?.media?.[0];
    if (!postMedia) {
      return null;
    }

    const meta =
      postMedia.metadata &&
      typeof postMedia.metadata === 'object' &&
      !Array.isArray(postMedia.metadata)
        ? (postMedia.metadata as Record<string, unknown>)
        : {};
    const s3FilePath =
      typeof meta['s3FilePath'] === 'string' ? meta['s3FilePath'] : null;
    const fileName =
      typeof meta['fileName'] === 'string'
        ? meta['fileName']
        : row.outputPost?.title?.trim() || 'Generated asset';
    const url =
      (postMedia.url && /^https?:\/\//i.test(postMedia.url)
        ? postMedia.url
        : null) ?? this.resolvePublicMediaUrl(s3FilePath ?? postMedia.url);

    return {
      mediaAssetId: postMedia.mediaAssetId ?? row.outputPost?.id ?? '',
      fileName,
      mimeType: postMedia.mimeType,
      url,
    };
  }

  private resolvePublicMediaUrl(filePath?: string | null): string | null {
    if (!filePath) {
      return null;
    }
    if (/^https?:\/\//i.test(filePath)) {
      return filePath;
    }
    const base = process.env['AWS_S3_PUBLIC_BASE_URL']?.replace(/\/$/, '');
    if (!base) {
      return null;
    }
    const key = filePath.startsWith('s3:')
      ? filePath.slice(3).replace(/^\//, '')
      : filePath.replace(/^\//, '');
    return `${base}/${key}`;
  }
}
