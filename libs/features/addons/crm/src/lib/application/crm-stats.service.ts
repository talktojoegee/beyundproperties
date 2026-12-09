import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { TtlCache } from '@saas/utils';
import { CrmLeadService } from './crm-lead.service';
import { CrmPipelineStageService } from './crm-pipeline-stage.service';

const STATS_TTL_MS = 60_000;

@Injectable()
export class CrmStatsService {
  private readonly statsCache = new TtlCache<unknown>(STATS_TTL_MS);

  constructor(
    private readonly prisma: PrismaService,
    private readonly leads: CrmLeadService,
    private readonly pipelineStages: CrmPipelineStageService,
  ) {}

  async getStats(tenantId: string) {
    const cacheKey = `crm-stats:${tenantId}`;
    const cached = this.statsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const stats = await this.computeStats(tenantId);
    this.statsCache.set(cacheKey, stats);
    return stats;
  }

  private async computeStats(tenantId: string) {
    await this.pipelineStages.ensureDefaults(tenantId);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const stages = await this.prisma.crmPipelineStage.findMany({
      where: { tenantId },
      orderBy: [{ sortOrder: 'asc' }],
      select: {
        id: true,
        slug: true,
        label: true,
        color: true,
        sortOrder: true,
        isWon: true,
        isLost: true,
      },
    });

    const wonStageIds = stages.filter((s) => s.isWon).map((s) => s.id);
    const lostStageIds = stages.filter((s) => s.isLost).map((s) => s.id);
    const closedStageIds = [...wonStageIds, ...lostStageIds];

    const [
      totalLeads,
      totalContacts,
      newLeadsThisMonth,
      openLeads,
      wonLeads,
      lostLeads,
      valueAgg,
      recentLeadRows,
      stageLeadGroups,
      sourceGroups,
    ] = await Promise.all([
      this.prisma.crmLead.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.crmContact.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.crmLead.count({
        where: {
          tenantId,
          deletedAt: null,
          createdAt: { gte: startOfMonth },
        },
      }),
      this.prisma.crmLead.count({
        where: {
          tenantId,
          deletedAt: null,
          ...(closedStageIds.length > 0
            ? { pipelineStageId: { notIn: closedStageIds } }
            : {}),
        },
      }),
      this.prisma.crmLead.count({
        where: {
          tenantId,
          deletedAt: null,
          ...(wonStageIds.length > 0
            ? { pipelineStageId: { in: wonStageIds } }
            : { id: '__none__' }),
        },
      }),
      this.prisma.crmLead.count({
        where: {
          tenantId,
          deletedAt: null,
          ...(lostStageIds.length > 0
            ? { pipelineStageId: { in: lostStageIds } }
            : { id: '__none__' }),
        },
      }),
      this.prisma.crmLead.aggregate({
        where: {
          tenantId,
          deletedAt: null,
          ...(closedStageIds.length > 0
            ? { pipelineStageId: { notIn: closedStageIds } }
            : {}),
        },
        _sum: { value: true },
      }),
      this.prisma.crmLead.findMany({
        where: { tenantId, deletedAt: null },
        take: 8,
        orderBy: [{ updatedAt: 'desc' }],
        include: {
          contact: true,
          pipelineStage: true,
          property: true,
        },
      }),
      this.prisma.crmLead.groupBy({
        by: ['pipelineStageId'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
        _sum: { value: true },
      }),
      this.prisma.crmLead.groupBy({
        by: ['source'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
        orderBy: { _count: { id: 'desc' } },
        take: 6,
      }),
    ]);

    const pipelineValue = valueAgg._sum.value?.toString() ?? '0';
    const pipelineValueNum = Number.parseFloat(pipelineValue) || 0;
    const closedCount = wonLeads + lostLeads;
    const winRate =
      closedCount > 0 ? Math.round((wonLeads / closedCount) * 100) : 0;
    const avgDealValue =
      openLeads > 0 ? (pipelineValueNum / openLeads).toFixed(2) : '0';

    const stageStatsMap = new Map(
      stageLeadGroups.map((group) => [group.pipelineStageId, group]),
    );

    const pipelineByStage = stages.map((stage) => {
      const group = stageStatsMap.get(stage.id);
      return {
        id: stage.id,
        slug: stage.slug,
        label: stage.label,
        color: stage.color,
        isWon: stage.isWon,
        isLost: stage.isLost,
        count: group?._count._all ?? 0,
        value: group?._sum.value?.toString() ?? '0',
      };
    });

    const leadsBySource = sourceGroups.map((group) => ({
      source: group.source,
      count: group._count._all,
    }));

    return {
      totalLeads,
      totalContacts,
      newLeadsThisMonth,
      openLeads,
      wonLeads,
      lostLeads,
      winRate,
      pipelineValue,
      avgDealValue,
      pipelineByStage,
      leadsBySource,
      recentLeads: recentLeadRows.map((row) => this.leads.mapToDto(row)),
    };
  }
}
