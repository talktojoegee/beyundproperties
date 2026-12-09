import { Injectable, OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import {
  AccountingPostingsService,
  AccountingReportsService,
} from '@saas/addon-accounting';
import { PropertyAgentService } from '@saas/addon-agents';
import { CrmInvoiceService, CrmStatsService } from '@saas/addon-crm';
import { HrStatsService } from '@saas/addon-hr';
import { LeaveService } from '@saas/addon-leave';
import { PayrollService } from '@saas/addon-payroll';
import { ProjectsService } from '@saas/addon-projects';
import { ADDON_SLUGS } from '@saas/constants';
import {
  PropertyListingService,
  PropertyOwnershipService,
  PropertyService,
} from '@saas/feature-properties';
import { AddonEntitlementService } from '@saas/marketplace';
import type { WorkspaceOverviewDto } from '@saas/types';
import { TtlCache } from '@saas/utils';

const OVERVIEW_TTL_MS = 45_000;

@Injectable()
export class WorkspaceOverviewService implements OnModuleInit {
  private readonly cache = new TtlCache<WorkspaceOverviewDto>(OVERVIEW_TTL_MS);

  private properties!: PropertyService;
  private listings!: PropertyListingService;
  private ownership!: PropertyOwnershipService;
  private crmStats!: CrmStatsService;
  private crmInvoices!: CrmInvoiceService;
  private hrStats!: HrStatsService;
  private leave!: LeaveService;
  private accountingReports!: AccountingReportsService;
  private accountingPostings!: AccountingPostingsService;
  private projects!: ProjectsService;
  private payroll!: PayrollService;
  private agents!: PropertyAgentService;

  constructor(
    private readonly moduleRef: ModuleRef,
    private readonly entitlement: AddonEntitlementService,
  ) {}

  onModuleInit() {
    this.properties = this.moduleRef.get(PropertyService, { strict: false });
    this.listings = this.moduleRef.get(PropertyListingService, {
      strict: false,
    });
    this.ownership = this.moduleRef.get(PropertyOwnershipService, {
      strict: false,
    });
    this.crmStats = this.moduleRef.get(CrmStatsService, { strict: false });
    this.crmInvoices = this.moduleRef.get(CrmInvoiceService, {
      strict: false,
    });
    this.hrStats = this.moduleRef.get(HrStatsService, { strict: false });
    this.leave = this.moduleRef.get(LeaveService, { strict: false });
    this.accountingReports = this.moduleRef.get(AccountingReportsService, {
      strict: false,
    });
    this.accountingPostings = this.moduleRef.get(AccountingPostingsService, {
      strict: false,
    });
    this.projects = this.moduleRef.get(ProjectsService, { strict: false });
    this.payroll = this.moduleRef.get(PayrollService, { strict: false });
    this.agents = this.moduleRef.get(PropertyAgentService, { strict: false });
  }

  async getOverview(
    tenantId: string,
    userId?: string,
  ): Promise<WorkspaceOverviewDto> {
    const cacheKey = `workspace-overview:${tenantId}:${userId ?? 'anon'}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const slugs = new Set(await this.entitlement.getActiveAddonSlugs(tenantId));
    const has = (slug: string) => slugs.has(slug);

    const addons = {
      properties: has(ADDON_SLUGS.PROPERTIES),
      crm: has(ADDON_SLUGS.CRM),
      hr: has(ADDON_SLUGS.HR),
      leave: has(ADDON_SLUGS.LEAVE),
      accounting: has(ADDON_SLUGS.ACCOUNTING),
      projects: has(ADDON_SLUGS.PROJECTS),
      payroll: has(ADDON_SLUGS.PAYROLL),
      agents: has(ADDON_SLUGS.AGENTS),
    };

    const [
      propertyStats,
      listingStats,
      ownershipOverview,
      crm,
      invoices,
      hr,
      leave,
      accounting,
      pendingPostings,
      projects,
      payroll,
      agents,
    ] = await Promise.all([
      addons.properties
        ? this.properties.getStatusStats(tenantId)
        : Promise.resolve(null),
      addons.properties
        ? this.listings.getStats(tenantId)
        : Promise.resolve(null),
      addons.properties
        ? this.ownership.getOverview(tenantId)
        : Promise.resolve(null),
      addons.crm ? this.crmStats.getStats(tenantId) : Promise.resolve(null),
      addons.crm ? this.crmInvoices.getStats(tenantId) : Promise.resolve(null),
      addons.hr ? this.hrStats.getOverview(tenantId) : Promise.resolve(null),
      addons.leave ? this.leave.getOverview(tenantId) : Promise.resolve(null),
      addons.accounting
        ? this.accountingReports.getOverview(tenantId)
        : Promise.resolve(null),
      addons.accounting
        ? this.accountingPostings.getPendingSummary(tenantId)
        : Promise.resolve(null),
      addons.projects
        ? this.projects.getOverview(tenantId, userId)
        : Promise.resolve(null),
      addons.payroll
        ? this.payroll.getOverview(tenantId)
        : Promise.resolve(null),
      addons.agents ? this.agents.getOverview(tenantId) : Promise.resolve(null),
    ]);

    const overview: WorkspaceOverviewDto = {
      addons,
      properties: propertyStats,
      listings: listingStats,
      ownership: ownershipOverview,
      crm: crm as WorkspaceOverviewDto['crm'],
      invoices: invoices as WorkspaceOverviewDto['invoices'],
      hr: hr as WorkspaceOverviewDto['hr'],
      leave: leave as WorkspaceOverviewDto['leave'],
      accounting: accounting as WorkspaceOverviewDto['accounting'],
      pendingPostings:
        pendingPostings as WorkspaceOverviewDto['pendingPostings'],
      projects: projects as WorkspaceOverviewDto['projects'],
      payroll: payroll as WorkspaceOverviewDto['payroll'],
      agents: agents as WorkspaceOverviewDto['agents'],
    };

    this.cache.set(cacheKey, overview);
    return overview;
  }
}
